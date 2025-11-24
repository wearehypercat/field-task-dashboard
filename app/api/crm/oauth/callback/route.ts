import { NextRequest, NextResponse } from 'next/server'
import { exchangeCodeForTokens, storeSessionInSupabase, upsertLocationAndUserFromToken } from '@/lib/ghl-oauth'

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url)
  const code = searchParams.get('code')
  if (!code) return NextResponse.json({ error: 'Missing code' }, { status: 400 })

  const clientId = process.env.HIGHLEVEL_CLIENT_ID as string
  const clientSecret = process.env.HIGHLEVEL_CLIENT_SECRET as string
  const redirectUri = process.env.GHL_OAUTH_REDIRECT_URI as string

  if (!clientId || !clientSecret || !redirectUri) {
    return NextResponse.json({ error: 'OAuth env not configured' }, { status: 500 })
  }

  try {
    const token = await exchangeCodeForTokens({ code, clientId, clientSecret, redirectUri })
    const resourceId = token.locationId || token.companyId
    if (!resourceId) {
      return NextResponse.json({ error: 'Missing location/company id in token' }, { status: 400 })
    }
    await storeSessionInSupabase({ resourceId, clientId, token })
    const orgData = await upsertLocationAndUserFromToken(token)

    // Trigger initial sync of HighLevel data in the background
    // We do this async and don't wait for it to complete, so OAuth flow isn't blocked
    if (token.locationId && orgData?.organizationId) {
      const baseUrl = req.nextUrl.origin

      console.log('[OAuth] Triggering initial data sync for organization:', orgData.organizationId)

      // Fire and forget - don't await this
      fetch(`${baseUrl}/api/crm/sync`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          locationId: token.locationId,
          organizationId: orgData.organizationId,
          resourceId,
        }),
      }).catch((error) => {
        console.error('[OAuth] Failed to trigger initial sync:', error)
        // Don't fail OAuth flow if sync fails
      })
    }

    const baseUrl = req.nextUrl.origin
    const redirect = process.env.GHL_OAUTH_SUCCESS_REDIRECT || '/dashboard'
    return NextResponse.redirect(`${baseUrl}${redirect}`)
  } catch (err: any) {
    console.error('OAuth error:', err)
    return NextResponse.json({ error: err?.message || 'OAuth failed' }, { status: 500 })
  }
}
