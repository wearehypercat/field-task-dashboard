import { NextRequest, NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'
import { getValidHighLevelToken } from '@/lib/highlevel-token-refresh'
import { createHighLevelService } from '@/lib/highlevel-client'
import { toCamelCase } from '@/lib/case-converter'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { jobId, calendarId } = body

    if (!jobId) {
      return NextResponse.json({ error: 'Job ID is required' }, { status: 400 })
    }

    // Get job from database
    const { data: job, error: jobError } = await supabase
      .from('jobs')
      .select('*')
      .eq('id', jobId)
      .single()

    if (jobError || !job) {
      return NextResponse.json({ error: 'Job not found' }, { status: 404 })
    }

    // Get HighLevel access token
    const tokenData = await getValidHighLevelToken()

    if (!tokenData) {
      return NextResponse.json({
        error: 'HighLevel authentication required',
        needsAuth: true
      }, { status: 401 })
    }

    const { accessToken, locationId } = tokenData
    const ghl = createHighLevelService(locationId)

    // Get customer's HighLevel contact ID
    let highLevelContactId = null

    if (job.customer_id) {
      const { data: customer } = await supabase
        .from('customers')
        .select('highlevel_contact_id')
        .eq('id', job.customer_id)
        .single()

      highLevelContactId = customer?.highlevel_contact_id
    }

    if (!highLevelContactId) {
      return NextResponse.json({
        error: 'Cannot create appointment - no HighLevel contact ID found for customer'
      }, { status: 400 })
    }

    // Get calendar ID - either from request or fetch first available calendar
    let selectedCalendarId = calendarId

    if (!selectedCalendarId) {
      const calendarsResponse = await ghl.getCalendars()
      const calendars = calendarsResponse?.calendars || []

      if (calendars.length === 0) {
        return NextResponse.json({
          error: 'No calendars available in HighLevel'
        }, { status: 400 })
      }

      selectedCalendarId = calendars[0].id
    }

    // Calculate end time based on estimated duration
    const startTime = new Date(job.scheduled_date)
    const endTime = new Date(startTime)
    const duration = job.estimated_duration || job.estimated_hours || 2
    endTime.setHours(endTime.getHours() + duration)

    // Create appointment in HighLevel
    const appointmentResponse = await ghl.createAppointment({
      calendarId: selectedCalendarId,
      contactId: highLevelContactId,
      startTime: startTime.toISOString(),
      endTime: endTime.toISOString(),
      title: `${job.job_type} - ${job.customer_name}`,
      notes: job.notes || `Job ID: ${job.id}\nAddress: ${job.address}`,
      appointmentStatus: 'confirmed'
    })

    // Update job with HighLevel appointment ID
    if (appointmentResponse?.id || appointmentResponse?.appointmentId) {
      await supabase
        .from('jobs')
        .update({ highlevel_appointment_id: appointmentResponse.id || appointmentResponse.appointmentId })
        .eq('id', jobId)
    }

    return NextResponse.json({
      success: true,
      message: 'Appointment created in HighLevel',
      appointment: appointmentResponse,
      calendarId: selectedCalendarId
    })

  } catch (error: any) {
    console.error('Error creating HighLevel appointment:', error)
    return NextResponse.json({
      error: error.message || 'Failed to create appointment'
    }, { status: 500 })
  }
}
