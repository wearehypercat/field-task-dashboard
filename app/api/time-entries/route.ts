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
    const employeeId = searchParams.get('employeeId')
    const status = searchParams.get('status')
    const startDate = searchParams.get('startDate')
    const endDate = searchParams.get('endDate')

    let query = supabase
      .from('time_entries')
      .select('*')
      .eq('organization_id', organizationId) // Always filter by organization
      .order('date', { ascending: false })
      .order('clock_in', { ascending: false })

    if (employeeId) {
      query = query.eq('employee_id', employeeId)
    }

    if (status) {
      query = query.eq('status', status)
    }

    if (startDate) {
      query = query.gte('date', startDate)
    }

    if (endDate) {
      query = query.lte('date', endDate)
    }

    const { data, error } = await query

    if (error) throw error

    return NextResponse.json(toCamelCase(data || []))
  } catch (error) {
    console.error('Error fetching time entries:', error)
    return NextResponse.json({ error: 'Failed to fetch time entries' }, { status: 500 })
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
    const entryWithId = {
      ...body,
      id: body.id || `TE${Date.now().toString().slice(-8)}`,
      organizationId, // Override any provided organizationId
    }

    const snakeBody = toSnakeCase(entryWithId)

    const { data, error } = await supabase
      .from('time_entries')
      .insert([snakeBody])
      .select()
      .single()

    if (error) {
      console.error('Supabase error creating time entry:', error)
      throw error
    }

    return NextResponse.json(toCamelCase(data))
  } catch (error) {
    console.error('Error creating time entry:', error)
    return NextResponse.json({
      error: 'Failed to create time entry',
      details: error instanceof Error ? error.message : 'Unknown error'
    }, { status: 500 })
  }
}
