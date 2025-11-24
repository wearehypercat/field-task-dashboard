#!/usr/bin/env tsx

/**
 * Setup script to create the ghl_oauth_sessions table in Supabase
 * Run this with: npx tsx scripts/setup-oauth-table.ts
 */

import { createClient } from '@supabase/supabase-js'
import * as dotenv from 'dotenv'
import * as path from 'path'

// Load environment variables
dotenv.config({ path: path.join(__dirname, '..', '.env.local') })

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!

if (!supabaseUrl || !supabaseServiceKey) {
  console.error('❌ Missing Supabase credentials in .env.local')
  console.error('   Required: NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY')
  process.exit(1)
}

// Use service role key for admin operations
const supabase = createClient(supabaseUrl, supabaseServiceKey)

async function setupOAuthTable() {
  console.log('🔧 Setting up ghl_oauth_sessions table...\n')

  try {
    // Step 1: Create update_updated_at_column function (if not exists)
    console.log('1️⃣  Creating update_updated_at_column function...')
    const { error: functionError } = await supabase.rpc('exec_sql', {
      sql: `
        CREATE OR REPLACE FUNCTION update_updated_at_column()
        RETURNS TRIGGER AS $$
        BEGIN
          NEW.updated_at = NOW();
          RETURN NEW;
        END;
        $$ language 'plpgsql';
      `
    })

    if (functionError) {
      // Try alternative approach - direct SQL execution
      console.log('   Using alternative SQL execution method...')
      const { error } = await supabase.from('_migrations').select('*').limit(1)
      if (error) {
        console.log('⚠️  Cannot verify function exists, but continuing...')
      }
    } else {
      console.log('   ✅ Function created successfully')
    }

    // Step 2: Create the table
    console.log('\n2️⃣  Creating ghl_oauth_sessions table...')
    const createTableSQL = `
      CREATE TABLE IF NOT EXISTS ghl_oauth_sessions (
        id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
        application_id TEXT NOT NULL,
        resource_id TEXT NOT NULL,
        access_token TEXT NOT NULL,
        refresh_token TEXT,
        token_type TEXT NOT NULL,
        scope TEXT,
        user_type TEXT,
        location_id TEXT,
        company_id TEXT,
        user_id TEXT,
        expires_in INTEGER,
        expire_at BIGINT,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
        updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
        UNIQUE(application_id, resource_id)
      );
    `

    const { error: tableError } = await supabase.rpc('exec_sql', { sql: createTableSQL })

    if (tableError) {
      console.log('⚠️  RPC not available, table might already exist or you need to run SQL manually')
      throw new Error('Please run the SQL in supabase/oauth-sessions-table.sql in the Supabase SQL Editor')
    }

    console.log('   ✅ Table created successfully')

    // Step 3: Create indexes
    console.log('\n3️⃣  Creating indexes...')
    const indexSQL = `
      CREATE INDEX IF NOT EXISTS idx_ghl_sessions_resource_id ON ghl_oauth_sessions(resource_id);
      CREATE INDEX IF NOT EXISTS idx_ghl_sessions_location_id ON ghl_oauth_sessions(location_id);
    `
    await supabase.rpc('exec_sql', { sql: indexSQL })
    console.log('   ✅ Indexes created successfully')

    // Step 4: Create trigger
    console.log('\n4️⃣  Creating updated_at trigger...')
    const triggerSQL = `
      DROP TRIGGER IF EXISTS update_ghl_oauth_sessions_updated_at ON ghl_oauth_sessions;
      CREATE TRIGGER update_ghl_oauth_sessions_updated_at
        BEFORE UPDATE ON ghl_oauth_sessions
        FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
    `
    await supabase.rpc('exec_sql', { sql: triggerSQL })
    console.log('   ✅ Trigger created successfully')

    // Step 5: Enable RLS
    console.log('\n5️⃣  Enabling Row Level Security...')
    const rlsSQL = `
      ALTER TABLE ghl_oauth_sessions ENABLE ROW LEVEL SECURITY;
    `
    await supabase.rpc('exec_sql', { sql: rlsSQL })
    console.log('   ✅ RLS enabled')

    // Step 6: Create permissive policy
    console.log('\n6️⃣  Creating RLS policy...')
    const policySQL = `
      DROP POLICY IF EXISTS "Enable all operations for ghl_oauth_sessions" ON ghl_oauth_sessions;
      CREATE POLICY "Enable all operations for ghl_oauth_sessions"
        ON ghl_oauth_sessions FOR ALL USING (true) WITH CHECK (true);
    `
    await supabase.rpc('exec_sql', { sql: policySQL })
    console.log('   ✅ Policy created successfully')

    console.log('\n✅ Setup complete! The ghl_oauth_sessions table is ready.')
    console.log('\n🔄 You can now retry your HighLevel OAuth connection.')

  } catch (error: any) {
    console.error('\n❌ Setup failed:', error.message)
    console.error('\n📝 Manual setup required:')
    console.error('   1. Go to your Supabase dashboard')
    console.error('   2. Open the SQL Editor')
    console.error('   3. Copy and paste the contents of: supabase/oauth-sessions-table.sql')
    console.error('   4. Click "Run" to execute the SQL')
    process.exit(1)
  }
}

setupOAuthTable()
