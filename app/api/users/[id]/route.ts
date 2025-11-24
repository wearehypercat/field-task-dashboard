import { NextRequest, NextResponse } from 'next/server'
import { supabaseServer } from '@/lib/supabase-server'
import { toCamelCase, toSnakeCase } from '@/lib/case-converter'

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const { data, error } = await supabaseServer
      .from('users')
      .select('*')
      .eq('id', id)
      .single()

    if (error) throw error

    return NextResponse.json(toCamelCase(data))
  } catch (error: any) {
    console.error('Error fetching user:', error)
    return NextResponse.json({
      error: 'Failed to fetch user',
      details: error.message
    }, { status: 500 })
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const body = await request.json()
    const snakeBody = toSnakeCase(body)

    const { data, error } = await supabaseServer
      .from('users')
      .update(snakeBody)
      .eq('id', id)
      .select()
      .single()

    if (error) throw error

    return NextResponse.json(toCamelCase(data))
  } catch (error: any) {
    console.error('Error updating user:', error)
    return NextResponse.json({
      error: 'Failed to update user',
      details: error.message
    }, { status: 500 })
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const { error } = await supabaseServer
      .from('users')
      .delete()
      .eq('id', id)

    if (error) throw error

    return NextResponse.json({ success: true })
  } catch (error: any) {
    console.error('Error deleting user:', error)
    return NextResponse.json({
      error: 'Failed to delete user',
      details: error.message
    }, { status: 500 })
  }
}
