export interface JobType {
  id: string
  name: string
  description?: string
  color?: string
  isActive: boolean
}

export interface ServiceType {
  id: string
  name: string
  description?: string
  isActive: boolean
}

export interface Team {
  id: string
  name: string
  description?: string
  members: string[]
  isActive: boolean
}

export interface Technician {
  id: string
  name: string
  email?: string
  phone?: string
  teamId?: string
  skills?: string[]
  color?: string
  isActive: boolean
}

export interface Priority {
  id: string
  name: string
  level: number
  color: string
  description?: string
}

export interface GeneralSettings {
  defaultJobDuration: number // in hours
}

export interface Settings {
  jobTypes: JobType[]
  serviceTypes: ServiceType[]
  teams: Team[]
  technicians: Technician[]
  priorities: Priority[]
  general: GeneralSettings
}