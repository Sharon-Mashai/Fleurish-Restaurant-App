CREATE TABLE order_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    order_id UUID NOT NULL
        REFERENCES orders(id) ON DELETE CASCADE,

    menu_item_id UUID
        REFERENCES menu_items(id) ON DELETE SET NULL,

    -- Item details captured at purchase time
    item_name VARCHAR(150) NOT NULL,
    unit_price NUMERIC(10, 2) NOT NULL
        CHECK (unit_price >= 0),

    quantity INTEGER NOT NULL
        CHECK (quantity > 0),

    selected_customizations JSONB NOT NULL DEFAULT '[]'::jsonb
        CHECK (jsonb_typeof(selected_customizations) = 'array'),

    line_total NUMERIC(10, 2) NOT NULL
        CHECK (line_total >= 0),

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX order_items_order_id_idx
ON order_items (order_id);

CREATE INDEX order_items_menu_item_id_idx
ON order_items (menu_item_id);