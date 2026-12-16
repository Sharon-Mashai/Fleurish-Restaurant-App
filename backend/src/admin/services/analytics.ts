import { pool } from "../../config/database";

export const getDashboardAnalytics = async () => {
  const [summaryResult, statusResult, revenueResult, bestSellersResult] =
    await Promise.all([
      pool.query(
        `SELECT
           COUNT(*)::INTEGER AS "totalOrders",
           COUNT(*) FILTER (
             WHERE status = 'pending'
           )::INTEGER AS "pendingOrders",
           COUNT(*) FILTER (
             WHERE status = 'completed'
           )::INTEGER AS "completedOrders",
           COALESCE(
             SUM(total) FILTER (
               WHERE payment_status = 'paid'
             ),
             0
           ) AS "totalRevenue",
           COUNT(*) FILTER (
             WHERE payment_status = 'paid'
           )::INTEGER AS "paidOrders"
         FROM orders`,
      ),

      pool.query(
        `SELECT
           status,
           COUNT(*)::INTEGER AS count
         FROM orders
         GROUP BY status
         ORDER BY
           CASE status
             WHEN 'pending' THEN 1
             WHEN 'confirmed' THEN 2
             WHEN 'preparing' THEN 3
             WHEN 'ready' THEN 4
             WHEN 'completed' THEN 5
             WHEN 'cancelled' THEN 6
           END`,
      ),

      pool.query(
        `SELECT
           dates.day::DATE AS date,
           COALESCE(SUM(orders.total), 0) AS revenue
         FROM generate_series(
           CURRENT_DATE - INTERVAL '6 days',
           CURRENT_DATE,
           INTERVAL '1 day'
         ) AS dates(day)
         LEFT JOIN orders
           ON orders.created_at >= dates.day
           AND orders.created_at < dates.day + INTERVAL '1 day'
           AND orders.payment_status = 'paid'
         GROUP BY dates.day
         ORDER BY dates.day ASC`,
      ),

      pool.query(
        `SELECT
           item_name AS "itemName",
           SUM(quantity)::INTEGER AS "quantitySold",
           SUM(line_total) AS "totalSales"
         FROM order_items
         INNER JOIN orders ON orders.id = order_items.order_id
         WHERE orders.payment_status = 'paid'
         GROUP BY item_name
         ORDER BY "quantitySold" DESC, "totalSales" DESC
         LIMIT 5`,
      ),
    ]);

  return {
    summary: summaryResult.rows[0],
    ordersByStatus: statusResult.rows,
    revenueByDay: revenueResult.rows,
    bestSellingItems: bestSellersResult.rows,
  };
};
