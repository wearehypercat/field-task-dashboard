import HighLevel from '@gohighlevel/api-client'
import type { GetAccessCodeSuccessfulResponseDto } from '@gohighlevel/api-client/lib/code/oauth/models/oauth'
import { supabase } from './supabase'
import { supabaseServer } from './supabase-server'

export type OAuthUserType = 'location' | 'company'

export function buildAuthorizationUrl(params: {
  clientId: string
  redirectUri: string
  scope: string
}) {
  const ghl = new HighLevel({ clientId: params.clientId, clientSecret: 'x' })
  // SDK only needs clientId here to compute URL
  return ghl.oauth.getAuthorizationUrl(params.clientId, params.redirectUri, params.scope)
}

export async function exchangeCodeForTokens(args: {
  code: string
  clientId: string
  clientSecret: string
  redirectUri: string
}): Promise<GetAccessCodeSuccessfulResponseDto> {
  const ghl = new HighLevel({ clientId: args.clientId, clientSecret: args.clientSecret })
  const res = await ghl.oauth.getAccessToken({
    grant_type: 'authorization_code',
    code: args.code,
    client_id: args.clientId,
    client_secret: args.clientSecret,
    redirect_uri: args.redirectUri
  })
  return res
}

export function getApplicationIdFromClientId(clientId: string) {
  return clientId.split('-')[0]
}

export async function storeSessionInSupabase(params: {
  resourceId: string
  clientId: string
  token: GetAccessCodeSuccessfulResponseDto
}) {
  const applicationId = getApplicationIdFromClientId(params.clientId)

  console.log('[OAuth] Attempting to store session for resourceId:', params.resourceId)
  console.log('[OAuth] Application ID:', applicationId)

  // Use server-side client with service role key for admin operations
  const { data, error } = await supabaseServer
    .from('ghl_oauth_sessions')
    .upsert({
      application_id: applicationId,
      resource_id: params.resourceId,
      access_token: params.token.access_token,
      refresh_token: params.token.refresh_token,
      token_type: params.token.token_type,
      scope: params.token.scope,
      user_type: params.token.userType,
      location_id: params.token.locationId,
      company_id: params.token.companyId,
      user_id: params.token.userId,
      expires_in: params.token.expires_in,
      expire_at: params.token.expires_in ? Date.now() + params.token.expires_in * 1000 : undefined
    }, {
      onConflict: 'application_id,resource_id'
    })

  if (error) {
    console.error('[OAuth] Supabase error:', error)
    console.error('[OAuth] Error code:', error.code)
    console.error('[OAuth] Error details:', error.details)
    console.error('[OAuth] Error hint:', error.hint)
    throw new Error(`Failed to store session: ${error.message}`)
  }

  console.log('[OAuth] Session stored successfully:', data)
}

export async function getSessionFromSupabase(params: {
  resourceId: string
  clientId: string
}): Promise<GetAccessCodeSuccessfulResponseDto | null> {
  const applicationId = getApplicationIdFromClientId(params.clientId)

  // Use server-side client with service role key for admin operations
  const { data, error } = await supabaseServer
    .from('ghl_oauth_sessions')
    .select('*')
    .eq('application_id', applicationId)
    .eq('resource_id', params.resourceId)
    .single()

  if (error || !data) return null

  return {
    access_token: data.access_token,
    refresh_token: data.refresh_token,
    token_type: data.token_type,
    scope: data.scope,
    userType: data.user_type,
    locationId: data.location_id,
    companyId: data.company_id,
    userId: data.user_id,
    expires_in: data.expires_in,
  }
}

export async function upsertLocationAndUserFromToken(token: GetAccessCodeSuccessfulResponseDto) {
  try {
    const locationId = token.locationId
    const userId = token.userId

    if (!locationId) {
      console.warn('[OAuth] No locationId in token, skipping organization/user creation')
      return null
    }

    console.log('[OAuth] Upserting organization and user for location:', locationId)

    // Check if organization already exists
    const { data: existingOrg } = await supabaseServer
      .from('organizations')
      .select('id')
      .eq('highlevel_location_id', locationId)
      .single()

    let organizationId: string

    if (existingOrg) {
      organizationId = existingOrg.id
      console.log('[OAuth] Found existing organization:', organizationId)
    } else {
      // Create new organization with minimal required fields
      const newOrgId = `org_${locationId}`
      const { error: orgError } = await supabaseServer
        .from('organizations')
        .insert({
          id: newOrgId,
          highlevel_location_id: locationId,
          name: `HighLevel Location ${locationId}`,
          industry: 'Service',
          phone: '',
          email: '',
          billing_address: '',
          billing_city: '',
          billing_state: '',
          billing_zip_code: '',
          primary_contact_name: '',
          primary_contact_email: '',
          primary_contact_phone: '',
          payment_terms: 'Net 30',
          preferred_payment_method: 'Check',
          type: 'company',
          status: 'Active',
          created_at: new Date().toISOString(),
        })

      if (orgError && !orgError.message.includes('duplicate key')) {
        throw orgError
      }

      organizationId = newOrgId
      console.log('[OAuth] Created new organization:', organizationId)
    }

    // Check if user already exists
    if (userId) {
      const { data: existingUser } = await supabaseServer
        .from('users')
        .select('id')
        .eq('highlevel_user_id', userId)
        .single()

      if (!existingUser) {
        // Create new user
        const { error: userError } = await supabaseServer
          .from('users')
          .insert({
            id: `user_${userId}`,
            highlevel_user_id: userId,
            highlevel_location_id: locationId,
            organization_id: organizationId,
            role: 'owner', // First user is owner
            status: 'active',
            created_at: new Date().toISOString(),
          })

        if (userError && !userError.message.includes('duplicate key')) {
          console.error('[OAuth] Failed to create user:', userError)
        } else {
          console.log('[OAuth] Created new user for userId:', userId)
        }
      } else {
        console.log('[OAuth] Found existing user:', existingUser.id)
      }
    }

    return { organizationId, locationId, userId }
  } catch (error: any) {
    console.error('[OAuth] Error upserting location/user:', error)
    // Don't throw - we don't want to break OAuth flow if this fails
    return null
  }
}


