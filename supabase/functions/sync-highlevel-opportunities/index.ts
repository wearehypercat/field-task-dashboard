import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.39.3'

interface HighLevelOpportunity {
  id: string
  name: string
  pipelineId: string
  pipelineStageId: string
  assignedTo?: string
  monetaryValue?: number
  status: string
  source?: string
  contactId: string
  locationId: string
  customFields?: Record<string, any>
  notes?: string
  dateAdded: string
  dateUpdated?: string
}

interface HighLevelOpportunitiesResponse {
  opportunities: HighLevelOpportunity[]
  total: number
}

/**
 * Fetch opportunities from HighLevel API
 */
async function fetchHighLevelOpportunities(
  accessToken: string,
  locationId: string,
  pipelineId?: string
): Promise<HighLevelOpportunitiesResponse> {
  const params = new URLSearchParams({
    locationId,
    limit: '100',
  })

  if (pipelineId) {
    params.append('pipelineId', pipelineId)
  }

  const response = await fetch(
    `https://services.leadconnectorhq.com/opportunities/search?${params.toString()}`,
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
    opportunities: data.opportunities || [],
    total: data.total || 0,
  }
}

/**
 * Map HighLevel opportunity status to job status
 */
function mapOpportunityStatusToJobStatus(status: string): string {
  const statusMap: Record<string, string> = {
    'open': 'Scheduled',
    'won': 'Completed',
    'lost': 'Cancelled',
    'abandoned': 'Cancelled',
  }
  return statusMap[status?.toLowerCase()] || 'Scheduled'
}

/**
 * Map HighLevel opportunity to Job model
 */
function mapOpportunityToJob(
  opportunity: HighLevelOpportunity,
  organizationId: string,
  customerData?: any
) {
  return {
    organization_id: organizationId,
    highlevel_opportunity_id: opportunity.id,
    job_type: 'Quote', // Opportunities typically start as quotes
    status: mapOpportunityStatusToJobStatus(opportunity.status),
    customer_name: customerData?.name || 'Unknown Customer',
    customer_phone: customerData?.phone || '',
    address: customerData?.address || '',
    scheduled_date: new Date(opportunity.dateAdded).toISOString(),
    assigned_tech: opportunity.assignedTo || null,
    notes: opportunity.notes || `Opportunity: ${opportunity.name}`,
    background: opportunity.source ? `Source: ${opportunity.source}` : null,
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
    const { accessToken, locationId, organizationId, pipelineId } = await req.json()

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

    // Fetch opportunities from HighLevel
    console.log(`Fetching opportunities from HighLevel for location: ${locationId}`)
    const { opportunities, total } = await fetchHighLevelOpportunities(
      accessToken,
      locationId,
      pipelineId
    )
    console.log(`Fetched ${opportunities.length} opportunities from HighLevel`)

    let synced = 0
    const errors: string[] = []

    // Sync each opportunity to database
    for (const opportunity of opportunities) {
      try {
        // Try to get customer data if we have a contactId
        let customerData = null
        if (opportunity.contactId) {
          const { data: customer } = await supabase
            .from('customers')
            .select('name, phone, address')
            .eq('highlevel_contact_id', opportunity.contactId)
            .eq('organization_id', organizationId)
            .single()

          customerData = customer
        }

        const jobData = mapOpportunityToJob(opportunity, organizationId, customerData)

        // Check if job already exists by highlevel_opportunity_id
        const { data: existingJobs, error: checkError } = await supabase
          .from('jobs')
          .select('id, status, notes')
          .eq('highlevel_opportunity_id', opportunity.id)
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
        console.error(`Error syncing opportunity ${opportunity.id}:`, error)
        errors.push(`Failed to sync ${opportunity.name || opportunity.id}`)
      }
    }

    console.log(`Successfully synced ${synced} opportunities`)

    return new Response(
      JSON.stringify({
        success: true,
        synced,
        total,
        errors,
        message: `Successfully synced ${synced} of ${opportunities.length} opportunities from HighLevel`,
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
        error: error.message || 'Failed to sync opportunities from HighLevel',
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
