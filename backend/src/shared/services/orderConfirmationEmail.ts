
import nodemailer from "nodemailer";
import { pool } from "../../config/database";

interface OrderDetails {
  id: number;
  email: string;
  recipient_name: string;
  street_address: string;
  suburb: string | null;
  city: string;
  province: string;
  postal_code: string;
  country: string;
  total: string;
  created_at: Date;
}

interface OrderItem {
  item_name: string;
  unit_price: string;
  quantity: number;
  selected_customizations: unknown;
}

const escapeHtml = (value: unknown): string =>
  String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");

const formatPrice = (amount: string | number): string =>
  `R${Number(amount).toFixed(2)}`;

export const sendOrderConfirmationEmail = async (
  orderId: number,
): Promise<boolean> => {
  const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS } = process.env;

  if (!SMTP_HOST || !SMTP_PORT || !SMTP_USER || !SMTP_PASS) {
    throw new Error("SMTP_NOT_CONFIGURED");
  }

  const transporter = nodemailer.createTransport({
    host: SMTP_HOST,
    port: Number(SMTP_PORT),
    secure: Number(SMTP_PORT) === 465,
    auth: {
      user: SMTP_USER,
      pass: SMTP_PASS,
    },
  });

  const claimResult = await pool.query(
    `UPDATE orders
     SET confirmation_email_status = 'sending',
         confirmation_email_attempts = confirmation_email_attempts + 1,
         confirmation_email_error = NULL,
         updated_at = NOW()
     WHERE id = $1
       AND payment_status = 'paid'
       AND (
         confirmation_email_status IN ('pending', 'failed')
         OR (
           confirmation_email_status = 'sending'
           AND updated_at < NOW() - INTERVAL '10 minutes'
         )
       )
     RETURNING id`,
    [orderId],
  );

  if (claimResult.rowCount === 0) {
    return false;
  }

  try {
    const orderResult = await pool.query<OrderDetails>(
      `SELECT
         o.id,
         u.email,
         o.recipient_name,
         o.street_address,
         o.suburb,
         o.city,
         o.province,
         o.postal_code,
         o.country,
         o.total,
         o.created_at
       FROM orders o
       INNER JOIN users u ON u.id = o.user_id
       WHERE o.id = $1`,
      [orderId],
    );

    if (orderResult.rowCount === 0) {
      throw new Error("ORDER_NOT_FOUND");
    }

    const order = orderResult.rows[0];

    const itemsResult = await pool.query<OrderItem>(
      `SELECT
         item_name,
         unit_price,
         quantity,
         selected_customizations
       FROM order_items
       WHERE order_id = $1
       ORDER BY id ASC`,
      [orderId],
    );

    const items = itemsResult.rows;

    if (!items.length) {
      throw new Error("ORDER_ITEMS_NOT_FOUND");
    }

    const itemRows = items
      .map((item) => {
        const customizations = item.selected_customizations
          ? JSON.stringify(item.selected_customizations)
          : "";

        return `
          <tr>
            <td style="padding:12px;border-bottom:1px solid #eee;">
              <strong>${escapeHtml(item.item_name)}</strong>
              ${
                customizations
                  ? `<br><small style="color:#777;">${escapeHtml(customizations)}</small>`
                  : ""
              }
            </td>
            <td style="padding:12px;border-bottom:1px solid #eee;text-align:center;">
              ${Number(item.quantity)}
            </td>
            <td style="padding:12px;border-bottom:1px solid #eee;text-align:right;">
              ${formatPrice(Number(item.unit_price) * Number(item.quantity))}
            </td>
          </tr>
        `;
      })
      .join("");

    const address = [
      order.street_address,
      order.suburb,
      order.city,
      order.province,
      order.postal_code,
      order.country,
    ]
      .filter(Boolean)
      .map(escapeHtml)
      .join(", ");

    const orderDate = new Date(order.created_at).toLocaleString("en-ZA", {
      dateStyle: "long",
      timeStyle: "short",
      timeZone: "Africa/Johannesburg",
    });

    await transporter.sendMail({
      from: `"FLEURISH" <${SMTP_USER}>`,
      to: order.email,
      subject: `Order #${order.id} confirmed - FLEURISH`,
      text: `
Hello ${order.recipient_name},

Thank you for ordering from FLEURISH!

Your payment has been confirmed and your order is being processed.

Order number: #${order.id}
Order date: ${orderDate}

${items
  .map(
    (item) =>
      `${item.item_name} x ${item.quantity} - ${formatPrice(
        Number(item.unit_price) * Number(item.quantity),
      )}`,
  )
  .join("\n")}

Total: ${formatPrice(order.total)}

Delivery address:
${address}

Thank you for choosing FLEURISH.
      `.trim(),
      html: `
        <div style="font-family:Arial,sans-serif;background:#f7f4ef;padding:30px;color:#171717;">
          <div style="max-width:600px;margin:auto;background:#ffffff;padding:32px;border-radius:8px;">
            <h1 style="text-align:center;letter-spacing:4px;">FLEURISH</h1>
            <p style="text-align:center;color:#929292;">ORDER CONFIRMATION</p>

            <h2>Thank you, ${escapeHtml(order.recipient_name)}!</h2>
            <p>Your payment has been confirmed and your order is being processed.</p>

            <p><strong>Order number:</strong> #${order.id}</p>
            <p><strong>Order date:</strong> ${escapeHtml(orderDate)}</p>

            <h3>YOUR ORDER</h3>
            <table style="width:100%;border-collapse:collapse;">
              <thead>
                <tr>
                  <th style="text-align:left;padding:12px;border-bottom:2px solid #171717;">Item</th>
                  <th style="padding:12px;border-bottom:2px solid #171717;">Qty</th>
                  <th style="text-align:right;padding:12px;border-bottom:2px solid #171717;">Price</th>
                </tr>
              </thead>
              <tbody>${itemRows}</tbody>
            </table>

            <h2 style="text-align:right;margin-top:24px;">
              Total: ${formatPrice(order.total)}
            </h2>

            <h3>DELIVERY ADDRESS</h3>
            <p>${address}</p>

            <hr style="border:none;border-top:1px solid #eee;margin:30px 0;" />

            <p style="text-align:center;color:#929292;">
              Thank you for choosing FLEURISH.
            </p>
          </div>
        </div>
      `,
    });

    await pool.query(
      `UPDATE orders
       SET confirmation_email_status = 'sent',
           confirmation_email_sent_at = NOW(),
           confirmation_email_error = NULL,
           updated_at = NOW()
       WHERE id = $1`,
      [orderId],
    );

    return true;
  } catch (error) {
    const errorMessage =
      error instanceof Error ? error.message : "Unknown email delivery error";

    await pool.query(
      `UPDATE orders
       SET confirmation_email_status = 'failed',
           confirmation_email_error = $2,
           updated_at = NOW()
       WHERE id = $1`,
      [orderId, errorMessage.slice(0, 1000)],
    );

    throw error;
  }
};
