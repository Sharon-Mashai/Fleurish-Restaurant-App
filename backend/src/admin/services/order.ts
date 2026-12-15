
import { pool } from "../../config/database";

export interface OrderFilters {
  status?: string;
  paymentStatus?: string;
}

export const getOrders = async (filters: OrderFilters = {}) => {
  const conditions: string[] = [];
  const values: string[] = [];

  if (filters.status) {
    values.push(filters.status);
    conditions.push(`o.status = $${values.length}`);
  }

  if (filters.paymentStatus) {
    values.push(filters.paymentStatus);
    conditions.push(`o.payment_status = $${values.length}`);
  }

  const whereClause =
    conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";

  const result = await pool.query(
    `SELECT
       o.id,
       o.user_id AS "userId",
       u.first_name AS "firstName",
       u.last_name AS "lastName",
       u.email AS "customerEmail",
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
       o.updated_at AS "updatedAt",
       COUNT(oi.id)::INTEGER AS "itemCount"
     FROM orders o
     INNER JOIN users u ON u.id = o.user_id
     LEFT JOIN order_items oi ON oi.order_id = o.id
     ${whereClause}
     GROUP BY o.id, u.id
     ORDER BY o.created_at DESC`,
    values,
  );

  return result.rows;
};

export const getOrderById = async (id: number) => {
  const orderResult = await pool.query(
    `SELECT
       o.id,
       o.user_id AS "userId",
       u.first_name AS "firstName",
       u.last_name AS "lastName",
       u.email AS "customerEmail",
       u.contact_number AS "customerContactNumber",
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
     INNER JOIN users u ON u.id = o.user_id
     WHERE o.id = $1`,
    [id],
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
      [id],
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
         created_at AS "createdAt",
         updated_at AS "updatedAt"
       FROM payments
       WHERE order_id = $1
       ORDER BY created_at DESC`,
      [id],
    ),
  ]);

  return {
    ...order,
    items: itemsResult.rows,
    payments: paymentsResult.rows,
  };
};
