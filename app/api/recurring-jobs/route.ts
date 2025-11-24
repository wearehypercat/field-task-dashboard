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
      .from('recurring_jobs')
      .select('*')
      .eq('organization_id', organizationId)
      .order('created_at', { ascending: false })

    if (error) throw error

    return NextResponse.json(toCamelCase(data || []))
  } catch (error) {
    console.error('Error fetching recurring jobs:', error)
    return NextResponse.json({ error: 'Failed to fetch recurring jobs' }, { status: 500 })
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

    const { data, error } = await supabase
      .from('recurring_jobs')
      .insert([toSnakeCase(dataWithOrg)])
      .select()
      .single()

    if (error) throw error

    return NextResponse.json(toCamelCase(data))
  } catch (error) {
    console.error('Error creating recurring job:', error)
    return NextResponse.json({ error: 'Failed to create recurring job' }, { status: 500 })
  }
}
