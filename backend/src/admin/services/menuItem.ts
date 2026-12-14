import { pool } from "../../config/database";

export interface MenuItemInput {
  categoryId: number;
  name: string;
  description?: string | null;
  price: string;
  isAvailable?: boolean;
  isFeatured?: boolean;
  displayOrder?: number;
}

export const getMenuItems = async () => {
  const result = await pool.query(
    `SELECT
       id,
       category_id AS "categoryId",
       name,
       description,
       price,
       is_available AS "isAvailable",
       is_featured AS "isFeatured",
       display_order AS "displayOrder",
       created_at AS "createdAt",
       updated_at AS "updatedAt"
     FROM menu_items
     ORDER BY display_order ASC, name ASC`,
  );

  return result.rows;
};

export const getMenuItemById = async (id: number) => {
  const result = await pool.query(
    `SELECT
       id,
       category_id AS "categoryId",
       name,
       description,
       price,
       is_available AS "isAvailable",
       is_featured AS "isFeatured",
       display_order AS "displayOrder",
       created_at AS "createdAt",
       updated_at AS "updatedAt"
     FROM menu_items
     WHERE id = $1`,
    [id],
  );

  return result.rows[0] ?? null;
};

export const createMenuItem = async (input: MenuItemInput) => {
  const result = await pool.query(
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
     RETURNING
       id,
       category_id AS "categoryId",
       name,
       description,
       price,
       is_available AS "isAvailable",
       is_featured AS "isFeatured",
       display_order AS "displayOrder",
       created_at AS "createdAt",
       updated_at AS "updatedAt"`,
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

  return result.rows[0];
};

export const updateMenuItem = async (
  id: number,
  input: Partial<MenuItemInput>,
) => {
  const fieldMap: Record<keyof MenuItemInput, string> = {
    categoryId: "category_id",
    name: "name",
    description: "description",
    price: "price",
    isAvailable: "is_available",
    isFeatured: "is_featured",
    displayOrder: "display_order",
  };

  const updates = Object.entries(input).filter(([key]) => key in fieldMap);

  if (updates.length === 0) {
    return getMenuItemById(id);
  }

  const values = updates.map(([, value]) => value);
  const assignments = updates.map(([key], index) => {
    const column = fieldMap[key as keyof MenuItemInput];
    return `${column} = $${index + 1}`;
  });

  const result = await pool.query(
    `UPDATE menu_items
     SET ${assignments.join(", ")}, updated_at = NOW()
     WHERE id = $${values.length + 1}
     RETURNING
       id,
       category_id AS "categoryId",
       name,
       description,
       price,
       is_available AS "isAvailable",
       is_featured AS "isFeatured",
       display_order AS "displayOrder",
       created_at AS "createdAt",
       updated_at AS "updatedAt"`,
    [...values, id],
  );

  return result.rows[0] ?? null;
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
