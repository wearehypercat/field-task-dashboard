import { NextRequest, NextResponse } from 'next/server'
import { getSessionFromSupabase } from '@/lib/ghl-oauth'

/**
 * Triggers a full sync of HighLevel data (contacts, opportunities, etc.)
 * This should be called:
 * - Right after OAuth completes
 * - On a schedule (every 5-15 minutes)
 * - Manually by the user
 */
export async function POST(req: NextRequest) {
  try {
    const { locationId, organizationId, resourceId } = await req.json()

    if (!locationId || !organizationId) {
      return NextResponse.json(
        { error: 'Missing required fields: locationId, organizationId' },
        { status: 400 }
      )
    }

    console.log('[Sync] Starting HighLevel sync for location:', locationId)

    // Get OAuth session to retrieve access token
    const clientId = process.env.HIGHLEVEL_CLIENT_ID!
    const session = await getSessionFromSupabase({
      resourceId: resourceId || locationId,
      clientId
    })

    if (!session || !session.access_token) {
      return NextResponse.json(
        { error: 'No HighLevel session found. Please reconnect your account.' },
        { status: 401 }
      )
    }

    // Trigger all Supabase Edge Functions to sync data in parallel
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
    const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!

    const syncPayload = {
      accessToken: session.access_token,
      locationId,
      organizationId,
    }

    const headers = {
      'Authorization': `Bearer ${supabaseAnonKey}`,
      'Content-Type': 'application/json',
    }

    console.log('[Sync] Starting parallel sync of all HighLevel data...')

    // Run all syncs in parallel for faster completion
    const [contactsResult, opportunitiesResult, appointmentsResult, pipelinesResult] =
      await Promise.allSettled([
        // Sync contacts
        fetch(`${supabaseUrl}/functions/v1/sync-highlevel-contacts`, {
          method: 'POST',
          headers,
          body: JSON.stringify(syncPayload),
        }).then(res => res.json()),

        // Sync opportunities (converts to jobs)
        fetch(`${supabaseUrl}/functions/v1/sync-highlevel-opportunities`, {
          method: 'POST',
          headers,
          body: JSON.stringify(syncPayload),
        }).then(res => res.json()),

        // Sync appointments (converts to scheduled jobs)
        fetch(`${supabaseUrl}/functions/v1/sync-highlevel-appointments`, {
          method: 'POST',
          headers,
          body: JSON.stringify(syncPayload),
        }).then(res => res.json()),

        // Sync pipelines (workflow metadata)
        fetch(`${supabaseUrl}/functions/v1/sync-highlevel-pipelines`, {
          method: 'POST',
          headers,
          body: JSON.stringify(syncPayload),
        }).then(res => res.json()),
      ])

    // Collect results
    const results = {
      contacts: contactsResult.status === 'fulfilled' ? contactsResult.value : { error: contactsResult.reason },
      opportunities: opportunitiesResult.status === 'fulfilled' ? opportunitiesResult.value : { error: opportunitiesResult.reason },
      appointments: appointmentsResult.status === 'fulfilled' ? appointmentsResult.value : { error: appointmentsResult.reason },
      pipelines: pipelinesResult.status === 'fulfilled' ? pipelinesResult.value : { error: pipelinesResult.reason },
    }

    console.log('[Sync] All syncs completed:', results)

    // Check if any sync failed
    const hasErrors = Object.values(results).some(r => r.error)

    return NextResponse.json({
      success: !hasErrors,
      message: hasErrors
        ? 'HighLevel data synced with some errors'
        : 'HighLevel data synced successfully',
      data: results,
      summary: {
        contacts: results.contacts.synced || 0,
        opportunities: results.opportunities.synced || 0,
        appointments: results.appointments.synced || 0,
        pipelines: results.pipelines.synced || 0,
      },
    })
  } catch (error: any) {
    console.error('[Sync] Error:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to sync HighLevel data' },
      { status: 500 }
    )
  }
}

/**
 * GET endpoint to check sync status
 */
export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url)
    const locationId = searchParams.get('locationId')
    const organizationId = searchParams.get('organizationId')

    if (!locationId || !organizationId) {
      return NextResponse.json(
        { error: 'Missing required parameters: locationId, organizationId' },
        { status: 400 }
      )
    }

    // Check if OAuth session exists
    const clientId = process.env.HIGHLEVEL_CLIENT_ID!
    const session = await getSessionFromSupabase({
      resourceId: locationId,
      clientId
    })

    return NextResponse.json({
      connected: !!session,
      lastSyncAt: session ? new Date().toISOString() : null,
      locationId,
    })
  } catch (error: any) {
    console.error('[Sync] Status check error:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to check sync status' },
      { status: 500 }
    )
  }
}
