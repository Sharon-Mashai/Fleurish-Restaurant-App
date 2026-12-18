
import { pool } from "../../config/database";

export const getCart = async (userId: number) => {
  const cartResult = await pool.query(
    `INSERT INTO carts (user_id)
     VALUES ($1)
     ON CONFLICT (user_id)
     DO UPDATE SET updated_at = NOW()
     RETURNING id`,
    [userId],
  );

  const cartId = cartResult.rows[0].id;

  const itemsResult = await pool.query(
    `SELECT
       ci.id,
       ci.menu_item_id AS "menuItemId",
       mi.name,
       mi.description,
       mi.price,
       ci.quantity,
       ci.selected_customizations AS "selectedCustomizations",
       (
         SELECT mii.image_url
         FROM menu_item_images mii
         WHERE mii.menu_item_id = mi.id
         ORDER BY
           mii.is_primary DESC,
           mii.display_order ASC,
           mii.id ASC
         LIMIT 1
       ) AS "imageUrl",
       (mi.price * ci.quantity) AS "lineTotal"
     FROM cart_items ci
     INNER JOIN menu_items mi ON mi.id = ci.menu_item_id
     WHERE ci.cart_id = $1
     ORDER BY ci.created_at ASC, ci.id ASC`,
    [cartId],
  );

  const subtotal = itemsResult.rows.reduce(
    (total, item) => total + Number(item.lineTotal),
    0,
  );

  return {
    id: cartId,
    items: itemsResult.rows,
    subtotal: subtotal.toFixed(2),
    itemCount: itemsResult.rows.reduce(
      (total, item) => total + Number(item.quantity),
      0,
    ),
  };
};

export const addToCart = async (
  userId: number,
  menuItemId: number,
  quantity: number,
) => {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const menuItemResult = await client.query(
      `SELECT id
       FROM menu_items
       WHERE id = $1
         AND is_available = TRUE`,
      [menuItemId],
    );

    if (menuItemResult.rowCount === 0) {
      throw new Error("MENU_ITEM_NOT_AVAILABLE");
    }

    const cartResult = await client.query(
      `INSERT INTO carts (user_id)
       VALUES ($1)
       ON CONFLICT (user_id)
       DO UPDATE SET updated_at = NOW()
       RETURNING id`,
      [userId],
    );

    const cartId = cartResult.rows[0].id;

    await client.query(
      `INSERT INTO cart_items (
         cart_id,
         menu_item_id,
         quantity,
         selected_customizations
       )
       VALUES ($1, $2, $3, '[]'::jsonb)`,
      [cartId, menuItemId, quantity],
    );

    await client.query("COMMIT");

    return getCart(userId);
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
};

export const updateCartItem = async (
  userId: number,
  cartItemId: number,
  quantity: number,
) => {
  const result = await pool.query(
    `UPDATE cart_items ci
     SET quantity = $1,
         updated_at = NOW()
     FROM carts c
     WHERE ci.cart_id = c.id
       AND c.user_id = $2
       AND ci.id = $3
     RETURNING ci.id`,
    [quantity, userId, cartItemId],
  );

  if (result.rowCount === 0) {
    throw new Error("CART_ITEM_NOT_FOUND");
  }

  return getCart(userId);
};

export const removeCartItem = async (
  userId: number,
  cartItemId: number,
) => {
  const result = await pool.query(
    `DELETE FROM cart_items ci
     USING carts c
     WHERE ci.cart_id = c.id
       AND c.user_id = $1
       AND ci.id = $2
     RETURNING ci.id`,
    [userId, cartItemId],
  );

  if (result.rowCount === 0) {
    throw new Error("CART_ITEM_NOT_FOUND");
  }

  return getCart(userId);
};

export const clearCart = async (userId: number) => {
  await pool.query(
    `DELETE FROM cart_items ci
     USING carts c
     WHERE ci.cart_id = c.id
       AND c.user_id = $1`,
    [userId],
  );

  return getCart(userId);
};
