import { NextRequest, NextResponse } from 'next/server'
import { getSessionFromSupabase } from '@/lib/ghl-oauth'
import { supabaseServer } from '@/lib/supabase-server'
import { getValidHighLevelToken } from '@/lib/highlevel-token-refresh'

/**
 * Auto-sync endpoint that automatically detects the user's organization
 * No parameters required - it finds the current user's HighLevel connection
 */
export async function POST(req: NextRequest) {
  try {
    console.log('[Auto-Sync] Starting automatic sync...')

    // Get the most recent OAuth session (in production, this would come from user's session)
    const { data: sessions, error: sessionError } = await supabaseServer
      .from('ghl_oauth_sessions')
      .select('*')
      .order('updated_at', { ascending: false })
      .limit(1)

    if (sessionError || !sessions || sessions.length === 0) {
      return NextResponse.json(
        {
          error: 'No HighLevel connection found. Please connect your account first.',
          needsAuth: true
        },
        { status: 401 }
      )
    }

    const session = sessions[0]
    const locationId = session.location_id
    const resourceId = session.resource_id

    console.log('[Auto-Sync] Found session for location:', locationId)

    // Get organization
    const { data: org, error: orgError } = await supabaseServer
      .from('organizations')
      .select('id')
      .eq('highlevel_location_id', locationId)
      .single()

    if (orgError || !org) {
      return NextResponse.json(
        { error: 'Organization not found. Please reconnect your account.' },
        { status: 404 }
      )
    }

    const organizationId = org.id
    console.log('[Auto-Sync] Found organization:', organizationId)

    // Get a valid access token (auto-refreshes if expired)
    const tokenData = await getValidHighLevelToken()

    if (!tokenData) {
      return NextResponse.json(
        {
          error: 'Your HighLevel session has expired. Please reconnect your account.',
          needsAuth: true
        },
        { status: 401 }
      )
    }

    const { accessToken } = tokenData

    console.log('[Auto-Sync] ✅ Valid token obtained')

    // Trigger all syncs in parallel
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
    const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!

    const syncPayload = {
      accessToken,
      locationId,
      organizationId,
    }

    const headers = {
      'Authorization': `Bearer ${supabaseAnonKey}`,
      'Content-Type': 'application/json',
    }

    console.log('[Auto-Sync] Triggering parallel sync for all data types...')

    const [contactsResult, opportunitiesResult, appointmentsResult, pipelinesResult] =
      await Promise.allSettled([
        fetch(`${supabaseUrl}/functions/v1/sync-highlevel-contacts`, {
          method: 'POST',
          headers,
          body: JSON.stringify(syncPayload),
        }).then(res => res.json()),

        fetch(`${supabaseUrl}/functions/v1/sync-highlevel-opportunities`, {
          method: 'POST',
          headers,
          body: JSON.stringify(syncPayload),
        }).then(res => res.json()),

        fetch(`${supabaseUrl}/functions/v1/sync-highlevel-appointments`, {
          method: 'POST',
          headers,
          body: JSON.stringify(syncPayload),
        }).then(res => res.json()),

        fetch(`${supabaseUrl}/functions/v1/sync-highlevel-pipelines`, {
          method: 'POST',
          headers,
          body: JSON.stringify(syncPayload),
        }).then(res => res.json()),
      ])

    const results = {
      contacts: contactsResult.status === 'fulfilled' ? contactsResult.value : { error: contactsResult.reason },
      opportunities: opportunitiesResult.status === 'fulfilled' ? opportunitiesResult.value : { error: opportunitiesResult.reason },
      appointments: appointmentsResult.status === 'fulfilled' ? appointmentsResult.value : { error: appointmentsResult.reason },
      pipelines: pipelinesResult.status === 'fulfilled' ? pipelinesResult.value : { error: pipelinesResult.reason },
    }

    console.log('[Auto-Sync] Sync completed')

    const hasErrors = Object.values(results).some(r => r.error)

    return NextResponse.json({
      success: !hasErrors,
      message: hasErrors
        ? 'Data synced with some errors'
        : 'All data synced successfully',
      data: results,
      summary: {
        contacts: results.contacts.synced || 0,
        opportunities: results.opportunities.synced || 0,
        appointments: results.appointments.synced || 0,
        pipelines: results.pipelines.synced || 0,
      },
      organization: {
        id: organizationId,
        locationId,
      }
    })
  } catch (error: any) {
    console.error('[Auto-Sync] Error:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to sync data' },
      { status: 500 }
    )
  }
}

/**
 * GET endpoint to check if auto-sync is available
 */
export async function GET(req: NextRequest) {
  try {
    // Check if there's an active session
    const { data: sessions } = await supabaseServer
      .from('ghl_oauth_sessions')
      .select('location_id, updated_at')
      .order('updated_at', { ascending: false })
      .limit(1)

    if (!sessions || sessions.length === 0) {
      return NextResponse.json({
        available: false,
        message: 'No HighLevel connection found'
      })
    }

    return NextResponse.json({
      available: true,
      locationId: sessions[0].location_id,
      lastUpdated: sessions[0].updated_at
    })
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message },
      { status: 500 }
    )
  }
}
