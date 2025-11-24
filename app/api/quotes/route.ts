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
    const status = searchParams.get('status')

    let query = supabase
      .from('quotes')
      .select('*')
      .eq('organization_id', organizationId) // Always filter by organization
      .order('created_at', { ascending: false })

    if (status) {
      query = query.eq('status', status)
    }

    const { data, error } = await query

    if (error) throw error

    return NextResponse.json(toCamelCase(data || []))
  } catch (error) {
    console.error('Error fetching quotes:', error)
    return NextResponse.json({ error: 'Failed to fetch quotes' }, { status: 500 })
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
    const quoteWithId = {
      ...body,
      id: body.id || `QT${Date.now().toString().slice(-8)}`,
      organizationId, // Override any provided organizationId
    }

    const snakeBody = toSnakeCase(quoteWithId)

    const { data, error } = await supabase
      .from('quotes')
      .insert([snakeBody])
      .select()
      .single()

    if (error) {
      console.error('Supabase error creating quote:', error)
      throw error
    }

    return NextResponse.json(toCamelCase(data))
  } catch (error) {
    console.error('Error creating quote:', error)
    return NextResponse.json({
      error: 'Failed to create quote',
      details: error instanceof Error ? error.message : 'Unknown error'
    }, { status: 500 })
  }
}
