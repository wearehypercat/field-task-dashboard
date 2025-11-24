"use client"

import { useState, useEffect } from "react"
import { Calculator as CalcIcon, Plus, Trash2, Save, FileText, DollarSign, Percent, Send, Download, Receipt, Calendar, Eye, Mail, Wrench, Search, Check, ChevronsUpDown } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Slider } from "@/components/ui/slider"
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
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
} from "@/components/ui/command"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import { mockPricebookItems } from "@/data/mock-pricebook"
import { mockCustomers } from "@/data/mock-customers"
import { mockProperties } from "@/data/mock-properties"
import { PricebookItem } from "@/types/pricebook"
import { useApp } from "@/contexts/app-context"
import { useAuth } from "@/contexts/auth-context"
import { AddCustomerDialog } from "@/components/customers/add-customer-dialog"
import { cn } from "@/lib/utils"
import { toast } from "sonner"

interface QuoteItem {
  id: string
  pricebookItem: PricebookItem
  quantity: number
  discount: number
  total: number
}

interface Quote {
  customer?: string
  property?: string
  items: QuoteItem[]
  subtotal: number
  discount: number
  tax: number
  total: number
  notes?: string
}

export default function CalculatorPage() {
  const { customers, properties, addQuote, updateQuote, addJob } = useApp()
  const { currentOrganization, currentUser } = useAuth()
  const [quote, setQuote] = useState<Quote>({
    items: [],
    subtotal: 0,
    discount: 0,
    tax: 0,
    total: 0
  })
  const [selectedItem, setSelectedItem] = useState<string>("")
  const [quantity, setQuantity] = useState<number>(1)
  const [itemDiscount, setItemDiscount] = useState<number>(0)
  const [overallDiscount, setOverallDiscount] = useState<number>(0)
  const [taxRate, setTaxRate] = useState<number>(7) // Default 7% tax rate
  const [profitMargin, setProfitMargin] = useState<number>(25) // Default 25% profit margin
  const [isInvoiceDialogOpen, setIsInvoiceDialogOpen] = useState(false)
  const [isPreviewDialogOpen, setIsPreviewDialogOpen] = useState(false)
  const [isEmailDialogOpen, setIsEmailDialogOpen] = useState(false)
  const [savedDrafts, setSavedDrafts] = useState<Quote[]>([])
  const [currentQuoteId, setCurrentQuoteId] = useState<string | null>(null)
  const [customerSearch, setCustomerSearch] = useState<string>("")
  const [customerSearchOpen, setCustomerSearchOpen] = useState(false)
  const [isAddCustomerOpen, setIsAddCustomerOpen] = useState(false)
  const [emailData, setEmailData] = useState({
    to: "",
    subject: "",
    message: ""
  })
  const [invoiceData, setInvoiceData] = useState({
    invoiceNumber: "",
    dueDate: "",
    paymentTerms: "Net 30",
    notes: ""
  })

  // Auto-fill property when customer is selected
  useEffect(() => {
    if (quote.customer) {
      const customerProperties = properties.filter(p => p.customerId === quote.customer)
      if (customerProperties.length === 1) {
        setQuote(prev => ({ ...prev, property: customerProperties[0].id }))
      }
    }
  }, [quote.customer, properties])

  const handleCreateCustomer = () => {
    setCustomerSearchOpen(false)
    setIsAddCustomerOpen(true)
  }

  const handleCustomerCreated = (customerId: string) => {
    setQuote(prev => ({ ...prev, customer: customerId }))
    setIsAddCustomerOpen(false)
  }

  const selectedCustomer = customers.find(c => c.id === quote.customer)

  const addItem = () => {
    const pricebookItem = mockPricebookItems.find(item => item.id === selectedItem)
    if (!pricebookItem) return

    const discountAmount = (pricebookItem.price * quantity * itemDiscount) / 100
    const total = (pricebookItem.price * quantity) - discountAmount

    const newItem: QuoteItem = {
      id: Date.now().toString(),
      pricebookItem,
      quantity,
      discount: itemDiscount,
      total
    }

    const updatedItems = [...quote.items, newItem]
    updateQuoteTotals(updatedItems)
    
    // Reset form
    setSelectedItem("")
    setQuantity(1)
    setItemDiscount(0)
  }

  const removeItem = (itemId: string) => {
    const updatedItems = quote.items.filter(item => item.id !== itemId)
    updateQuoteTotals(updatedItems)
  }

  const updateQuoteTotals = (items: QuoteItem[]) => {
    const subtotal = items.reduce((sum, item) => sum + item.total, 0)
    const discountAmount = (subtotal * overallDiscount) / 100
    const discountedSubtotal = subtotal - discountAmount
    const taxAmount = (discountedSubtotal * taxRate) / 100
    const total = discountedSubtotal + taxAmount

    setQuote({
      ...quote,
      items,
      subtotal,
      discount: discountAmount,
      tax: taxAmount,
      total
    })
  }

  const updateOverallDiscount = (discount: number) => {
    setOverallDiscount(discount)
    updateQuoteTotals(quote.items)
  }

  const updateTaxRate = (rate: number) => {
    setTaxRate(rate)
    updateQuoteTotals(quote.items)
  }

  const adjustPricesForMargin = (targetMargin: number) => {
    if (quote.items.length === 0) return

    const totalCost = quote.items.reduce((sum, item) => {
      const cost = item.pricebookItem.cost || 0
      return sum + (cost * item.quantity)
    }, 0)

    if (totalCost === 0) return

    // Calculate required revenue to achieve target margin
    const targetRevenue = totalCost / (1 - targetMargin / 100)
    const currentSubtotal = quote.subtotal

    if (currentSubtotal === 0) return

    // Calculate adjustment multiplier
    const multiplier = targetRevenue / currentSubtotal

    // Adjust each item's price
    const adjustedItems = quote.items.map(item => {
      const adjustedTotal = item.total * multiplier
      return {
        ...item,
        total: adjustedTotal
      }
    })

    updateQuoteTotals(adjustedItems)
  }

  const calculateMargin = () => {
    const totalCost = quote.items.reduce((sum, item) => {
      const cost = item.pricebookItem.cost || 0
      return sum + (cost * item.quantity)
    }, 0)
    
    const totalRevenue = quote.total
    const margin = totalCost > 0 ? ((totalRevenue - totalCost) / totalRevenue) * 100 : 0
    return Math.round(margin)
  }

  const laborHours = quote.items.reduce((sum, item) => {
    return sum + (item.pricebookItem.laborHours || 0) * item.quantity
  }, 0)

  const generateInvoiceNumber = () => {
    const date = new Date()
    const year = date.getFullYear()
    const month = String(date.getMonth() + 1).padStart(2, '0')
    const day = String(date.getDate()).padStart(2, '0')
    const random = Math.floor(Math.random() * 1000).toString().padStart(3, '0')
    return `INV-${year}${month}${day}-${random}`
  }

  const createInvoice = () => {
    if (!quote.customer || quote.items.length === 0) {
      alert("Please select a customer and add items before creating an invoice.")
      return
    }
    
    const defaultDueDate = new Date()
    defaultDueDate.setDate(defaultDueDate.getDate() + 30)
    
    setInvoiceData({
      invoiceNumber: generateInvoiceNumber(),
      dueDate: defaultDueDate.toISOString().split('T')[0],
      paymentTerms: "Net 30",
      notes: ""
    })
    setIsInvoiceDialogOpen(true)
  }

  const handleCreateInvoice = () => {
    // Here you would typically save the invoice to your backend
    console.log("Creating invoice:", {
      ...invoiceData,
      customer: quote.customer,
      items: quote.items,
      totals: {
        subtotal: quote.subtotal,
        discount: quote.discount,
        tax: quote.tax,
        total: quote.total
      }
    })

    setIsInvoiceDialogOpen(false)
    // Reset the quote after creating invoice
    setQuote({
      items: [],
      subtotal: 0,
      discount: 0,
      tax: 0,
      total: 0
    })
    alert("Invoice created successfully! It would typically be saved to your billing system and emailed to the customer.")
  }

  const handleSaveDraft = async () => {
    if (quote.items.length === 0) {
      toast.error("Please add items to the quote before saving as draft.")
      return
    }

    if (!currentOrganization) {
      toast.error("No organization context found")
      return
    }

    try {
      const customer = customers.find(c => c.id === quote.customer)
      const property = properties.find(p => p.id === quote.property)

      const quoteData = {
        organizationId: currentOrganization.id,
        customerId: quote.customer,
        customerName: customer?.name,
        propertyId: quote.property,
        propertyAddress: property?.address,
        status: 'Draft' as const,
        items: quote.items.map(item => ({
          id: item.id,
          name: item.pricebookItem.name,
          description: item.pricebookItem.description,
          quantity: item.quantity,
          unitPrice: item.pricebookItem.price,
          discount: item.discount,
          total: item.total,
          laborHours: item.pricebookItem.laborHours,
        })),
        subtotal: quote.subtotal,
        discount: quote.discount,
        discountPercent: overallDiscount,
        tax: quote.tax,
        taxRate: taxRate,
        profitMargin: profitMargin,
        total: quote.total,
        notes: quote.notes,
      }

      if (currentQuoteId) {
        await updateQuote(currentQuoteId, quoteData)
        toast.success("Draft updated successfully!")
      } else {
        const created = await addQuote(quoteData)
        setCurrentQuoteId(created.id)
        toast.success("Draft saved successfully!")
      }
    } catch (error) {
      console.error('Error saving draft:', error)
      toast.error(error instanceof Error ? error.message : "Failed to save draft")
    }
  }

  const handleCreateQuote = async () => {
    if (!quote.customer || quote.items.length === 0) {
      toast.error("Please select a customer and add items before creating a quote.")
      return
    }

    if (!currentOrganization) {
      toast.error("No organization context found")
      return
    }

    try {
      const customer = customers.find(c => c.id === quote.customer)
      const property = properties.find(p => p.id === quote.property)

      const quoteData = {
        organizationId: currentOrganization.id,
        customerId: quote.customer,
        customerName: customer?.name,
        propertyId: quote.property,
        propertyAddress: property?.address,
        status: 'Sent' as const,
        items: quote.items.map(item => ({
          id: item.id,
          name: item.pricebookItem.name,
          description: item.pricebookItem.description,
          quantity: item.quantity,
          unitPrice: item.pricebookItem.price,
          discount: item.discount,
          total: item.total,
          laborHours: item.pricebookItem.laborHours,
        })),
        subtotal: quote.subtotal,
        discount: quote.discount,
        discountPercent: overallDiscount,
        tax: quote.tax,
        taxRate: taxRate,
        profitMargin: profitMargin,
        total: quote.total,
        notes: quote.notes,
        validUntil: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
        sentDate: new Date().toISOString(),
      }

      if (currentQuoteId) {
        await updateQuote(currentQuoteId, { ...quoteData, status: 'Sent' })
        toast.success(`Quote ${currentQuoteId} created successfully!`)
      } else {
        const created = await addQuote(quoteData)
        toast.success(`Quote ${created.quoteNumber} created successfully!`)
      }

      // Reset for new quote
      setQuote({
        items: [],
        subtotal: 0,
        discount: 0,
        tax: 0,
        total: 0
      })
      setCurrentQuoteId(null)
    } catch (error) {
      console.error('Error creating quote:', error)
      toast.error(error instanceof Error ? error.message : "Failed to create quote")
    }
  }

  const handlePreviewQuote = () => {
    if (!quote.customer || quote.items.length === 0) {
      alert("Please select a customer and add items before previewing.")
      return
    }
    setIsPreviewDialogOpen(true)
  }

  const handleDownloadQuote = () => {
    if (!quote.customer || quote.items.length === 0) {
      alert("Please select a customer and add items before downloading.")
      return
    }

    try {
      // Get customer info
      const customer = mockCustomers.find(c => c.id === quote.customer)
      const property = mockProperties.find(p => p.id === quote.property)

      if (!customer) {
        alert("Customer information not found.")
        return
      }

      // Create PDF-like content in HTML format for better compatibility
      const quoteContent = `
<!DOCTYPE html>
<html>
<head>
    <title>Quote - ${customer.name}</title>
    <style>
        body { font-family: Arial, sans-serif; margin: 20px; }
        .header { text-align: center; border-bottom: 2px solid #333; padding-bottom: 20px; }
        .quote-info { display: flex; justify-content: space-between; margin: 20px 0; }
        table { width: 100%; border-collapse: collapse; margin: 20px 0; }
        th, td { border: 1px solid #ddd; padding: 8px; text-align: left; }
        th { background-color: #f2f2f2; }
        .totals { text-align: right; margin-top: 20px; }
        .total-line { font-weight: bold; font-size: 18px; border-top: 2px solid #333; }
    </style>
</head>
<body>
    <div class="header">
        <h1>Your Company Name</h1>
        <p>123 Business Street, City, State 12345</p>
        <p>Phone: (555) 123-4567 | Email: info@company.com</p>
    </div>

    <h2>QUOTE</h2>

    <div class="quote-info">
        <div>
            <h3>Quote For:</h3>
            <p><strong>${customer.name}</strong></p>
            <p>${customer.address}</p>
            <p>${customer.phone}</p>
            <p>${customer.email}</p>
            ${property ? `<p><strong>Property:</strong> ${property.name} - ${property.address}</p>` : ''}
        </div>
        <div>
            <h3>Quote Details:</h3>
            <p><strong>Quote #:</strong> ${currentQuoteId || `QT-${Date.now()}`}</p>
            <p><strong>Date:</strong> ${new Date().toLocaleDateString()}</p>
            <p><strong>Valid Until:</strong> ${new Date(Date.now() + 30*24*60*60*1000).toLocaleDateString()}</p>
        </div>
    </div>

    <table>
        <thead>
            <tr>
                <th>Description</th>
                <th>Qty</th>
                <th>Unit Price</th>
                <th>Total</th>
            </tr>
        </thead>
        <tbody>
            ${quote.items.map(item => `
                <tr>
                    <td>
                        <strong>${item.pricebookItem.name}</strong><br>
                        <small>${item.pricebookItem.description}</small>
                    </td>
                    <td>${item.quantity}</td>
                    <td>$${item.pricebookItem.price}</td>
                    <td>$${item.total.toFixed(2)}</td>
                </tr>
            `).join('')}
        </tbody>
    </table>

    <div class="totals">
        <p>Subtotal: $${quote.subtotal.toFixed(2)}</p>
        ${quote.discount > 0 ? `<p>Discount: -$${quote.discount.toFixed(2)}</p>` : ''}
        <p>Tax (${taxRate}%): $${quote.tax.toFixed(2)}</p>
        <p class="total-line">Total: $${quote.total.toFixed(2)}</p>
    </div>

    ${quote.notes ? `
    <div style="margin-top: 30px;">
        <h3>Notes:</h3>
        <p>${quote.notes}</p>
    </div>
    ` : ''}

    <div style="text-align: center; margin-top: 50px; font-size: 12px; color: #666;">
        <p>Thank you for your business! This quote is valid for 30 days.</p>
    </div>
</body>
</html>`

      // Create filename
      const sanitizedName = customer.name.replace(/[^a-zA-Z0-9]/g, '_')
      const timestamp = new Date().toISOString().split('T')[0]
      const filename = `Quote_${sanitizedName}_${timestamp}.html`

      // Create downloadable file
      const dataBlob = new Blob([quoteContent], {type: 'text/html'})
      const link = document.createElement('a')
      link.href = URL.createObjectURL(dataBlob)
      link.download = filename
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
      URL.revokeObjectURL(link.href)

      alert("Quote downloaded successfully as HTML file! You can open it in a browser and print to PDF if needed.")
    } catch (error) {
      console.error("Error downloading quote:", error)
      alert("Error downloading quote. Please try again.")
    }
  }

  const handleEmailQuote = () => {
    if (!quote.customer || quote.items.length === 0) {
      alert("Please select a customer and add items before emailing.")
      return
    }

    const customer = mockCustomers.find(c => c.id === quote.customer)
    setEmailData({
      to: customer?.email || "",
      subject: `Quote for Services - ${customer?.name}`,
      message: `Dear ${customer?.name},\n\nPlease find attached our quote for the requested services.\n\nTotal Amount: $${quote.total.toFixed(2)}\n\nThank you for considering our services.`
    })
    setIsEmailDialogOpen(true)
  }

  const handleSendEmail = () => {
    console.log("Sending email:", {
      to: emailData.to,
      subject: emailData.subject,
      message: emailData.message,
      quoteData: {
        customer: quote.customer,
        items: quote.items,
        total: quote.total
      }
    })

    alert("Quote emailed successfully!")
    setIsEmailDialogOpen(false)
  }

  const handleConvertToJob = async () => {
    if (!quote.customer || quote.items.length === 0) {
      toast.error("Please select a customer and add items before converting to job.")
      return
    }

    if (!currentOrganization) {
      toast.error("No organization context found")
      return
    }

    const customer = customers.find(c => c.id === quote.customer)
    const property = properties.find(p => p.id === quote.property)

    if (!customer) {
      toast.error("Customer information not found.")
      return
    }

    try {
      // First, save or update the quote if it hasn't been saved yet
      let quoteId = currentQuoteId
      if (!quoteId) {
        const quoteData = {
          organizationId: currentOrganization.id,
          customerId: quote.customer,
          customerName: customer.name,
          propertyId: quote.property,
          propertyAddress: property?.address,
          status: 'Sent' as const,
          items: quote.items.map(item => ({
            id: item.id,
            name: item.pricebookItem.name,
            description: item.pricebookItem.description,
            quantity: item.quantity,
            unitPrice: item.pricebookItem.price,
            discount: item.discount,
            total: item.total,
            laborHours: item.pricebookItem.laborHours,
          })),
          subtotal: quote.subtotal,
          discount: quote.discount,
          discountPercent: overallDiscount,
          tax: quote.tax,
          taxRate: taxRate,
          profitMargin: profitMargin,
          total: quote.total,
          notes: quote.notes,
        }
        const created = await addQuote(quoteData)
        quoteId = created.id
      }

      // Create the job
      const newJob = {
        organizationId: currentOrganization.id,
        jobType: "Quote" as const,
        serviceType: "repair" as const,
        status: "Scheduled" as const,
        customerId: customer.id,
        customerName: customer.name,
        customerPhone: customer.phone || "",
        customerEmail: customer.email || "",
        propertyId: property?.id,
        address: property?.address || customer.address || "",
        scheduledDate: new Date().toISOString(),
        assignedTeam: "Unassigned" as const,
        estimatedDuration: laborHours,
        priority: "Medium" as const,
        customerNotified: false,
        techEnRoute: false,
        notes: `Converted from quote ${quoteId}. Total value: $${quote.total.toFixed(2)}${quote.notes ? `\n\nOriginal notes: ${quote.notes}` : ''}`,
      }

      await addJob(newJob)

      // Update quote status to Converted
      await updateQuote(quoteId, {
        status: 'Converted',
        convertedJobId: newJob.id,
      })

      toast.success(`Quote successfully converted to job!`)

      // Reset quote after successful conversion
      setQuote({
        items: [],
        subtotal: 0,
        discount: 0,
        tax: 0,
        total: 0
      })
      setCurrentQuoteId(null)
    } catch (error) {
      console.error("Error converting quote to job:", error)
      toast.error(error instanceof Error ? error.message : "Failed to convert quote to job")
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold">Quote Calculator</h1>
        <div className="flex gap-2">
          <Button variant="outline" onClick={handleSaveDraft}>
            <Save className="h-4 w-4 mr-2" />
            Save Draft
          </Button>
          <Button onClick={handleCreateQuote}>
            <Send className="h-4 w-4 mr-2" />
            Create Quote
          </Button>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-6">
          <Card className="p-6">
            <h2 className="text-lg font-semibold mb-4">Customer Information</h2>
            <div className="space-y-4">
              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="customer">Customer *</Label>
                  <Popover open={customerSearchOpen} onOpenChange={setCustomerSearchOpen}>
                    <PopoverTrigger asChild>
                      <Button
                        variant="outline"
                        role="combobox"
                        aria-expanded={customerSearchOpen}
                        className="w-full justify-between"
                      >
                        {selectedCustomer ? selectedCustomer.name : "Search customers..."}
                        <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-[400px] p-0">
                      <Command>
                        <CommandInput placeholder="Search by name, email, or phone..." />
                        <CommandEmpty>
                          <div className="p-4 text-center">
                            <p className="text-sm text-muted-foreground mb-2">No customer found</p>
                            <Button onClick={handleCreateCustomer} size="sm">
                              <Plus className="h-4 w-4 mr-2" />
                              Create New Customer
                            </Button>
                          </div>
                        </CommandEmpty>
                        <CommandGroup className="max-h-64 overflow-auto">
                          {customers.map((customer) => (
                            <CommandItem
                              key={customer.id}
                              value={`${customer.name} ${customer.email} ${customer.phone}`}
                              onSelect={() => {
                                setQuote(prev => ({ ...prev, customer: customer.id }))
                                setCustomerSearchOpen(false)
                              }}
                            >
                              <Check
                                className={cn(
                                  "mr-2 h-4 w-4",
                                  quote.customer === customer.id ? "opacity-100" : "opacity-0"
                                )}
                              />
                              <div>
                                <div className="font-medium">{customer.name}</div>
                                <div className="text-xs text-muted-foreground">
                                  {customer.email} • {customer.phone}
                                </div>
                              </div>
                            </CommandItem>
                          ))}
                        </CommandGroup>
                      </Command>
                    </PopoverContent>
                  </Popover>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="property">Property (Optional)</Label>
                  <Select
                    value={quote.property}
                    onValueChange={(value) => setQuote({...quote, property: value})}
                    disabled={!quote.customer}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder={quote.customer ? "Select property" : "Select customer first"} />
                    </SelectTrigger>
                    <SelectContent>
                      {properties
                        .filter(prop => prop.customerId === quote.customer)
                        .map(property => (
                          <SelectItem key={property.id} value={property.id}>
                            {property.name} - {property.address}
                          </SelectItem>
                        ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </div>
          </Card>

          <AddCustomerDialog
            open={isAddCustomerOpen}
            onOpenChange={setIsAddCustomerOpen}
            onCustomerAdded={handleCustomerCreated}
          />

          <Card className="p-6">
            <h2 className="text-lg font-semibold mb-4">Add Items</h2>
            <div className="grid gap-4 md:grid-cols-4">
              <div className="md:col-span-2 space-y-2">
                <Label htmlFor="item">Service/Product</Label>
                <Select value={selectedItem} onValueChange={setSelectedItem}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select item from pricebook" />
                  </SelectTrigger>
                  <SelectContent>
                    {mockPricebookItems
                      .filter(item => item.isActive)
                      .map(item => (
                        <SelectItem key={item.id} value={item.id}>
                          {item.name} - ${item.price}
                        </SelectItem>
                      ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="quantity">Quantity</Label>
                <Input
                  id="quantity"
                  type="number"
                  min="1"
                  value={quantity}
                  onChange={(e) => setQuantity(parseInt(e.target.value) || 1)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="discount">Discount %</Label>
                <Input
                  id="discount"
                  type="number"
                  min="0"
                  max="100"
                  value={itemDiscount}
                  onChange={(e) => setItemDiscount(parseFloat(e.target.value) || 0)}
                />
              </div>
            </div>
            <Button 
              className="mt-4" 
              onClick={addItem}
              disabled={!selectedItem}
            >
              <Plus className="h-4 w-4 mr-2" />
              Add Item
            </Button>
          </Card>

          <Card className="p-6">
            <h2 className="text-lg font-semibold mb-4">Quote Items</h2>
            {quote.items.length > 0 ? (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Item</TableHead>
                    <TableHead>Qty</TableHead>
                    <TableHead>Unit Price</TableHead>
                    <TableHead>Discount</TableHead>
                    <TableHead>Total</TableHead>
                    <TableHead></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {quote.items.map((item) => (
                    <TableRow key={item.id}>
                      <TableCell>
                        <div>
                          <div className="font-medium">{item.pricebookItem.name}</div>
                          <div className="text-sm text-muted-foreground">
                            {item.pricebookItem.description}
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>{item.quantity}</TableCell>
                      <TableCell>${item.pricebookItem.price}</TableCell>
                      <TableCell>
                        {item.discount > 0 && (
                          <Badge variant="secondary">{item.discount}%</Badge>
                        )}
                      </TableCell>
                      <TableCell className="font-medium">${item.total.toFixed(2)}</TableCell>
                      <TableCell>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => removeItem(item.id)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            ) : (
              <p className="text-center text-muted-foreground py-8">
                No items added yet. Select items from the pricebook above.
              </p>
            )}
          </Card>

          <Card className="p-6">
            <h2 className="text-lg font-semibold mb-4">Notes</h2>
            <Textarea
              placeholder="Add any notes for this quote..."
              value={quote.notes}
              onChange={(e) => setQuote({...quote, notes: e.target.value})}
              rows={4}
            />
          </Card>
        </div>

        <div className="space-y-6">
          <Card className="p-6">
            <h2 className="text-lg font-semibold mb-4">Quote Summary</h2>
            <div className="space-y-3">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Subtotal</span>
                <span className="font-medium">${quote.subtotal.toFixed(2)}</span>
              </div>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="text-muted-foreground">Overall Discount</span>
                  <Input
                    type="number"
                    min="0"
                    max="100"
                    value={overallDiscount}
                    onChange={(e) => updateOverallDiscount(parseFloat(e.target.value) || 0)}
                    className="w-16 h-8"
                  />
                  <span className="text-sm">%</span>
                </div>
                <span className="font-medium text-destructive">
                  -${quote.discount.toFixed(2)}
                </span>
              </div>
              <Separator />
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="text-muted-foreground">Tax</span>
                  <Input
                    type="number"
                    min="0"
                    max="100"
                    step="0.25"
                    value={taxRate}
                    onChange={(e) => updateTaxRate(parseFloat(e.target.value) || 0)}
                    className="w-16 h-8"
                  />
                  <span className="text-sm">%</span>
                </div>
                <span className="font-medium">${quote.tax.toFixed(2)}</span>
              </div>
              <Separator />
              <div className="flex justify-between text-lg">
                <span className="font-semibold">Total</span>
                <span className="font-bold">${quote.total.toFixed(2)}</span>
              </div>
            </div>
          </Card>

          <Card className="p-6">
            <h2 className="text-lg font-semibold mb-4">Quote Metrics</h2>
            <div className="space-y-4">
              {/* Adjustable Profit Margin Slider */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label htmlFor="profit-margin">Target Profit Margin</Label>
                  <Badge variant="outline">
                    {profitMargin}%
                  </Badge>
                </div>
                <Slider
                  id="profit-margin"
                  min={10}
                  max={80}
                  step={1}
                  value={[profitMargin]}
                  onValueChange={(value) => setProfitMargin(value[0])}
                  className="w-full"
                />
                <div className="flex justify-between text-xs text-muted-foreground">
                  <span>10%</span>
                  <span>Baseline: 25%</span>
                  <span>80%</span>
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => adjustPricesForMargin(profitMargin)}
                  disabled={quote.items.length === 0}
                  className="w-full mt-2"
                >
                  <DollarSign className="h-4 w-4 mr-2" />
                  Apply Margin to Prices
                </Button>
              </div>
              
              <Separator />
              
              {/* Current Profit Margin Display */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <span className="text-sm text-muted-foreground">Current Profit Margin</span>
                  <Badge variant={calculateMargin() > 50 ? "default" : calculateMargin() > 30 ? "secondary" : "outline"}>
                    {calculateMargin()}%
                  </Badge>
                </div>
                <div className="w-full bg-secondary rounded-full h-2">
                  <div 
                    className="bg-primary h-2 rounded-full transition-all"
                    style={{ width: `${Math.min(calculateMargin(), 100)}%` }}
                  />
                </div>
              </div>
              <div className="flex justify-between">
                <span className="text-sm text-muted-foreground">Total Labor Hours</span>
                <span className="font-medium">{laborHours} hrs</span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm text-muted-foreground">Items Count</span>
                <span className="font-medium">{quote.items.length}</span>
              </div>
            </div>
          </Card>

          <Card className="p-6">
            <h2 className="text-lg font-semibold mb-4">Actions</h2>
            <div className="space-y-2">
              <Button variant="outline" className="w-full" onClick={handlePreviewQuote}>
                <Eye className="h-4 w-4 mr-2" />
                Preview Quote
              </Button>
              <Button variant="outline" className="w-full" onClick={handleDownloadQuote}>
                <Download className="h-4 w-4 mr-2" />
                Download PDF
              </Button>
              <Button variant="outline" className="w-full" onClick={handleEmailQuote}>
                <Mail className="h-4 w-4 mr-2" />
                Email to Customer
              </Button>
              <Separator className="my-4" />
              <Button
                className="w-full mb-2"
                onClick={createInvoice}
                disabled={!quote.customer || quote.items.length === 0}
              >
                <Receipt className="h-4 w-4 mr-2" />
                Create Invoice
              </Button>
              <Button className="w-full" onClick={handleConvertToJob}>
                <Wrench className="h-4 w-4 mr-2" />
                Convert to Job
              </Button>
            </div>
          </Card>
        </div>
      </div>

      <Dialog open={isInvoiceDialogOpen} onOpenChange={setIsInvoiceDialogOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Create Invoice</DialogTitle>
            <DialogDescription>
              Generate an invoice from this quote. The invoice will be saved to your billing system.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="invoice-number">Invoice Number</Label>
                <Input 
                  id="invoice-number"
                  value={invoiceData.invoiceNumber}
                  onChange={(e) => setInvoiceData(prev => ({ ...prev, invoiceNumber: e.target.value }))}
                  placeholder="Auto-generated"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="due-date">Due Date</Label>
                <Input 
                  id="due-date"
                  type="date"
                  value={invoiceData.dueDate}
                  onChange={(e) => setInvoiceData(prev => ({ ...prev, dueDate: e.target.value }))}
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="payment-terms">Payment Terms</Label>
              <Select 
                value={invoiceData.paymentTerms} 
                onValueChange={(value) => setInvoiceData(prev => ({ ...prev, paymentTerms: value }))}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Due on Receipt">Due on Receipt</SelectItem>
                  <SelectItem value="Net 15">Net 15</SelectItem>
                  <SelectItem value="Net 30">Net 30</SelectItem>
                  <SelectItem value="Net 45">Net 45</SelectItem>
                  <SelectItem value="Net 60">Net 60</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="invoice-notes">Invoice Notes</Label>
              <Textarea 
                id="invoice-notes"
                placeholder="Payment instructions, terms, or additional notes..."
                value={invoiceData.notes}
                onChange={(e) => setInvoiceData(prev => ({ ...prev, notes: e.target.value }))}
                rows={3}
              />
            </div>
            
            <Card className="p-4 bg-muted/50">
              <h4 className="font-semibold mb-2">Invoice Summary</h4>
              <div className="space-y-1 text-sm">
                <div className="flex justify-between">
                  <span>Customer:</span>
                  <span>{mockCustomers.find(c => c.id === quote.customer)?.name}</span>
                </div>
                <div className="flex justify-between">
                  <span>Items:</span>
                  <span>{quote.items.length}</span>
                </div>
                <div className="flex justify-between">
                  <span>Subtotal:</span>
                  <span>${quote.subtotal.toFixed(2)}</span>
                </div>
                <div className="flex justify-between">
                  <span>Tax:</span>
                  <span>${quote.tax.toFixed(2)}</span>
                </div>
                <div className="flex justify-between font-semibold border-t pt-1">
                  <span>Total:</span>
                  <span>${quote.total.toFixed(2)}</span>
                </div>
              </div>
            </Card>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsInvoiceDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleCreateInvoice}>
              <Receipt className="h-4 w-4 mr-2" />
              Create Invoice
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Preview Quote Dialog */}
      <Dialog open={isPreviewDialogOpen} onOpenChange={setIsPreviewDialogOpen}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Quote Preview</DialogTitle>
            <DialogDescription>
              Preview of the quote before finalizing
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-6">
            {/* Company Header */}
            <div className="text-center border-b pb-4">
              <h2 className="text-2xl font-bold">Your Company Name</h2>
              <p className="text-muted-foreground">123 Business Street, City, State 12345</p>
              <p className="text-muted-foreground">Phone: (555) 123-4567 | Email: info@company.com</p>
            </div>

            {/* Quote Header */}
            <div className="grid grid-cols-2 gap-6">
              <div>
                <h3 className="font-semibold mb-2">Quote For:</h3>
                <p className="font-medium">{mockCustomers.find(c => c.id === quote.customer)?.name}</p>
                <p className="text-sm text-muted-foreground">
                  {mockCustomers.find(c => c.id === quote.customer)?.address}
                </p>
                <p className="text-sm text-muted-foreground">
                  {mockCustomers.find(c => c.id === quote.customer)?.phone}
                </p>
              </div>
              <div className="text-right">
                <h3 className="font-semibold mb-2">Quote Details:</h3>
                <p><span className="font-medium">Quote #:</span> {currentQuoteId || `QT-${Date.now()}`}</p>
                <p><span className="font-medium">Date:</span> {new Date().toLocaleDateString()}</p>
                <p><span className="font-medium">Valid Until:</span> {new Date(Date.now() + 30*24*60*60*1000).toLocaleDateString()}</p>
              </div>
            </div>

            {/* Items Table */}
            <div className="border rounded-lg overflow-hidden">
              <table className="w-full">
                <thead className="bg-muted">
                  <tr>
                    <th className="text-left p-3">Description</th>
                    <th className="text-right p-3">Qty</th>
                    <th className="text-right p-3">Unit Price</th>
                    <th className="text-right p-3">Total</th>
                  </tr>
                </thead>
                <tbody>
                  {quote.items.map((item) => (
                    <tr key={item.id} className="border-t">
                      <td className="p-3">
                        <div>
                          <p className="font-medium">{item.pricebookItem.name}</p>
                          <p className="text-sm text-muted-foreground">{item.pricebookItem.description}</p>
                        </div>
                      </td>
                      <td className="text-right p-3">{item.quantity}</td>
                      <td className="text-right p-3">${item.pricebookItem.price}</td>
                      <td className="text-right p-3 font-medium">${item.total.toFixed(2)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Totals */}
            <div className="flex justify-end">
              <div className="w-64 space-y-2">
                <div className="flex justify-between">
                  <span>Subtotal:</span>
                  <span>${quote.subtotal.toFixed(2)}</span>
                </div>
                {quote.discount > 0 && (
                  <div className="flex justify-between text-red-600">
                    <span>Discount:</span>
                    <span>-${quote.discount.toFixed(2)}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span>Tax ({taxRate}%):</span>
                  <span>${quote.tax.toFixed(2)}</span>
                </div>
                <div className="flex justify-between font-bold text-lg border-t pt-2">
                  <span>Total:</span>
                  <span>${quote.total.toFixed(2)}</span>
                </div>
              </div>
            </div>

            {/* Notes */}
            {quote.notes && (
              <div>
                <h4 className="font-semibold mb-2">Notes:</h4>
                <p className="text-sm text-muted-foreground whitespace-pre-wrap">{quote.notes}</p>
              </div>
            )}

            {/* Footer */}
            <div className="text-center text-sm text-muted-foreground border-t pt-4">
              <p>Thank you for your business! This quote is valid for 30 days.</p>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Email Quote Dialog */}
      <Dialog open={isEmailDialogOpen} onOpenChange={setIsEmailDialogOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Email Quote</DialogTitle>
            <DialogDescription>
              Send this quote to the customer via email
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="email-to">To</Label>
              <Input
                id="email-to"
                type="email"
                value={emailData.to}
                onChange={(e) => setEmailData(prev => ({ ...prev, to: e.target.value }))}
                placeholder="customer@email.com"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="email-subject">Subject</Label>
              <Input
                id="email-subject"
                value={emailData.subject}
                onChange={(e) => setEmailData(prev => ({ ...prev, subject: e.target.value }))}
                placeholder="Quote for Services"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="email-message">Message</Label>
              <Textarea
                id="email-message"
                value={emailData.message}
                onChange={(e) => setEmailData(prev => ({ ...prev, message: e.target.value }))}
                rows={6}
                placeholder="Enter your message..."
              />
            </div>

            <Card className="p-4 bg-muted/50">
              <h4 className="font-semibold mb-2">Quote Summary</h4>
              <div className="space-y-1 text-sm">
                <div className="flex justify-between">
                  <span>Quote #:</span>
                  <span>{currentQuoteId || `QT-${Date.now()}`}</span>
                </div>
                <div className="flex justify-between">
                  <span>Customer:</span>
                  <span>{mockCustomers.find(c => c.id === quote.customer)?.name}</span>
                </div>
                <div className="flex justify-between">
                  <span>Total Amount:</span>
                  <span className="font-semibold">${quote.total.toFixed(2)}</span>
                </div>
                <div className="flex justify-between">
                  <span>Items:</span>
                  <span>{quote.items.length}</span>
                </div>
              </div>
            </Card>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsEmailDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleSendEmail}>
              <Mail className="h-4 w-4 mr-2" />
              Send Email
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}