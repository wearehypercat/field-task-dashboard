-- Add indexes for efficient equipment filtering
-- This migration optimizes queries on equipment data

-- Index on has_generator for fast filtering of properties with generators
CREATE INDEX IF NOT EXISTS idx_properties_has_generator
ON properties(has_generator)
WHERE has_generator = true;

-- Index on primary_equipment_type for filtering by equipment category
CREATE INDEX IF NOT EXISTS idx_properties_primary_equipment_type
ON properties(primary_equipment_type);

-- GIN index on equipment JSONB for efficient queries on equipment array
CREATE INDEX IF NOT EXISTS idx_properties_equipment_gin
ON properties USING GIN (equipment);

-- Partial index for generator type filtering (for air-cooled vs liquid-cooled)
-- This uses JSONB path operators to query equipment size
CREATE INDEX IF NOT EXISTS idx_properties_equipment_type
ON properties USING GIN ((equipment::jsonb));

-- Comment explaining the equipment structure
COMMENT ON COLUMN properties.equipment IS
'JSONB array of equipment items. Each item should have: id, type, brand, model, size, fuelType, etc.
Use has_generator boolean for fast filtering, and query equipment array for detailed filtering.';

-- Update trigger to keep has_generator in sync with equipment array
CREATE OR REPLACE FUNCTION update_has_generator()
RETURNS TRIGGER AS $$
BEGIN
  NEW.has_generator := (
    SELECT COUNT(*) > 0
    FROM jsonb_array_elements(NEW.equipment) AS eq
    WHERE eq->>'type' = 'Generator'
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trigger_update_has_generator ON properties;
CREATE TRIGGER trigger_update_has_generator
  BEFORE INSERT OR UPDATE OF equipment ON properties
  FOR EACH ROW
  EXECUTE FUNCTION update_has_generator();
