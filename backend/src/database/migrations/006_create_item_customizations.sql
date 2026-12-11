CREATE TABLE item_customizations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    menu_item_id UUID NOT NULL
        REFERENCES menu_items(id) ON DELETE CASCADE,

    name VARCHAR(150) NOT NULL,

    selection_type VARCHAR(20) NOT NULL DEFAULT 'single'
        CHECK (selection_type IN ('single', 'multiple')),

    is_required BOOLEAN NOT NULL DEFAULT FALSE,

    min_selections INTEGER NOT NULL DEFAULT 0,
    max_selections INTEGER NOT NULL DEFAULT 1,

    options JSONB NOT NULL DEFAULT '[]'::jsonb
        CHECK (jsonb_typeof(options) = 'array'),

    display_order INTEGER NOT NULL DEFAULT 0,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT item_customizations_selection_limits_check
        CHECK (
            min_selections >= 0
            AND max_selections >= 1
            AND min_selections <= max_selections
        ),

    CONSTRAINT item_customizations_single_selection_check
        CHECK (
            selection_type <> 'single'
            OR max_selections = 1
        )
);

CREATE INDEX item_customizations_menu_item_id_idx
ON item_customizations (menu_item_id);

CREATE INDEX item_customizations_active_idx
ON item_customizations (is_active);