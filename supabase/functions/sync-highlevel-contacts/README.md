# Sync HighLevel Contacts Edge Function

This Supabase Edge Function syncs contacts from HighLevel CRM to your local database.

## Features

- Fetches contacts from HighLevel API
- Creates new customers or updates existing ones
- Preserves local data (total_jobs, total_revenue, last_service_date)
- Can be triggered manually or via cron schedule

## Deployment

Deploy this function to Supabase:

```bash
supabase functions deploy sync-highlevel-contacts
```

## Environment Variables

Set these secrets in your Supabase project:

```bash
supabase secrets set SUPABASE_URL=your_supabase_url
supabase secrets set SUPABASE_SERVICE_ROLE_KEY=your_service_role_key
```

These are automatically available to your edge functions.

## Manual Invocation

Call the function manually via HTTP:

```bash
curl -X POST 'https://your-project.supabase.co/functions/v1/sync-highlevel-contacts' \
  -H 'Authorization: Bearer YOUR_ANON_KEY' \
  -H 'Content-Type: application/json' \
  -d '{
    "accessToken": "highlevel_access_token",
    "locationId": "highlevel_location_id",
    "organizationId": "org_id_from_database"
  }'
```

## Scheduled Sync (Cron)

To run this function automatically on a schedule, use Supabase's pg_cron extension:

### 1. Enable pg_cron Extension

In your Supabase SQL Editor:

```sql
-- Enable the pg_cron extension
CREATE EXTENSION IF NOT EXISTS pg_cron;
```

### 2. Create a Cron Job

For each organization that needs syncing, create a cron job:

```sql
-- Sync every 5 minutes
SELECT cron.schedule(
  'sync-highlevel-contacts-org-1',
  '*/5 * * * *', -- Every 5 minutes
  $$
  SELECT
    net.http_post(
      url := 'https://your-project.supabase.co/functions/v1/sync-highlevel-contacts',
      headers := jsonb_build_object(
        'Content-Type', 'application/json',
        'Authorization', 'Bearer ' || current_setting('app.settings.anon_key')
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

**Important Notes:**
- Store access tokens securely (consider using Supabase Vault)
- One cron job per organization
- Adjust schedule as needed (e.g., `0 * * * *` for hourly)

### 3. View/Manage Cron Jobs

```sql
-- List all cron jobs
SELECT * FROM cron.job;

-- Unschedule a job
SELECT cron.unschedule('sync-highlevel-contacts-org-1');
```

## Alternative: Database Trigger

Instead of cron, you can store HighLevel credentials in a table and trigger syncs:

```sql
-- Create sync config table
CREATE TABLE highlevel_sync_config (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  organization_id TEXT NOT NULL REFERENCES organizations(id),
  access_token TEXT NOT NULL, -- Encrypted in production
  location_id TEXT NOT NULL,
  sync_frequency_minutes INTEGER DEFAULT 5,
  last_synced_at TIMESTAMP WITH TIME ZONE,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Then schedule a single cron job that reads this table
SELECT cron.schedule(
  'sync-all-orgs',
  '*/5 * * * *',
  $$
  SELECT sync_all_organizations(); -- Custom function to iterate and sync
  $$
);
```

## Webhook-based Sync (Recommended)

For real-time syncing, set up a HighLevel webhook:

1. Go to HighLevel Settings → Integrations → Webhooks
2. Create a webhook for "Contact Updated" and "Contact Created"
3. Point it to: `https://your-project.supabase.co/functions/v1/sync-highlevel-contacts`
4. Include organization mapping in webhook payload

This eliminates the need for polling and provides instant updates.
