import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.39.3'

interface HighLevelAppointment {
  id: string
  calendarId: string
  contactId: string
  locationId: string
  title?: string
  appointmentStatus: string
  assignedUserId?: string
  address?: string
  startTime: string
  endTime: string
  notes?: string
  source?: string
  dateAdded: string
  dateUpdated?: string
}

interface HighLevelAppointmentsResponse {
  events: HighLevelAppointment[]
  total: number
}

/**
 * Fetch appointments from HighLevel API
 */
async function fetchHighLevelAppointments(
  accessToken: string,
  locationId: string,
  startDate?: string,
  endDate?: string
): Promise<HighLevelAppointmentsResponse> {
  // Default to next 30 days if no dates provided
  const now = new Date()
  const thirtyDaysLater = new Date()
  thirtyDaysLater.setDate(thirtyDaysLater.getDate() + 30)

  const params = new URLSearchParams({
    locationId,
    startDate: startDate || now.toISOString(),
    endDate: endDate || thirtyDaysLater.toISOString(),
  })

  const response = await fetch(
    `https://services.leadconnectorhq.com/calendars/events?${params.toString()}`,
    {
      headers: {
        'Authorization': `Bearer ${accessToken}`,
        'Version': '2021-07-28',
        'Content-Type': 'application/json',
      },
    }
  )

  if (!response.ok) {
    throw new Error(`HighLevel API error: ${response.statusText}`)
  }

  const data = await response.json()

  return {
    events: data.events || [],
    total: data.total || 0,
  }
}

/**
 * Map HighLevel appointment status to job status
 */
function mapAppointmentStatusToJobStatus(status: string): string {
  const statusMap: Record<string, string> = {
    'confirmed': 'Scheduled',
    'showed': 'In-Progress',
    'noshow': 'Cancelled',
    'cancelled': 'Cancelled',
    'invalid': 'Cancelled',
  }
  return statusMap[status?.toLowerCase()] || 'Scheduled'
}

/**
 * Map HighLevel appointment to Job model
 */
function mapAppointmentToJob(
  appointment: HighLevelAppointment,
  organizationId: string,
  customerData?: any
) {
  // Calculate duration in hours
  const startTime = new Date(appointment.startTime)
  const endTime = new Date(appointment.endTime)
  const durationMs = endTime.getTime() - startTime.getTime()
  const durationHours = durationMs / (1000 * 60 * 60)

  return {
    organization_id: organizationId,
    highlevel_appointment_id: appointment.id,
    job_type: 'Maintenance', // Appointments are typically scheduled maintenance
    status: mapAppointmentStatusToJobStatus(appointment.appointmentStatus),
    customer_name: customerData?.name || 'Unknown Customer',
    customer_phone: customerData?.phone || '',
    address: appointment.address || customerData?.address || '',
    scheduled_date: appointment.startTime,
    assigned_tech: appointment.assignedUserId || null,
    estimated_duration: durationHours,
    notes: appointment.notes || appointment.title || 'Scheduled appointment',
    background: appointment.source ? `Source: ${appointment.source}` : null,
    last_synced_at: new Date().toISOString(),
  }
}

serve(async (req) => {
  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response(null, {
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'POST',
        'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
      },
    })
  }

  try {
    // Parse request body
    const { accessToken, locationId, organizationId, startDate, endDate } = await req.json()

    if (!accessToken || !locationId || !organizationId) {
      return new Response(
        JSON.stringify({
          error: 'Missing required fields: accessToken, locationId, organizationId',
        }),
        {
          status: 400,
          headers: { 'Content-Type': 'application/json' },
        }
      )
    }

    // Initialize Supabase client
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    const supabase = createClient(supabaseUrl, supabaseServiceKey)

    // Fetch appointments from HighLevel
    console.log(`Fetching appointments from HighLevel for location: ${locationId}`)
    const { events, total } = await fetchHighLevelAppointments(
      accessToken,
      locationId,
      startDate,
      endDate
    )
    console.log(`Fetched ${events.length} appointments from HighLevel`)

    let synced = 0
    const errors: string[] = []

    // Sync each appointment to database
    for (const appointment of events) {
      try {
        // Try to get customer data if we have a contactId
        let customerData = null
        if (appointment.contactId) {
          const { data: customer } = await supabase
            .from('customers')
            .select('name, phone, address')
            .eq('highlevel_contact_id', appointment.contactId)
            .eq('organization_id', organizationId)
            .single()

          customerData = customer
        }

        const jobData = mapAppointmentToJob(appointment, organizationId, customerData)

        // Check if job already exists by highlevel_appointment_id
        const { data: existingJobs, error: checkError } = await supabase
          .from('jobs')
          .select('id')
          .eq('highlevel_appointment_id', appointment.id)
          .eq('organization_id', organizationId)

        if (checkError) throw checkError

        if (existingJobs && existingJobs.length > 0) {
          // Update existing job
          const existingJob = existingJobs[0]
          const { error: updateError } = await supabase
            .from('jobs')
            .update({
              ...jobData,
              updated_at: new Date().toISOString(),
            })
            .eq('id', existingJob.id)

          if (updateError) throw updateError
        } else {
          // Create new job
          const { error: insertError } = await supabase
            .from('jobs')
            .insert([jobData])

          if (insertError) throw insertError
        }

        synced++
      } catch (error) {
        console.error(`Error syncing appointment ${appointment.id}:`, error)
        errors.push(`Failed to sync ${appointment.title || appointment.id}`)
      }
    }

    console.log(`Successfully synced ${synced} appointments`)

    return new Response(
      JSON.stringify({
        success: true,
        synced,
        total,
        errors,
        message: `Successfully synced ${synced} of ${events.length} appointments from HighLevel`,
      }),
      {
        status: 200,
        headers: {
          'Content-Type': 'application/json',
          'Access-Control-Allow-Origin': '*',
        },
      }
    )
  } catch (error) {
    console.error('Error in sync function:', error)
    return new Response(
      JSON.stringify({
        error: error.message || 'Failed to sync appointments from HighLevel',
      }),
      {
        status: 500,
        headers: {
          'Content-Type': 'application/json',
          'Access-Control-Allow-Origin': '*',
        },
      }
    )
  }
})
