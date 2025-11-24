'use client'

import React, { createContext, useContext, useEffect, useState } from 'react'

interface HighLevelSession {
  locationId: string
  companyId?: string
  userId?: string
  userType?: string
  resourceId: string
}

interface Organization {
  id: string
  name: string
  locationId: string
  type: string
  status: string
}

interface User {
  id: string
  name?: string
  email?: string
  role?: string
  status: string
}

interface HighLevelAuthContextType {
  authenticated: boolean
  loading: boolean
  session: HighLevelSession | null
  organization: Organization | null
  user: User | null
  refetch: () => Promise<void>
  triggerSync: () => Promise<SyncResult>
  syncing: boolean
  lastSync: Date | null
}

interface SyncResult {
  success: boolean
  message: string
  summary?: {
    contacts: number
    opportunities: number
    appointments: number
    pipelines: number
  }
}

const HighLevelAuthContext = createContext<HighLevelAuthContextType>({
  authenticated: false,
  loading: true,
  session: null,
  organization: null,
  user: null,
  refetch: async () => {},
  triggerSync: async () => ({ success: false, message: 'Not initialized' }),
  syncing: false,
  lastSync: null,
})

export function HighLevelAuthProvider({ children }: { children: React.ReactNode }) {
  const [authenticated, setAuthenticated] = useState(false)
  const [loading, setLoading] = useState(true)
  const [session, setSession] = useState<HighLevelSession | null>(null)
  const [organization, setOrganization] = useState<Organization | null>(null)
  const [user, setUser] = useState<User | null>(null)
  const [syncing, setSyncing] = useState(false)
  const [lastSync, setLastSync] = useState<Date | null>(null)

  const fetchSession = async () => {
    try {
      setLoading(true)
      const response = await fetch('/api/auth/session')
      const data = await response.json()

      if (data.authenticated) {
        setAuthenticated(true)
        setSession(data.session)
        setOrganization(data.organization)
        setUser(data.user)
      } else {
        setAuthenticated(false)
        setSession(null)
        setOrganization(null)
        setUser(null)
      }
    } catch (error) {
      console.error('Failed to fetch session:', error)
      setAuthenticated(false)
    } finally {
      setLoading(false)
    }
  }

  const triggerSync = async (): Promise<SyncResult> => {
    try {
      setSyncing(true)
      console.log('[HighLevel Auth] Triggering auto-sync...')

      const response = await fetch('/api/crm/sync/auto', {
        method: 'POST',
      })

      const data = await response.json()

      if (!response.ok) {
        if (data.needsAuth) {
          setAuthenticated(false)
        }
        return {
          success: false,
          message: data.error || 'Sync failed',
        }
      }

      setLastSync(new Date())

      return {
        success: data.success,
        message: data.message,
        summary: data.summary,
      }
    } catch (error: any) {
      console.error('[HighLevel Auth] Sync error:', error)
      return {
        success: false,
        message: error.message || 'Sync failed',
      }
    } finally {
      setSyncing(false)
    }
  }

  // Fetch session on mount
  useEffect(() => {
    fetchSession()
  }, [])

  // Auto-sync on successful authentication
  useEffect(() => {
    if (authenticated && organization && !lastSync) {
      console.log('[HighLevel Auth] Auto-triggering initial sync...')
      triggerSync()
    }
  }, [authenticated, organization])

  return (
    <HighLevelAuthContext.Provider
      value={{
        authenticated,
        loading,
        session,
        organization,
        user,
        refetch: fetchSession,
        triggerSync,
        syncing,
        lastSync,
      }}
    >
      {children}
    </HighLevelAuthContext.Provider>
  )
}

export function useHighLevelAuth() {
  const context = useContext(HighLevelAuthContext)
  if (!context) {
    throw new Error('useHighLevelAuth must be used within HighLevelAuthProvider')
  }
  return context
}
