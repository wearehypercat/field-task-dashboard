# ✅ HighLevel Sync Setup Complete!

The Supabase Edge Function for syncing HighLevel contacts has been **successfully deployed and configured**.

## What Was Set Up:

### 1. ✅ Edge Function Deployed
- **Function Name**: `sync-highlevel-contacts`
- **URL**: `https://zufalhwpgsverwefcbyr.supabase.co/functions/v1/sync-highlevel-contacts`
- **Status**: ACTIVE (Version 1)

### 2. ✅ Database Extensions Enabled
- `pg_cron` - For scheduled jobs
- `http` - For making HTTP requests from SQL

### 3. ✅ Sync Config Table Created
- **Table**: `highlevel_sync_config`
- **Purpose**: Stores HighLevel OAuth credentials per organization
- **RLS**: Enabled (organizations can only see their own config)

### 4. ✅ Automated Sync Function Created
- **Function**: `sync_all_highlevel_organizations()`
- **Purpose**: Calls edge function for all active organizations
- **Returns**: Sync results per organization

### 5. ✅ Cron Job Scheduled
- **Name**: `sync-highlevel-contacts-all-orgs`
- **Schedule**: Every 5 minutes (`*/5 * * * *`)
- **Status**: ACTIVE (Job ID: 1)
- **Action**: Syncs all organizations automatically

## How to Use:

### Add an Organization to Auto-Sync

For each organization that needs automatic syncing, add their credentials:

```sql
INSERT INTO highlevel_sync_config (
  organization_id,
  access_token,
  location_id,
  sync_frequency_minutes,
  is_active
) VALUES (
  'your-org-id-from-organizations-table',
  'highlevel-oauth-access-token',
  'highlevel-location-id',
  5, -- sync every 5 minutes
  true
);
```

**Example:**
```sql
-- Get your organization ID first
SELECT id, name FROM organizations;

-- Then add sync config
INSERT INTO highlevel_sync_config (
  organization_id,
  access_token,
  location_id
) VALUES (
  'abc123', -- Replace with actual org ID
  'hl_live_abc123xyz', -- Replace with real token
  'loc_abc123' -- Replace with real location ID
);
```

### View Active Sync Configurations

```sql
SELECT
  hsc.organization_id,
  o.name as organization_name,
  hsc.location_id,
  hsc.last_synced_at,
  hsc.is_active,
  hsc.sync_frequency_minutes
FROM highlevel_sync_config hsc
JOIN organizations o ON o.id = hsc.organization_id
WHERE hsc.is_active = true;
```

### Manually Trigger Sync for All Organizations

```sql
SELECT * FROM sync_all_highlevel_organizations();
```

This will return results like:
```
organization_id | synced | success | error_message
----------------|--------|---------|---------------
abc123          | 15     | true    | null
def456          | 0      | false   | Connection timeout
```

### View Cron Job Status

```sql
-- See all scheduled jobs
SELECT jobid, schedule, command, active
FROM cron.job;

-- See recent job runs
SELECT
  jobid,
  runid,
  job_pid,
  database,
  username,
  command,
  status,
  return_message,
  start_time,
  end_time
FROM cron.job_run_details
ORDER BY start_time DESC
LIMIT 10;
```

### Temporarily Disable Sync for an Organization

```sql
UPDATE highlevel_sync_config
SET is_active = false
WHERE organization_id = 'your-org-id';
```

### Re-enable Sync

```sql
UPDATE highlevel_sync_config
SET is_active = true
WHERE organization_id = 'your-org-id';
```

### Unschedule the Cron Job (if needed)

```sql
SELECT cron.unschedule('sync-highlevel-contacts-all-orgs');
```

### Re-schedule the Cron Job

```sql
SELECT cron.schedule(
  'sync-highlevel-contacts-all-orgs',
  '*/5 * * * *',
  'SELECT sync_all_highlevel_organizations();'
);
```

## Verify Setup:

### 1. Check Edge Function is Deployed
```bash
# List all edge functions
curl https://zufalhwpgsverwefcbyr.supabase.co/functions/v1/ \
  -H "Authorization: Bearer YOUR_ANON_KEY"
```

