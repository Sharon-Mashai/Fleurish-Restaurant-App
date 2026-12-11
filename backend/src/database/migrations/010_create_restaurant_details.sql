
CREATE TABLE restaurant_details (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    name VARCHAR(150) NOT NULL,
    description TEXT,

    contact_email VARCHAR(255),
    contact_number VARCHAR(30),

    street_address VARCHAR(255),
    suburb VARCHAR(100),
    city VARCHAR(100),
    province VARCHAR(100),
    postal_code VARCHAR(20),
    country VARCHAR(100) NOT NULL DEFAULT 'South Africa',

    latitude NUMERIC(10, 7),
    longitude NUMERIC(10, 7),

    logo_url TEXT,
    cover_image_url TEXT,

    opening_hours JSONB NOT NULL DEFAULT '{}'::jsonb
        CHECK (jsonb_typeof(opening_hours) = 'object'),

    delivery_fee NUMERIC(10, 2) NOT NULL DEFAULT 0
        CHECK (delivery_fee >= 0),

    minimum_order_amount NUMERIC(10, 2) NOT NULL DEFAULT 0
        CHECK (minimum_order_amount >= 0),

    is_active BOOLEAN NOT NULL DEFAULT TRUE,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT restaurant_details_single_record
        CHECK (id IS NOT NULL)
);

CREATE UNIQUE INDEX restaurant_details_single_record_idx
ON restaurant_details ((TRUE));
