
import { randomUUID } from "crypto";
import { pool } from "../../config/database";

const DELIVERY_FEE_CENTS = 1200;

interface CheckoutItem {
  menu_item_id: number;
  name: string;
  price: string;
  quantity: number;
  selected_customizations: unknown[];
  is_available: boolean;
}

const toCents = (amount: string | number): number => {
  const [whole, decimal = ""] = String(amount).split(".");
  return Number(whole) * 100 + Number(decimal.padEnd(2, "0").slice(0, 2));
};

const toAmount = (cents: number): string => (cents / 100).toFixed(2);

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
        total + toCents(item.price) * Number(item.quantity),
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
      const unitPriceCents = toCents(item.price);

      await client.query(
        `INSERT INTO order_items (
           order_id,
           menu_item_id,
           item_name,
           unit_price,
           quantity,
           selected_customizations,
           line_total
         )
         VALUES ($1, $2, $3, $4, $5, $6, $7)`,
        [
          orderId,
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
