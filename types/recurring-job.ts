export interface RecurringJob {
  id: string
  organizationId: string
  servicePackageId?: string // Link to service package (price book)
  name: string
  background?: string // Additional context for the job (e.g. "Annual Maint.")
  customerId: string
  customerName: string
  propertyId?: string
  propertyAddress: string
  serviceType: "Maintenance" | "Inspection" | "Filter Change" | "System Check"
  frequency: "Weekly" | "Bi-Weekly" | "Monthly" | "Quarterly" | "Semi-Annual" | "Annual"
  dayOfWeek?: number // 0-6 (Sunday-Saturday)
  dayOfMonth?: number // 1-31
  monthOfYear?: number // 1-12
  startDate: string
  endDate?: string
  nextServiceDate: string
  lastServiceDate?: string
  duration: number // in hours
  assignedTeam?: string
  assignedTech?: string
  price: number
  notes?: string
  status: "Active" | "Paused" | "Cancelled" | "Expired"
  autoSchedule: boolean
  requiresApproval: boolean
  contractNumber?: string
  servicesCompleted: number
  servicesRemaining?: number
  // Email approval fields
  approvalStatus?: "pending" | "approved" | "rejected"
  approvalEmailSent?: boolean
  approvalEmailSentDate?: string
  approvalToken?: string
  customerEmail?: string
}