/**
 * HighLevel Contacts Integration
 *
 * Syncs contacts from HighLevel to local database for faster access
 * HighLevel is the source of truth for customer data
 */

export interface HighLevelContact {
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

export interface HighLevelSearchResponse {
  contacts: HighLevelContact[]
  total: number
  count: number
}

/**
 * Search/fetch contacts from HighLevel API
 */
export async function searchHighLevelContacts(
  accessToken: string,
  locationId: string,
  query?: string,
  limit: number = 100
): Promise<HighLevelSearchResponse> {
  try {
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
  } catch (error) {
    console.error('Error fetching HighLevel contacts:', error)
    throw error
  }
}

/**
 * Get a single contact by ID from HighLevel
 */
export async function getHighLevelContact(
  accessToken: string,
  contactId: string
): Promise<HighLevelContact | null> {
  try {
    const response = await fetch(
      `https://services.leadconnectorhq.com/contacts/${contactId}`,
      {
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Version': '2021-07-28',
          'Content-Type': 'application/json',
        },
      }
    )

    if (!response.ok) {
      if (response.status === 404) return null
      throw new Error(`HighLevel API error: ${response.statusText}`)
    }

    const data = await response.json()
    return data.contact || null
  } catch (error) {
    console.error('Error fetching HighLevel contact:', error)
    throw error
  }
}

/**
 * Map HighLevel contact to our Customer model
 */
export function mapHighLevelContactToCustomer(
  contact: HighLevelContact,
  organizationId: string
) {
  const name = contact.name || `${contact.firstName || ''} ${contact.lastName || ''}`.trim() || 'Unknown'

  return {
    organizationId,
    highlevelContactId: contact.id,
    name,
    email: contact.email || '',
    phone: contact.phone || '',
    address: contact.address1 || '',
    city: contact.city || '',
    state: contact.state || '',
    zipCode: contact.postalCode || '',
    type: contact.companyName ? 'Commercial' as const : 'Residential' as const,
    status: 'Active' as const,
    lastSyncedAt: new Date().toISOString(),
    totalJobs: 0,
    totalRevenue: 0,
    notes: contact.source ? `Source: ${contact.source}` : undefined,
  }
}

/**
 * Sync contacts from HighLevel to database
 * Returns the number of contacts synced
 */
export async function syncHighLevelContacts(
  accessToken: string,
  locationId: string,
  organizationId: string,
  query?: string
): Promise<{ synced: number; errors: string[] }> {
  const errors: string[] = []
  let synced = 0

  try {
    // Fetch contacts from HighLevel
    const { contacts } = await searchHighLevelContacts(accessToken, locationId, query)

    // Sync each contact to database
    for (const contact of contacts) {
      try {
        const customerData = mapHighLevelContactToCustomer(contact, organizationId)

        // Check if customer already exists by highlevel_contact_id
        const checkResponse = await fetch(
          `/api/customers?highlevelContactId=${contact.id}`
        )
        const existingCustomers = await checkResponse.json()

        if (existingCustomers.length > 0) {
          // Update existing customer
          const existingCustomer = existingCustomers[0]
          await fetch(`/api/customers/${existingCustomer.id}`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              ...customerData,
              // Preserve existing data
              totalJobs: existingCustomer.totalJobs,
              totalRevenue: existingCustomer.totalRevenue,
              lastServiceDate: existingCustomer.lastServiceDate,
            }),
          })
        } else {
          // Create new customer
          await fetch('/api/customers', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(customerData),
          })
        }

        synced++
      } catch (error) {
        console.error(`Error syncing contact ${contact.id}:`, error)
        errors.push(`Failed to sync ${contact.name || contact.id}`)
      }
    }

    return { synced, errors }
  } catch (error) {
    console.error('Error in syncHighLevelContacts:', error)
    throw error
  }
}
