import { NextRequest, NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'
import { toCamelCase, toSnakeCase } from '@/lib/case-converter'
import { getCurrentUserOrganizationId } from '@/lib/auth-helpers'

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: jobId } = await params
    const organizationId = await getCurrentUserOrganizationId(request)

    if (!organizationId) {
      return NextResponse.json({ error: 'Unauthorized - no valid session found' }, { status: 401 })
    }

    const { data, error } = await supabase
      .from('job_attachments')
      .select('*')
      .eq('job_id', jobId)
      .eq('organization_id', organizationId)
      .order('created_at', { ascending: false })

    if (error) throw error

    return NextResponse.json(toCamelCase(data || []))
  } catch (error) {
    console.error('Error fetching job attachments:', error)
    return NextResponse.json({ error: 'Failed to fetch job attachments' }, { status: 500 })
  }
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: jobId } = await params
    const organizationId = await getCurrentUserOrganizationId(request)

    if (!organizationId) {
      return NextResponse.json({ error: 'Unauthorized - no valid session found' }, { status: 401 })
    }

    const body = await request.json()

    const attachmentData = toSnakeCase({
      ...body,
      jobId,
      organizationId,
    })

    const { data, error } = await supabase
      .from('job_attachments')
      .insert([attachmentData])
      .select()
      .single()

    if (error) throw error

    return NextResponse.json(toCamelCase(data))
  } catch (error) {
    console.error('Error creating job attachment:', error)
    return NextResponse.json({ error: 'Failed to create job attachment' }, { status: 500 })
  }
}
