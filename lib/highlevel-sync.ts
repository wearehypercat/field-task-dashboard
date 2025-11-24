import { createHighLevelService, getHighLevelClient } from './highlevel-client';
import type { Job } from '@/types/job';
import type { Customer } from '@/types/customer';

// Sync HighLevel opportunities to local jobs
export async function syncOpportunitiesToJobs(locationId?: string): Promise<Job[]> {
  try {
    const service = createHighLevelService(locationId);
    const opportunities = await service.getOpportunities();
    
    if (!opportunities?.opportunities) {
      return [];
    }

    // Transform HighLevel opportunities to Job format
    const jobs: Job[] = opportunities.opportunities.map((opportunity: any) => ({
      id: opportunity.id,
      title: opportunity.name || 'Untitled Job',
      description: opportunity.notes || '',
      status: mapOpportunityStatusToJobStatus(opportunity.status),
      priority: 'medium' as const,
      assignedTo: opportunity.assignedTo || 'Unassigned',
      team: 'General',
      scheduledDate: opportunity.dateAdded ? new Date(opportunity.dateAdded) : new Date(),
      estimatedDuration: 120, // Default 2 hours
      actualDuration: null,
      address: opportunity.contact?.address1 || '',
      city: opportunity.contact?.city || '',
      state: opportunity.contact?.state || '',
      zipCode: opportunity.contact?.postalCode || '',
      customerId: opportunity.contactId || '',
      customerName: opportunity.contact?.firstName && opportunity.contact?.lastName 
        ? `${opportunity.contact.firstName} ${opportunity.contact.lastName}`
        : opportunity.contact?.companyName || 'Unknown Customer',
      serviceType: 'General Service',
      jobType: 'Service Call',
      estimatedValue: opportunity.monetaryValue || 0,
      actualCost: null,
      notes: opportunity.notes || '',
      createdAt: new Date(opportunity.dateAdded || Date.now()),
      updatedAt: new Date(opportunity.dateUpdated || Date.now()),
    }));

    return jobs;
  } catch (error) {
    console.error('Error syncing opportunities to jobs:', error);
    throw error;
  }
}

// Sync HighLevel contacts to local customers
export async function syncContactsToCustomers(locationId?: string): Promise<Customer[]> {
  try {
    const service = createHighLevelService(locationId);
    const contacts = await service.getContacts();
    
    if (!contacts?.contacts) {
      return [];
    }

    // Transform HighLevel contacts to Customer format
    const customers: Customer[] = contacts.contacts.map((contact: any) => ({
      id: contact.id,
      firstName: contact.firstName || '',
      lastName: contact.lastName || '',
      email: contact.email || '',
      phone: contact.phone || '',
      companyName: contact.companyName || '',
      address: contact.address1 || '',
      city: contact.city || '',
      state: contact.state || '',
      zipCode: contact.postalCode || '',
      tags: contact.tags || [],
      notes: contact.notes || '',
      source: contact.source || 'HighLevel',
      status: contact.tags?.includes('active') ? 'active' : 'inactive',
      createdAt: new Date(contact.dateAdded || Date.now()),
      updatedAt: new Date(contact.dateUpdated || Date.now()),
    }));

    return customers;
  } catch (error) {
    console.error('Error syncing contacts to customers:', error);
    throw error;
  }
}

// Helper function to map HighLevel opportunity status to job status
function mapOpportunityStatusToJobStatus(status: string): Job['status'] {
  const statusMap: Record<string, Job['status']> = {
    'open': 'pending',
    'won': 'completed',
    'lost': 'cancelled',
    'abandoned': 'cancelled',
    'in_progress': 'in-progress',
    'scheduled': 'scheduled',
  };

  return statusMap[status?.toLowerCase()] || 'pending';
}

// Create a new opportunity in HighLevel from a job
export async function createOpportunityFromJob(job: Job, locationId?: string) {
  try {
    const opportunityData = {
      name: job.title,
      contactId: job.customerId,
      status: mapJobStatusToOpportunityStatus(job.status),
      monetaryValue: job.estimatedValue || 0,
      notes: job.notes || job.description,
      locationId: locationId || process.env.HIGHLEVEL_LOCATION_ID,
    };

    const service = createHighLevelService(locationId || process.env.HIGHLEVEL_LOCATION_ID);
    const response = await service.createOpportunity({
      title: job.title,
      contactId: job.customerId,
      pipelineId: '',
      stageId: '',
      monetaryValue: job.estimatedValue || 0,
      notes: job.notes || job.description,
    });
    
    return response;
  } catch (error) {
    console.error('Error creating opportunity from job:', error);
    throw error;
  }
}

// Helper function to map job status to HighLevel opportunity status
function mapJobStatusToOpportunityStatus(status: Job['status']): string {
  const statusMap: Record<Job['status'], string> = {
    'pending': 'open',
    'scheduled': 'scheduled',
    'in-progress': 'in_progress',
    'completed': 'won',
    'cancelled': 'lost',
    'on-hold': 'open',
  };

  return statusMap[status] || 'open';
}

// Sync function to be called periodically
export async function performFullSync(locationId?: string) {
  try {
    console.log('Starting HighLevel sync...');
    
    const [jobs, customers] = await Promise.all([
      syncOpportunitiesToJobs(locationId),
      syncContactsToCustomers(locationId),
    ]);

    console.log(`Synced ${jobs.length} jobs and ${customers.length} customers from HighLevel`);
    
    return { jobs, customers };
  } catch (error) {
    console.error('Error during full sync:', error);
    throw error;
  }
}
