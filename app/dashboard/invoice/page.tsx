"use client"

import { useState, useEffect, Suspense } from "react"
import { useSearchParams, useRouter } from "next/navigation"
import { Receipt, FileText, DollarSign, Calendar, User, Mail, Phone, MapPin, Clock, Wrench, Plus, Edit, Send, Download, ArrowLeft, CheckCircle } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Separator } from "@/components/ui/separator"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { useApp } from "@/contexts/app-context"
import { toast } from "sonner"
import { format } from "date-fns"

interface InvoiceItem {
  id: string
  description: string
  quantity: number
  unitPrice: number
  total: number
}

interface Invoice {
  id: string
  invoiceNumber: string
  jobId?: string
  customerId: string
  customerName: string
  customerEmail: string
  customerPhone: string
  serviceAddress: string
  items: InvoiceItem[]
  subtotal: number
  taxRate: number
  taxAmount: number
  total: number
  status: "Draft" | "Sent" | "Paid" | "Overdue" | "Cancelled"
  issueDate: string
  dueDate: string
  paymentTerms: string
  notes: string
}

function InvoiceContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const { jobs, customers, addJob } = useApp()
  
  const [invoice, setInvoice] = useState<Invoice | null>(null)
  const [isConvertDialogOpen, setIsConvertDialogOpen] = useState(false)
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false)
  const [convertJobData, setConvertJobData] = useState({
    scheduledDate: "",
    assignedTeam: "Team Alpha",
    assignedTech: "",
    estimatedDuration: 2,
    notes: ""
  })

  useEffect(() => {
    const jobId = searchParams.get('jobId')
    const invoiceId = searchParams.get('invoiceId')

    if (jobId) {
      // Create invoice from job
      const job = jobs.find(j => j.id === jobId)
      const customer = customers.find(c => c.name === job?.customerName)
      
      if (job && customer) {
        const newInvoice: Invoice = {
          id: `INV-${Date.now()}`,
          invoiceNumber: generateInvoiceNumber(),
          jobId: job.id,
          customerId: customer.id,
          customerName: customer.name,
          customerEmail: customer.email,
          customerPhone: customer.phone,
          serviceAddress: job.address,
          items: [
            {
              id: "1",
              description: `${job.jobType} Service - ${job.customerName}`,
              quantity: 1,
              unitPrice: 450.00, // Default service price
              total: 450.00
            }
          ],
          subtotal: 450.00,
          taxRate: 8.25,
          taxAmount: 37.13,
          total: 487.13,
          status: "Draft",
          issueDate: new Date().toISOString().split('T')[0],
          dueDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
          paymentTerms: "Net 30",
          notes: `Invoice for ${job.jobType} service completed on ${format(new Date(job.scheduledDate), "MMM d, yyyy")}`
        }
        setInvoice(newInvoice)
      }
    } else if (invoiceId) {
      // Load existing invoice (in a real app, this would fetch from backend)
      // For now, create a mock invoice
      const mockInvoice: Invoice = {
        id: invoiceId,
        invoiceNumber: `INV-${invoiceId}`,
        customerId: "CUST001",
        customerName: "John Smith",
        customerEmail: "john@example.com",
        customerPhone: "(555) 123-4567",
        serviceAddress: "123 Main St, Houston, TX 77001",
        items: [
          {
            id: "1",
            description: "HVAC System Maintenance",
            quantity: 1,
            unitPrice: 150.00,
            total: 150.00
          },
          {
            id: "2", 
            description: "Air Filter Replacement",
            quantity: 2,
            unitPrice: 25.00,
            total: 50.00
          }
        ],
        subtotal: 200.00,
        taxRate: 8.25,
        taxAmount: 16.50,
        total: 216.50,
        status: "Sent",
        issueDate: "2024-01-15",
        dueDate: "2024-02-14",
        paymentTerms: "Net 30",
        notes: "Thank you for your business!"
      }
      setInvoice(mockInvoice)
    }
  }, [searchParams, jobs, customers])

  const generateInvoiceNumber = () => {
    const date = new Date()
    const year = date.getFullYear()
    const month = String(date.getMonth() + 1).padStart(2, '0')
    const day = String(date.getDate()).padStart(2, '0')
    const random = Math.floor(Math.random() * 1000).toString().padStart(3, '0')
    return `INV-${year}${month}${day}-${random}`
  }

  const handleConvertToJob = () => {
    if (!invoice) return

    if (!convertJobData.scheduledDate) {
      toast.error('Please select a scheduled date for the job')
      return
    }

    const newJob = {
      jobType: "Repair" as const,
      serviceType: "repair" as const,
      status: "Scheduled" as const,
      customerName: invoice.customerName,
      address: invoice.serviceAddress,
      scheduledDate: `${convertJobData.scheduledDate}T09:00:00Z`,
      assignedTeam: convertJobData.assignedTeam as "Team Alpha" | "Team Bravo" | "Unassigned",
      assignedTech: convertJobData.assignedTech || undefined,
      estimatedDuration: convertJobData.estimatedDuration,
      customerNotified: false,
      techEnRoute: false,
      invoiceId: invoice.id,
      invoiceAmount: invoice.total
    }

    addJob(newJob)
    
    toast.success(`Invoice converted to job successfully! Total value: $${invoice.total.toFixed(2)}`)
    setIsConvertDialogOpen(false)
    
    // Navigate to the jobs page
    router.push('/dashboard/jobs')
  }

  const handleSendInvoice = () => {
    if (!invoice) return

    // In a real app, this would send the invoice via email
    console.log('Sending invoice:', invoice.id)
    toast.success(`Invoice sent to ${invoice.customerEmail}`)
    
    // Update invoice status
    setInvoice(prev => prev ? { ...prev, status: "Sent" } : null)
  }

  const handleDownloadInvoice = () => {
    if (!invoice) return

    // In a real app, this would generate and download a PDF
    console.log('Downloading invoice:', invoice.id)
    toast.success('Invoice PDF downloaded successfully')
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case "Paid": return "default"
      case "Sent": return "secondary" 
      case "Draft": return "outline"
      case "Overdue": return "destructive"
      case "Cancelled": return "destructive"
      default: return "outline"
    }
  }

  if (!invoice) {
    return (
      <div className="flex items-center justify-center h-[50vh]">
        <div className="text-center">
          <Receipt className="h-16 w-16 mx-auto text-muted-foreground mb-4" />
          <h2 className="text-2xl font-semibold mb-2">Invoice not found</h2>
          <p className="text-muted-foreground mb-4">Please check the invoice ID or create a new invoice.</p>
          <Button onClick={() => router.push("/dashboard/calculator")}>
            <Plus className="h-4 w-4 mr-2" />
            Create New Invoice
          </Button>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => router.back()}
          >
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div>
            <h1 className="text-3xl font-bold">Invoice #{invoice.invoiceNumber}</h1>
            <div className="flex items-center gap-2 mt-1">
              <Badge variant={getStatusColor(invoice.status)}>
                {invoice.status}
              </Badge>
              <span className="text-muted-foreground">
                Issued {format(new Date(invoice.issueDate), "MMM d, yyyy")}
              </span>
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" onClick={handleDownloadInvoice}>
            <Download className="h-4 w-4 mr-2" />
            Download
          </Button>
          <Button variant="outline" onClick={handleSendInvoice}>
            <Send className="h-4 w-4 mr-2" />
            Send Invoice
          </Button>
          <Button onClick={() => setIsConvertDialogOpen(true)}>
            <Wrench className="h-4 w-4 mr-2" />
            Convert to Job
          </Button>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-6">
          {/* Company and Customer Info */}
          <Card className="p-6">
            <div className="grid grid-cols-2 gap-8">
              <div>
                <h3 className="font-semibold mb-3">From:</h3>
                <div className="space-y-1">
                  <p className="font-medium">Your Company Name</p>
                  <p className="text-sm text-muted-foreground">123 Business Street</p>
                  <p className="text-sm text-muted-foreground">Houston, TX 77001</p>
                  <p className="text-sm text-muted-foreground">Phone: (555) 123-4567</p>
                  <p className="text-sm text-muted-foreground">Email: info@company.com</p>
                </div>
              </div>
              <div>
                <h3 className="font-semibold mb-3">Bill To:</h3>
                <div className="space-y-1">
                  <p className="font-medium">{invoice.customerName}</p>
                  <p className="text-sm text-muted-foreground">{invoice.serviceAddress}</p>
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Phone className="h-3 w-3" />
                    {invoice.customerPhone}
                  </div>
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Mail className="h-3 w-3" />
                    {invoice.customerEmail}
                  </div>
                </div>
              </div>
            </div>
          </Card>

          {/* Invoice Items */}
          <Card className="p-6">
            <h2 className="text-lg font-semibold mb-4">Services & Items</h2>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Description</TableHead>
                  <TableHead className="text-right">Qty</TableHead>
                  <TableHead className="text-right">Unit Price</TableHead>
                  <TableHead className="text-right">Total</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {invoice.items.map((item) => (
                  <TableRow key={item.id}>
                    <TableCell>
                      <div className="font-medium">{item.description}</div>
                    </TableCell>
                    <TableCell className="text-right">{item.quantity}</TableCell>
                    <TableCell className="text-right">${item.unitPrice.toFixed(2)}</TableCell>
                    <TableCell className="text-right font-medium">
                      ${item.total.toFixed(2)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Card>

          {/* Notes */}
          {invoice.notes && (
            <Card className="p-6">
              <h2 className="text-lg font-semibold mb-4">Notes</h2>
              <p className="text-sm text-muted-foreground whitespace-pre-wrap">
                {invoice.notes}
              </p>
            </Card>
          )}
        </div>

        <div className="space-y-6">
          {/* Invoice Summary */}
          <Card className="p-6">
            <h2 className="text-lg font-semibold mb-4">Invoice Summary</h2>
            <div className="space-y-3">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Subtotal</span>
                <span className="font-medium">${invoice.subtotal.toFixed(2)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Tax ({invoice.taxRate}%)</span>
                <span className="font-medium">${invoice.taxAmount.toFixed(2)}</span>
              </div>
              <Separator />
              <div className="flex justify-between text-lg">
                <span className="font-semibold">Total</span>
                <span className="font-bold">${invoice.total.toFixed(2)}</span>
              </div>
            </div>
          </Card>

          {/* Payment Details */}
          <Card className="p-6">
            <h2 className="text-lg font-semibold mb-4">Payment Details</h2>
            <div className="space-y-3">
              <div>
                <Label className="text-muted-foreground">Issue Date</Label>
                <p className="mt-1">{format(new Date(invoice.issueDate), "MMM d, yyyy")}</p>
              </div>
              <div>
                <Label className="text-muted-foreground">Due Date</Label>
                <div className="flex items-center gap-2 mt-1">
                  <Calendar className="h-4 w-4 text-muted-foreground" />
                  {format(new Date(invoice.dueDate), "MMM d, yyyy")}
                </div>
              </div>
              <div>
                <Label className="text-muted-foreground">Payment Terms</Label>
                <p className="mt-1">{invoice.paymentTerms}</p>
              </div>
              {invoice.status === "Overdue" && (
                <Badge variant="destructive" className="w-full justify-center">
                  Payment Overdue
                </Badge>
              )}
            </div>
          </Card>

          {/* Quick Actions */}
          <Card className="p-6">
            <h2 className="text-lg font-semibold mb-4">Quick Actions</h2>
            <div className="space-y-2">
              <Button variant="outline" className="w-full justify-start">
                <Edit className="h-4 w-4 mr-2" />
                Edit Invoice
              </Button>
              <Button variant="outline" className="w-full justify-start">
                <CheckCircle className="h-4 w-4 mr-2" />
                Mark as Paid
              </Button>
              <Button variant="outline" className="w-full justify-start">
                <FileText className="h-4 w-4 mr-2" />
                Duplicate Invoice
              </Button>
            </div>
          </Card>
        </div>
      </div>

      {/* Convert to Job Dialog */}
      <Dialog open={isConvertDialogOpen} onOpenChange={setIsConvertDialogOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Convert Invoice to Job</DialogTitle>
            <DialogDescription>
              Create a new job based on this invoice. This will schedule work to be performed.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="scheduled-date">Scheduled Date *</Label>
                <Input
                  id="scheduled-date"
                  type="date"
                  value={convertJobData.scheduledDate}
                  onChange={(e) => setConvertJobData(prev => ({ ...prev, scheduledDate: e.target.value }))}
                  min={format(new Date(), "yyyy-MM-dd")}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="estimated-duration">Estimated Duration (hours)</Label>
                <Input
                  id="estimated-duration"
                  type="number"
                  min="1"
                  max="24"
                  value={convertJobData.estimatedDuration}
                  onChange={(e) => setConvertJobData(prev => ({ ...prev, estimatedDuration: parseInt(e.target.value) || 2 }))}
                />
              </div>
            </div>
            
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="assigned-team">Assigned Team</Label>
                <Select
                  value={convertJobData.assignedTeam}
                  onValueChange={(value) => setConvertJobData(prev => ({ ...prev, assignedTeam: value }))}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Team Alpha">Team Alpha</SelectItem>
                    <SelectItem value="Team Bravo">Team Bravo</SelectItem>
                    <SelectItem value="Unassigned">Unassigned</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="assigned-tech">Assigned Technician (Optional)</Label>
                <Select
                  value={convertJobData.assignedTech}
                  onValueChange={(value) => setConvertJobData(prev => ({ ...prev, assignedTech: value }))}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select technician" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="">None</SelectItem>
                    <SelectItem value="John Smith">John Smith</SelectItem>
                    <SelectItem value="Jane Doe">Jane Doe</SelectItem>
                    <SelectItem value="Mike Johnson">Mike Johnson</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="job-notes">Job Notes</Label>
              <Textarea
                id="job-notes"
                placeholder="Additional notes for the job..."
                value={convertJobData.notes}
                onChange={(e) => setConvertJobData(prev => ({ ...prev, notes: e.target.value }))}
                rows={3}
              />
            </div>

            <Card className="p-4 bg-muted/50">
              <h4 className="font-semibold mb-2">Job Summary</h4>
              <div className="space-y-1 text-sm">
                <div className="flex justify-between">
                  <span>Customer:</span>
                  <span>{invoice.customerName}</span>
                </div>
                <div className="flex justify-between">
                  <span>Address:</span>
                  <span>{invoice.serviceAddress}</span>
                </div>
                <div className="flex justify-between">
                  <span>Invoice Total:</span>
                  <span className="font-semibold">${invoice.total.toFixed(2)}</span>
                </div>
                <div className="flex justify-between">
                  <span>Services:</span>
                  <span>{invoice.items.length} item(s)</span>
                </div>
              </div>
            </Card>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsConvertDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleConvertToJob}>
              <Wrench className="h-4 w-4 mr-2" />
              Convert to Job
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

export default function InvoicePage() {
  return (
    <Suspense fallback={
      <div className="flex items-center justify-center h-[50vh]">
        <div className="text-center">
          <Receipt className="h-16 w-16 mx-auto text-muted-foreground mb-4" />
          <p className="text-muted-foreground">Loading invoice...</p>
        </div>
      </div>
    }>
      <InvoiceContent />
    </Suspense>
  )
}