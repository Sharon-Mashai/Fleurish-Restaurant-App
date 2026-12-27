
import { pool } from "../../config/database";
import { resolveMenuExtras } from "./menuExtras";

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

  const items = itemsResult.rows.map((item) => {
    const extras = Array.isArray(item.selectedCustomizations)
      ? item.selectedCustomizations.filter(
          (customization: unknown) =>
            typeof customization === "object" &&
            customization !== null &&
            "type" in customization &&
            customization.type === "extra",
        )
      : [];
    const extrasTotalCents = extras.reduce(
      (total: number, extra: { price?: string | number }) =>
        total + Math.round(Number(extra.price) * 100),
      0,
    );
    const lineTotalCents =
      (Math.round(Number(item.price) * 100) + extrasTotalCents) *
      Number(item.quantity);

    return {
      ...item,
      selectedCustomizations: extras,
      lineTotal: (lineTotalCents / 100).toFixed(2),
    };
  });

  const subtotal = items.reduce(
    (total, item) => total + Number(item.lineTotal),
    0,
  );

  return {
    id: cartId,
    items,
    subtotal: subtotal.toFixed(2),
    itemCount: items.reduce(
      (total, item) => total + Number(item.quantity),
      0,
    ),
  };
};

export const addToCart = async (
  userId: number,
  menuItemId: number,
  quantity: number,
  selectedExtraIds: string[] = [],
) => {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const menuItemResult = await client.query(
      `SELECT mi.id, c.name AS "categoryName"
       FROM menu_items mi
       INNER JOIN categories c ON c.id = mi.category_id
       WHERE mi.id = $1
         AND mi.is_available = TRUE
         AND c.is_active = TRUE`,
      [menuItemId],
    );

    if (menuItemResult.rowCount === 0) {
      throw new Error("MENU_ITEM_NOT_AVAILABLE");
    }

    const selectedExtras = resolveMenuExtras(
      menuItemResult.rows[0].categoryName,
      selectedExtraIds,
    );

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
       VALUES ($1, $2, $3, $4::jsonb)`,
      [
        cartId,
        menuItemId,
        quantity,
        JSON.stringify(
          selectedExtras.map((extra) => ({ ...extra, type: "extra" })),
        ),
      ],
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
  quantity: number | undefined,
  selectedExtraIds?: string[],
) => {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const itemResult = await client.query(
      `SELECT ci.id, c.name AS "categoryName"
       FROM cart_items ci
       INNER JOIN carts ca ON ca.id = ci.cart_id
       INNER JOIN menu_items mi ON mi.id = ci.menu_item_id
       INNER JOIN categories c ON c.id = mi.category_id
       WHERE ca.user_id = $1
         AND ci.id = $2
       FOR UPDATE OF ci`,
      [userId, cartItemId],
    );

    if (itemResult.rowCount === 0) {
      throw new Error("CART_ITEM_NOT_FOUND");
    }

    if (selectedExtraIds !== undefined) {
      const selectedExtras = resolveMenuExtras(
        itemResult.rows[0].categoryName,
        selectedExtraIds,
      );

      await client.query(
        `UPDATE cart_items
         SET quantity = COALESCE($1, quantity),
             selected_customizations = $2::jsonb,
             updated_at = NOW()
         WHERE id = $3`,
        [
          quantity ?? null,
          JSON.stringify(
            selectedExtras.map((extra) => ({ ...extra, type: "extra" })),
          ),
          cartItemId,
        ],
      );
    } else if (quantity !== undefined) {
      await client.query(
        `UPDATE cart_items
         SET quantity = $1, updated_at = NOW()
         WHERE id = $2`,
        [quantity, cartItemId],
      );
    }

    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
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
