CREATE TABLE menu_item_images (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    menu_item_id UUID NOT NULL
        REFERENCES menu_items(id) ON DELETE CASCADE,

    image_url TEXT NOT NULL,
    cloudinary_public_id VARCHAR(255) NOT NULL,
    alt_text VARCHAR(255),

    display_order INTEGER NOT NULL DEFAULT 0,
    is_primary BOOLEAN NOT NULL DEFAULT FALSE,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX menu_item_images_menu_item_id_idx
ON menu_item_images (menu_item_id);

CREATE UNIQUE INDEX menu_item_images_one_primary_per_item
ON menu_item_images (menu_item_id)
WHERE is_primary = TRUE;