### 2. Test Edge Function Manually
```bash
curl -X POST https://zufalhwpgsverwefcbyr.supabase.co/functions/v1/sync-highlevel-contacts \
  -H "Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Inp1ZmFsaHdwZ3N2ZXJ3ZWZjYnlyIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTk2MTc4NTYsImV4cCI6MjA3NTE5Mzg1Nn0.xLSoDMB-5qGrBVGhXXsvDnFVnFcIXC8g6PI3Y24PaD0" \
  -H "Content-Type: application/json" \
  -d '{
    "accessToken": "your-highlevel-token",
    "locationId": "your-location-id",
    "organizationId": "your-org-id"
  }'
```

### 3. Watch Cron Job Logs
```sql
-- Check if cron is running
SELECT * FROM cron.job_run_details
WHERE jobid = 1
ORDER BY start_time DESC
LIMIT 5;
```

### 4. Check Customer Sync Results
```sql
-- See recently synced customers
SELECT
  name,
  email,
  highlevel_contact_id,
  last_synced_at,
  organization_id
FROM customers
WHERE last_synced_at > NOW() - INTERVAL '10 minutes'
ORDER BY last_synced_at DESC;
```

## Environment Variables (Already Set):

Your `.env.local` file already has:
```bash
NEXT_PUBLIC_SUPABASE_URL=https://zufalhwpgsverwefcbyr.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

## Security Notes:

### 🔒 Production Recommendations:

1. **Encrypt Access Tokens**: Use Supabase Vault
```sql
-- Store encrypted token
SELECT vault.create_secret('hl_token_org_123', 'actual_token');

-- Retrieve in function
SELECT decrypted_secret FROM vault.decrypted_secrets
WHERE name = 'hl_token_org_123';
```

2. **Implement Token Refresh**: HighLevel tokens expire
   - Store refresh token in vault
   - Add refresh logic to edge function
   - Update tokens automatically

3. **Add Error Notifications**: Get alerted on sync failures
   - Use Supabase Webhooks
   - Send email/Slack notification on error

4. **Rate Limiting**: Prevent API abuse
   - Implement in edge function
   - Track requests per organization

## Alternative: HighLevel Webhooks (Real-time)

For instant updates instead of polling every 5 minutes:

1. In HighLevel: Settings → Integrations → Webhooks
2. Create webhook for: Contact Created, Contact Updated
3. URL: `https://zufalhwpgsverwefcbyr.supabase.co/functions/v1/sync-highlevel-contacts`
4. Add header: `Authorization: Bearer YOUR_ANON_KEY`

## Troubleshooting:

### Cron not running?
```sql
-- Check if extension is enabled
SELECT * FROM pg_extension WHERE extname = 'pg_cron';

-- Check if job exists
SELECT * FROM cron.job;

-- Check for errors
SELECT * FROM cron.job_run_details WHERE status = 'failed';
```

### Edge function errors?
- Check logs in Supabase Dashboard → Edge Functions → Logs
- Verify SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are set (automatically set by Supabase)

### Customers not syncing?
```sql
-- Check if sync config exists
SELECT * FROM highlevel_sync_config WHERE is_active = true;

-- Manually trigger sync
SELECT * FROM sync_all_highlevel_organizations();

-- Check recent sync attempts
SELECT last_synced_at FROM highlevel_sync_config;
```

## Next Steps:

1. ✅ Add your organization's HighLevel credentials to `highlevel_sync_config`
2. ✅ Wait 5 minutes for first auto-sync (or trigger manually)
3. ✅ Verify customers are being synced
4. ✅ Set up HighLevel webhooks for real-time sync (optional)
5. ✅ Implement token encryption with Supabase Vault (production)
6. ✅ Set up monitoring and alerts

## Summary:

🎉 **Your HighLevel sync is now fully automated!**

- Every 5 minutes, the system will automatically sync contacts from HighLevel
- Runs independently on Supabase servers (not dependent on users)
- Scales to multiple organizations
- Can be monitored and managed via SQL queries

All you need to do is add organization credentials to `highlevel_sync_config` and it will start syncing automatically! 🚀
