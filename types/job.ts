export type JobStatus = "Scheduled" | "In-Progress" | "Completed" | "Cancelled" | "On-Hold" | "Accepted"

export type ServiceType = "air-cooled" | "liquid-cooled" | "repair" | "install"

export type Job = {
  id: string
  organizationId: string
  jobType: "Repair" | "Installation" | "Maintenance" | "Quote"
  serviceType?: ServiceType | null
  status: JobStatus
  customerName: string
  customerPhone?: string
  address: string
  scheduledDate: string
  assignedTeam?: "Team Alpha" | "Team Bravo" | "Unassigned" | null
  assignedTech?: string | null
  estimatedDuration?: number // in hours
  estimatedHours?: number // Alternative name for duration
  priority?: "Low" | "Medium" | "High" | "Critical"
  isWholeDay?: boolean
  coordinates?: {
    lat: number
    lng: number
  }
  customerNotified?: boolean
  techEnRoute?: boolean
  notes?: string
  background?: string // Additional context (e.g. "Annual Maint.")
  recurringJobId?: string // Link to the recurring job that created this
}