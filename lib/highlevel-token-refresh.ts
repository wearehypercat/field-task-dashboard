import { supabaseServer } from './supabase-server'

/**
 * HighLevel OAuth Token Refresh System
 *
 * This module handles automatic token refresh for HighLevel OAuth integrations.
 *
 * TOKEN LIFECYCLE (per HighLevel OAuth 2.0 documentation):
 * ============================================================
 *
 * 1. ACCESS TOKENS:
 *    - Expire after ~24 hours (86400 seconds)
 *    - Used to authenticate API requests
 *    - Automatically refreshed when expired or expiring soon (<5 min)
 *
 * 2. REFRESH TOKENS:
 *    - Valid for 1 year OR until used (whichever comes first)
 *    - Can be used ONCE to get a new access token
 *    - When used, returns BOTH a new access token AND new refresh token
 *    - Old refresh token becomes IMMEDIATELY invalid after use
 *
 * 3. TOKEN REFRESH FLOW:
 *    - Check if access token is expired/expiring (< 5 min)
 *    - If expired: Call HighLevel /oauth/token with refresh_token
 *    - Receive new access_token + new refresh_token
 *    - Store BOTH new tokens in database
 *    - Old refresh token is now useless (use new one next time)
 *
 * 4. REQUIRED PARAMETERS FOR REFRESH:
 *    - client_id: Your HighLevel app client ID
 *    - client_secret: Your HighLevel app client secret
 *    - grant_type: "refresh_token"
 *    - refresh_token: Current valid refresh token
 *    - user_type: "Company" or "Location"
 *    - redirect_uri: Your OAuth callback URL
 *
 * 5. WHAT HAPPENS WHEN REFRESH TOKEN EXPIRES (after 1 year):
 *    - User must re-authenticate via OAuth flow
 *    - App will redirect to HighLevel authorization screen
 *    - New access token + refresh token issued after approval
 *
 * Reference: https://highlevel.stoplight.io/docs/integrations/authorization-oauth-2-0#6-refresh-token-usage
 */

interface RefreshTokenResult {
  success: boolean
  accessToken?: string
  expiresAt?: string
  error?: string
}

/**
 * Refresh the HighLevel OAuth access token using the refresh token
 */
export async function refreshHighLevelToken(sessionId?: string): Promise<RefreshTokenResult> {
  try {
    // Get the most recent OAuth session (or specific session if ID provided)
    let query = supabaseServer
      .from('ghl_oauth_sessions')
      .select('*')

    if (sessionId) {
      query = query.eq('id', sessionId)
    } else {
      query = query.order('updated_at', { ascending: false }).limit(1)
    }

    const { data: sessions, error: fetchError } = await query

    if (fetchError || !sessions || sessions.length === 0) {
      console.error('[Token Refresh] No OAuth session found:', fetchError)
      return { success: false, error: 'No OAuth session found' }
    }

    const session = sessions[0]

    // Check if we have a refresh token
    if (!session.refresh_token) {
      console.error('[Token Refresh] No refresh token available')
      return { success: false, error: 'No refresh token available' }
    }

    console.log('[Token Refresh] Refreshing token for location:', session.location_id)

    // Call HighLevel OAuth token endpoint
    // Reference: https://highlevel.stoplight.io/docs/integrations/authorization-oauth-2-0#6-refresh-token-usage
    const tokenResponse = await fetch('https://services.leadconnectorhq.com/oauth/token', {
      method: 'POST',
      headers: {
        'Accept': 'application/json',
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({
        client_id: process.env.HIGHLEVEL_CLIENT_ID || '',
        client_secret: process.env.HIGHLEVEL_CLIENT_SECRET || '',
        grant_type: 'refresh_token',
        refresh_token: session.refresh_token,
        user_type: session.user_type || 'Location', // Company or Location
        redirect_uri: process.env.GHL_OAUTH_REDIRECT_URI || '',
      }),
    })

    if (!tokenResponse.ok) {
      const errorText = await tokenResponse.text()
      console.error('[Token Refresh] HighLevel API error:', errorText)
      return { success: false, error: `Token refresh failed: ${errorText}` }
    }

    const tokenData = await tokenResponse.json()

    // Calculate expiration time (Unix timestamp in milliseconds, convert to seconds)
    const expireAt = Math.floor(Date.now() / 1000) + tokenData.expires_in

    // IMPORTANT: HighLevel returns a NEW refresh token with each refresh
    // The old refresh token is immediately invalidated
    // Refresh tokens are valid for 1 year or until used
    // Reference: https://highlevel.stoplight.io/docs/integrations/authorization-oauth-2-0#6-refresh-token-usage
    const { error: updateError } = await supabaseServer
      .from('ghl_oauth_sessions')
      .update({
        access_token: tokenData.access_token,
        refresh_token: tokenData.refresh_token, // NEW refresh token (old one is now invalid)
        expires_in: tokenData.expires_in,
        expire_at: expireAt,
        updated_at: new Date().toISOString(),
      })
      .eq('id', session.id)

    if (updateError) {
      console.error('[Token Refresh] Failed to update session:', updateError)
      return { success: false, error: 'Failed to update session' }
    }

    console.log('[Token Refresh] ✅ Token refreshed successfully')

    return {
      success: true,
      accessToken: tokenData.access_token,
      expiresAt: new Date(expireAt * 1000).toISOString(), // Convert back to ISO for display
    }
  } catch (error) {
    console.error('[Token Refresh] Error:', error)
    return { success: false, error: error instanceof Error ? error.message : 'Unknown error' }
  }
}

/**
 * Get a valid HighLevel access token, refreshing if necessary
 *
 * Token Lifecycle (per HighLevel docs):
 * - Access tokens expire after ~24 hours (86400 seconds)
 * - Refresh tokens are valid for 1 year OR until used
 * - Each refresh returns a NEW access token AND refresh token
 * - Old refresh token is immediately invalidated
 *
 * Returns object with accessToken and locationId, or null if unable to get/refresh token
 */
export async function getValidHighLevelToken(): Promise<{ accessToken: string; locationId: string } | null> {
  try {
    // Get the most recent OAuth session
    const { data: sessions, error } = await supabaseServer
      .from('ghl_oauth_sessions')
      .select('*')
      .order('updated_at', { ascending: false })
      .limit(1)

    if (error || !sessions || sessions.length === 0) {
      console.error('[Token] No OAuth session found')
      return null
    }

    const session = sessions[0]

    // Check if token is expired or will expire in next 5 minutes
    // expire_at is a Unix timestamp in seconds
    const expireAt = session.expire_at
    const now = Math.floor(Date.now() / 1000) // Current time in seconds
    const fiveMinutesFromNow = now + (5 * 60) // 5 minutes in seconds

    let accessToken = session.access_token

    if (expireAt && expireAt > fiveMinutesFromNow) {
      // Token is still valid
      console.log('[Token] Using existing valid token (expires in', Math.floor((expireAt - now) / 60), 'minutes)')
    } else {
      // Token is expired or about to expire, refresh it
      console.log('[Token] Token expired or expiring soon, refreshing...')
      const refreshResult = await refreshHighLevelToken(session.id)

      if (refreshResult.success && refreshResult.accessToken) {
        accessToken = refreshResult.accessToken
      } else {
        console.error('[Token] Failed to refresh token:', refreshResult.error)
        return null
      }
    }

    return {
      accessToken,
      locationId: session.location_id
    }
  } catch (error) {
    console.error('[Token] Error getting valid token:', error)
    return null
  }
}
