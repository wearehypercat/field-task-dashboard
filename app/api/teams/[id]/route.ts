import { NextRequest, NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'
import { toCamelCase, toSnakeCase } from '@/lib/case-converter'

export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const body = await request.json()
    const { id } = params

    const snakeBody = toSnakeCase(body)

    const { data, error } = await supabase
      .from('teams')
      .update(snakeBody)
      .eq('id', id)
      .select()
      .single()

    if (error) {
      console.error('Supabase error updating team:', error)
      throw error
    }

    return NextResponse.json(toCamelCase(data))
  } catch (error) {
    console.error('Error updating team:', error)
    return NextResponse.json({
      error: 'Failed to update team',
      details: error instanceof Error ? error.message : 'Unknown error'
    }, { status: 500 })
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const { id } = params

    const { error } = await supabase
      .from('teams')
      .delete()
      .eq('id', id)

    if (error) {
      console.error('Supabase error deleting team:', error)
      throw error
    }

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Error deleting team:', error)
    return NextResponse.json({
      error: 'Failed to delete team',
      details: error instanceof Error ? error.message : 'Unknown error'
    }, { status: 500 })
  }
}
