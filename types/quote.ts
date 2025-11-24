export type QuoteStatus = 'Draft' | 'Sent' | 'Accepted' | 'Declined' | 'Expired' | 'Converted'

export interface QuoteItem {
  id: string
  name: string
  description?: string
  quantity: number
  unitPrice: number
  discount: number
  total: number
  laborHours?: number
}

export interface Quote {
  id: string
  organizationId: string
  customerId?: string
  customerName?: string
  propertyId?: string
  propertyAddress?: string
  quoteNumber: string
  status: QuoteStatus
  items: QuoteItem[]
  subtotal: number
  discount: number
  discountPercent: number
  tax: number
  taxRate: number
  profitMargin: number
  total: number
  notes?: string
  terms?: string
  validUntil?: string
  sentDate?: string
  acceptedDate?: string
  convertedJobId?: string
  createdBy?: string
  createdAt: string
  updatedAt: string
}
