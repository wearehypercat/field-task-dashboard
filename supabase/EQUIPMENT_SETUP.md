# Equipment Filtering Database Setup

## Current Status ✅

### Database Schema (Already Configured)
The properties table has all necessary fields:
- `equipment` - JSONB array storing all equipment items
- `has_generator` - Boolean flag for quick filtering
- `primary_equipment_type` - Text field ('Generator', 'HVAC', 'Mixed')

### Application Features (Implemented)
✅ Generator Quick Setup with customer selection
✅ Equipment stored as JSONB in database
✅ Air-cooled vs Liquid-cooled filtering in UI
✅ Property edit functionality
✅ Equipment display in property details

## Performance Optimization (Recommended)

### Apply the Migration
To optimize equipment filtering queries, run this SQL in your Supabase SQL Editor:

```bash
# Option 1: Via Supabase Dashboard
1. Go to https://supabase.com/dashboard
2. Select your project
3. Navigate to SQL Editor
4. Copy contents from supabase/equipment-indexes.sql
5. Execute the SQL

# Option 2: Via Supabase CLI (if installed)
supabase db push
```

The migration adds:
1. **Indexes** for faster filtering on has_generator and equipment fields
2. **GIN indexes** for efficient JSONB queries
3. **Automatic trigger** to keep has_generator in sync with equipment array

## How Equipment Filtering Works

### Database Level
```sql
-- Properties table stores equipment as JSONB array:
equipment: [
  {
    "id": "EQ123",
    "type": "Generator",
    "brand": "Generac",
    "model": "Guardian 7043",
    "size": "22kW",
    "fuelType": "Natural Gas"
  }
]
```

### Application Level
- **Air-cooled generators**: Size < 60kW (residential, small commercial)
- **Liquid-cooled generators**: Size ≥ 60kW (large commercial, industrial)

The filter in the UI queries the equipment array and checks the size field.

## Verification Steps

1. **Test Generator Quick Setup**
   - Create a property with a generator template
   - Verify equipment array is saved to database
   - Check has_generator flag is set to true

2. **Test Filtering**
   - Filter by "Air-Cooled Generators" (< 60kW)
   - Filter by "Liquid-Cooled Generators" (≥ 60kW)
   - Verify correct properties appear

3. **Check Database**
   ```sql
   -- View properties with equipment
   SELECT name, has_generator, equipment
   FROM properties
   WHERE has_generator = true;

   -- Count by generator size
   SELECT
     CASE
       WHEN (eq->>'size')::int < 60 THEN 'Air-Cooled'
       ELSE 'Liquid-Cooled'
     END as generator_type,
     COUNT(*) as count
   FROM properties,
     jsonb_array_elements(equipment) as eq
   WHERE eq->>'type' = 'Generator'
   GROUP BY generator_type;
   ```

## Files Updated

- ✅ `/components/properties/generator-quick-setup.tsx` - Customer selection & pre-filled generator data
- ✅ `/components/customers/add-customer-dialog.tsx` - Generator info pre-population
- ✅ `/app/dashboard/properties/page.tsx` - Equipment filtering & edit functionality
- ✅ `/app/api/properties/route.ts` - Database integration
- 📄 `/supabase/equipment-indexes.sql` - Performance optimization migration

## Next Steps

1. Apply the equipment-indexes.sql migration (optional but recommended)
2. Test the full workflow: Create customer → Add property → Filter by equipment type
3. Monitor query performance in production

All functionality is ready to use! The migration is optional but will significantly improve performance when you have many properties.
