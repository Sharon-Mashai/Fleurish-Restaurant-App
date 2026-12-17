
import { pool } from "../../config/database";

export const getCategoryMenu = async (categoryId: number) => {
  const categoryResult = await pool.query(
    `SELECT
       id,
       name,
       description,
       image_url AS "imageUrl",
       display_order AS "displayOrder"
     FROM categories
     WHERE id = $1
       AND is_active = TRUE`,
    [categoryId],
  );

  const category = categoryResult.rows[0];

  if (!category) {
    return null;
  }

  const menuItemsResult = await pool.query(
    `SELECT
       mi.id,
       mi.category_id AS "categoryId",
       mi.name,
       mi.description,
       mi.price,
       mi.is_featured AS "isFeatured",
       (
         SELECT mii.image_url
         FROM menu_item_images mii
         WHERE mii.menu_item_id = mi.id
         ORDER BY
           mii.is_primary DESC,
           mii.display_order ASC,
           mii.id ASC
         LIMIT 1
       ) AS "imageUrl"
     FROM menu_items mi
     WHERE mi.category_id = $1
       AND mi.is_available = TRUE
     ORDER BY mi.display_order ASC, mi.name ASC`,
    [categoryId],
  );

  return {
    category,
    menuItems: menuItemsResult.rows,
  };
};
