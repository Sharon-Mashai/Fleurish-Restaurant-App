CREATE TABLE orders (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    user_id UUID NOT NULL
        REFERENCES users(id) ON DELETE RESTRICT,

    address_id UUID
        REFERENCES addresses(id) ON DELETE SET NULL,

    -- Delivery address snapshot
    recipient_name VARCHAR(150) NOT NULL,
    contact_number VARCHAR(30) NOT NULL,
    street_address VARCHAR(255) NOT NULL,
    suburb VARCHAR(100) NOT NULL,
    city VARCHAR(100) NOT NULL,
    province VARCHAR(100) NOT NULL,
    postal_code VARCHAR(20),
    country VARCHAR(100) NOT NULL DEFAULT 'South Africa',

    status VARCHAR(20) NOT NULL DEFAULT 'pending'
        CHECK (
            status IN (
                'pending',
                'confirmed',
                'preparing',
                'ready',
                'completed',
                'cancelled'
            )
        ),

    payment_status VARCHAR(20) NOT NULL DEFAULT 'pending'
        CHECK (
            payment_status IN (
                'pending',
                'paid',
                'failed',
                'refunded'
            )
        ),

    subtotal NUMERIC(10, 2) NOT NULL
        CHECK (subtotal >= 0),

    delivery_fee NUMERIC(10, 2) NOT NULL DEFAULT 0
        CHECK (delivery_fee >= 0),

    discount NUMERIC(10, 2) NOT NULL DEFAULT 0
        CHECK (discount >= 0),

    total NUMERIC(10, 2) NOT NULL
        CHECK (total >= 0),

    special_instructions TEXT,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX orders_user_id_idx
ON orders (user_id);

CREATE INDEX orders_status_idx
ON orders (status);

CREATE INDEX orders_created_at_idx
ON orders (created_at DESC);