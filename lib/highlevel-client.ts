import HighLevel from '@gohighlevel/api-client'
import { convex } from '@/lib/convex-client'
import type { Api } from '@/convex/_generated/api'

// HighLevel client configuration
export interface HighLevelConfig {
  clientId?: string
  clientSecret?: string
  privateIntegrationToken?: string
  locationId?: string
}

// Initialize HighLevel client
export function createHighLevelClient(config: HighLevelConfig) {
  if (config.privateIntegrationToken) {
    // Using Private Integration Token (PIT)
    return new HighLevel({
      privateIntegrationToken: config.privateIntegrationToken
    })
  } else if (config.clientId && config.clientSecret) {
    // Using OAuth 2.0 flow
    return new HighLevel({
      clientId: config.clientId,
      clientSecret: config.clientSecret
    })
  } else {
    throw new Error('Either privateIntegrationToken or clientId/clientSecret must be provided')
  }
}

// Default client instance (will be configured via environment variables)
let ghlClient: HighLevel | null = null

export function getHighLevelClient(): HighLevel {
  if (!ghlClient) {
    const config: HighLevelConfig = {
      clientId: process.env.HIGHLEVEL_CLIENT_ID,
      clientSecret: process.env.HIGHLEVEL_CLIENT_SECRET,
      privateIntegrationToken: process.env.HIGHLEVEL_PRIVATE_TOKEN,
      locationId: process.env.HIGHLEVEL_LOCATION_ID
    }
    
    const sessionStorage: any = convex
      ? (() => {
          let applicationId = ''
          return {
            async init() {},
            async disconnect() {},
            setClientId(clientId: string) {
              applicationId = clientId.split('-')[0]
            },
            async createCollection() {},
            async getCollection() { return null },
            async setSession(resourceId: string, sessionData: any) {
              await convex!.mutation<Api['ghlSessions']['upsert']>('ghlSessions:upsert', {
                applicationId,
                resourceId,
                data: sessionData,
              } as any)
            },
            async getSession(resourceId: string) {
              return await convex!.query<Api['ghlSessions']['getByResource']>('ghlSessions:getByResource', {
                applicationId,
                resourceId,
              } as any)
            },
            async deleteSession() {},
            async getAccessToken(resourceId: string) {
              return await convex!.query<Api['ghlSessions']['getAccessToken']>('ghlSessions:getAccessToken', {
                applicationId,
                resourceId,
              } as any)
            },
            async getRefreshToken() { return null },
          }
        })()
      : undefined

    ghlClient = new HighLevel({
      clientId: config.clientId!,
      clientSecret: config.clientSecret!,
      sessionStorage,
    } as any)
  }
  
  return ghlClient
}

// HighLevel service functions
export class HighLevelService {
  private client: HighLevel
  private locationId: string

  constructor(client: HighLevel, locationId: string) {
    this.client = client
    this.locationId = locationId
  }

  // Contact management
  async getContacts(options?: { limit?: number; skip?: number; query?: string }) {
    try {
      const response = await this.client.contacts.get({
        locationId: this.locationId,
        limit: options?.limit || 100,
        skip: options?.skip || 0,
        query: options?.query
      })
      return response
    } catch (error) {
      console.error('Error fetching HighLevel contacts:', error)
      throw error
    }
  }

  async createContact(contactData: {
    firstName: string
    lastName?: string
    email?: string
    phone?: string
    address1?: string
    city?: string
    state?: string
    postalCode?: string
    country?: string
    companyName?: string
    tags?: string[]
  }) {
    try {
      const response = await this.client.contacts.create({
        locationId: this.locationId,
        ...contactData
      })
      return response
    } catch (error) {
      console.error('Error creating HighLevel contact:', error)
      throw error
    }
  }

  async updateContact(contactId: string, contactData: Partial<{
    firstName: string
    lastName: string
    email: string
    phone: string
    address1: string
    city: string
    state: string
    postalCode: string
    country: string
    companyName: string
    tags: string[]
  }>) {
    try {
      const response = await this.client.contacts.update({
        contactId,
        locationId: this.locationId,
        ...contactData
      })
      return response
    } catch (error) {
      console.error('Error updating HighLevel contact:', error)
      throw error
    }
  }

  // Opportunity management
  async getOpportunities(options?: { limit?: number; skip?: number }) {
    try {
      const response = await this.client.opportunities.get({
        locationId: this.locationId,
        limit: options?.limit || 100,
        skip: options?.skip || 0
      })
      return response
    } catch (error) {
      console.error('Error fetching HighLevel opportunities:', error)
      throw error
    }
  }

  async createOpportunity(opportunityData: {
    title: string
    contactId: string
    pipelineId: string
    stageId: string
    monetaryValue?: number
    notes?: string
  }) {
    try {
      const response = await this.client.opportunities.create({
        locationId: this.locationId,
        ...opportunityData
      })
      return response
    } catch (error) {
      console.error('Error creating HighLevel opportunity:', error)
      throw error
    }
  }

