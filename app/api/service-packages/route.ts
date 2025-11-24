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

    const { searchParams } = new URL(request.url)
    const isActive = searchParams.get('isActive')

    let query = supabase
      .from('service_packages')
      .select('*')
      .eq('organization_id', organizationId) // Always filter by organization
      .order('sort_order', { ascending: true })

    if (isActive === 'true') {
      query = query.eq('is_active', true)
    }

    const { data, error } = await query

    if (error) throw error

    return NextResponse.json(toCamelCase(data || []))
  } catch (error) {
    console.error('Error fetching service packages:', error)
    return NextResponse.json({ error: 'Failed to fetch service packages' }, { status: 500 })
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

    // Generate ID if not provided and ensure organization_id is set
    const packageWithId = {
      ...body,
      id: body.id || `PKG${Date.now().toString().slice(-6)}`,
      organizationId, // Override any provided organizationId
    }

    const snakeBody = toSnakeCase(packageWithId)

    const { data, error } = await supabase
      .from('service_packages')
      .insert([snakeBody])
      .select()
      .single()

    if (error) {
      console.error('Supabase error creating service package:', error)
      throw error
    }

    return NextResponse.json(toCamelCase(data))
  } catch (error) {
    console.error('Error creating service package:', error)
    return NextResponse.json({
      error: 'Failed to create service package',
      details: error instanceof Error ? error.message : 'Unknown error'
    }, { status: 500 })
  }
}
