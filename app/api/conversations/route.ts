import { NextRequest, NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'
import { toCamelCase, toSnakeCase } from '@/lib/case-converter'
import { getCurrentUserOrganizationId } from '@/lib/auth-helpers'

export async function GET(request: NextRequest) {
  try {
    // Get current user's organization ID for data isolation
    const organizationId = await getCurrentUserOrganizationId(request)

    if (!organizationId) {
      return NextResponse.json({ error: 'Unauthorized - no valid session found' }, { status: 401 })
    }

    const { data, error } = await supabase
      .from('conversations')
      .select('*')
      .eq('organization_id', organizationId)
      .order('last_message_at', { ascending: false, nullsFirst: false })

    if (error) throw error

    return NextResponse.json(toCamelCase(data || []))
  } catch (error) {
    console.error('Error fetching conversations:', error)
    return NextResponse.json({ error: 'Failed to fetch conversations' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    // Get current user's organization ID for data isolation
    const organizationId = await getCurrentUserOrganizationId(request)

    if (!organizationId) {
      return NextResponse.json({ error: 'Unauthorized - no valid session found' }, { status: 401 })
    }

    const body = await request.json()

    // Ensure organization_id is set to current user's organization
    const dataWithOrg = {
      ...body,
      organizationId, // Override any provided organizationId
    }
    const snakeBody = toSnakeCase(dataWithOrg)

    const { data, error } = await supabase
      .from('conversations')
      .insert([snakeBody])
      .select()
      .single()

    if (error) throw error

    return NextResponse.json(toCamelCase(data))
  } catch (error) {
    console.error('Error creating conversation:', error)
    return NextResponse.json({ error: 'Failed to create conversation' }, { status: 500 })
  }
}
