import { NextRequest, NextResponse } from 'next/server'
import { supabaseServer } from '@/lib/supabase-server'

/**
 * Get current user session
 * This checks if the user is authenticated via HighLevel
 * and returns their organization and location info
 */
export async function GET(req: NextRequest) {
  try {
    // In a HighLevel embedded app, you would get the user/location from:
    // 1. HighLevel SSO token (passed via iframe)
    // 2. Custom session cookie
    // 3. URL parameters from HighLevel

    // For now, we'll check if there are any OAuth sessions and return the most recent one
    // TODO: Replace this with proper HighLevel SSO integration

    const { data: sessions, error } = await supabaseServer
      .from('ghl_oauth_sessions')
      .select('*')
      .order('updated_at', { ascending: false })
      .limit(1)

    if (error) {
      console.error('[Session] Error fetching OAuth sessions:', error)
      return NextResponse.json({ authenticated: false }, { status: 200 })
    }

    if (!sessions || sessions.length === 0) {
      return NextResponse.json({
        authenticated: false,
        message: 'No HighLevel connection found. Please connect your account.'
      }, { status: 200 })
    }

    const session = sessions[0]

    // Get organization info
    const { data: org, error: orgError } = await supabaseServer
      .from('organizations')
      .select('*')
      .eq('highlevel_location_id', session.location_id)
      .single()

    if (orgError) {
      console.error('[Session] Error fetching organization:', orgError)
    }

    // Get user info - try to find existing user first
    let { data: user, error: userError } = await supabaseServer
      .from('users')
      .select('*')
      .eq('highlevel_user_id', session.user_id)
      .single()

    // If user doesn't exist, create it automatically
    if (userError && userError.code === 'PGRST116' && org) {
      console.log('[Session] User not found, creating new user for:', session.user_id)

      const newUserId = `user_${session.user_id}`
      const { data: createdUser, error: createError } = await supabaseServer
        .from('users')
        .insert({
          id: newUserId,
          highlevel_user_id: session.user_id,
          highlevel_location_id: session.location_id,
          organization_id: org.id,
          email: `user_${session.user_id}@highlevel.local`, // Placeholder until we fetch from HL
          name: 'HighLevel User', // Placeholder until we fetch from HL
          role: 'owner', // First user is owner
          is_active: true,
        })
        .select()
        .single()

      if (createError) {
        console.error('[Session] Error creating user:', createError)
      } else {
        console.log('[Session] Successfully created user:', newUserId)
        user = createdUser
      }
    } else if (userError && userError.code !== 'PGRST116') {
      console.error('[Session] Error fetching user:', userError)
    }

    return NextResponse.json({
      authenticated: true,
      session: {
        locationId: session.location_id,
        companyId: session.company_id,
        userId: session.user_id,
        userType: session.user_type,
        resourceId: session.resource_id,
      },
      organization: org ? {
        id: org.id,
        name: org.name,
        locationId: org.highlevel_location_id,
        type: org.type,
        status: org.status,
      } : null,
      user: user ? {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        status: user.is_active ? 'active' : 'inactive',
      } : null,
    })
  } catch (error: any) {
    console.error('[Session] Error:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to get session' },
      { status: 500 }
    )
  }
}
