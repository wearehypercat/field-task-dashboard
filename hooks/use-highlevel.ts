import { useState, useEffect, useCallback } from 'react';
import { syncOpportunitiesToJobs, syncContactsToCustomers, performFullSync } from '@/lib/highlevel-sync';
import type { Job } from '@/types/job';
import type { Customer } from '@/types/customer';

interface UseHighLevelOptions {
  locationId?: string;
  autoSync?: boolean;
  syncInterval?: number; // in milliseconds
}

interface UseHighLevelReturn {
  jobs: Job[];
  customers: Customer[];
  isLoading: boolean;
  error: string | null;
  syncJobs: () => Promise<void>;
  syncCustomers: () => Promise<void>;
  performFullSync: () => Promise<void>;
  lastSyncTime: Date | null;
}

export function useHighLevel(options: UseHighLevelOptions = {}): UseHighLevelReturn {
  const { locationId, autoSync = false, syncInterval = 300000 } = options; // 5 minutes default
  
  const [jobs, setJobs] = useState<Job[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastSyncTime, setLastSyncTime] = useState<Date | null>(null);

  const syncJobs = useCallback(async () => {
    try {
      setIsLoading(true);
      setError(null);
      const syncedJobs = await syncOpportunitiesToJobs(locationId);
      setJobs(syncedJobs);
      setLastSyncTime(new Date());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to sync jobs');
      console.error('Error syncing jobs:', err);
    } finally {
      setIsLoading(false);
    }
  }, [locationId]);

  const syncCustomers = useCallback(async () => {
    try {
      setIsLoading(true);
      setError(null);
      const syncedCustomers = await syncContactsToCustomers(locationId);
      setCustomers(syncedCustomers);
      setLastSyncTime(new Date());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to sync customers');
      console.error('Error syncing customers:', err);
    } finally {
      setIsLoading(false);
    }
  }, [locationId]);

  const performFullSyncWrapper = useCallback(async () => {
    try {
      setIsLoading(true);
      setError(null);
      const { jobs: syncedJobs, customers: syncedCustomers } = await performFullSync(locationId);
      setJobs(syncedJobs);
      setCustomers(syncedCustomers);
      setLastSyncTime(new Date());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to perform full sync');
      console.error('Error performing full sync:', err);
    } finally {
      setIsLoading(false);
    }
  }, [locationId]);

  // Auto-sync effect
  useEffect(() => {
    if (autoSync) {
      // Initial sync
      performFullSyncWrapper();

      // Set up interval for periodic sync
      const interval = setInterval(performFullSyncWrapper, syncInterval);

      return () => clearInterval(interval);
    }
  }, [autoSync, syncInterval, performFullSyncWrapper]);

  return {
    jobs,
    customers,
    isLoading,
    error,
    syncJobs,
    syncCustomers,
    performFullSync: performFullSyncWrapper,
    lastSyncTime,
  };
}

// Hook specifically for HighLevel contacts
export function useHighLevelContacts(locationId?: string) {
  const [contacts, setContacts] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchContacts = useCallback(async () => {
    try {
      setIsLoading(true);
      setError(null);
      
      // This would need to be implemented as an API route since HighLevel client
      // should run on server-side for security
      const response = await fetch('/api/highlevel/contacts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ locationId }),
      });

      if (!response.ok) {
        throw new Error('Failed to fetch contacts');
      }

      const data = await response.json();
      setContacts(data.contacts || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch contacts');
      console.error('Error fetching contacts:', err);
    } finally {
      setIsLoading(false);
    }
  }, [locationId]);

  useEffect(() => {
    fetchContacts();
  }, [fetchContacts]);

  return {
    contacts,
    isLoading,
    error,
    refetch: fetchContacts,
  };
}

// Hook specifically for HighLevel opportunities
export function useHighLevelOpportunities(locationId?: string) {
  const [opportunities, setOpportunities] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchOpportunities = useCallback(async () => {
    try {
      setIsLoading(true);
      setError(null);
      
      // This would need to be implemented as an API route
      const response = await fetch('/api/highlevel/opportunities', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ locationId }),
      });

      if (!response.ok) {
        throw new Error('Failed to fetch opportunities');
      }

      const data = await response.json();
      setOpportunities(data.opportunities || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch opportunities');
      console.error('Error fetching opportunities:', err);
    } finally {
      setIsLoading(false);
    }
  }, [locationId]);

  useEffect(() => {
    fetchOpportunities();
  }, [fetchOpportunities]);

  return {
    opportunities,
    isLoading,
    error,
    refetch: fetchOpportunities,
  };
}
