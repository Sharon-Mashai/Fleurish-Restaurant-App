
import { pool } from "../../config/database";

export const getCustomerDiscovery = async () => {
  const restaurantResult = await pool.query(
    `SELECT
       id,
       name,
       description,
       CASE
         WHEN logo_image_id IS NOT NULL
           THEN '/api/images/' || logo_image_id::text
         ELSE logo_url
       END AS "logoUrl",
       CASE
         WHEN cover_image_id IS NOT NULL
           THEN '/api/images/' || cover_image_id::text
         ELSE cover_image_url
       END AS "coverImageUrl",
       delivery_fee AS "deliveryFee",
       minimum_order_amount AS "minimumOrderAmount",
       opening_hours AS "openingHours",
       city,
       province,
       country
     FROM restaurant_details
     WHERE is_active = TRUE
     LIMIT 1`,
  );

  const categoryResult = await pool.query(
    `SELECT
       id,
       name,
       description,
       CASE
         WHEN image_id IS NOT NULL THEN '/api/images/' || image_id::text
         ELSE image_url
       END AS "imageUrl",
       image_id AS "imageId",
       display_order AS "displayOrder"
     FROM categories
     WHERE is_active = TRUE
     ORDER BY display_order ASC, name ASC`,
  );

  const featuredItemsResult = await pool.query(
    `SELECT
       mi.id,
       mi.category_id AS "categoryId",
       mi.name,
       mi.description,
       mi.price,
       mi.is_featured AS "isFeatured",
       c.name AS "categoryName",
       (
         SELECT mii.image_url
         FROM menu_item_images mii
         WHERE mii.menu_item_id = mi.id
         ORDER BY mii.is_primary DESC, mii.display_order ASC, mii.id ASC
         LIMIT 1
       ) AS "imageUrl"
     FROM menu_items mi
     INNER JOIN categories c ON c.id = mi.category_id
     WHERE mi.is_available = TRUE
       AND mi.is_featured = TRUE
       AND c.is_active = TRUE
     ORDER BY mi.display_order ASC, mi.name ASC`,
  );

  return {
    restaurant: restaurantResult.rows[0] ?? null,
    categories: categoryResult.rows,
    featuredItems: featuredItemsResult.rows,
  };
};
