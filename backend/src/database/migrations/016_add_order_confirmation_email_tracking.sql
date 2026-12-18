ALTER TABLE orders
ADD COLUMN confirmation_email_status VARCHAR(20) NOT NULL DEFAULT 'pending'
    CHECK (confirmation_email_status IN ('pending', 'sending', 'sent', 'failed')),
ADD COLUMN confirmation_email_attempts INTEGER NOT NULL DEFAULT 0,
ADD COLUMN confirmation_email_sent_at TIMESTAMPTZ,
ADD COLUMN confirmation_email_error TEXT;