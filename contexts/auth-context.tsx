"use client"

import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react'
import { User } from '@/types/user'
import { Organization } from '@/types/organization'

interface AuthState {
  currentUser: User | null
  currentOrganization: Organization | null
  isLoading: boolean
  isAuthenticated: boolean
  login: (highlevelUserId: string, highlevelLocationId: string) => Promise<void>
  logout: () => void
  setOrganizationId: (orgId: string) => void
}

const AuthContext = createContext<AuthState | undefined>(undefined)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [currentUser, setCurrentUser] = useState<User | null>(null)
  const [currentOrganization, setCurrentOrganization] = useState<Organization | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isAuthenticated, setIsAuthenticated] = useState(false)

  // Initialize auth state from HighLevel context (when embedded)
  useEffect(() => {
    async function initializeAuth() {
      try {
        console.log('[AuthContext] Starting initialization...')

        // First, check localStorage for saved user
        const savedUserId = localStorage.getItem('currentUserId')
        console.log('[AuthContext] Saved user ID:', savedUserId)

        if (savedUserId) {
          console.log('[AuthContext] Fetching user from API:', savedUserId)
          // Fetch user data from API
          const userResponse = await fetch(`/api/users/${savedUserId}`)
          if (userResponse.ok) {
            const user = await userResponse.json()
            console.log('[AuthContext] User fetched from API:', user)
            setCurrentUser(user)
            setIsAuthenticated(true)

            // Fetch organization data
            const orgResponse = await fetch(`/api/organizations/${user.organizationId}`)
            if (orgResponse.ok) {
              const org = await orgResponse.json()
              console.log('[AuthContext] Organization fetched:', org)
              setCurrentOrganization(org)
            }
            return
          } else {
            console.log('[AuthContext] Failed to fetch user from API, status:', userResponse.status)
          }
        }

        // If no localStorage, check for HighLevel OAuth session
        console.log('[AuthContext] Checking HighLevel OAuth session...')
        const sessionResponse = await fetch('/api/auth/session')
        console.log('[AuthContext] Session response status:', sessionResponse.status)

        if (sessionResponse.ok) {
          const sessionData = await sessionResponse.json()
          console.log('[AuthContext] Session data:', sessionData)

          if (sessionData.authenticated && sessionData.user && sessionData.organization) {
            console.log('[AuthContext] Session authenticated, fetching full user data...')
            // Fetch full user and organization data from our database
            const userResponse = await fetch(`/api/users/${sessionData.user.id}`)
            if (userResponse.ok) {
              const user = await userResponse.json()
              console.log('[AuthContext] User data:', user)
              setCurrentUser(user)
              setIsAuthenticated(true)

              // Save to localStorage for future sessions
              localStorage.setItem('currentUserId', user.id)
              console.log('[AuthContext] Saved user ID to localStorage:', user.id)

              // Fetch organization data
              const orgResponse = await fetch(`/api/organizations/${sessionData.organization.id}`)
              if (orgResponse.ok) {
                const org = await orgResponse.json()
                console.log('[AuthContext] Organization data:', org)
                setCurrentOrganization(org)
              }
            } else {
              console.log('[AuthContext] Failed to fetch user, status:', userResponse.status)
            }
          } else {
            console.log('[AuthContext] Session not authenticated or missing data')
          }
        } else {
          console.log('[AuthContext] Session endpoint failed')
        }
      } catch (error) {
        console.error('[AuthContext] Error initializing auth:', error)
      } finally {
        console.log('[AuthContext] Initialization complete')
        setIsLoading(false)
      }
    }

    initializeAuth()
  }, [])

  const login = async (highlevelUserId: string, highlevelLocationId: string) => {
    try {
      setIsLoading(true)

      // Check if user exists
      const usersResponse = await fetch(`/api/users?highlevelUserId=${highlevelUserId}`)
      const users = await usersResponse.json()

      let user: User

      if (users.length > 0) {
        // User exists
        user = users[0]
      } else {
        // Create new user and organization
        // First, check if organization exists for this HighLevel location
        const orgsResponse = await fetch(`/api/organizations`)
        const orgs: Organization[] = await orgsResponse.json()

        // TODO: Filter by highlevel_location_id once that field is added to organizations
        let organization: Organization | undefined

        if (!organization) {
          // Create new organization (personal type for solo user)
          const orgResponse = await fetch('/api/organizations', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              name: 'My Company', // TODO: Get from HighLevel
              type: 'personal',
              industry: 'Service',
              phone: '',
              email: '',
              billingAddress: '',
              billingCity: '',
              billingState: '',
              billingZipCode: '',
              primaryContactName: '',
              primaryContactEmail: '',
              primaryContactPhone: '',
              status: 'Active',
              preferredPaymentMethod: 'Check',
              paymentTerms: 'Net 30',
            }),
          })

          if (!orgResponse.ok) throw new Error('Failed to create organization')
          organization = await orgResponse.json()
        }

        // Create new user
        const userResponse = await fetch('/api/users', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            highlevelUserId,
            highlevelLocationId,
            email: 'user@example.com', // TODO: Get from HighLevel
            name: 'User', // TODO: Get from HighLevel
            role: 'owner',
            organizationId: organization!.id,
            isActive: true,
          }),
        })

        if (!userResponse.ok) throw new Error('Failed to create user')
        user = await userResponse.json()

        // Fetch the organization
        const orgFetchResponse = await fetch(`/api/organizations/${user.organizationId}`)
        if (orgFetchResponse.ok) {
          organization = await orgFetchResponse.json()
        }

        setCurrentOrganization(organization || null)
      }

      setCurrentUser(user)
      setIsAuthenticated(true)
      localStorage.setItem('currentUserId', user.id)

      // Fetch organization if not already set
      if (!currentOrganization && user.organizationId) {
        const orgResponse = await fetch(`/api/organizations/${user.organizationId}`)
        if (orgResponse.ok) {
          const org = await orgResponse.json()
          setCurrentOrganization(org)
        }
      }
    } catch (error) {
      console.error('Error logging in:', error)
      throw error
    } finally {
      setIsLoading(false)
    }
  }

  const logout = () => {
    setCurrentUser(null)
    setCurrentOrganization(null)
    setIsAuthenticated(false)
    localStorage.removeItem('currentUserId')
  }

  const setOrganizationId = async (orgId: string) => {
    try {
      const response = await fetch(`/api/organizations/${orgId}`)
      if (response.ok) {
        const org = await response.json()
        setCurrentOrganization(org)
      }
    } catch (error) {
      console.error('Error setting organization:', error)
    }
  }

  const value: AuthState = {
    currentUser,
    currentOrganization,
    isLoading,
    isAuthenticated,
    login,
    logout,
    setOrganizationId,
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider')
  }
  return context
}
