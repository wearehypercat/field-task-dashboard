-- Settings Tables Migration
-- Adds service_types and priorities tables for multi-tenant settings management

-- Service Types table
CREATE TABLE IF NOT EXISTS service_types (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  description TEXT,
  is_active BOOLEAN DEFAULT true,
  sort_order INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Priorities table
CREATE TABLE IF NOT EXISTS priorities (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  level INTEGER NOT NULL,
  color TEXT NOT NULL DEFAULT '#3b82f6',
  description TEXT,
  sort_order INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_service_types_organization_id ON service_types(organization_id);
CREATE INDEX IF NOT EXISTS idx_service_types_active ON service_types(is_active) WHERE is_active = true;
CREATE INDEX IF NOT EXISTS idx_priorities_organization_id ON priorities(organization_id);
CREATE INDEX IF NOT EXISTS idx_priorities_level ON priorities(level);

-- Create triggers for updated_at
CREATE TRIGGER update_service_types_updated_at
  BEFORE UPDATE ON service_types
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_priorities_updated_at
  BEFORE UPDATE ON priorities
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Enable RLS on new tables
ALTER TABLE service_types ENABLE ROW LEVEL SECURITY;
ALTER TABLE priorities ENABLE ROW LEVEL SECURITY;

-- RLS Policies
CREATE POLICY "Enable all operations for service_types"
  ON service_types FOR ALL USING (true) WITH CHECK (true);

CREATE POLICY "Enable all operations for priorities"
  ON priorities FOR ALL USING (true) WITH CHECK (true);
