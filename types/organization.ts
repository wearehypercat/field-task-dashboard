export interface Organization {
  id: string
  name: string
  industry: string
  website?: string
  phone: string
  email: string
  billingAddress: string
  billingCity: string
  billingState: string
  billingZipCode: string
  taxId?: string
  accountNumber?: string
  primaryContactName: string
  primaryContactEmail: string
  primaryContactPhone: string
  secondaryContactName?: string
  secondaryContactEmail?: string
  secondaryContactPhone?: string
  status: "Active" | "Inactive" | "Pending"
  creditLimit?: number
  paymentTerms: "Net 15" | "Net 30" | "Net 45" | "Net 60" | "Due on Receipt"
  preferredPaymentMethod: "Check" | "ACH" | "Credit Card" | "Wire Transfer"
  totalProperties: number
  totalEmployees: number
  activeContracts: number
  totalRevenue: number
  outstandingBalance: number
  createdAt: string
  notes?: string
  tags?: string[]
}