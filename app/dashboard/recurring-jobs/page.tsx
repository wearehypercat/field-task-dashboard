"use client"

import { useState } from "react"
import { Calendar, Clock, DollarSign, RefreshCw, Plus, MoreHorizontal, Pause, Play, X, FileText, User, Mail, CheckCircle, AlertCircle, Send, Check, ChevronsUpDown } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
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
  DialogTrigger,
} from "@/components/ui/dialog"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
} from "@/components/ui/command"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Switch } from "@/components/ui/switch"
import { RecurringJob } from "@/types/recurring-job"
import { format } from "date-fns"
import { sendApprovalEmail, generateApprovalToken } from "@/lib/email-utils"
import { toast } from "sonner"
import { useApp } from "@/contexts/app-context"

export default function RecurringJobsPage() {
  const { recurringJobs, updateRecurringJob, customers, addJob, properties, servicePackages } = useApp()
  const [searchTerm, setSearchTerm] = useState("")
  const [statusFilter, setStatusFilter] = useState<string>("all")
  const [frequencyFilter, setFrequencyFilter] = useState<string>("all")
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false)
  const [selectedCustomerId, setSelectedCustomerId] = useState("")
  const [customerSearchOpen, setCustomerSearchOpen] = useState(false)
  const [selectedPropertyId, setSelectedPropertyId] = useState("")
  const [selectedPackageId, setSelectedPackageId] = useState("")
  const [customerInfo, setCustomerInfo] = useState<{
    phone: string
    email: string
    address: string
    city: string
    state: string
    zipCode: string
  } | null>(null)

  // Form data state
  const [formData, setFormData] = useState({
    name: "",
    background: "Annual Maint.",
    serviceType: "Maintenance",
    frequency: "Monthly",
    price: "",
    duration: "",
  })

  // Handle service package selection
  const handlePackageSelect = (packageId: string) => {
    setSelectedPackageId(packageId)
    const selectedPackage = servicePackages.find(pkg => pkg.id === packageId)

    if (selectedPackage) {
      setFormData({
        ...formData,
        name: selectedPackage.name,
        serviceType: selectedPackage.serviceType,
        frequency: selectedPackage.frequency,
        price: selectedPackage.price.toString(),
        duration: selectedPackage.duration.toString(),
      })
    }
  }

  // Handle customer selection - auto-populate customer info
  const handleCustomerSelect = (customerId: string) => {
    setSelectedCustomerId(customerId)

    if (!customerId) {
      setCustomerInfo(null)
      setSelectedPropertyId("")
      return
    }

    // Find customer in local state (already synced from HighLevel)
    const customer = customers.find(c => c.id === customerId)

    if (customer) {
      // Auto-populate customer information
      setCustomerInfo({
        phone: customer.phone,
        email: customer.email,
        address: customer.address,
        city: customer.city,
        state: customer.state,
        zipCode: customer.zipCode,
      })

      // Find customer's primary property or first property
      const customerProperties = properties.filter(p => p.customerId === customerId)
      if (customerProperties.length > 0) {
        // Use first property by default
        setSelectedPropertyId(customerProperties[0].id)
      }
    }
  }

  // Customer Search Combobox Component
  function CustomerSearchCombobox() {
    return (
      <Popover open={customerSearchOpen} onOpenChange={setCustomerSearchOpen}>
        <PopoverTrigger asChild>
          <Button
            variant="outline"
            role="combobox"
            aria-expanded={customerSearchOpen}
            className="w-full justify-between"
          >
            {selectedCustomerId
              ? customers.find((customer) => customer.id === selectedCustomerId)?.name
              : "Select customer..."}
            <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-full p-0">
          <Command>
            <CommandInput placeholder="Search customers..." />
            <CommandEmpty>No customer found.</CommandEmpty>
            <CommandGroup>
              {customers.map((customer) => (
                <CommandItem
                  key={customer.id}
                  value={customer.name}
                  onSelect={() => {
                    const newCustomerId = customer.id === selectedCustomerId ? "" : customer.id
                    handleCustomerSelect(newCustomerId)
                    setCustomerSearchOpen(false)
                  }}
                >
                  <Check
                    className={`mr-2 h-4 w-4 ${
                      customer.id === selectedCustomerId ? "opacity-100" : "opacity-0"
                    }`}
                  />
                  <div>
                    <div className="font-medium">{customer.name}</div>
                    <div className="text-sm text-muted-foreground">{customer.email}</div>
                  </div>
                </CommandItem>
              ))}
            </CommandGroup>
          </Command>
        </PopoverContent>
      </Popover>
    )
  }

  const filteredJobs = recurringJobs.filter(job => {
    const matchesSearch = 
      job.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      job.background?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      job.customerName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      job.propertyAddress.toLowerCase().includes(searchTerm.toLowerCase())
    const matchesStatus = statusFilter === "all" || job.status === statusFilter
    const matchesFrequency = frequencyFilter === "all" || job.frequency === frequencyFilter
    
    return matchesSearch && matchesStatus && matchesFrequency
  })

  const stats = {
    totalActive: recurringJobs.filter(j => j.status === "Active").length,
    totalPaused: recurringJobs.filter(j => j.status === "Paused").length,
    monthlyRevenue: recurringJobs
      .filter(j => j.status === "Active")
      .reduce((sum, job) => {
        const multiplier = job.frequency === "Weekly" ? 4 :
                         job.frequency === "Bi-Weekly" ? 2 :
                         job.frequency === "Monthly" ? 1 :
                         job.frequency === "Quarterly" ? 0.33 :
                         job.frequency === "Semi-Annual" ? 0.17 :
                         job.frequency === "Annual" ? 0.08 : 0
        return sum + (job.price * multiplier)
      }, 0),
    upcomingThisWeek: recurringJobs.filter(j => {
      const nextDate = new Date(j.nextServiceDate)
      const weekFromNow = new Date()
      weekFromNow.setDate(weekFromNow.getDate() + 7)
      return j.status === "Active" && nextDate <= weekFromNow
    }).length
  }

  const getFrequencyBadgeColor = (frequency: string) => {
    switch (frequency) {
      case "Weekly": return "destructive"
      case "Bi-Weekly": return "default"
      case "Monthly": return "secondary"
      case "Quarterly": return "outline"
      default: return "outline"
    }
  }

  const handleStatusChange = (jobId: string, newStatus: RecurringJob["status"]) => {
    updateRecurringJob(jobId, { status: newStatus })
  }

  const sendApprovalEmailToCustomer = async (job: RecurringJob) => {
    try {
      const customer = customers.find(c => c.id === job.customerId)
      if (!customer) {
        toast.error("Customer not found")
        return
      }

      const approvalToken = generateApprovalToken()
      
      const emailData = {
        recurringJobId: job.id,
        customerEmail: customer.email,
        customerName: job.customerName,
        jobName: job.name,
        serviceType: job.serviceType,
        scheduledDate: job.nextServiceDate,
        approvalToken,
        price: job.price,
        frequency: job.frequency
      }

      const success = await sendApprovalEmail(emailData)
      
      if (success) {
        updateRecurringJob(job.id, {
          approvalEmailSent: true,
          approvalEmailSentDate: new Date().toISOString(),
          approvalToken,
          customerEmail: customer.email,
          approvalStatus: "pending"
        })
        toast.success("Approval email sent successfully")
      } else {
        toast.error("Failed to send approval email")
      }
    } catch (error) {
      toast.error("Error sending approval email")
      console.error(error)
    }
  }

  const handleApprovalStatusChange = (jobId: string, status: "approved" | "rejected") => {
    updateRecurringJob(jobId, { approvalStatus: status })
    if (status === "approved") {
      // Auto-create the job on the dispatch board
      const recurringJob = recurringJobs.find(rj => rj.id === jobId)
      if (recurringJob) {
        createJobFromRecurringJob(recurringJob)
      }
      toast.success("Job approved and added to dispatch board!")
    } else {
      toast.success("Job rejected")
    }
  }

  const createJobFromRecurringJob = (recurringJob: RecurringJob) => {
    const customer = customers.find(c => c.id === recurringJob.customerId)
    
    // Create a new job from the recurring job
    const newJob = {
      customerName: recurringJob.customerName,
      customerPhone: customer?.phone || "",
      address: recurringJob.propertyAddress,
      jobType: "Maintenance" as const,
      serviceType: recurringJob.serviceType.toLowerCase().replace(' ', '-') as any,
      priority: "Medium" as const,
      status: "Scheduled" as const,
      scheduledDate: recurringJob.nextServiceDate,
      estimatedHours: recurringJob.duration,
      assignedTech: recurringJob.assignedTech,
      assignedTeam: recurringJob.assignedTeam,
      notes: `${recurringJob.background ? recurringJob.background + ' - ' : ''}${recurringJob.notes || ''}`,
      recurringJobId: recurringJob.id,
      background: recurringJob.background
    }

    // Add job using the context method
    addJob(newJob)
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold">Recurring Jobs</h1>
        <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="h-4 w-4 mr-2" />
              Create Recurring Job
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>Create Recurring Job</DialogTitle>
              <DialogDescription>
                Set up a new recurring maintenance or service contract.
              </DialogDescription>
            </DialogHeader>
            <div className="grid gap-4 py-4">
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label htmlFor="service-package">Service Package (Optional)</Label>
                  {selectedPackageId && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        setSelectedPackageId("")
                        setFormData({
                          name: "",
                          background: "Annual Maint.",
                          serviceType: "Maintenance",
                          frequency: "Monthly",
                          price: "",
                          duration: "",
                        })
                      }}
                      className="h-6 text-xs"
                    >
                      Clear
                    </Button>
                  )}
                </div>
                <Select value={selectedPackageId} onValueChange={handlePackageSelect}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select from price book or enter custom details" />
                  </SelectTrigger>
                  <SelectContent>
                    {servicePackages
                      .filter(pkg => pkg.isActive)
                      .map((pkg) => (
                        <SelectItem key={pkg.id} value={pkg.id}>
                          <div className="flex items-center justify-between w-full">
                            <span>{pkg.name}</span>
                            <span className="text-muted-foreground ml-4">
                              ${pkg.price} • {pkg.frequency}
                            </span>
                          </div>
                        </SelectItem>
                      ))}
                    {servicePackages.filter(pkg => pkg.isActive).length === 0 && (
                      <SelectItem value="none" disabled>
                        No active service packages
                      </SelectItem>
                    )}
                  </SelectContent>
                </Select>
                {selectedPackageId ? (
                  <p className="text-xs text-green-600 flex items-center gap-1">
                    <Check className="h-3 w-3" />
                    Package selected - you can customize the details below
                  </p>
                ) : (
                  <p className="text-xs text-muted-foreground">
                    Select a package from your price book to auto-fill details below
                  </p>
                )}
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="name">Job Name</Label>
                  <Input
                    id="name"
                    placeholder="System Maintenance"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="background">Background</Label>
                  <Input
                    id="background"
                    placeholder="Annual Maint."
                    value={formData.background}
                    onChange={(e) => setFormData({ ...formData, background: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="customer">Customer</Label>
                  <CustomerSearchCombobox />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="service-type">Service Type</Label>
                  <Select value={formData.serviceType} onValueChange={(value) => setFormData({ ...formData, serviceType: value })}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select type" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Maintenance">Maintenance</SelectItem>
                      <SelectItem value="Inspection">Inspection</SelectItem>
                      <SelectItem value="Filter Change">Filter Change</SelectItem>
                      <SelectItem value="System Check">System Check</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="frequency">Frequency</Label>
                  <Select value={formData.frequency} onValueChange={(value) => setFormData({ ...formData, frequency: value })}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select frequency" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Weekly">Weekly</SelectItem>
                      <SelectItem value="Bi-Weekly">Bi-Weekly</SelectItem>
                      <SelectItem value="Monthly">Monthly</SelectItem>
                      <SelectItem value="Quarterly">Quarterly</SelectItem>
                      <SelectItem value="Semi-Annual">Semi-Annual</SelectItem>
                      <SelectItem value="Annual">Annual</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="price">Price</Label>
                  <Input
                    id="price"
                    type="number"
                    placeholder="350"
                    value={formData.price}
                    onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="duration">Duration (hours)</Label>
                  <Input
                    id="duration"
                    type="number"
                    placeholder="2"
                    value={formData.duration}
                    onChange={(e) => setFormData({ ...formData, duration: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="start-date">Start Date</Label>
                  <Input id="start-date" type="date" />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="property">Property Address</Label>
                {selectedCustomerId && properties.filter(p => p.customerId === selectedCustomerId).length > 1 ? (
                  <Select value={selectedPropertyId} onValueChange={setSelectedPropertyId}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select property" />
                    </SelectTrigger>
                    <SelectContent>
                      {properties
                        .filter(p => p.customerId === selectedCustomerId)
                        .map((property) => (
                          <SelectItem key={property.id} value={property.id}>
                            {property.address}
                          </SelectItem>
                        ))}
                    </SelectContent>
                  </Select>
                ) : (
                  <Input
                    id="property"
                    placeholder="123 Main St, City, State"
                    value={
                      selectedPropertyId
                        ? properties.find(p => p.id === selectedPropertyId)?.address
                        : customerInfo
                          ? `${customerInfo.address}, ${customerInfo.city}, ${customerInfo.state} ${customerInfo.zipCode}`.trim()
                          : ""
                    }
                    readOnly={!!selectedCustomerId}
                    className={selectedCustomerId ? "bg-muted" : ""}
                  />
                )}
                {customerInfo && (
                  <p className="text-xs text-muted-foreground flex items-center gap-1">
                    Auto-populated from customer: {customerInfo.phone} • {customerInfo.email}
                  </p>
                )}
              </div>
              <div className="space-y-2">
                <Label htmlFor="notes">Notes</Label>
                <Textarea id="notes" placeholder="Service details and requirements..." />
              </div>
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="space-y-1">
                    <Label htmlFor="auto-schedule">Auto-schedule jobs</Label>
                    <p className="text-xs text-muted-foreground">
                      Automatically creates jobs on the dispatch board based on frequency
                    </p>
                  </div>
                  <Switch id="auto-schedule" defaultChecked />
                </div>
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setIsAddDialogOpen(false)}>
                Cancel
              </Button>
              <Button onClick={() => setIsAddDialogOpen(false)}>
                Create Recurring Job
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid gap-4 md:grid-cols-4">
        <Card className="p-6">
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium text-muted-foreground">Active Contracts</p>
            <RefreshCw className="h-4 w-4 text-muted-foreground" />
          </div>
          <p className="text-2xl font-bold mt-2">{stats.totalActive}</p>
          <p className="text-xs text-muted-foreground mt-1">
            {stats.totalPaused} paused
          </p>
        </Card>
        <Card className="p-6">
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium text-muted-foreground">Monthly Revenue</p>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </div>
          <p className="text-2xl font-bold mt-2">${Math.round(stats.monthlyRevenue).toLocaleString()}</p>
          <p className="text-xs text-muted-foreground mt-1">
            Recurring income
          </p>
        </Card>
        <Card className="p-6">
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium text-muted-foreground">This Week</p>
            <Calendar className="h-4 w-4 text-muted-foreground" />
          </div>
          <p className="text-2xl font-bold mt-2">{stats.upcomingThisWeek}</p>
          <p className="text-xs text-muted-foreground mt-1">
            Scheduled services
          </p>
        </Card>
        <Card className="p-6">
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium text-muted-foreground">Total Services</p>
            <FileText className="h-4 w-4 text-muted-foreground" />
          </div>
          <p className="text-2xl font-bold mt-2">
            {recurringJobs.reduce((sum, j) => sum + j.servicesCompleted, 0)}
          </p>
          <p className="text-xs text-muted-foreground mt-1">
            Completed to date
          </p>
        </Card>
      </div>

      <Card>
        <div className="p-6 border-b">
          <div className="flex gap-4">
            <Input
              placeholder="Search by name, background, customer, or address..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="max-w-sm"
            />
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-[150px]">
                <SelectValue placeholder="All status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All status</SelectItem>
                <SelectItem value="Active">Active</SelectItem>
                <SelectItem value="Paused">Paused</SelectItem>
                <SelectItem value="Cancelled">Cancelled</SelectItem>
                <SelectItem value="Expired">Expired</SelectItem>
              </SelectContent>
            </Select>
            <Select value={frequencyFilter} onValueChange={setFrequencyFilter}>
              <SelectTrigger className="w-[150px]">
                <SelectValue placeholder="All frequencies" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All frequencies</SelectItem>
                <SelectItem value="Weekly">Weekly</SelectItem>
                <SelectItem value="Bi-Weekly">Bi-Weekly</SelectItem>
                <SelectItem value="Monthly">Monthly</SelectItem>
                <SelectItem value="Quarterly">Quarterly</SelectItem>
                <SelectItem value="Semi-Annual">Semi-Annual</SelectItem>
                <SelectItem value="Annual">Annual</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Job Name</TableHead>
              <TableHead>Customer</TableHead>
              <TableHead>Frequency</TableHead>
              <TableHead>Next Service</TableHead>
              <TableHead>Customer Approval</TableHead>
              <TableHead>Team/Tech</TableHead>
              <TableHead>Price</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Completed</TableHead>
              <TableHead></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredJobs.map((job) => (
              <TableRow key={job.id}>
                <TableCell>
                  <div>
                    <div className="font-medium">{job.name}</div>
                    <div className="text-sm text-muted-foreground">
                      {job.background && <span className="font-medium">{job.background}</span>}
                      {job.background && job.serviceType && <span> • </span>}
                      {job.serviceType}
                    </div>
                  </div>
                </TableCell>
                <TableCell>
                  <div>
                    <div className="font-medium">{job.customerName}</div>
                    <div className="text-sm text-muted-foreground">{job.propertyAddress}</div>
                  </div>
                </TableCell>
                <TableCell>
                  <Badge variant={getFrequencyBadgeColor(job.frequency)}>
                    {job.frequency}
                  </Badge>
                </TableCell>
                <TableCell>
                  <div>
                    <div>{format(new Date(job.nextServiceDate), "MMM d, yyyy")}</div>
                    {job.lastServiceDate && (
                      <div className="text-xs text-muted-foreground">
                        Last: {format(new Date(job.lastServiceDate), "MMM d")}
                      </div>
                    )}
                  </div>
                </TableCell>
                <TableCell>
                  {job.requiresApproval ? (
                    <div className="flex items-center gap-2">
                      {job.approvalStatus === "pending" && (
                        <Badge variant="secondary" className="flex items-center gap-1">
                          <AlertCircle className="h-3 w-3" />
                          Pending
                        </Badge>
                      )}
                      {job.approvalStatus === "approved" && (
                        <Badge variant="default" className="flex items-center gap-1 bg-green-600">
                          <CheckCircle className="h-3 w-3" />
                          Approved
                        </Badge>
                      )}
                      {job.approvalStatus === "rejected" && (
                        <Badge variant="destructive" className="flex items-center gap-1">
                          <X className="h-3 w-3" />
                          Rejected
                        </Badge>
                      )}
                      {!job.approvalStatus && (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => sendApprovalEmailToCustomer(job)}
                          className="h-6 text-xs"
                        >
                          <Mail className="h-3 w-3 mr-1" />
                          Send
                        </Button>
                      )}
                    </div>
                  ) : (
                    <Badge variant="outline" className="text-xs">
                      Not Required
                    </Badge>
                  )}
                </TableCell>
                <TableCell>
                  <div className="flex items-center gap-1">
                    <User className="h-3 w-3" />
                    <span className="text-sm">
                      {job.assignedTech || job.assignedTeam || "Unassigned"}
                    </span>
                  </div>
                </TableCell>
                <TableCell>${job.price}</TableCell>
                <TableCell>
                  <Badge 
                    variant={
                      job.status === "Active" ? "default" :
                      job.status === "Paused" ? "secondary" :
                      job.status === "Cancelled" ? "destructive" : "outline"
                    }
                  >
                    {job.status}
                  </Badge>
                </TableCell>
                <TableCell>
                  <div className="text-sm">
                    {job.servicesCompleted}
                    {job.servicesRemaining && (
                      <span className="text-muted-foreground">/{job.servicesCompleted + job.servicesRemaining}</span>
                    )}
                  </div>
                </TableCell>
                <TableCell>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="icon">
                        <MoreHorizontal className="h-4 w-4" />
                        <span className="sr-only">Open menu</span>
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuLabel>Actions</DropdownMenuLabel>
                      <DropdownMenuItem onClick={() => toast.info(`View details for ${job.name}`)}>View Details</DropdownMenuItem>
                      <DropdownMenuItem onClick={() => toast.info(`Edit ${job.name}`)}>Edit Job</DropdownMenuItem>
                      <DropdownMenuItem onClick={() => toast.info(`View history for ${job.name}`)}>View History</DropdownMenuItem>
                      <DropdownMenuSeparator />
                      {job.requiresApproval && (
                        <>
                          {!job.approvalEmailSent && (
                            <DropdownMenuItem onClick={() => sendApprovalEmailToCustomer(job)}>
                              <Mail className="h-4 w-4 mr-2" />
                              Send Approval Email
                            </DropdownMenuItem>
                          )}
                          {job.approvalEmailSent && job.approvalStatus === "pending" && (
                            <>
                              <DropdownMenuItem onClick={() => sendApprovalEmailToCustomer(job)}>
                                <Send className="h-4 w-4 mr-2" />
                                Resend Approval Email
                              </DropdownMenuItem>
                              <DropdownMenuItem onClick={() => handleApprovalStatusChange(job.id, "approved")}>
                                <CheckCircle className="h-4 w-4 mr-2" />
                                Mark as Approved
                              </DropdownMenuItem>
                              <DropdownMenuItem onClick={() => handleApprovalStatusChange(job.id, "rejected")}>
                                <X className="h-4 w-4 mr-2" />
                                Mark as Rejected
                              </DropdownMenuItem>
                            </>
                          )}
                          <DropdownMenuSeparator />
                        </>
                      )}
                      {job.autoSchedule && (
                        <DropdownMenuItem onClick={() => createJobFromRecurringJob(job)}>
                          <Calendar className="h-4 w-4 mr-2" />
                          Create Job Now
                        </DropdownMenuItem>
                      )}
                      <DropdownMenuSeparator />
                      {job.status === "Active" ? (
                        <DropdownMenuItem onClick={() => handleStatusChange(job.id, "Paused")}>
                          <Pause className="h-4 w-4 mr-2" />
                          Pause Job
                        </DropdownMenuItem>
                      ) : job.status === "Paused" ? (
                        <DropdownMenuItem onClick={() => handleStatusChange(job.id, "Active")}>
                          <Play className="h-4 w-4 mr-2" />
                          Resume Job
                        </DropdownMenuItem>
                      ) : null}
                      <DropdownMenuItem 
                        className="text-destructive"
                        onClick={() => handleStatusChange(job.id, "Cancelled")}
                      >
                        <X className="h-4 w-4 mr-2" />
                        Cancel Job
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>
    </div>
  )
}