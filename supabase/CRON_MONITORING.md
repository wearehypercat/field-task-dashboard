# HighLevel Sync Cron Job Monitoring

## Cron Job Details

The HighLevel sync runs automatically every 5 minutes via pg_cron.

**Job Name:** `highlevel-sync-every-5-minutes`
**Schedule:** `*/5 * * * *` (every 5 minutes)
**Function:** `trigger_highlevel_sync()`

## Monitoring Queries

### 1. Check if cron job is active

```sql
SELECT jobid, jobname, schedule, command, active
FROM cron.job
WHERE jobname = 'highlevel-sync-every-5-minutes';
```

**Expected Result:**
- `active` should be `true`
- `schedule` should be `*/5 * * * *`

### 2. View recent cron job executions

```sql
SELECT jobid, runid, job_pid, database, username, command, status,
       return_message, start_time, end_time
FROM cron.job_run_details
WHERE jobid = (
  SELECT jobid FROM cron.job WHERE jobname = 'highlevel-sync-every-5-minutes'
)
ORDER BY start_time DESC
LIMIT 10;
```

**Status values:**
- `succeeded` - Job completed successfully
- `failed` - Job failed with an error
- `running` - Job is currently executing

### 3. Check for failed runs

```sql
SELECT start_time, end_time, return_message
FROM cron.job_run_details
WHERE jobid = (
  SELECT jobid FROM cron.job WHERE jobname = 'highlevel-sync-every-5-minutes'
)
  AND status = 'failed'
ORDER BY start_time DESC
LIMIT 10;
```

### 4. View sync function logs (requires logging)

```sql
-- Check PostgreSQL logs for NOTICE and WARNING messages
-- These are logged by the trigger_highlevel_sync() function
-- You can view these in the Supabase dashboard under Logs > Postgres Logs
```

### 5. Check last sync time for each organization

```sql
SELECT
  o.id as organization_id,
  o.name as organization_name,
  o.highlevel_location_id,
  c.last_synced_at as contacts_last_sync,
  j.last_synced_at as jobs_last_sync,
  COUNT(DISTINCT c.id) as total_customers,
  COUNT(DISTINCT j.id) as total_jobs
FROM organizations o
LEFT JOIN customers c ON c.organization_id = o.id AND c.highlevel_contact_id IS NOT NULL
LEFT JOIN jobs j ON j.organization_id = o.id AND (j.highlevel_opportunity_id IS NOT NULL OR j.highlevel_appointment_id IS NOT NULL)
WHERE o.highlevel_location_id IS NOT NULL
GROUP BY o.id, o.name, o.highlevel_location_id, c.last_synced_at, j.last_synced_at
ORDER BY o.id;
```

## Manual Operations

### Manually trigger a sync

```sql
SELECT trigger_highlevel_sync();
```

### Pause the cron job

```sql
UPDATE cron.job
SET active = false
WHERE jobname = 'highlevel-sync-every-5-minutes';
```

### Resume the cron job

```sql
UPDATE cron.job
SET active = true
WHERE jobname = 'highlevel-sync-every-5-minutes';
```

### Delete the cron job

```sql
SELECT cron.unschedule('highlevel-sync-every-5-minutes');
```

### Recreate the cron job

```sql
SELECT cron.schedule(
  'highlevel-sync-every-5-minutes',
  '*/5 * * * *',
  'SELECT trigger_highlevel_sync();'
);
```

## Troubleshooting

### Issue: Cron job shows as failed

**Check the error message:**
```sql
SELECT return_message
FROM cron.job_run_details
WHERE jobid = (SELECT jobid FROM cron.job WHERE jobname = 'highlevel-sync-every-5-minutes')
  AND status = 'failed'
ORDER BY start_time DESC
LIMIT 1;
```

**Common issues:**
1. OAuth token expired - User needs to reconnect HighLevel account
2. Network timeout - Edge function took too long to respond
3. Invalid organization data - Missing location_id or organization_id

### Issue: No syncs happening

**Check if organizations have HighLevel integration:**
```sql
SELECT id, name, highlevel_location_id, status
FROM organizations
WHERE highlevel_location_id IS NOT NULL;
```

**Check if OAuth sessions exist:**
```sql
SELECT location_id, user_type, expire_at, created_at, updated_at
FROM ghl_oauth_sessions
ORDER BY updated_at DESC;
```

### Issue: Syncs are slow

The current implementation runs syncs sequentially. For faster syncs, the function calls Edge Functions directly in parallel. Each Edge Function handles:
- Contacts: ~100 contacts per sync
- Opportunities: ~100 opportunities per sync
- Appointments: Next 30 days
- Pipelines: All pipelines

**Monitor Edge Function performance:**
Go to Supabase Dashboard → Edge Functions → Logs

## Performance Optimization

### Change sync frequency

**Every 10 minutes:**
```sql
SELECT cron.unschedule('highlevel-sync-every-5-minutes');
SELECT cron.schedule(
  'highlevel-sync-every-10-minutes',
  '*/10 * * * *',
  'SELECT trigger_highlevel_sync();'
);
```

**Every hour:**
```sql
SELECT cron.schedule(
  'highlevel-sync-hourly',
  '0 * * * *',
  'SELECT trigger_highlevel_sync();'
);
```

**Once per day at 2 AM:**
```sql
SELECT cron.schedule(
  'highlevel-sync-daily',
  '0 2 * * *',
  'SELECT trigger_highlevel_sync();'
);
```

## Alternative: Webhook-based Sync

For real-time updates instead of polling every 5 minutes, consider setting up HighLevel webhooks:

1. Go to HighLevel Settings → Webhooks
2. Create webhooks for:
   - Contact Created/Updated
   - Opportunity Created/Updated
   - Appointment Created/Updated
3. Point webhook URL to: `https://your-app.vercel.app/api/webhooks/highlevel`
4. Implement webhook handler to trigger targeted syncs

This reduces database load and provides real-time updates.
