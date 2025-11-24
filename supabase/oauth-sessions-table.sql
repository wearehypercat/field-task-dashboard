-- Table to store HighLevel OAuth sessions
CREATE TABLE IF NOT EXISTS ghl_oauth_sessions (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  application_id TEXT NOT NULL,
  resource_id TEXT NOT NULL,
  access_token TEXT NOT NULL,
  refresh_token TEXT,
  token_type TEXT NOT NULL,
  scope TEXT,
  user_type TEXT,
  location_id TEXT,
  company_id TEXT,
  user_id TEXT,
  expires_in INTEGER,
  expire_at BIGINT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(application_id, resource_id)
);

-- Create index for faster lookups
CREATE INDEX IF NOT EXISTS idx_ghl_sessions_resource_id ON ghl_oauth_sessions(resource_id);
CREATE INDEX IF NOT EXISTS idx_ghl_sessions_location_id ON ghl_oauth_sessions(location_id);

-- Create trigger for updated_at
CREATE TRIGGER update_ghl_oauth_sessions_updated_at
  BEFORE UPDATE ON ghl_oauth_sessions
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Enable RLS
ALTER TABLE ghl_oauth_sessions ENABLE ROW LEVEL SECURITY;

-- Create policy
CREATE POLICY "Enable all operations for ghl_oauth_sessions"
  ON ghl_oauth_sessions FOR ALL USING (true) WITH CHECK (true);
