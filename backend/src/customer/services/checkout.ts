import { randomUUID } from "crypto";
import { pool } from "../../config/database";
import { sendOrderConfirmationEmail } from "../../shared/services/orderConfirmationEmail";
import { verifyPaystackTransaction } from "./paystack";

const DELIVERY_FEE_CENTS = 1200;

interface CheckoutItem {
  cart_item_id: string;
  menu_item_id: number;
  name: string;
  price: string;
  quantity: number;
  selected_customizations: unknown;
  is_available: boolean;
}

interface PaymentRecord {
  id: number;
  order_id: number;
  user_id: number;
  amount: string;
  currency: string;
  status: string;
  payment_status: string;
}

const toCents = (amount: string | number): number => {
  const [whole, decimal = ""] = String(amount).split(".");
  return Number(whole) * 100 + Number(decimal.padEnd(2, "0").slice(0, 2));
};

const toAmount = (cents: number): string => (cents / 100).toFixed(2);

const getExtrasPriceCents = (customizations: unknown): number => {
  if (!Array.isArray(customizations)) return 0;

  return customizations.reduce((total, customization) => {
    if (
      typeof customization !== "object" ||
      customization === null ||
      !("type" in customization) ||
      customization.type !== "extra"
    ) {
      return total;
    }

    if (!("price" in customization)) {
      throw new Error("INVALID_CART_CUSTOMIZATION");
    }

    const price = String(customization.price);

    if (!/^\d+(\.\d{1,2})?$/.test(price)) {
      throw new Error("INVALID_CART_CUSTOMIZATION");
    }

    return total + toCents(price);
  }, 0);
};

const sendConfirmationEmailSafely = async (orderId: number): Promise<void> => {
  try {
    await sendOrderConfirmationEmail(orderId);
  } catch (error) {
    console.error(
      `Could not send confirmation email for order #${orderId}:`,
      error,
    );
  }
};

