export type ServicePackageType = 'Maintenance' | 'Inspection' | 'Filter Change' | 'System Check' | 'Repair' | 'Installation'
export type ServiceFrequency = 'Weekly' | 'Bi-Weekly' | 'Monthly' | 'Quarterly' | 'Semi-Annual' | 'Annual' | 'One-Time'

export interface ServicePackageSettings {
  // Default settings for creating recurring jobs from this package
  defaultDuration?: number
  defaultTeam?: string
  defaultTech?: string
  requiresApproval?: boolean
  autoSchedule?: boolean
  notes?: string
  [key: string]: any // Allow additional custom settings
}

export interface ServicePackage {
  id: string
  organizationId: string
  name: string
  description?: string
  serviceType: ServicePackageType
  frequency: ServiceFrequency
  price: number
  duration: number // Hours
  isActive: boolean
  settings: ServicePackageSettings
  sortOrder: number
  createdAt: string
  updatedAt: string
}
