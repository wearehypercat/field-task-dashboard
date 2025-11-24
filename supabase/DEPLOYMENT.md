# Supabase Deployment Guide

## Prerequisites

1. Install Supabase CLI:
```bash
npm install -g supabase
```

2. Login to Supabase:
```bash
supabase login
```

3. Link to your Supabase project:
```bash
supabase link --project-ref your-project-ref
```

## Deploying Edge Functions

### 1. Deploy the HighLevel Sync Function

```bash
supabase functions deploy sync-highlevel-contacts
```

### 2. Set Environment Variables

The function uses these environment variables (automatically available):
- `SUPABASE_URL` - Your Supabase project URL
- `SUPABASE_SERVICE_ROLE_KEY` - Service role key for database access

These are automatically set by Supabase. No manual configuration needed.

### 3. Test the Function

Test locally:
```bash
supabase functions serve sync-highlevel-contacts
```

Then call it:
```bash
curl -X POST 'http://localhost:54321/functions/v1/sync-highlevel-contacts' \
  -H 'Authorization: Bearer YOUR_ANON_KEY' \
  -H 'Content-Type: application/json' \
  -d '{
    "accessToken": "test_token",
    "locationId": "test_location",
    "organizationId": "test_org"
  }'
```

Test in production:
```bash
curl -X POST 'https://your-project.supabase.co/functions/v1/sync-highlevel-contacts' \
  -H 'Authorization: Bearer YOUR_ANON_KEY' \
  -H 'Content-Type: application/json' \
  -d '{
    "accessToken": "highlevel_access_token",
    "locationId": "highlevel_location_id",
    "organizationId": "org_id_from_db"
  }'
```

## Setting Up Scheduled Sync (Cron)

### Option 1: pg_cron (Recommended for Multiple Orgs)

1. Enable the pg_cron extension in your Supabase SQL Editor:
```sql
CREATE EXTENSION IF NOT EXISTS pg_cron;
```

2. Create a table to store sync configurations:
```sql
CREATE TABLE IF NOT EXISTS highlevel_sync_config (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  access_token TEXT NOT NULL, -- Store encrypted in production
  location_id TEXT NOT NULL,
  sync_frequency_minutes INTEGER DEFAULT 5,
  last_synced_at TIMESTAMP WITH TIME ZONE,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Add RLS policies
ALTER TABLE highlevel_sync_config ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Organizations can manage their own sync config"
  ON highlevel_sync_config
  FOR ALL
  USING (organization_id = current_setting('app.current_organization_id', true)::text);
```

3. Create a function to sync all active organizations:
```sql
CREATE OR REPLACE FUNCTION sync_all_organizations()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  config_record RECORD;
  response_data jsonb;
BEGIN
  FOR config_record IN
    SELECT * FROM highlevel_sync_config
    WHERE is_active = true
  LOOP
    BEGIN
      -- Call the edge function for each organization
      SELECT content::jsonb INTO response_data
      FROM http((
        'POST',
        current_setting('app.supabase_url') || '/functions/v1/sync-highlevel-contacts',
        ARRAY[
          http_header('Authorization', 'Bearer ' || current_setting('app.supabase_anon_key')),
          http_header('Content-Type', 'application/json')
        ],
        'application/json',
        jsonb_build_object(
          'accessToken', config_record.access_token,
          'locationId', config_record.location_id,
          'organizationId', config_record.organization_id
        )::text
      ));

      -- Update last synced time
      UPDATE highlevel_sync_config
      SET last_synced_at = NOW(),
          updated_at = NOW()
      WHERE id = config_record.id;

      RAISE NOTICE 'Synced organization: %', config_record.organization_id;
    EXCEPTION WHEN OTHERS THEN
      RAISE WARNING 'Failed to sync organization %: %', config_record.organization_id, SQLERRM;
    END;
  END LOOP;
END;
$$;
```

