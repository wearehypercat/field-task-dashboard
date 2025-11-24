-- Allow dynamic job types, service types, teams, and priorities
-- Run this migration on Supabase to drop the old CHECK constraints

ALTER TABLE jobs DROP CONSTRAINT IF EXISTS jobs_job_type_check;
ALTER TABLE jobs DROP CONSTRAINT IF EXISTS jobs_service_type_check;
ALTER TABLE jobs DROP CONSTRAINT IF EXISTS jobs_assigned_team_check;
ALTER TABLE jobs DROP CONSTRAINT IF EXISTS jobs_priority_check;

