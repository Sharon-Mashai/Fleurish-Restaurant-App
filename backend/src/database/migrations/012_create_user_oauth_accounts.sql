
-- Allow users to register without a FLEURISH password
-- when using an external OAuth provider.
ALTER TABLE users
ALTER COLUMN password_hash DROP NOT NULL;

-- Store external OAuth identities linked to FLEURISH users.
CREATE TABLE user_oauth_accounts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    user_id UUID NOT NULL
        REFERENCES users(id) ON DELETE CASCADE,

    provider VARCHAR(30) NOT NULL
        CHECK (provider IN ('google')),

    provider_user_id VARCHAR(255) NOT NULL,

    provider_email VARCHAR(255),

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT user_oauth_accounts_provider_user_unique
        UNIQUE (provider, provider_user_id)
);

CREATE INDEX user_oauth_accounts_user_id_idx
ON user_oauth_accounts (user_id);
