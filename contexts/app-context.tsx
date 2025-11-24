"use client"

import React, { createContext, useContext, useState, useEffect, useMemo, ReactNode } from 'react'
import { Job } from '@/types/job'
import { Customer } from '@/types/customer'
import { Organization } from '@/types/organization'
import { Property } from '@/types/property'
import { RecurringJob } from '@/types/recurring-job'
import { Conversation, Message } from '@/types/conversation'
import { User } from '@/types/user'
import { ServicePackage } from '@/types/service-package'
import { Quote } from '@/types/quote'
import { TimeEntry } from '@/types/time-entry'
import { JobType, ServiceType, Team, Technician, Priority, GeneralSettings } from '@/types/settings'
import { mockJobTypes, mockServiceTypes, mockTeams, mockPriorities, mockGeneralSettings } from '@/data/mock-settings'

interface AppState {
  // Jobs
  jobs: Job[]
  addJob: (job: Omit<Job, 'id'>) => void
  updateJob: (id: string, updates: Partial<Job>) => void
  deleteJob: (id: string) => void
  createJobFromRecurring: (recurringJob: RecurringJob) => Job
  
  // Recurring Jobs
  recurringJobs: RecurringJob[]
  addRecurringJob: (job: Omit<RecurringJob, 'id'>) => void
  updateRecurringJob: (id: string, updates: Partial<RecurringJob>) => void
  deleteRecurringJob: (id: string) => void
  
  // Customers
  customers: Customer[]
  organizations: Organization[]
  properties: Property[]
  syncCustomersFromHighLevel: () => Promise<boolean>
  addCustomer: (customer: Omit<Customer, 'id'>) => void
  updateCustomer: (id: string, updates: Partial<Customer>) => void
  deleteCustomer: (id: string) => void
  addOrganization: (org: Omit<Organization, 'id'>) => void
  updateOrganization: (id: string, updates: Partial<Organization>) => void
  deleteOrganization: (id: string) => void
  addProperty: (property: Omit<Property, 'id'>) => void
  updateProperty: (id: string, updates: Partial<Property>) => void
  deleteProperty: (id: string) => void

  // Conversations
  conversations: Conversation[]
  addConversation: (conversation: Omit<Conversation, 'id' | 'createdAt' | 'updatedAt'>) => void
  updateConversation: (id: string, updates: Partial<Conversation>) => void
  deleteConversation: (id: string) => void
  sendMessage: (conversationId: string, message: Omit<Message, 'id' | 'conversationId' | 'createdAt'>) => void
  markConversationAsRead: (id: string) => void

  // Users
  users: User[]
  addUser: (user: Omit<User, 'id' | 'createdAt' | 'updatedAt'>) => void
  updateUser: (id: string, updates: Partial<User>) => void
  deleteUser: (id: string) => void

  // Service Packages
  servicePackages: ServicePackage[]
  addServicePackage: (pkg: Omit<ServicePackage, 'id' | 'createdAt' | 'updatedAt'>) => void
  updateServicePackage: (id: string, updates: Partial<ServicePackage>) => void
  deleteServicePackage: (id: string) => void

  // Quotes
  quotes: Quote[]
  addQuote: (quote: Omit<Quote, 'id' | 'quoteNumber' | 'createdAt' | 'updatedAt'>) => Promise<Quote>
  updateQuote: (id: string, updates: Partial<Quote>) => Promise<void>
  deleteQuote: (id: string) => Promise<void>

  // Time Entries
  timeEntries: TimeEntry[]
  addTimeEntry: (entry: Omit<TimeEntry, 'id' | 'createdAt' | 'updatedAt' | 'totalHours' | 'regularHours' | 'overtimeHours'>) => Promise<TimeEntry>
  updateTimeEntry: (id: string, updates: Partial<TimeEntry>) => Promise<void>
  deleteTimeEntry: (id: string) => Promise<void>
  clockIn: (employeeId: string, employeeName: string, jobId?: string) => Promise<TimeEntry>
  clockOut: (entryId: string) => Promise<void>

