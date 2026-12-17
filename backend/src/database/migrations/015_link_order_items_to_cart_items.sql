ALTER TABLE order_items
ADD COLUMN cart_item_id BIGINT
REFERENCES cart_items(id)
ON DELETE SET NULL;

CREATE INDEX order_items_cart_item_id_idx
ON order_items (cart_item_id);