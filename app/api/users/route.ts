import { NextRequest, NextResponse } from 'next/server'
import { supabaseServer } from '@/lib/supabase-server'
import { toCamelCase, toSnakeCase } from '@/lib/case-converter'

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const organizationId = searchParams.get('organizationId')
    const highlevelUserId = searchParams.get('highlevelUserId')

    let query = supabaseServer
      .from('users')
      .select('*')
      .order('name', { ascending: true })

    if (organizationId) {
      query = query.eq('organization_id', organizationId)
    }

    if (highlevelUserId) {
      query = query.eq('highlevel_user_id', highlevelUserId)
    }

    const { data, error } = await query

    if (error) throw error

    return NextResponse.json(toCamelCase(data || []))
  } catch (error: any) {
    console.error('Error fetching users:', error)
    return NextResponse.json({
      error: 'Failed to fetch users',
      details: error.message,
      hint: error.hint || 'Check if SUPABASE_SERVICE_ROLE_KEY is set in environment variables'
    }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const snakeBody = toSnakeCase(body)

    const { data, error } = await supabaseServer
      .from('users')
      .insert([snakeBody])
      .select()
      .single()

    if (error) throw error

    return NextResponse.json(toCamelCase(data))
  } catch (error: any) {
    console.error('Error creating user:', error)
    return NextResponse.json({
      error: 'Failed to create user',
      details: error.message
    }, { status: 500 })
  }
}
