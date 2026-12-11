CREATE TABLE addresses (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    user_id UUID NOT NULL
        REFERENCES users(id) ON DELETE CASCADE,

    label VARCHAR(50) NOT NULL DEFAULT 'Home'
        CHECK (label IN ('Home', 'Work', 'Other')),

    recipient_name VARCHAR(150) NOT NULL,
    contact_number VARCHAR(30) NOT NULL,

    street_address VARCHAR(255) NOT NULL,
    suburb VARCHAR(100) NOT NULL,
    city VARCHAR(100) NOT NULL,
    province VARCHAR(100) NOT NULL,
    postal_code VARCHAR(20),
    country VARCHAR(100) NOT NULL DEFAULT 'South Africa',

    is_default BOOLEAN NOT NULL DEFAULT FALSE,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX addresses_one_default_per_user
ON addresses (user_id)
WHERE is_default = TRUE;

CREATE INDEX addresses_user_id_idx
ON addresses (user_id);