  // Calendar management
  async getCalendars() {
    try {
      const response = await this.client.calendars.get({
        locationId: this.locationId
      })
      return response
    } catch (error) {
      console.error('Error fetching HighLevel calendars:', error)
      throw error
    }
  }

  async getAppointments(options?: {
    calendarId?: string
    startDate?: string
    endDate?: string
    limit?: number
    skip?: number
  }) {
    try {
      const response = await this.client.calendars.getBookings({
        locationId: this.locationId,
        calendarId: options?.calendarId,
        startDate: options?.startDate,
        endDate: options?.endDate,
        limit: options?.limit || 100,
        skip: options?.skip || 0
      } as any)
      return response
    } catch (error) {
      console.error('Error fetching HighLevel appointments:', error)
      throw error
    }
  }

  async getAppointment(appointmentId: string) {
    try {
      const response = await this.client.calendars.getBookingById({
        appointmentId
      } as any)
      return response
    } catch (error) {
      console.error('Error fetching HighLevel appointment:', error)
      throw error
    }
  }

  async createAppointment(appointmentData: {
    calendarId: string
    contactId: string
    startTime: string
    endTime: string
    title?: string
    notes?: string
    appointmentStatus?: string
  }) {
    try {
      const response = await this.client.calendars.createBooking({
        locationId: this.locationId,
        ...appointmentData
      } as any)
      return response
    } catch (error) {
      console.error('Error creating HighLevel appointment:', error)
      throw error
    }
  }

  async updateAppointment(appointmentId: string, appointmentData: {
    startTime?: string
    endTime?: string
    title?: string
    notes?: string
    appointmentStatus?: string
  }) {
    try {
      const response = await this.client.calendars.updateBooking({
        appointmentId,
        ...appointmentData
      } as any)
      return response
    } catch (error) {
      console.error('Error updating HighLevel appointment:', error)
      throw error
    }
  }

  async cancelAppointment(appointmentId: string) {
    try {
      const response = await this.client.calendars.deleteBooking({
        appointmentId
      } as any)
      return response
    } catch (error) {
      console.error('Error canceling HighLevel appointment:', error)
      throw error
    }
  }

  // Conversation/SMS management
  async getConversations(options?: { limit?: number; skip?: number; contactId?: string }) {
    try {
      const response = await this.client.conversations.get({
        locationId: this.locationId,
        limit: options?.limit || 100,
        skip: options?.skip || 0,
        contactId: options?.contactId
      } as any)
      return response
    } catch (error) {
      console.error('Error fetching HighLevel conversations:', error)
      throw error
    }
  }

  async getConversation(conversationId: string) {
    try {
      const response = await this.client.conversations.getById({
        conversationId
      } as any)
      return response
    } catch (error) {
      console.error('Error fetching HighLevel conversation:', error)
      throw error
    }
  }

  async getMessages(conversationId: string, options?: { limit?: number; lastMessageId?: string }) {
    try {
      const response = await this.client.conversations.getMessages({
        conversationId,
        limit: options?.limit || 100,
        lastMessageId: options?.lastMessageId
      } as any)
      return response
    } catch (error) {
      console.error('Error fetching HighLevel messages:', error)
      throw error
    }
  }

  async sendMessage(params: {
    conversationId?: string
    contactId?: string
    type: 'SMS' | 'Email' | 'WhatsApp' | 'GMB' | 'IG' | 'FB'
    message: string
    subject?: string // For email
  }) {
    try {
      const response = await this.client.conversations.createMessage({
        locationId: this.locationId,
        conversationId: params.conversationId,
        contactId: params.contactId,
        type: params.type,
        message: params.message,
        subject: params.subject
      } as any)
      return response
    } catch (error) {
      console.error('Error sending message via HighLevel:', error)
      throw error
    }
  }

  async sendSMS(contactId: string, message: string) {
    return this.sendMessage({
      contactId,
      type: 'SMS',
      message
    })
  }

  // Workflow triggers
  async addContactToWorkflow(contactId: string, workflowId: string) {
    try {
      const response = await this.client.workflows.addContactToWorkflow({
        locationId: this.locationId,
        contactId,
        workflowId
      })
      return response
    } catch (error) {
      console.error('Error adding contact to HighLevel workflow:', error)
      throw error
    }
  }
}

// Factory function to create a HighLevel service instance
export function createHighLevelService(locationId?: string): HighLevelService {
  const client = getHighLevelClient()
  const locId = locationId || process.env.HIGHLEVEL_LOCATION_ID
  
  if (!locId) {
    throw new Error('HighLevel location ID is required')
  }
  
  return new HighLevelService(client, locId)
}