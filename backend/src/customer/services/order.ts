import { pool } from "../../config/database";

export const getCustomerOrders = async (userId: number) => {
  const result = await pool.query(
    `SELECT
       o.id,
       o.status,
       o.payment_status AS "paymentStatus",
       o.subtotal,
       o.delivery_fee AS "deliveryFee",
       o.discount,
       o.total,
       o.created_at AS "createdAt",
       COUNT(oi.id)::INTEGER AS "itemCount"
     FROM orders o
     LEFT JOIN order_items oi ON oi.order_id = o.id
     WHERE o.user_id = $1
     GROUP BY o.id
     ORDER BY o.created_at DESC`,
    [userId],
  );

  return result.rows;
};

export const getCustomerOrderById = async (
  userId: number,
  orderId: number,
) => {
  const orderResult = await pool.query(
    `SELECT
       o.id,
       o.address_id AS "addressId",
       o.recipient_name AS "recipientName",
       o.contact_number AS "contactNumber",
       o.street_address AS "streetAddress",
       o.suburb,
       o.city,
       o.province,
       o.postal_code AS "postalCode",
       o.country,
       o.status,
       o.payment_status AS "paymentStatus",
       o.subtotal,
       o.delivery_fee AS "deliveryFee",
       o.discount,
       o.total,
       o.special_instructions AS "specialInstructions",
       o.created_at AS "createdAt",
       o.updated_at AS "updatedAt"
     FROM orders o
     WHERE o.id = $1 AND o.user_id = $2`,
    [orderId, userId],
  );

  const order = orderResult.rows[0] ?? null;

  if (!order) {
    return null;
  }

  const [itemsResult, paymentsResult] = await Promise.all([
    pool.query(
      `SELECT
         id,
         menu_item_id AS "menuItemId",
         item_name AS "itemName",
         unit_price AS "unitPrice",
         quantity,
         selected_customizations AS "selectedCustomizations",
         line_total AS "lineTotal",
         created_at AS "createdAt"
       FROM order_items
       WHERE order_id = $1
       ORDER BY id ASC`,
      [orderId],
    ),
    pool.query(
      `SELECT
         id,
         provider,
         amount,
         currency,
         status,
         payment_method AS "paymentMethod",
         card_brand AS "cardBrand",
         card_last_four AS "cardLastFour",
         paid_at AS "paidAt",
         created_at AS "createdAt"
       FROM payments
       WHERE order_id = $1
       ORDER BY created_at DESC`,
      [orderId],
    ),
  ]);

  return {
    ...order,
    items: itemsResult.rows,
    payments: paymentsResult.rows,
  };
};