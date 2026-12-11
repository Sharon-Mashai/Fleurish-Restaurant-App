
CREATE TABLE payments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    order_id UUID NOT NULL
        REFERENCES orders(id) ON DELETE RESTRICT,

    provider VARCHAR(20) NOT NULL
        CHECK (provider IN ('stripe', 'paypal')),

    provider_payment_id VARCHAR(255) NOT NULL,

    amount NUMERIC(10, 2) NOT NULL
        CHECK (amount > 0),

    currency VARCHAR(3) NOT NULL DEFAULT 'ZAR',

    status VARCHAR(20) NOT NULL DEFAULT 'pending'
        CHECK (
            status IN (
                'pending',
                'processing',
                'succeeded',
                'failed',
                'cancelled',
                'refunded'
            )
        ),

    payment_method VARCHAR(30),

    card_brand VARCHAR(30),
    card_last_four VARCHAR(4),

    provider_metadata JSONB NOT NULL DEFAULT '{}'::jsonb
        CHECK (jsonb_typeof(provider_metadata) = 'object'),

    paid_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX payments_provider_payment_unique
ON payments (provider, provider_payment_id);

CREATE INDEX payments_order_id_idx
ON payments (order_id);

CREATE INDEX payments_status_idx
ON payments (status);
