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

    let query = supabase
      .from('service_types')
      .select('*')
      .eq('organization_id', organizationId) // Always filter by organization
      .order('sort_order', { ascending: true })

    const { data, error } = await query

    if (error) throw error

    return NextResponse.json(toCamelCase(data || []))
  } catch (error) {
    console.error('Error fetching service types:', error)
    return NextResponse.json({ error: 'Failed to fetch service types' }, { status: 500 })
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
      .from('service_types')
      .insert([snakeBody])
      .select()
      .single()

    if (error) {
      console.error('Supabase error creating service type:', error)
      throw error
    }

    return NextResponse.json(toCamelCase(data))
  } catch (error) {
    console.error('Error creating service type:', error)
    return NextResponse.json({
      error: 'Failed to create service type',
      details: error instanceof Error ? error.message : 'Unknown error'
    }, { status: 500 })
  }
}
