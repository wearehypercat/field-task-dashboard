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
      .from('quotes')
      .update(snakeBody)
      .eq('id', id)
      .select()
      .single()

    if (error) {
      console.error('Supabase error updating quote:', error)
      throw error
    }

    return NextResponse.json(toCamelCase(data))
  } catch (error) {
    console.error('Error updating quote:', error)
    return NextResponse.json({
      error: 'Failed to update quote',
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
      .from('quotes')
      .delete()
      .eq('id', id)

    if (error) {
      console.error('Supabase error deleting quote:', error)
      throw error
    }

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Error deleting quote:', error)
    return NextResponse.json({
      error: 'Failed to delete quote',
      details: error instanceof Error ? error.message : 'Unknown error'
    }, { status: 500 })
  }
}
