export type UserRole = 'owner' | 'admin' | 'dispatcher' | 'technician' | 'member'

export interface User {
  id: string
  highlevelUserId?: string
  highlevelLocationId?: string
  email: string
  name: string
  role: UserRole
  organizationId: string
  isActive: boolean
  avatarUrl?: string
  phone?: string
  color?: string // Hex color code for calendar display (e.g. #8b5cf6)
  createdAt: string
  updatedAt: string
}

export type OrganizationType = 'personal' | 'company'

// Extended organization type
export interface OrganizationExtended {
  type: OrganizationType
  // ... all other fields from existing Organization type
}
