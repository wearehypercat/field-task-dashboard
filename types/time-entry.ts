export type TimeEntryStatus = 'active' | 'completed' | 'approved' | 'rejected'

export interface TimeEntry {
  id: string
  organizationId: string
  employeeId: string
  employeeName: string
  date: string
  clockIn: string
  clockOut?: string
  breakStart?: string
  breakEnd?: string
  totalHours: number
  regularHours: number
  overtimeHours: number
  jobId?: string
  notes?: string
  status: TimeEntryStatus
  createdAt: string
  updatedAt: string
}
