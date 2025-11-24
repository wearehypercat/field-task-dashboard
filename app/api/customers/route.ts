import { NextRequest, NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'
import { supabaseServer } from '@/lib/supabase-server'
import { toCamelCase, toSnakeCase } from '@/lib/case-converter'
import { getCurrentUserOrganizationId } from '@/lib/auth-helpers'
import { getValidHighLevelToken } from '@/lib/highlevel-token-refresh'

export async function GET(request: NextRequest) {
  try {
    // Get current user's organization ID for data isolation
    const organizationId = await getCurrentUserOrganizationId(request)

    if (!organizationId) {
      return NextResponse.json({ error: 'Unauthorized - no valid session found' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const highlevelContactId = searchParams.get('highlevelContactId')

    let query = supabase
      .from('customers')
      .select('*')
      .eq('organization_id', organizationId) // Always filter by organization
      .order('created_at', { ascending: false })

    if (highlevelContactId) {
      query = query.eq('highlevel_contact_id', highlevelContactId)
    }

    const { data, error } = await query

    if (error) throw error

    return NextResponse.json(toCamelCase(data || []))
  } catch (error) {
    console.error('Error fetching customers:', error)
    return NextResponse.json({ error: 'Failed to fetch customers' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    // Get current user's organization ID for data isolation
    const organizationId = await getCurrentUserOrganizationId(request)

    if (!organizationId) {
      return NextResponse.json({ error: 'Unauthorized - no valid session found' }, { status: 401 })
    }

    const body = await request.json()

    // Ensure organization_id is set to current user's organization
    const dataWithOrg = {
      ...body,
      organizationId, // Override any provided organizationId
    }

    // First, insert into our database
    const { data, error } = await supabase
      .from('customers')
      .insert([toSnakeCase(dataWithOrg)])
      .select()
      .single()

    if (error) throw error

    // Then, sync to HighLevel if OAuth session is available
    try {
      // Get a valid HighLevel access token (auto-refreshes if expired)
      const tokenData = await getValidHighLevelToken()

      if (tokenData) {
        const { accessToken, locationId } = tokenData

        if (locationId) {
        const highlevelContact = {
          firstName: data.name.split(' ')[0] || data.name,
          lastName: data.name.split(' ').slice(1).join(' ') || '',
          email: data.email,
          phone: data.phone,
          address1: data.address,
          city: data.city,
          state: data.state,
          postalCode: data.zip_code,
          type: data.type?.toLowerCase() || 'residential',
          source: 'field-task-dashboard',
        }

        const hlResponse = await fetch(
          `https://services.leadconnectorhq.com/contacts/`,
          {
            method: 'POST',
            headers: {
              'Authorization': `Bearer ${accessToken}`,
              'Content-Type': 'application/json',
              'Version': '2021-07-28', // Required by HighLevel API
            },
            body: JSON.stringify({
              ...highlevelContact,
              locationId,
            }),
          }
        )

        if (hlResponse.ok) {
          const hlData = await hlResponse.json()

          // Update customer with HighLevel contact ID
          const { data: updatedData, error: updateError } = await supabase
            .from('customers')
            .update({ highlevel_contact_id: hlData.contact.id })
            .eq('id', data.id)
            .select()
            .single()

          if (!updateError) {
            console.log(`✅ Customer synced to HighLevel: ${hlData.contact.id}`)
            return NextResponse.json(toCamelCase(updatedData))
          }
        } else {
          console.warn('Failed to sync customer to HighLevel:', await hlResponse.text())
        }
        } // Close if (locationId)
      } // Close if (accessToken)
    } catch (syncError) {
      // Don't fail the entire request if HighLevel sync fails
      console.error('Error syncing to HighLevel:', syncError)
    }

    return NextResponse.json(toCamelCase(data))
  } catch (error) {
    console.error('Error creating customer:', error)
    return NextResponse.json({ error: 'Failed to create customer' }, { status: 500 })
  }
}
