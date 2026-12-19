import { pool } from "../../config/database";

export interface CategoryInput {
  name: string;
  description?: string | null;
  imageUrl?: string | null;
  imageId?: number | null;
  displayOrder?: number;
  isActive?: boolean;
}

export const getCategories = async () => {
  const result = await pool.query(
    `SELECT
       id,
       name,
       description,
       CASE
         WHEN image_id IS NOT NULL THEN '/api/images/' || image_id::text
         ELSE image_url
       END AS "imageUrl",
       image_id AS "imageId",
       display_order AS "displayOrder",
       is_active AS "isActive",
       created_at AS "createdAt",
       updated_at AS "updatedAt"
     FROM categories
     ORDER BY display_order ASC, name ASC`,
  );

  return result.rows;
};

export const getCategoryById = async (id: number) => {
  const result = await pool.query(
    `SELECT
       id,
       name,
       description,
       CASE
         WHEN image_id IS NOT NULL THEN '/api/images/' || image_id::text
         ELSE image_url
       END AS "imageUrl",
       image_id AS "imageId",
       display_order AS "displayOrder",
       is_active AS "isActive",
       created_at AS "createdAt",
       updated_at AS "updatedAt"
     FROM categories
     WHERE id = $1`,
    [id],
  );

  return result.rows[0] ?? null;
};

export const createCategory = async (input: CategoryInput) => {
  const result = await pool.query(
    `INSERT INTO categories (
       name,
       description,
       image_url,
       image_id,
       display_order,
       is_active
     )
     VALUES ($1, $2, $3, $4, $5, $6)
     RETURNING
       id,
       name,
       description,
       CASE
         WHEN image_id IS NOT NULL THEN '/api/images/' || image_id::text
         ELSE image_url
       END AS "imageUrl",
       image_id AS "imageId",
       display_order AS "displayOrder",
       is_active AS "isActive",
       created_at AS "createdAt",
       updated_at AS "updatedAt"`,
    [
      input.name,
      input.description ?? null,
      input.imageUrl ?? null,
      input.imageId ?? null,
      input.displayOrder ?? 0,
      input.isActive ?? true,
    ],
  );

  return result.rows[0];
};

export const updateCategory = async (
  id: number,
  input: Partial<CategoryInput>,
) => {
  const fieldMap: Record<keyof CategoryInput, string> = {
    name: "name",
    description: "description",
    imageUrl: "image_url",
    imageId: "image_id",
    displayOrder: "display_order",
    isActive: "is_active",
  };

  const updates = Object.entries(input).filter(([key]) => key in fieldMap);

  if (updates.length === 0) {
    return getCategoryById(id);
  }

  const values = updates.map(([, value]) => value);
  const assignments = updates.map(([key], index) => {
    const column = fieldMap[key as keyof CategoryInput];
    return `${column} = $${index + 1}`;
  });

  const result = await pool.query(
    `UPDATE categories
     SET ${assignments.join(", ")}, updated_at = NOW()
     WHERE id = $${values.length + 1}
     RETURNING
       id,
       name,
       description,
       CASE
         WHEN image_id IS NOT NULL THEN '/api/images/' || image_id::text
         ELSE image_url
       END AS "imageUrl",
       image_id AS "imageId",
       display_order AS "displayOrder",
       is_active AS "isActive",
       created_at AS "createdAt",
       updated_at AS "updatedAt"`,
    [...values, id],
  );

  return result.rows[0] ?? null;
};

export const deleteCategory = async (id: number) => {
  try {
    const result = await pool.query(
      `DELETE FROM categories
       WHERE id = $1
       RETURNING id`,
      [id],
    );

    return result.rowCount !== null && result.rowCount > 0;
  } catch (error) {
    if (
      error instanceof Error &&
      "code" in error &&
      error.code === "23503"
    ) {
      throw Object.assign(
        new Error("Cannot delete a category that contains menu items."),
        { statusCode: 409 },
      );
    }

    throw error;
  }
};