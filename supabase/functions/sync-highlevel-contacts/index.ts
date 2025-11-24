import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.39.3'

// HighLevel Contact interface
interface HighLevelContact {
  id: string
  locationId: string
  firstName?: string
  lastName?: string
  name?: string
  email?: string
  phone?: string
  address1?: string
  city?: string
  state?: string
  postalCode?: string
  country?: string
  companyName?: string
  source?: string
  tags?: string[]
  customFields?: Record<string, any>
  dateAdded?: string
  dateUpdated?: string
}

interface HighLevelSearchResponse {
  contacts: HighLevelContact[]
  total: number
  count: number
}

/**
 * Fetch contacts from HighLevel API
 */
async function fetchHighLevelContacts(
  accessToken: string,
  locationId: string,
  query?: string,
  limit: number = 100
): Promise<HighLevelSearchResponse> {
  const params = new URLSearchParams({
    locationId,
    limit: limit.toString(),
  })

  if (query) {
    params.append('query', query)
  }

  const response = await fetch(
    `https://services.leadconnectorhq.com/contacts/?${params.toString()}`,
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
    contacts: data.contacts || [],
    total: data.total || 0,
    count: data.count || 0,
  }
}

/**
 * Map HighLevel contact to Customer model
 */
function mapContactToCustomer(
  contact: HighLevelContact,
  organizationId: string
) {
  const name = contact.name || `${contact.firstName || ''} ${contact.lastName || ''}`.trim() || 'Unknown'

  return {
    organization_id: organizationId,
    highlevel_contact_id: contact.id,
    name,
    email: contact.email || '',
    phone: contact.phone || '',
    address: contact.address1 || '',
    city: contact.city || '',
    state: contact.state || '',
    zip_code: contact.postalCode || '',
    type: contact.companyName ? 'Commercial' : 'Residential',
    status: 'Active',
    last_synced_at: new Date().toISOString(),
    total_jobs: 0,
    total_revenue: 0,
    notes: contact.source ? `Source: ${contact.source}` : null,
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
    const { accessToken, locationId, organizationId, query } = await req.json()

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

    // Fetch contacts from HighLevel
    console.log(`Fetching contacts from HighLevel for location: ${locationId}`)
    const { contacts, total } = await fetchHighLevelContacts(accessToken, locationId, query)
    console.log(`Fetched ${contacts.length} contacts from HighLevel`)

    let synced = 0
    const errors: string[] = []

    // Sync each contact to database
    for (const contact of contacts) {
      try {
        const customerData = mapContactToCustomer(contact, organizationId)

        // Check if customer already exists by highlevel_contact_id
        const { data: existingCustomers, error: checkError } = await supabase
          .from('customers')
          .select('id, total_jobs, total_revenue, last_service_date')
          .eq('highlevel_contact_id', contact.id)
          .eq('organization_id', organizationId)

        if (checkError) throw checkError

        if (existingCustomers && existingCustomers.length > 0) {
          // Update existing customer
          const existingCustomer = existingCustomers[0]
          const { error: updateError } = await supabase
            .from('customers')
            .update({
              ...customerData,
              // Preserve local data
              total_jobs: existingCustomer.total_jobs,
              total_revenue: existingCustomer.total_revenue,
              last_service_date: existingCustomer.last_service_date,
              updated_at: new Date().toISOString(),
            })
            .eq('id', existingCustomer.id)

          if (updateError) throw updateError
        } else {
          // Create new customer
          const { error: insertError } = await supabase
            .from('customers')
            .insert([customerData])

          if (insertError) throw insertError
        }

        synced++
      } catch (error) {
        console.error(`Error syncing contact ${contact.id}:`, error)
        errors.push(`Failed to sync ${contact.name || contact.id}`)
      }
    }

    console.log(`Successfully synced ${synced} contacts`)

    return new Response(
      JSON.stringify({
        success: true,
        synced,
        total,
        errors,
        message: `Successfully synced ${synced} of ${contacts.length} contacts from HighLevel`,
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
        error: error.message || 'Failed to sync contacts from HighLevel',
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