4. Set configuration variables:
```sql
-- Set these in Supabase Dashboard → Settings → API
ALTER DATABASE postgres SET app.supabase_url = 'https://your-project.supabase.co';
ALTER DATABASE postgres SET app.supabase_anon_key = 'your-anon-key';
```

5. Schedule the cron job (every 5 minutes):
```sql
SELECT cron.schedule(
  'sync-all-highlevel-contacts',
  '*/5 * * * *', -- Every 5 minutes
  'SELECT sync_all_organizations();'
);
```

6. View cron jobs:
```sql
-- List all cron jobs
SELECT * FROM cron.job;

-- View job run history
SELECT * FROM cron.job_run_details ORDER BY start_time DESC LIMIT 10;

-- Unschedule if needed
SELECT cron.unschedule('sync-all-highlevel-contacts');
```

### Option 2: Single Organization (Simple)

If you only have one organization, you can directly call the edge function:

```sql
SELECT cron.schedule(
  'sync-highlevel-contacts',
  '*/5 * * * *',
  $$
  SELECT
    net.http_post(
      url := 'https://your-project.supabase.co/functions/v1/sync-highlevel-contacts',
      headers := jsonb_build_object(
        'Content-Type', 'application/json',
        'Authorization', 'Bearer YOUR_ANON_KEY'
      ),
      body := jsonb_build_object(
        'accessToken', 'YOUR_HIGHLEVEL_ACCESS_TOKEN',
        'locationId', 'YOUR_LOCATION_ID',
        'organizationId', 'YOUR_ORG_ID'
      )
    );
  $$
);
```

## Setting Up HighLevel Webhooks (Real-time Sync)

For real-time updates instead of polling:

1. In HighLevel, go to Settings → Integrations → Webhooks
2. Create a new webhook with:
   - **URL**: `https://your-project.supabase.co/functions/v1/sync-highlevel-contacts`
   - **Events**:
     - Contact Created
     - Contact Updated
     - Contact Deleted
   - **Headers**:
     - `Authorization`: `Bearer YOUR_ANON_KEY`

3. Update the edge function to handle individual contact updates (webhook payload)

## Environment Variables for Next.js App

Add these to your `.env.local`:

```bash
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
```

## Security Considerations

### Production Recommendations:

1. **Encrypt Access Tokens**: Use Supabase Vault to encrypt HighLevel access tokens
```sql
-- Enable vault extension
CREATE EXTENSION IF NOT EXISTS vault;

-- Store encrypted token
SELECT vault.create_secret('highlevel_access_token_org_1', 'actual_token_value');

-- Retrieve in function
SELECT decrypted_secret FROM vault.decrypted_secrets WHERE name = 'highlevel_access_token_org_1';
```

2. **Rate Limiting**: Implement rate limiting on the edge function
3. **Token Refresh**: Implement OAuth token refresh logic
4. **Audit Logging**: Log all sync operations
5. **Error Notifications**: Set up alerts for sync failures

## Monitoring

Check sync status:
```sql
-- View last sync times
SELECT
  organization_id,
  last_synced_at,
  is_active
FROM highlevel_sync_config
ORDER BY last_synced_at DESC;

-- View customers synced recently
SELECT
  COUNT(*) as total_customers,
  COUNT(*) FILTER (WHERE last_synced_at > NOW() - INTERVAL '1 hour') as synced_last_hour
FROM customers;
```

## Troubleshooting

1. **Function not deploying**:
   - Check you're linked to the correct project: `supabase link --project-ref your-ref`
   - Verify CLI is up to date: `supabase --version`

2. **Cron not running**:
   - Check cron jobs: `SELECT * FROM cron.job;`
   - Check run history: `SELECT * FROM cron.job_run_details ORDER BY start_time DESC;`
   - Verify pg_cron extension is enabled

3. **Function errors**:
   - Check logs in Supabase Dashboard → Edge Functions → Logs
   - Test locally with `supabase functions serve`

4. **Authentication errors**:
   - Verify SUPABASE_URL and SUPABASE_ANON_KEY are set correctly
   - Check RLS policies on customers table
