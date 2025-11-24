export interface JobAttachment {
  id: string
  jobId: string
  organizationId: string
  uploadedById?: string
  uploadedByName: string
  fileName: string
  fileSize: number
  fileType: string
  fileUrl: string
  storagePath: string
  createdAt: string
  updatedAt: string
}

export type CreateJobAttachmentInput = Omit<JobAttachment, 'id' | 'createdAt' | 'updatedAt' | 'jobId' | 'organizationId'>
