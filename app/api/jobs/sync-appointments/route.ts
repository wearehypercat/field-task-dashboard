import { NextRequest, NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'
import { getValidHighLevelToken } from '@/lib/highlevel-token-refresh'
import { createHighLevelService } from '@/lib/highlevel-client'
import { getCurrentUserOrganizationId } from '@/lib/auth-helpers'
import { toSnakeCase } from '@/lib/case-converter'

export async function POST(request: NextRequest) {
  try {
    const organizationId = await getCurrentUserOrganizationId(request)

    if (!organizationId) {
      return NextResponse.json({ error: 'Unauthorized - no valid session found' }, { status: 401 })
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

    // Create HighLevel service
    const ghl = createHighLevelService(locationId)

    // Get date range for appointments (last 30 days to next 90 days)
    const startDate = new Date()
    startDate.setDate(startDate.getDate() - 30)
    const endDate = new Date()
    endDate.setDate(endDate.getDate() + 90)

    // Fetch appointments from HighLevel
    console.log('[Sync] Fetching appointments from HighLevel...')
    const appointmentsResponse = await ghl.getAppointments({
      startDate: startDate.toISOString(),
      endDate: endDate.toISOString(),
      limit: 200
    })

    const appointments = appointmentsResponse?.appointments || appointmentsResponse?.bookings || []
    console.log(`[Sync] Found ${appointments.length} appointments`)

    let syncedCount = 0
    let updatedCount = 0

    // Sync each appointment to jobs table
    for (const appointment of appointments) {
      const appointmentId = appointment.id

      // Check if job exists for this appointment
      const { data: existing } = await supabase
        .from('jobs')
        .select('id')
        .eq('highlevel_appointment_id', appointmentId)
        .single()

      // Map appointment to job data
      const jobData = {
        highlevel_appointment_id: appointmentId,
        organization_id: organizationId,
        customer_name: appointment.contactName || appointment.title || 'Unknown Customer',
        customer_phone: appointment.contactPhone || null,
        address: appointment.address || 'No address provided',
        job_type: 'Maintenance', // Default, could be customized
        service_type: null,
        status: mapAppointmentStatus(appointment.appointmentStatus),
        scheduled_date: appointment.startTime,
        estimated_duration: calculateDuration(appointment.startTime, appointment.endTime),
        assigned_team: null,
        assigned_tech: null,
        notes: appointment.notes || null,
        priority: 'Medium',
        is_whole_day: false,
        customer_notified: true, // Assume HighLevel notifies
        tech_en_route: false,
      }

      // Try to find matching customer by HighLevel contact ID
      if (appointment.contactId) {
        const { data: customer } = await supabase
          .from('customers')
          .select('id, name, phone')
          .eq('highlevel_contact_id', appointment.contactId)
          .single()

        if (customer) {
          jobData.customer_name = customer.name
          jobData.customer_phone = customer.phone
        }
      }

      if (existing) {
        // Update existing job
        await supabase
          .from('jobs')
          .update(toSnakeCase(jobData))
          .eq('id', existing.id)

        updatedCount++
      } else {
        // Generate job ID
        jobData.id = `JOB${Date.now().toString().slice(-6)}`

        // Insert new job
        await supabase
          .from('jobs')
          .insert([toSnakeCase(jobData)])

        syncedCount++
      }
    }

    return NextResponse.json({
      success: true,
      message: `Synced ${syncedCount} new appointments, updated ${updatedCount}`,
      summary: {
        synced: syncedCount,
        updated: updatedCount,
        total: appointments.length
      }
    })

  } catch (error: any) {
    console.error('[Sync] Error syncing appointments:', error)
    return NextResponse.json({
      error: error.message || 'Failed to sync appointments'
    }, { status: 500 })
  }
}

// Helper function to map HighLevel appointment status to job status
function mapAppointmentStatus(appointmentStatus: string): string {
  const statusMap: Record<string, string> = {
    'confirmed': 'Scheduled',
    'showed': 'In-Progress',
    'noshow': 'Cancelled',
    'cancelled': 'Cancelled',
    'completed': 'Completed',
    'rescheduled': 'Scheduled',
    'pending': 'Scheduled',
  }

  return statusMap[appointmentStatus?.toLowerCase()] || 'Scheduled'
}

// Helper function to calculate duration in hours
function calculateDuration(startTime: string, endTime: string): number {
  const start = new Date(startTime)
  const end = new Date(endTime)
  const diffMs = end.getTime() - start.getTime()
  const diffHours = diffMs / (1000 * 60 * 60)
  return Math.max(0.5, Math.round(diffHours * 2) / 2) // Round to nearest 0.5 hour
}
