import { NextRequest, NextResponse } from 'next/server'
import { buildAuthorizationUrl } from '@/lib/ghl-oauth'

export async function GET(req: NextRequest) {
  const redirectUri = process.env.GHL_OAUTH_REDIRECT_URI
  const clientId = process.env.HIGHLEVEL_CLIENT_ID
  const scope = process.env.GHL_OAUTH_SCOPE || 'contacts.readonly contacts.write conversations.readonly conversations/message.write opportunities.readonly opportunities.write'

  if (!redirectUri || !clientId) {
    return NextResponse.json({ error: 'OAuth env not configured' }, { status: 500 })
  }

  const url = buildAuthorizationUrl({ clientId, redirectUri, scope })
  return NextResponse.redirect(url)
}
