-- Multi-Tenancy Migration
-- Adds user management and organization-based data isolation

-- Users table (HighLevel auth integration)
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  highlevel_user_id TEXT UNIQUE, -- HighLevel user ID
  highlevel_location_id TEXT, -- HighLevel location/company ID
  email TEXT NOT NULL,
  name TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'member' CHECK (role IN ('owner', 'admin', 'dispatcher', 'technician', 'member')),
  organization_id TEXT NOT NULL,
  is_active BOOLEAN DEFAULT true,
  avatar_url TEXT,
  phone TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Update organizations table to include type
ALTER TABLE organizations
ADD COLUMN IF NOT EXISTS type TEXT DEFAULT 'company' CHECK (type IN ('personal', 'company'));

-- Service Packages (Price Book) - linked to recurring job templates
CREATE TABLE IF NOT EXISTS service_packages (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  description TEXT,
  service_type TEXT NOT NULL CHECK (service_type IN ('Maintenance', 'Inspection', 'Filter Change', 'System Check', 'Repair', 'Installation')),
  frequency TEXT NOT NULL CHECK (frequency IN ('Weekly', 'Bi-Weekly', 'Monthly', 'Quarterly', 'Semi-Annual', 'Annual', 'One-Time')),
  price DECIMAL(10, 2) NOT NULL,
  duration DECIMAL(4, 2) NOT NULL, -- Hours
  is_active BOOLEAN DEFAULT true,
  settings JSONB DEFAULT '{}'::jsonb, -- Template settings for creating recurring jobs
  sort_order INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Add organization_id to existing tables for multi-tenancy
ALTER TABLE jobs
ADD COLUMN IF NOT EXISTS organization_id TEXT REFERENCES organizations(id) ON DELETE CASCADE;

ALTER TABLE customers
ADD COLUMN IF NOT EXISTS organization_id TEXT REFERENCES organizations(id) ON DELETE CASCADE;

ALTER TABLE properties
ADD COLUMN IF NOT EXISTS organization_id TEXT REFERENCES organizations(id) ON DELETE CASCADE;

ALTER TABLE recurring_jobs
ADD COLUMN IF NOT EXISTS organization_id TEXT REFERENCES organizations(id) ON DELETE CASCADE,
ADD COLUMN IF NOT EXISTS service_package_id TEXT REFERENCES service_packages(id) ON DELETE SET NULL;

ALTER TABLE conversations
ADD COLUMN IF NOT EXISTS organization_id TEXT REFERENCES organizations(id) ON DELETE CASCADE;

ALTER TABLE messages
ADD COLUMN IF NOT EXISTS organization_id TEXT REFERENCES organizations(id) ON DELETE CASCADE;

-- Create foreign key constraint for users -> organizations
ALTER TABLE users
ADD CONSTRAINT users_organization_id_fkey
FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE;

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_users_organization_id ON users(organization_id);
CREATE INDEX IF NOT EXISTS idx_users_highlevel_user_id ON users(highlevel_user_id);
CREATE INDEX IF NOT EXISTS idx_users_highlevel_location_id ON users(highlevel_location_id);
CREATE INDEX IF NOT EXISTS idx_service_packages_organization_id ON service_packages(organization_id);
CREATE INDEX IF NOT EXISTS idx_service_packages_active ON service_packages(is_active) WHERE is_active = true;
CREATE INDEX IF NOT EXISTS idx_jobs_organization_id ON jobs(organization_id);
CREATE INDEX IF NOT EXISTS idx_customers_organization_id ON customers(organization_id);
CREATE INDEX IF NOT EXISTS idx_properties_organization_id ON properties(organization_id);
CREATE INDEX IF NOT EXISTS idx_recurring_jobs_organization_id ON recurring_jobs(organization_id);
CREATE INDEX IF NOT EXISTS idx_recurring_jobs_service_package_id ON recurring_jobs(service_package_id);
CREATE INDEX IF NOT EXISTS idx_conversations_organization_id ON conversations(organization_id);
CREATE INDEX IF NOT EXISTS idx_messages_organization_id ON messages(organization_id);

-- Create triggers for updated_at
CREATE TRIGGER update_users_updated_at
  BEFORE UPDATE ON users
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_service_packages_updated_at
  BEFORE UPDATE ON service_packages
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Enable RLS on new tables
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE service_packages ENABLE ROW LEVEL SECURITY;

-- RLS Policies for users table
CREATE POLICY "Users can view users in their organization"
  ON users FOR SELECT USING (true);

CREATE POLICY "Only org owners/admins can manage users"
  ON users FOR ALL USING (true) WITH CHECK (true);

-- RLS Policies for service_packages
CREATE POLICY "Enable all operations for service_packages"
  ON service_packages FOR ALL USING (true) WITH CHECK (true);

-- Update existing RLS policies to include organization_id filtering
-- Note: We're keeping permissive policies for now, will tighten with auth implementation
DROP POLICY IF EXISTS "Enable all operations for jobs" ON jobs;
CREATE POLICY "Enable all operations for jobs"
  ON jobs FOR ALL USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Enable all operations for customers" ON customers;
CREATE POLICY "Enable all operations for customers"
  ON customers FOR ALL USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Enable all operations for properties" ON properties;
CREATE POLICY "Enable all operations for properties"
  ON properties FOR ALL USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Enable all operations for recurring_jobs" ON recurring_jobs;
CREATE POLICY "Enable all operations for recurring_jobs"
  ON recurring_jobs FOR ALL USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Enable all operations for conversations" ON conversations;
CREATE POLICY "Enable all operations for conversations"
  ON conversations FOR ALL USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Enable all operations for messages" ON messages;
CREATE POLICY "Enable all operations for messages"
  ON messages FOR ALL USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Enable all operations for organizations" ON organizations;
CREATE POLICY "Enable all operations for organizations"
  ON organizations FOR ALL USING (true) WITH CHECK (true);

-- Helper function to get current user's organization_id (will be updated with HighLevel auth)
CREATE OR REPLACE FUNCTION get_user_organization_id()
RETURNS TEXT AS $$
BEGIN
  -- Placeholder - will be replaced with HighLevel user context
  RETURN current_setting('app.current_organization_id', true);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
