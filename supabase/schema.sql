-- Create tables for field task management

-- Organizations table
CREATE TABLE IF NOT EXISTS organizations (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  industry TEXT NOT NULL,
  website TEXT,
  phone TEXT NOT NULL,
  email TEXT NOT NULL,
  billing_address TEXT NOT NULL,
  billing_city TEXT NOT NULL,
  billing_state TEXT NOT NULL,
  billing_zip_code TEXT NOT NULL,
  tax_id TEXT,
  account_number TEXT,
  primary_contact_name TEXT NOT NULL,
  primary_contact_email TEXT NOT NULL,
  primary_contact_phone TEXT NOT NULL,
  secondary_contact_name TEXT,
  secondary_contact_email TEXT,
  secondary_contact_phone TEXT,
  status TEXT NOT NULL DEFAULT 'Active' CHECK (status IN ('Active', 'Inactive', 'Pending')),
  credit_limit DECIMAL(10,2),
  payment_terms TEXT NOT NULL DEFAULT 'Net 30' CHECK (payment_terms IN ('Net 15', 'Net 30', 'Net 45', 'Net 60', 'Due on Receipt')),
  preferred_payment_method TEXT NOT NULL CHECK (preferred_payment_method IN ('Check', 'ACH', 'Credit Card', 'Wire Transfer')),
  total_properties INTEGER DEFAULT 0,
  total_employees INTEGER DEFAULT 0,
  active_contracts INTEGER DEFAULT 0,
  total_revenue DECIMAL(10,2) DEFAULT 0,
  outstanding_balance DECIMAL(10,2) DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  notes TEXT,
  tags TEXT[],
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Customers table
CREATE TABLE IF NOT EXISTS customers (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT NOT NULL,
  address TEXT NOT NULL,
  city TEXT NOT NULL,
  state TEXT NOT NULL,
  zip_code TEXT NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('Residential', 'Commercial')),
  status TEXT NOT NULL DEFAULT 'Active' CHECK (status IN ('Active', 'Inactive')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  last_service_date TIMESTAMP WITH TIME ZONE,
  total_jobs INTEGER DEFAULT 0,
  total_revenue DECIMAL(10,2) DEFAULT 0,
  notes TEXT,
  preferred_tech TEXT,
  service_agreement BOOLEAN DEFAULT false,
  generator_info JSONB,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Properties table
CREATE TABLE IF NOT EXISTS properties (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  address TEXT NOT NULL,
  city TEXT NOT NULL,
  state TEXT NOT NULL,
  zip_code TEXT NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('Residential', 'Commercial', 'Industrial', 'Retail', 'Office')),
  size INTEGER, -- square feet
  floors INTEGER,
  units INTEGER,
  year_built INTEGER,
  customer_id TEXT REFERENCES customers(id) ON DELETE CASCADE,
  customer_name TEXT,
  organization_id TEXT REFERENCES organizations(id) ON DELETE CASCADE,
  organization_name TEXT,
  primary_contact_name TEXT,
  primary_contact_phone TEXT,
  site_contact_name TEXT,
  site_contact_phone TEXT,
  access_instructions TEXT,
  gate_code TEXT,
  parking_instructions TEXT,
  equipment JSONB DEFAULT '[]'::jsonb,
  active_jobs INTEGER DEFAULT 0,
  completed_jobs INTEGER DEFAULT 0,
  last_service_date TIMESTAMP WITH TIME ZONE,
  next_scheduled_service TIMESTAMP WITH TIME ZONE,
  service_history INTEGER DEFAULT 0,
  total_revenue DECIMAL(10,2) DEFAULT 0,
  notes TEXT,
  images TEXT[],
  status TEXT NOT NULL DEFAULT 'Active' CHECK (status IN ('Active', 'Inactive', 'Under Contract', 'Pending')),
  tags TEXT[],
  has_generator BOOLEAN DEFAULT false,
  primary_equipment_type TEXT CHECK (primary_equipment_type IN ('Generator', 'HVAC', 'Mixed')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Jobs table
CREATE TABLE IF NOT EXISTS jobs (
  id TEXT PRIMARY KEY,
  job_type TEXT NOT NULL,
  service_type TEXT,
  status TEXT NOT NULL DEFAULT 'Scheduled' CHECK (status IN ('Scheduled', 'In-Progress', 'Completed', 'Cancelled', 'On-Hold', 'Accepted')),
  customer_name TEXT NOT NULL,
  customer_phone TEXT,
  address TEXT NOT NULL,
  scheduled_date TIMESTAMP WITH TIME ZONE NOT NULL,
  assigned_team TEXT,
  assigned_tech TEXT,
  estimated_duration DECIMAL(4,2), -- in hours
  estimated_hours DECIMAL(4,2), -- in hours (alternative field)
  priority TEXT,
  is_whole_day BOOLEAN DEFAULT false,
  coordinates JSONB,
  customer_notified BOOLEAN DEFAULT false,
  tech_en_route BOOLEAN DEFAULT false,
  notes TEXT,
  background TEXT,
  recurring_job_id TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Recurring jobs table
CREATE TABLE IF NOT EXISTS recurring_jobs (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  background TEXT,
  customer_id TEXT NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
  customer_name TEXT NOT NULL,
  property_id TEXT REFERENCES properties(id) ON DELETE SET NULL,
  property_address TEXT NOT NULL,
  service_type TEXT NOT NULL CHECK (service_type IN ('Maintenance', 'Inspection', 'Filter Change', 'System Check')),
  frequency TEXT NOT NULL CHECK (frequency IN ('Weekly', 'Bi-Weekly', 'Monthly', 'Quarterly', 'Semi-Annual', 'Annual')),
  day_of_week INTEGER CHECK (day_of_week BETWEEN 0 AND 6),
  day_of_month INTEGER CHECK (day_of_month BETWEEN 1 AND 31),
  month_of_year INTEGER CHECK (month_of_year BETWEEN 1 AND 12),
  start_date TIMESTAMP WITH TIME ZONE NOT NULL,
  end_date TIMESTAMP WITH TIME ZONE,
  next_service_date TIMESTAMP WITH TIME ZONE NOT NULL,
  last_service_date TIMESTAMP WITH TIME ZONE,
  duration DECIMAL(4,2) NOT NULL, -- in hours
  assigned_team TEXT,
  assigned_tech TEXT,
  price DECIMAL(10,2) NOT NULL,
  notes TEXT,
  status TEXT NOT NULL DEFAULT 'Active' CHECK (status IN ('Active', 'Paused', 'Cancelled', 'Expired')),
  auto_schedule BOOLEAN DEFAULT false,
  requires_approval BOOLEAN DEFAULT false,
  contract_number TEXT,
  services_completed INTEGER DEFAULT 0,
  services_remaining INTEGER,
  approval_status TEXT CHECK (approval_status IN ('pending', 'approved', 'rejected')),
  approval_email_sent BOOLEAN DEFAULT false,
  approval_email_sent_date TIMESTAMP WITH TIME ZONE,
  approval_token TEXT,
  customer_email TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create indexes for better query performance
CREATE INDEX IF NOT EXISTS idx_properties_customer_id ON properties(customer_id);
CREATE INDEX IF NOT EXISTS idx_properties_organization_id ON properties(organization_id);
CREATE INDEX IF NOT EXISTS idx_jobs_scheduled_date ON jobs(scheduled_date);
CREATE INDEX IF NOT EXISTS idx_jobs_status ON jobs(status);
CREATE INDEX IF NOT EXISTS idx_recurring_jobs_customer_id ON recurring_jobs(customer_id);
CREATE INDEX IF NOT EXISTS idx_recurring_jobs_next_service_date ON recurring_jobs(next_service_date);
CREATE INDEX IF NOT EXISTS idx_recurring_jobs_status ON recurring_jobs(status);

-- Create updated_at trigger function
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ language 'plpgsql';

-- Create triggers for updated_at
CREATE TRIGGER update_organizations_updated_at BEFORE UPDATE ON organizations
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_customers_updated_at BEFORE UPDATE ON customers
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_properties_updated_at BEFORE UPDATE ON properties
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_jobs_updated_at BEFORE UPDATE ON jobs
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_recurring_jobs_updated_at BEFORE UPDATE ON recurring_jobs
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Enable Row Level Security (optional but recommended)
ALTER TABLE organizations ENABLE ROW LEVEL SECURITY;
ALTER TABLE customers ENABLE ROW LEVEL SECURITY;
ALTER TABLE properties ENABLE ROW LEVEL SECURITY;
ALTER TABLE jobs ENABLE ROW LEVEL SECURITY;
ALTER TABLE recurring_jobs ENABLE ROW LEVEL SECURITY;

-- Create policies to allow all operations (adjust based on your auth needs)
CREATE POLICY "Enable all operations for organizations" ON organizations FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Enable all operations for customers" ON customers FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Enable all operations for properties" ON properties FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Enable all operations for jobs" ON jobs FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Enable all operations for recurring_jobs" ON recurring_jobs FOR ALL USING (true) WITH CHECK (true);
