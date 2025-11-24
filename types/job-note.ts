export interface JobNote {
  id: string
  jobId: string
  organizationId: string
  authorId?: string
  authorName: string
  content: string
  noteType: "note" | "status_change" | "customer_message" | "system"
  createdAt: string
  updatedAt: string
}

export type CreateJobNoteInput = Omit<JobNote, 'id' | 'createdAt' | 'updatedAt' | 'jobId' | 'organizationId'>
