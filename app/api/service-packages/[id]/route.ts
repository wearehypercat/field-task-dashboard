import { NextRequest, NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'
import { toCamelCase, toSnakeCase } from '@/lib/case-converter'

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const { data, error } = await supabase
      .from('service_packages')
      .select('*')
      .eq('id', id)
      .single()

    if (error) throw error

    return NextResponse.json(toCamelCase(data))
  } catch (error) {
    console.error('Error fetching service package:', error)
    return NextResponse.json({ error: 'Failed to fetch service package' }, { status: 500 })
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

    const { data, error } = await supabase
      .from('service_packages')
      .update(snakeBody)
      .eq('id', id)
      .select()
      .single()

    if (error) throw error

    return NextResponse.json(toCamelCase(data))
  } catch (error) {
    console.error('Error updating service package:', error)
    return NextResponse.json({ error: 'Failed to update service package' }, { status: 500 })
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const { error } = await supabase
      .from('service_packages')
      .delete()
      .eq('id', id)

    if (error) throw error

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Error deleting service package:', error)
    return NextResponse.json({ error: 'Failed to delete service package' }, { status: 500 })
  }
}
