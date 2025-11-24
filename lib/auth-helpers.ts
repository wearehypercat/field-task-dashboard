import { NextRequest } from 'next/server'
import { supabaseServer } from './supabase-server'

/**
 * Get the current user's organization ID from the OAuth session
 * This should be called in API routes to ensure data isolation
 */
export async function getCurrentUserOrganizationId(request?: NextRequest): Promise<string | null> {
  try {
    // Get the most recent OAuth session
    const { data: sessions, error } = await supabaseServer
      .from('ghl_oauth_sessions')
      .select('*')
      .order('updated_at', { ascending: false })
      .limit(1)

    if (error || !sessions || sessions.length === 0) {
      console.error('[Auth] No OAuth session found:', error)
      return null
    }

    const session = sessions[0]

    // Get organization from location_id
    const { data: org, error: orgError } = await supabaseServer
      .from('organizations')
      .select('id')
      .eq('highlevel_location_id', session.location_id)
      .single()

    if (orgError || !org) {
      console.error('[Auth] Organization not found for location:', session.location_id)
      return null
    }

    return org.id
  } catch (error) {
    console.error('[Auth] Error getting current organization:', error)
    return null
  }
}

/**
 * Get the current user from the OAuth session
 */
export async function getCurrentUser() {
  try {
    const { data: sessions, error } = await supabaseServer
      .from('ghl_oauth_sessions')
      .select('*')
      .order('updated_at', { ascending: false })
      .limit(1)

    if (error || !sessions || sessions.length === 0) {
      return null
    }

    const session = sessions[0]

    const { data: user, error: userError } = await supabaseServer
      .from('users')
      .select('*')
      .eq('highlevel_user_id', session.user_id)
      .single()

    if (userError || !user) {
      return null
    }

    return user
  } catch (error) {
    console.error('[Auth] Error getting current user:', error)
    return null
  }
}
