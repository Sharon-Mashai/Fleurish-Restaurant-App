
import { pool } from "../../config/database";
import type { PoolClient } from "pg";

export interface MenuItemInput {
  categoryId: number;
  name: string;
  description?: string | null;
  price: string;
  isAvailable?: boolean;
  isFeatured?: boolean;
  displayOrder?: number;
  imageId?: number | null;
}

const menuItemSelect = `
  SELECT
    mi.id,
    mi.category_id AS "categoryId",
    mi.name,
    mi.description,
    mi.price,
    mi.is_available AS "isAvailable",
    mi.is_featured AS "isFeatured",
    mi.display_order AS "displayOrder",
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
    ) AS "imageUrl",
    (
      SELECT mii.image_id
      FROM menu_item_images mii
      WHERE mii.menu_item_id = mi.id
      ORDER BY
        mii.is_primary DESC,
        mii.display_order ASC,
        mii.id ASC
      LIMIT 1
    ) AS "imageId",
    mi.created_at AS "createdAt",
    mi.updated_at AS "updatedAt"
  FROM menu_items mi
`;

const savePrimaryImage = async (
  client: PoolClient,
  menuItemId: number,
  imageId: number,
  altText: string,
) => {
  await client.query(
    `INSERT INTO menu_item_images (
       menu_item_id,
       image_url,
       cloudinary_public_id,
       alt_text,
       display_order,
       is_primary,
       image_id
     )
     VALUES ($1, $2, NULL, $3, 0, TRUE, $4)
     ON CONFLICT (menu_item_id) WHERE is_primary = TRUE
     DO UPDATE SET
       image_url = EXCLUDED.image_url,
       cloudinary_public_id = NULL,
       alt_text = EXCLUDED.alt_text,
       display_order = 0,
       image_id = EXCLUDED.image_id`,
    [menuItemId, `/api/images/${imageId}`, altText, imageId],
  );
};

export const getMenuItems = async () => {
  const result = await pool.query(
    `${menuItemSelect}
     ORDER BY mi.display_order ASC, mi.name ASC`,
  );

  return result.rows;
};

export const getMenuItemById = async (id: number) => {
  const result = await pool.query(
    `${menuItemSelect}
     WHERE mi.id = $1`,
    [id],
  );

  return result.rows[0] ?? null;
};

export const createMenuItem = async (input: MenuItemInput) => {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const result = await client.query(
      `INSERT INTO menu_items (
         category_id,
         name,
         description,
         price,
         is_available,
         is_featured,
         display_order
       )
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING id`,
      [
        input.categoryId,
        input.name,
        input.description ?? null,
        input.price,
        input.isAvailable ?? true,
        input.isFeatured ?? false,
        input.displayOrder ?? 0,
      ],
    );

    const menuItemId = result.rows[0].id;

    if (input.imageId != null) {
      await savePrimaryImage(
        client,
        menuItemId,
        input.imageId,
        input.name,
      );
    }

    await client.query("COMMIT");

    return getMenuItemById(menuItemId);
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
};

export const updateMenuItem = async (
  id: number,
  input: Partial<MenuItemInput>,
) => {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const fieldMap: Record<
      Exclude<keyof MenuItemInput, "imageId">,
      string
    > = {
      categoryId: "category_id",
      name: "name",
      description: "description",
      price: "price",
      isAvailable: "is_available",
      isFeatured: "is_featured",
      displayOrder: "display_order",
    };

    const updates = Object.entries(input).filter(
      ([key, value]) => key in fieldMap && value !== undefined,
    );

    if (updates.length > 0) {
      const values = updates.map(([, value]) => value);

      const assignments = updates.map(([key], index) => {
        const column = fieldMap[key as keyof typeof fieldMap];
        return `${column} = $${index + 1}`;
      });

      const result = await client.query(
        `UPDATE menu_items
         SET ${assignments.join(", ")}, updated_at = NOW()
         WHERE id = $${values.length + 1}
         RETURNING id`,
        [...values, id],
      );

      if (result.rowCount === 0) {
        await client.query("ROLLBACK");
        return null;
      }
    } else {
      const existingItem = await client.query(
        "SELECT id FROM menu_items WHERE id = $1",
        [id],
      );

      if (existingItem.rowCount === 0) {
        await client.query("ROLLBACK");
        return null;
      }
    }

    if (input.imageId !== undefined) {
      if (input.imageId === null) {
        await client.query(
          `DELETE FROM menu_item_images
           WHERE menu_item_id = $1
             AND is_primary = TRUE`,
          [id],
        );
      } else {
        const itemName = await client.query(
          "SELECT name FROM menu_items WHERE id = $1",
          [id],
        );

        await savePrimaryImage(
          client,
          id,
          input.imageId,
          itemName.rows[0].name,
        );
      }
    }

    await client.query("COMMIT");

    return getMenuItemById(id);
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
};

export const deleteMenuItem = async (id: number) => {
  const result = await pool.query(
    `DELETE FROM menu_items
     WHERE id = $1
     RETURNING id`,
    [id],
  );

  return result.rowCount !== null && result.rowCount > 0;
};