  // Settings
  jobTypes: JobType[]
  serviceTypes: ServiceType[]
  teams: Team[]
  technicians: Technician[]
  priorities: Priority[]
  generalSettings: GeneralSettings
  updateJobTypes: (jobTypes: JobType[]) => Promise<void>
  updateServiceTypes: (serviceTypes: ServiceType[]) => Promise<void>
  updateTeams: (teams: Team[]) => Promise<void>
  updateTechnicians: (technicians: Technician[]) => void
  updatePriorities: (priorities: Priority[]) => Promise<void>
  updateGeneralSettings: (settings: GeneralSettings) => void
}

const AppContext = createContext<AppState | undefined>(undefined)

export function AppProvider({ children }: { children: ReactNode}) {
  // Initialize state - data will be fetched from API
  const [jobs, setJobs] = useState<Job[]>([])
  const [customers, setCustomers] = useState<Customer[]>([])
  const [organizations, setOrganizations] = useState<Organization[]>([])
  const [properties, setProperties] = useState<Property[]>([])
  const [recurringJobs, setRecurringJobs] = useState<RecurringJob[]>([])
  const [conversations, setConversations] = useState<Conversation[]>([])
  const [users, setUsers] = useState<User[]>([])
  const [servicePackages, setServicePackages] = useState<ServicePackage[]>([])
  const [quotes, setQuotes] = useState<Quote[]>([])
  const [timeEntries, setTimeEntries] = useState<TimeEntry[]>([])
  const [isLoading, setIsLoading] = useState(true)

  const [jobTypes, setJobTypes] = useState<JobType[]>([])
  const [serviceTypes, setServiceTypes] = useState<ServiceType[]>(mockServiceTypes)
  const [teams, setTeams] = useState<Team[]>([])
  const [priorities, setPriorities] = useState<Priority[]>(mockPriorities)

  const [generalSettings, setGeneralSettings] = useState<GeneralSettings>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('field-task-general-settings')
      return saved ? JSON.parse(saved) : mockGeneralSettings
    }
    return mockGeneralSettings
  })

  // Compute technicians from users with role='technician'
  const technicians = useMemo<Technician[]>(() => {
    return users
      .filter(user => user.role === 'technician')
      .map(user => ({
        id: user.id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        color: user.color,
        isActive: user.isActive,
        // Note: teamId and skills are not in User type, so they'll be undefined
        // This is fine for calendar display which only needs name, color, and isActive
      }))
  }, [users])

  // Auto-sync customers from HighLevel using the auto-sync endpoint
  const syncCustomersFromHighLevel = async () => {
    try {
      console.log('Auto-syncing from HighLevel...')

      // Use the auto-sync endpoint which automatically fetches the OAuth session
      const response = await fetch('/api/crm/sync/auto', {
        method: 'POST',
      })

      if (!response.ok) {
        const errorData = await response.json()
        if (errorData.needsAuth) {
          console.log('HighLevel authentication required, skipping auto-sync')
        } else {
          console.error('Auto-sync failed:', errorData.error)
        }
        return false
      }

      const result = await response.json()
      const summary = result.summary || {}
      console.log(`Auto-synced from HighLevel:`, {
        contacts: summary.contacts || 0,
        opportunities: summary.opportunities || 0,
        appointments: summary.appointments || 0,
        pipelines: summary.pipelines || 0,
      })

      return true
    } catch (error) {
      console.error('Error auto-syncing from HighLevel:', error)
      return false
    }
  }

  // Fetch all data from API on mount
  useEffect(() => {
    async function fetchData() {
      try {
        // First, try to sync customers from HighLevel
        await syncCustomersFromHighLevel()

        // Then fetch all data from local database
        const [jobsRes, customersRes, organizationsRes, propertiesRes, recurringJobsRes, conversationsRes, usersRes, servicePackagesRes, quotesRes, jobTypesRes, teamsRes, timeEntriesRes, serviceTypesRes, prioritiesRes] = await Promise.all([
          fetch('/api/jobs').then(r => r.json()).catch(e => { console.error('Jobs fetch error:', e); return [] }),
          fetch('/api/customers').then(r => r.json()).catch(e => { console.error('Customers fetch error:', e); return [] }),
          fetch('/api/organizations').then(r => r.json()).catch(e => { console.error('Organizations fetch error:', e); return [] }),
          fetch('/api/properties').then(r => r.json()).catch(e => { console.error('Properties fetch error:', e); return [] }),
          fetch('/api/recurring-jobs').then(r => r.json()).catch(e => { console.error('Recurring jobs fetch error:', e); return [] }),
          fetch('/api/conversations').then(r => r.json()).catch(e => { console.error('Conversations fetch error:', e); return [] }),
          fetch('/api/users').then(r => r.json()).catch(e => { console.error('Users fetch error:', e); return [] }),
          fetch('/api/service-packages').then(r => r.json()).catch(e => { console.error('Service packages fetch error:', e); return [] }),
          fetch('/api/quotes').then(r => r.json()).catch(e => { console.error('Quotes fetch error:', e); return [] }),
          fetch('/api/job-types').then(r => r.json()).catch(e => { console.error('Job types fetch error:', e); return [] }),
          fetch('/api/teams').then(r => r.json()).catch(e => { console.error('Teams fetch error:', e); return [] }),
          fetch('/api/time-entries').then(r => r.json()).catch(e => { console.error('Time entries fetch error:', e); return [] }),
          fetch('/api/service-types').then(r => r.json()).catch(e => { console.error('Service types fetch error:', e); return [] }),
          fetch('/api/priorities').then(r => r.json()).catch(e => { console.error('Priorities fetch error:', e); return [] }),
        ])

        setJobs(Array.isArray(jobsRes) ? jobsRes : [])
        setCustomers(Array.isArray(customersRes) ? customersRes : [])
        setOrganizations(Array.isArray(organizationsRes) ? organizationsRes : [])
        setProperties(Array.isArray(propertiesRes) ? propertiesRes : [])
        setRecurringJobs(Array.isArray(recurringJobsRes) ? recurringJobsRes : [])
        setConversations(Array.isArray(conversationsRes) ? conversationsRes : [])
        setUsers(Array.isArray(usersRes) ? usersRes : [])
        setServicePackages(Array.isArray(servicePackagesRes) ? servicePackagesRes : [])
        setQuotes(Array.isArray(quotesRes) ? quotesRes : [])
        setJobTypes(Array.isArray(jobTypesRes) ? jobTypesRes : [])
        setTeams(Array.isArray(teamsRes) ? teamsRes : [])
        setTimeEntries(Array.isArray(timeEntriesRes) ? timeEntriesRes : [])
        setServiceTypes(Array.isArray(serviceTypesRes) ? serviceTypesRes : mockServiceTypes)
        setPriorities(Array.isArray(prioritiesRes) ? prioritiesRes : mockPriorities)
      } catch (error) {
        console.error('Error fetching data:', error)
      } finally {
        setIsLoading(false)
      }
    }

    fetchData()
  }, [])

  // Background sync: Auto-sync customers every 5 minutes
  useEffect(() => {
    const interval = setInterval(async () => {
      console.log('Background sync: Syncing customers from HighLevel...')
      const synced = await syncCustomersFromHighLevel()

      if (synced) {
        // Refresh customers after sync
        const customersRes = await fetch('/api/customers').then(r => r.json())
        setCustomers(customersRes)
      }
    }, 5 * 60 * 1000) // 5 minutes

    return () => clearInterval(interval)
  }, [])

  useEffect(() => {
    if (typeof window !== 'undefined') {
      localStorage.setItem('field-task-jobTypes', JSON.stringify(jobTypes))
    }
  }, [jobTypes])

  // Note: serviceTypes, teams, and priorities are now persisted to database via API
  // Removed localStorage sync as they're fetched from and saved to database

  useEffect(() => {
    if (typeof window !== 'undefined') {
      localStorage.setItem('field-task-general-settings', JSON.stringify(generalSettings))
    }
  }, [generalSettings])

  // Job methods
  const addJob = async (job: Omit<Job, 'id'>) => {
    const newJob = {
      ...job,
      id: `JOB${Date.now().toString().slice(-6)}`,
    }

    try {
      const response = await fetch('/api/jobs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newJob),
      })

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.error || 'Failed to create job')
      }

      const createdJob = await response.json()

      // Optimistically add the job so UI updates immediately
      setJobs((prev) => [...prev, createdJob])

      // Refresh jobs list to ensure we have the latest data (and sort order)
      const jobsRes = await fetch('/api/jobs', { cache: 'no-store' })
        .then(r => r.json())
        .catch(e => {
          console.error('Jobs fetch error:', e)
          return null
        })

      if (Array.isArray(jobsRes)) {
        setJobs(jobsRes)
      }
      
      return createdJob
    } catch (error) {
      console.error('Error creating job:', error)
      throw error
    }
  }

  const updateJob = async (id: string, updates: Partial<Job>) => {
    try {
      const response = await fetch(`/api/jobs/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updates),
      })

      if (!response.ok) throw new Error('Failed to update job')

      const updatedJob = await response.json()
      setJobs(jobs.map(job => job.id === id ? updatedJob : job))
    } catch (error) {
      console.error('Error updating job:', error)
    }
  }

  const deleteJob = async (id: string) => {
    try {
      const response = await fetch(`/api/jobs/${id}`, {
        method: 'DELETE',
      })

      if (!response.ok) throw new Error('Failed to delete job')

      setJobs(jobs.filter(job => job.id !== id))
    } catch (error) {
      console.error('Error deleting job:', error)
    }
  }

  // Customer methods
  const addCustomer = async (customer: Omit<Customer, 'id'>) => {
    const newCustomer = {
      ...customer,
      id: `CUST${Date.now().toString().slice(-6)}`,
    }

    try {
      // API will automatically sync to HighLevel using OAuth session
      const response = await fetch('/api/customers', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(newCustomer),
      })

      if (!response.ok) throw new Error('Failed to create customer')

      const created = await response.json()
      setCustomers([...customers, created])

      // Log sync status
      if (created.highlevelContactId) {
        console.log(`✅ Customer created and synced to HighLevel: ${created.name}`)
      } else {
        console.log(`✅ Customer created in database: ${created.name}`)
      }

      return created
    } catch (error) {
      console.error('Error creating customer:', error)
      return null
    }
  }

  const updateCustomer = async (id: string, updates: Partial<Customer>) => {
    try {
      const response = await fetch(`/api/customers/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updates),
      })

      if (!response.ok) throw new Error('Failed to update customer')

      const updated = await response.json()
      setCustomers(customers.map(customer => customer.id === id ? updated : customer))
    } catch (error) {
      console.error('Error updating customer:', error)
    }
  }

  const deleteCustomer = async (id: string) => {
    try {
      const response = await fetch(`/api/customers/${id}`, {
        method: 'DELETE',
      })

      if (!response.ok) throw new Error('Failed to delete customer')

      setCustomers(customers.filter(customer => customer.id !== id))
      // Properties will be deleted automatically due to CASCADE in database
      setProperties(properties.filter(prop => prop.customerId !== id))
    } catch (error) {
      console.error('Error deleting customer:', error)
    }
  }

  // Organization methods
  const addOrganization = async (org: Omit<Organization, 'id'>) => {
    const newOrg = {
      ...org,
      id: `ORG${Date.now().toString().slice(-6)}`,
    }

    try {
      const response = await fetch('/api/organizations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newOrg),
      })

      if (!response.ok) throw new Error('Failed to create organization')

      const created = await response.json()
      setOrganizations([...organizations, created])
    } catch (error) {
      console.error('Error creating organization:', error)
    }
  }

  const updateOrganization = async (id: string, updates: Partial<Organization>) => {
    try {
      const response = await fetch(`/api/organizations/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updates),
      })

      if (!response.ok) throw new Error('Failed to update organization')

      const updated = await response.json()
      setOrganizations(organizations.map(org => org.id === id ? updated : org))
    } catch (error) {
      console.error('Error updating organization:', error)
    }
  }

  const deleteOrganization = async (id: string) => {
    try {
      const response = await fetch(`/api/organizations/${id}`, {
        method: 'DELETE',
      })

      if (!response.ok) throw new Error('Failed to delete organization')

      setOrganizations(organizations.filter(org => org.id !== id))
      setProperties(properties.filter(prop => prop.organizationId !== id))
    } catch (error) {
      console.error('Error deleting organization:', error)
    }
  }

  // Property methods
  const addProperty = async (property: Omit<Property, 'id'>) => {
    const newProperty = {
      ...property,
      id: `PROP${Date.now().toString().slice(-6)}`,
    }

    try {
      const response = await fetch('/api/properties', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newProperty),
      })

      if (!response.ok) throw new Error('Failed to create property')

      const created = await response.json()
      setProperties([...properties, created])
    } catch (error) {
      console.error('Error creating property:', error)
    }
  }

  const updateProperty = async (id: string, updates: Partial<Property>) => {
    try {
      const response = await fetch(`/api/properties/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updates),
      })

      if (!response.ok) throw new Error('Failed to update property')

      const updated = await response.json()
      setProperties(properties.map(property => property.id === id ? updated : property))
    } catch (error) {
      console.error('Error updating property:', error)
    }
  }

  const deleteProperty = async (id: string) => {
    try {
      const response = await fetch(`/api/properties/${id}`, {
        method: 'DELETE',
      })

      if (!response.ok) throw new Error('Failed to delete property')

      setProperties(properties.filter(property => property.id !== id))
    } catch (error) {
      console.error('Error deleting property:', error)
    }
  }

  // Recurring job methods
  const addRecurringJob = async (job: Omit<RecurringJob, 'id'>) => {
    const newJob = {
      ...job,
      id: `RJ${Date.now().toString().slice(-6)}`,
    }

    try {
      const response = await fetch('/api/recurring-jobs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newJob),
      })

      if (!response.ok) throw new Error('Failed to create recurring job')

      const created = await response.json()
      setRecurringJobs([...recurringJobs, created])
    } catch (error) {
      console.error('Error creating recurring job:', error)
    }
  }

  const updateRecurringJob = async (id: string, updates: Partial<RecurringJob>) => {
    try {
      const response = await fetch(`/api/recurring-jobs/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updates),
      })

      if (!response.ok) throw new Error('Failed to update recurring job')

      const updated = await response.json()
      setRecurringJobs(prev => prev.map(job => job.id === id ? updated : job))

      // If job is approved and auto-schedule is enabled, create a dispatch job
      if (updates.approvalStatus === 'approved') {
        const job = recurringJobs.find(j => j.id === id)
        if (job && job.autoSchedule) {
          const newJob = createJobFromRecurring({ ...job, ...updates })
          await addJob(newJob)
        }
      }
    } catch (error) {
      console.error('Error updating recurring job:', error)
    }
  }

  const deleteRecurringJob = async (id: string) => {
    try {
      const response = await fetch(`/api/recurring-jobs/${id}`, {
        method: 'DELETE',
      })

      if (!response.ok) throw new Error('Failed to delete recurring job')

      setRecurringJobs(recurringJobs.filter(job => job.id !== id))
    } catch (error) {
      console.error('Error deleting recurring job:', error)
    }
  }

  const createJobFromRecurring = (recurringJob: RecurringJob): Omit<Job, 'id'> => {
    // Map recurring job service type to job type
    const jobTypeMapping: Record<string, "Repair" | "Installation" | "Maintenance" | "Quote"> = {
      "Maintenance": "Maintenance",
      "Inspection": "Quote",
      "Filter Change": "Maintenance",
      "System Check": "Maintenance"
    }

    return {
      jobType: jobTypeMapping[recurringJob.serviceType] || "Maintenance",
      status: "Scheduled",
      customerName: recurringJob.customerName,
      address: recurringJob.propertyAddress,
      scheduledDate: recurringJob.nextServiceDate,
      assignedTeam: (recurringJob.assignedTeam as "Team Alpha" | "Team Bravo") || "Unassigned",
      assignedTech: recurringJob.assignedTech,
      estimatedDuration: recurringJob.duration,
      customerNotified: false,
      techEnRoute: false,
    }
  }

  // Conversation methods
  const addConversation = async (conversation: Omit<Conversation, 'id' | 'createdAt' | 'updatedAt'>) => {
    try {
      const response = await fetch('/api/conversations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(conversation),
      })

      if (!response.ok) throw new Error('Failed to create conversation')

      const created = await response.json()
      setConversations([...conversations, created])
    } catch (error) {
      console.error('Error creating conversation:', error)
    }
  }

  const updateConversation = async (id: string, updates: Partial<Conversation>) => {
    try {
      const response = await fetch(`/api/conversations/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updates),
      })

      if (!response.ok) throw new Error('Failed to update conversation')

      const updated = await response.json()
      setConversations(conversations.map(conv => conv.id === id ? updated : conv))
    } catch (error) {
      console.error('Error updating conversation:', error)
    }
  }

  const deleteConversation = async (id: string) => {
    try {
      const response = await fetch(`/api/conversations/${id}`, {
        method: 'DELETE',
      })

      if (!response.ok) throw new Error('Failed to delete conversation')

      setConversations(conversations.filter(conv => conv.id !== id))
    } catch (error) {
      console.error('Error deleting conversation:', error)
    }
  }

  const sendMessage = async (conversationId: string, message: Omit<Message, 'id' | 'conversationId' | 'createdAt'>) => {
    try {
      const response = await fetch(`/api/conversations/${conversationId}/messages`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(message),
      })

      if (!response.ok) throw new Error('Failed to send message')

      // Refresh conversations to update lastMessageAt
      const conversationsRes = await fetch('/api/conversations').then(r => r.json())
      setConversations(conversationsRes)
    } catch (error) {
      console.error('Error sending message:', error)
    }
  }

  const markConversationAsRead = async (id: string) => {
    try {
      const response = await fetch(`/api/conversations/${id}/mark-read`, {
        method: 'POST',
      })

      if (!response.ok) throw new Error('Failed to mark conversation as read')

      setConversations(conversations.map(conv =>
        conv.id === id ? { ...conv, unreadCount: 0 } : conv
      ))
    } catch (error) {
      console.error('Error marking conversation as read:', error)
    }
  }

  // User methods
  const addUser = async (user: Omit<User, 'id' | 'createdAt' | 'updatedAt'>) => {
    try {
      const response = await fetch('/api/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(user),
      })

      if (!response.ok) throw new Error('Failed to create user')

      const created = await response.json()
      setUsers([...users, created])
    } catch (error) {
      console.error('Error creating user:', error)
    }
  }

  const updateUser = async (id: string, updates: Partial<User>) => {
    try {
      const response = await fetch(`/api/users/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updates),
      })

      if (!response.ok) throw new Error('Failed to update user')

      const updated = await response.json()
      setUsers(users.map(user => user.id === id ? updated : user))
    } catch (error) {
      console.error('Error updating user:', error)
    }
  }

  const deleteUser = async (id: string) => {
    try {
      const response = await fetch(`/api/users/${id}`, {
        method: 'DELETE',
      })

      if (!response.ok) throw new Error('Failed to delete user')

      setUsers(users.filter(user => user.id !== id))
    } catch (error) {
      console.error('Error deleting user:', error)
    }
  }

  // Service Package methods
  const addServicePackage = async (pkg: Omit<ServicePackage, 'id' | 'createdAt' | 'updatedAt'>) => {
    try {
      const response = await fetch('/api/service-packages', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(pkg),
      })

      if (!response.ok) {
        const errorData = await response.json()
        console.error('API error:', errorData)
        throw new Error(errorData.details || 'Failed to create service package')
      }

      const created = await response.json()
      setServicePackages([...servicePackages, created])
      return created
    } catch (error) {
      console.error('Error creating service package:', error)
      throw error
    }
  }

  const updateServicePackage = async (id: string, updates: Partial<ServicePackage>) => {
    try {
      const response = await fetch(`/api/service-packages/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updates),
      })

      if (!response.ok) throw new Error('Failed to update service package')

      const updated = await response.json()
      setServicePackages(servicePackages.map(pkg => pkg.id === id ? updated : pkg))
    } catch (error) {
      console.error('Error updating service package:', error)
    }
  }

  const deleteServicePackage = async (id: string) => {
    try {
      const response = await fetch(`/api/service-packages/${id}`, {
        method: 'DELETE',
      })

      if (!response.ok) throw new Error('Failed to delete service package')

      setServicePackages(servicePackages.filter(pkg => pkg.id !== id))
    } catch (error) {
      console.error('Error deleting service package:', error)
    }
  }

  // Quote methods
  const addQuote = async (quote: Omit<Quote, 'id' | 'quoteNumber' | 'createdAt' | 'updatedAt'>): Promise<Quote> => {
    try {
      const response = await fetch('/api/quotes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(quote),
      })

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.details || 'Failed to create quote')
      }

      const created = await response.json()
      setQuotes([...quotes, created])
      return created
    } catch (error) {
      console.error('Error creating quote:', error)
      throw error
    }
  }

  const updateQuote = async (id: string, updates: Partial<Quote>): Promise<void> => {
    try {
      const response = await fetch(`/api/quotes/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updates),
      })

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.details || 'Failed to update quote')
      }

      const updated = await response.json()
      setQuotes(quotes.map(quote => quote.id === id ? updated : quote))
    } catch (error) {
      console.error('Error updating quote:', error)
      throw error
    }
  }

  const deleteQuote = async (id: string): Promise<void> => {
    try {
      const response = await fetch(`/api/quotes/${id}`, {
        method: 'DELETE',
      })

      if (!response.ok) throw new Error('Failed to delete quote')

      setQuotes(quotes.filter(quote => quote.id !== id))
    } catch (error) {
      console.error('Error deleting quote:', error)
      throw error
    }
  }

  // Time Entry methods
  const addTimeEntry = async (entry: Omit<TimeEntry, 'id' | 'createdAt' | 'updatedAt' | 'totalHours' | 'regularHours' | 'overtimeHours'>): Promise<TimeEntry> => {
    try {
      const response = await fetch('/api/time-entries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(entry),
      })

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.details || 'Failed to create time entry')
      }

      const created = await response.json()
      setTimeEntries([...timeEntries, created])
      return created
    } catch (error) {
      console.error('Error creating time entry:', error)
      throw error
    }
  }

  const updateTimeEntry = async (id: string, updates: Partial<TimeEntry>): Promise<void> => {
    try {
      const response = await fetch(`/api/time-entries/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updates),
      })

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.details || 'Failed to update time entry')
      }

      const updated = await response.json()
      setTimeEntries(timeEntries.map(entry => entry.id === id ? updated : entry))
    } catch (error) {
      console.error('Error updating time entry:', error)
      throw error
    }
  }

  const deleteTimeEntry = async (id: string): Promise<void> => {
    try {
      const response = await fetch(`/api/time-entries/${id}`, {
        method: 'DELETE',
      })

      if (!response.ok) throw new Error('Failed to delete time entry')

      setTimeEntries(timeEntries.filter(entry => entry.id !== id))
    } catch (error) {
      console.error('Error deleting time entry:', error)
      throw error
    }
  }

  const clockIn = async (employeeId: string, employeeName: string, jobId?: string): Promise<TimeEntry> => {
    const now = new Date()
    const entry = {
      organizationId: '', // Will be set by API or need to get from context
      employeeId,
      employeeName,
      date: now.toISOString().split('T')[0],
      clockIn: now.toTimeString().slice(0, 5),
      jobId,
      status: 'active' as const,
    }
    return await addTimeEntry(entry)
  }

  const clockOut = async (entryId: string): Promise<void> => {
    const now = new Date()
    await updateTimeEntry(entryId, {
      clockOut: now.toTimeString().slice(0, 5),
    })
  }

  // Settings update methods
  const updateJobTypes = async (newJobTypes: JobType[]) => {
    try {
      // Find which job types were added, updated, or deleted
      const currentIds = jobTypes.map(jt => jt.id)
      const newIds = newJobTypes.map(jt => jt.id)

      // Delete removed job types
      const deletedIds = currentIds.filter(id => !newIds.includes(id))
      for (const id of deletedIds) {
        await fetch(`/api/job-types/${id}`, { method: 'DELETE' })
      }

      // Add or update job types
      for (const jobType of newJobTypes) {
        const isExisting = currentIds.includes(jobType.id)

        if (isExisting) {
          // Update existing
          await fetch(`/api/job-types/${jobType.id}`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(jobType),
          })
        } else {
          // Create new
          await fetch('/api/job-types', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(jobType),
          })
        }
      }

      setJobTypes(newJobTypes)
    } catch (error) {
      console.error('Error updating job types:', error)
      throw error
    }
  }

  const updateServiceTypes = async (newServiceTypes: ServiceType[]) => {
    try {
      // Find which service types were added, updated, or deleted
      const currentIds = serviceTypes.map(st => st.id)
      const newIds = newServiceTypes.map(st => st.id)

      // Delete removed service types
      const deletedIds = currentIds.filter(id => !newIds.includes(id))
      for (const id of deletedIds) {
        await fetch(`/api/service-types/${id}`, { method: 'DELETE' })
      }

      // Add or update service types
      for (const serviceType of newServiceTypes) {
        const isExisting = currentIds.includes(serviceType.id)

        if (isExisting) {
          // Update existing
          await fetch(`/api/service-types/${serviceType.id}`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(serviceType),
          })
        } else {
          // Create new
          await fetch('/api/service-types', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(serviceType),
          })
        }
      }

      setServiceTypes(newServiceTypes)
    } catch (error) {
      console.error('Error updating service types:', error)
      throw error
    }
  }

  const updateTeams = async (newTeams: Team[]) => {
    try {
      // Find which teams were added, updated, or deleted
      const currentIds = teams.map(t => t.id)
      const newIds = newTeams.map(t => t.id)

      // Delete removed teams
      const deletedIds = currentIds.filter(id => !newIds.includes(id))
      for (const id of deletedIds) {
        await fetch(`/api/teams/${id}`, { method: 'DELETE' })
      }

      // Add or update teams
      for (const team of newTeams) {
        const isExisting = currentIds.includes(team.id)

        if (isExisting) {
          // Update existing
          await fetch(`/api/teams/${team.id}`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(team),
          })
        } else {
          // Create new
          await fetch('/api/teams', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(team),
          })
        }
      }

      setTeams(newTeams)
    } catch (error) {
      console.error('Error updating teams:', error)
      throw error
    }
  }

  const updateTechnicians = async (newTechnicians: Technician[]) => {
    // Update each technician by updating the corresponding user
    // Note: This is called from settings when saving technician changes
    for (const tech of newTechnicians) {
      const existingUser = users.find(u => u.id === tech.id)
      if (existingUser) {
        // Update existing user with new technician data
        await updateUser(tech.id, {
          name: tech.name,
          email: tech.email,
          phone: tech.phone,
          color: tech.color,
          isActive: tech.isActive,
        })
      }
    }
  }

  const updatePriorities = async (newPriorities: Priority[]) => {
    try {
      // Find which priorities were added, updated, or deleted
      const currentIds = priorities.map(p => p.id)
      const newIds = newPriorities.map(p => p.id)

      // Delete removed priorities
      const deletedIds = currentIds.filter(id => !newIds.includes(id))
      for (const id of deletedIds) {
        await fetch(`/api/priorities/${id}`, { method: 'DELETE' })
      }

      // Add or update priorities
      for (const priority of newPriorities) {
        const isExisting = currentIds.includes(priority.id)

        if (isExisting) {
          // Update existing
          await fetch(`/api/priorities/${priority.id}`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(priority),
          })
        } else {
          // Create new
          await fetch('/api/priorities', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(priority),
          })
        }
      }

      setPriorities(newPriorities)
    } catch (error) {
      console.error('Error updating priorities:', error)
      throw error
    }
  }

  const updateGeneralSettings = (newSettings: GeneralSettings) => {
    setGeneralSettings(newSettings)
  }

  const value: AppState = {
    jobs,
    addJob,
    updateJob,
    deleteJob,
    createJobFromRecurring,
    recurringJobs,
    addRecurringJob,
    updateRecurringJob,
    deleteRecurringJob,
    customers,
    organizations,
    properties,
    syncCustomersFromHighLevel,
    addCustomer,
    updateCustomer,
    deleteCustomer,
    addOrganization,
    updateOrganization,
    deleteOrganization,
    addProperty,
    updateProperty,
    deleteProperty,
    conversations,
    addConversation,
    updateConversation,
    deleteConversation,
    sendMessage,
    markConversationAsRead,
    users,
    addUser,
    updateUser,
    deleteUser,
    servicePackages,
    addServicePackage,
    updateServicePackage,
    deleteServicePackage,
    quotes,
    addQuote,
    updateQuote,
    deleteQuote,
    timeEntries,
    addTimeEntry,
    updateTimeEntry,
    deleteTimeEntry,
    clockIn,
    clockOut,
    jobTypes,
    serviceTypes,
    teams,
    technicians,
    priorities,
    generalSettings,
    updateJobTypes,
    updateServiceTypes,
    updateTeams,
    updateTechnicians,
    updatePriorities,
    updateGeneralSettings,
  }

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>
}

export function useApp() {
  const context = useContext(AppContext)
  if (!context) {
    throw new Error('useApp must be used within AppProvider')
  }
  return context
}