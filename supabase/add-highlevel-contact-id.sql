-- Add HighLevel contact ID to customers table for syncing
ALTER TABLE customers
ADD COLUMN IF NOT EXISTS highlevel_contact_id TEXT UNIQUE;

-- Create index for faster lookups
CREATE INDEX IF NOT EXISTS idx_customers_highlevel_contact_id ON customers(highlevel_contact_id);

-- Add last synced timestamp
ALTER TABLE customers
ADD COLUMN IF NOT EXISTS last_synced_at TIMESTAMP WITH TIME ZONE;

-- Create index on last_synced_at for finding stale records
CREATE INDEX IF NOT EXISTS idx_customers_last_synced_at ON customers(last_synced_at);
