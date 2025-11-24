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
      .from('jobs')
      .select('*')
      .eq('organization_id', organizationId)
      .order('scheduled_date', { ascending: false })

    if (error) throw error

    return NextResponse.json(toCamelCase(data || []))
  } catch (error) {
    console.error('Error fetching jobs:', error)
    return NextResponse.json({ error: 'Failed to fetch jobs' }, { status: 500 })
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

    // Convert undefined to null for database compatibility
    const cleanBody = Object.fromEntries(
      Object.entries({
        ...body,
        organizationId, // Override any provided organizationId
      }).map(([key, value]) => [key, value === undefined ? null : value])
    )

    // Ensure organization_id is set to current user's organization
    const snakeBody = toSnakeCase(cleanBody)

    const { data, error } = await supabase
      .from('jobs')
      .insert([snakeBody])
      .select()
      .single()

    if (error) {
      console.error('Supabase error creating job:', error)
      throw error
    }

    return NextResponse.json(toCamelCase(data))
  } catch (error) {
    console.error('Error creating job:', error)
    const message = error instanceof Error ? error.message : 'Failed to create job'
    return NextResponse.json({ error: 'Failed to create job', details: message }, { status: 500 })
  }
}
