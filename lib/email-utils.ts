import { RecurringJob } from '@/types/recurring-job'
import { Customer } from '@/types/customer'

export interface EmailApprovalData {
  recurringJobId: string
  customerEmail: string
  customerName: string
  jobName: string
  serviceType: string
  scheduledDate: string
  approvalToken: string
  price: number
  frequency: string
}

/**
 * Sends an approval email to the customer for a recurring job
 * In a real application, this would integrate with an email service like SendGrid, AWS SES, etc.
 */
export async function sendApprovalEmail(data: EmailApprovalData): Promise<boolean> {
  try {
    // Simulate email sending delay
    await new Promise(resolve => setTimeout(resolve, 1000))
    
    const approvalUrl = `${window.location.origin}/approve-job/${data.approvalToken}`
    const rejectUrl = `${window.location.origin}/reject-job/${data.approvalToken}`
    
    // In a real app, this would send an actual email
    console.log(`
      📧 EMAIL SENT TO: ${data.customerEmail}
      
      Subject: Approval Required: ${data.jobName}
      
      Hello ${data.customerName},
      
      We have a scheduled ${data.frequency.toLowerCase()} ${data.serviceType.toLowerCase()} service for your property.
      
      Service Details:
      - Job: ${data.jobName}
      - Type: ${data.serviceType}
      - Scheduled: ${new Date(data.scheduledDate).toLocaleDateString()}
      - Cost: $${data.price}
      
      Please click one of the links below to approve or decline this service:
      
      ✅ APPROVE: ${approvalUrl}
      ❌ DECLINE: ${rejectUrl}
      
      If you have any questions, please contact us.
      
      Thank you,
      Field Service Team
    `)
    
    return true
  } catch (error) {
    console.error('Error sending approval email:', error)
    return false
  }
}

/**
 * Sends a resend notification email for unassigned jobs
 */
export async function sendResendNotification(jobId: string, customerEmail: string, jobDetails: any): Promise<boolean> {
  try {
    // Simulate email sending delay
    await new Promise(resolve => setTimeout(resolve, 500))
    
    console.log(`
      📧 RESEND EMAIL TO: ${customerEmail}
      
      Subject: Service Update - Job ${jobId}
      
      Hello,
      
      This is a follow-up regarding your service request:
      
      Job Details:
      - Job ID: ${jobId}
      - Service: ${jobDetails.jobType}
      - Address: ${jobDetails.address}
      - Status: ${jobDetails.status}
      
      Our team will contact you shortly to schedule this service.
      
      Thank you for your patience.
      
      Field Service Team
    `)
    
    return true
  } catch (error) {
    console.error('Error sending resend notification:', error)
    return false
  }
}

/**
 * Generates a unique approval token
 */
export function generateApprovalToken(): string {
  return `approval_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
}

/**
 * Validates an approval token
 */
export function validateApprovalToken(token: string): boolean {
  // In a real app, this would validate against a database
  return token.startsWith('approval_') && token.length > 20
}

/**
 * Processes job approval
 */
export async function processJobApproval(token: string, approved: boolean): Promise<{ success: boolean; jobId?: string }> {
  try {
    // In a real app, this would update the database
    console.log(`Job ${approved ? 'APPROVED' : 'REJECTED'} via token: ${token}`)
    
    // Mock finding the job by token
    const jobId = `RJ${Math.floor(Math.random() * 1000).toString().padStart(3, '0')}`
    
    return { success: true, jobId }
  } catch (error) {
    console.error('Error processing job approval:', error)
    return { success: false }
  }
}