export const createPendingCheckout = async (
  userId: number,
  addressId: number,
  specialInstructions?: string,
) => {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const userResult = await client.query(
      `SELECT email
       FROM users
       WHERE id = $1
         AND role = 'customer'`,
      [userId],
    );

    if (userResult.rowCount === 0) {
      throw new Error("CUSTOMER_NOT_FOUND");
    }

    const addressResult = await client.query(
      `SELECT
         id,
         recipient_name,
         contact_number,
         street_address,
         suburb,
         city,
         province,
         postal_code,
         country
       FROM addresses
       WHERE id = $1
         AND user_id = $2
       FOR UPDATE`,
      [addressId, userId],
    );

    if (addressResult.rowCount === 0) {
      throw new Error("ADDRESS_NOT_FOUND");
    }

    const cartResult = await client.query(
      `SELECT id
       FROM carts
       WHERE user_id = $1
       FOR UPDATE`,
      [userId],
    );

    if (cartResult.rowCount === 0) {
      throw new Error("CART_EMPTY");
    }

    const cartId = cartResult.rows[0].id;

    const itemsResult = await client.query<CheckoutItem>(
      `SELECT
         ci.id AS cart_item_id,
         mi.id AS menu_item_id,
         mi.name,
         mi.price,
         ci.quantity,
         ci.selected_customizations,
         mi.is_available
       FROM cart_items ci
       INNER JOIN menu_items mi ON mi.id = ci.menu_item_id
       WHERE ci.cart_id = $1
       ORDER BY ci.created_at ASC, ci.id ASC
       FOR UPDATE OF ci, mi`,
      [cartId],
    );

    if (itemsResult.rowCount === 0) {
      throw new Error("CART_EMPTY");
    }

    if (itemsResult.rows.some((item) => !item.is_available)) {
      throw new Error("MENU_ITEM_NOT_AVAILABLE");
    }

    const items = itemsResult.rows;

    const subtotalCents = items.reduce(
      (total, item) =>
        total +
        (toCents(item.price) +
          getExtrasPriceCents(item.selected_customizations)) *
          Number(item.quantity),
      0,
    );

    const totalCents = subtotalCents + DELIVERY_FEE_CENTS;
    const reference = `fleurish-${randomUUID()}`;
    const address = addressResult.rows[0];

    const orderResult = await client.query(
      `INSERT INTO orders (
         user_id,
         address_id,
         recipient_name,
         contact_number,
         street_address,
         suburb,
         city,
         province,
         postal_code,
         country,
         subtotal,
         delivery_fee,
         discount,
         total,
         special_instructions
       )
       VALUES (
         $1, $2, $3, $4, $5, $6, $7, $8, $9, $10,
         $11, $12, 0, $13, $14
       )
       RETURNING id`,
      [
        userId,
        addressId,
        address.recipient_name,
        address.contact_number,
        address.street_address,
        address.suburb,
        address.city,
        address.province,
        address.postal_code,
        address.country,
        toAmount(subtotalCents),
        toAmount(DELIVERY_FEE_CENTS),
        toAmount(totalCents),
        specialInstructions?.trim() || null,
      ],
    );

    const orderId = orderResult.rows[0].id;

    for (const item of items) {
      const unitPriceCents =
        toCents(item.price) +
        getExtrasPriceCents(item.selected_customizations);

      await client.query(
        `INSERT INTO order_items (
           order_id,
           cart_item_id,
           menu_item_id,
           item_name,
           unit_price,
           quantity,
           selected_customizations,
           line_total
         )
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
        [
          orderId,
          item.cart_item_id,
          item.menu_item_id,
          item.name,
          toAmount(unitPriceCents),
          item.quantity,
          JSON.stringify(item.selected_customizations ?? []),
          toAmount(unitPriceCents * Number(item.quantity)),
        ],
      );
    }

    await client.query(
      `INSERT INTO payments (
         order_id,
         provider,
         provider_payment_id,
         amount,
         currency,
         status
       )
       VALUES ($1, 'paystack', $2, $3, 'ZAR', 'pending')`,
      [orderId, reference, toAmount(totalCents)],
    );

    await client.query("COMMIT");

    return {
      orderId,
      email: userResult.rows[0].email,
      amount: toAmount(totalCents),
      amountInCents: totalCents,
      reference,
    };
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
};

export const verifyCheckoutPayment = async (
  userId: number,
  reference: string,
) => {
  const paymentResult = await pool.query<PaymentRecord>(
    `SELECT
       p.id,
       p.order_id,
       o.user_id,
       p.amount,
       p.currency,
       p.status,
       o.payment_status
     FROM payments p
     INNER JOIN orders o ON o.id = p.order_id
     WHERE p.provider = 'paystack'
       AND p.provider_payment_id = $1
       AND o.user_id = $2`,
    [reference, userId],
  );

  if (paymentResult.rowCount === 0) {
    throw new Error("PAYMENT_NOT_FOUND");
  }

  const payment = paymentResult.rows[0];

  if (payment.status === "succeeded" && payment.payment_status === "paid") {
    await pool.query(
      `UPDATE orders
       SET payment_status = 'paid',
           status = CASE
             WHEN status = 'pending' THEN 'confirmed'
             ELSE status
           END,
           updated_at = NOW()
       WHERE id = $1
         AND status = 'pending'`,
      [payment.order_id],
    );

    await sendConfirmationEmailSafely(payment.order_id);

    return {
      orderId: payment.order_id,
      paymentStatus: "paid",
    };
  }

  const transaction = await verifyPaystackTransaction(reference);

  if (
    transaction.reference !== reference ||
    transaction.amount !== toCents(payment.amount) ||
    transaction.currency !== payment.currency
  ) {
    throw new Error("PAYSTACK_VERIFICATION_MISMATCH");
  }

  if (transaction.status !== "success") {
    if (transaction.status === "failed") {
      await pool.query(
        `UPDATE payments
         SET status = 'failed', updated_at = NOW()
         WHERE id = $1
           AND status IN ('pending', 'processing')`,
        [payment.id],
      );

      await pool.query(
        `UPDATE orders
         SET payment_status = 'failed', updated_at = NOW()
         WHERE id = $1
           AND payment_status = 'pending'`,
        [payment.order_id],
      );
    }

    throw new Error("PAYMENT_NOT_SUCCESSFUL");
  }

  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const lockedPayment = await client.query<PaymentRecord>(
      `SELECT
         p.id,
         p.order_id,
         o.user_id,
         p.amount,
         p.currency,
         p.status,
         o.payment_status
       FROM payments p
       INNER JOIN orders o ON o.id = p.order_id
       WHERE p.id = $1
         AND o.user_id = $2
       FOR UPDATE OF p, o`,
      [payment.id, userId],
    );

    if (lockedPayment.rowCount === 0) {
      throw new Error("PAYMENT_NOT_FOUND");
    }

    const currentPayment = lockedPayment.rows[0];

    if (
      currentPayment.status !== "succeeded" ||
      currentPayment.payment_status !== "paid"
    ) {
      await client.query(
        `UPDATE payments
         SET status = 'succeeded',
             paid_at = COALESCE($2::timestamptz, NOW()),
             updated_at = NOW()
         WHERE id = $1`,
        [payment.id, transaction.paid_at],
      );

      await client.query(
        `UPDATE orders
         SET payment_status = 'paid',
             status = CASE
               WHEN status = 'pending' THEN 'confirmed'
               ELSE status
             END,
             updated_at = NOW()
         WHERE id = $1`,
        [payment.order_id],
      );
    }

    await client.query(
      `DELETE FROM cart_items ci
       USING order_items oi, carts c
       WHERE oi.order_id = $1
         AND oi.cart_item_id = ci.id
         AND ci.cart_id = c.id
         AND c.user_id = $2`,
      [payment.order_id, userId],
    );

    await client.query("COMMIT");

    await sendConfirmationEmailSafely(payment.order_id);

    return {
      orderId: payment.order_id,
      paymentStatus: "paid",
    };
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
};
