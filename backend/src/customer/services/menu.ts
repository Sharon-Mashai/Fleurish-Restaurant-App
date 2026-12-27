
import { pool } from "../../config/database";
import { getMenuExtras } from "./menuExtras";

export const getCategoryMenu = async (categoryId: number) => {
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
     WHERE id = $1
       AND is_active = TRUE
     ORDER BY display_order ASC, name ASC`,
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
         SELECT
           CASE
             WHEN mii.image_id IS NOT NULL
               THEN '/api/images/' || mii.image_id::text
             ELSE mii.image_url
           END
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

export const getMenuItemDetails = async (menuItemId: number) => {
  const itemResult = await pool.query(
    `SELECT
       mi.id,
       mi.category_id AS "categoryId",
       mi.name,
       mi.description,
       mi.price,
       mi.is_featured AS "isFeatured",
       c.name AS "categoryName",
       (
         SELECT
           CASE
             WHEN mii.image_id IS NOT NULL
               THEN '/api/images/' || mii.image_id::text
             ELSE mii.image_url
           END
         FROM menu_item_images mii
         WHERE mii.menu_item_id = mi.id
         ORDER BY
           mii.is_primary DESC,
           mii.display_order ASC,
           mii.id ASC
         LIMIT 1
       ) AS "imageUrl"
     FROM menu_items mi
     INNER JOIN categories c ON c.id = mi.category_id
     WHERE mi.id = $1
       AND mi.is_available = TRUE
       AND c.is_active = TRUE`,
    [menuItemId],
  );

  const item = itemResult.rows[0];

  if (!item) {
    return null;
  }

  const customizationsResult = await pool.query(
    `SELECT
       id,
       name,
       selection_type AS "selectionType",
       is_required AS "isRequired",
       min_selections AS "minSelections",
       max_selections AS "maxSelections",
       options,
       display_order AS "displayOrder"
     FROM item_customizations
     WHERE menu_item_id = $1
       AND is_active = TRUE
     ORDER BY display_order ASC, id ASC`,
    [menuItemId],
  );

  return {
    item,
    customizations: customizationsResult.rows,
    extras: getMenuExtras(item.categoryName),
  };
};
