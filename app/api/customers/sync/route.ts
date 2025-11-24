import { NextRequest, NextResponse } from 'next/server'
import { syncHighLevelContacts } from '@/lib/highlevel-contacts'

/**
 * POST /api/customers/sync
 *
 * Syncs customers from HighLevel contacts to local database
 * Requires HighLevel access token and location ID
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { accessToken, locationId, organizationId, query } = body

    if (!accessToken || !locationId || !organizationId) {
      return NextResponse.json(
        { error: 'Missing required fields: accessToken, locationId, organizationId' },
        { status: 400 }
      )
    }

    // Sync contacts from HighLevel
    const result = await syncHighLevelContacts(
      accessToken,
      locationId,
      organizationId,
      query
    )

    return NextResponse.json({
      success: true,
      synced: result.synced,
      errors: result.errors,
      message: `Successfully synced ${result.synced} contacts from HighLevel`,
    })
  } catch (error) {
    console.error('Error syncing HighLevel contacts:', error)
    return NextResponse.json(
      { error: 'Failed to sync contacts from HighLevel' },
      { status: 500 }
    )
  }
}
