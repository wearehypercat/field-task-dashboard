"use client"

import React, { useState, useMemo, useEffect } from "react"
import { Calendar, Plus, Search, Check, ChevronsUpDown } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import { useApp } from "@/contexts/app-context"
import { format } from "date-fns"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { cn } from "@/lib/utils"
import { AddCustomerDialog } from "@/components/customers/add-customer-dialog"
import { useToast } from "@/hooks/use-toast"

interface AddJobDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  prefilledDate?: Date | null
}

export function AddJobDialog({ open, onOpenChange, prefilledDate }: AddJobDialogProps) {
  const { customers, properties, jobTypes, serviceTypes, teams, technicians, priorities, generalSettings, addJob } = useApp()
  const { toast } = useToast()
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [selectedCustomer, setSelectedCustomer] = useState("")
  const [selectedProperty, setSelectedProperty] = useState("")
  const [customerSearchOpen, setCustomerSearchOpen] = useState(false)
  const [isAddCustomerOpen, setIsAddCustomerOpen] = useState(false)
  const [customerSearchQuery, setCustomerSearchQuery] = useState("")
  const [jobType, setJobType] = useState("")
  const [serviceType, setServiceType] = useState("")
  const [scheduledDate, setScheduledDate] = useState("")
  const [scheduledTime, setScheduledTime] = useState("")
  const [isWholeDay, setIsWholeDay] = useState(false)
  const [assignedTeam, setAssignedTeam] = useState("")
  const [assignedTech, setAssignedTech] = useState("")
  const [description, setDescription] = useState("")
  const [priority, setPriority] = useState("normal")
  const [estimatedDuration, setEstimatedDuration] = useState(generalSettings.defaultJobDuration.toString())
  const [specialInstructions, setSpecialInstructions] = useState("")
  const [endTime, setEndTime] = useState("")
  const [customerInfo, setCustomerInfo] = useState<{
    phone: string
    email: string
    address: string
    city: string
    state: string
    zipCode: string
  } | null>(null)

  const filteredProperties = properties.filter(prop =>
    !selectedCustomer ||
    prop.customerId === selectedCustomer ||
    prop.organizationId === selectedCustomer
  )

  // Auto-calculate end time when start time or duration changes
  const calculateEndTime = (startTime: string, duration: string) => {
    if (!startTime || !duration) return ""
    
    const [hours, minutes] = startTime.split(":").map(Number)
    const durationHours = parseFloat(duration)
    
    const startMinutes = hours * 60 + minutes
    const endMinutes = startMinutes + (durationHours * 60)
    
    const endHours = Math.floor(endMinutes / 60) % 24
    const endMins = Math.round(endMinutes % 60)
    
    return `${endHours.toString().padStart(2, '0')}:${endMins.toString().padStart(2, '0')}`
  }

  // Update end time when start time changes
  const handleTimeChange = (newTime: string) => {
    setScheduledTime(newTime)
    const calculatedEndTime = calculateEndTime(newTime, estimatedDuration)
    setEndTime(calculatedEndTime)
  }

  // Update end time when duration changes
  const handleDurationChange = (newDuration: string) => {
    setEstimatedDuration(newDuration)
    const calculatedEndTime = calculateEndTime(scheduledTime, newDuration)
    setEndTime(calculatedEndTime)
  }

  // Get selected customer data for display
  const selectedCustomerData = useMemo(() =>
    customers.find(c => c.id === selectedCustomer),
    [customers, selectedCustomer]
  )

  // Auto-populate address when customer is selected
  const handleCustomerChange = (customerId: string) => {
    const newCustomerId = customerId === selectedCustomer ? "" : customerId
    setSelectedCustomer(newCustomerId)
    setSelectedProperty("") // Reset property selection

    if (!newCustomerId) {
      setCustomerInfo(null)
      setCustomerSearchOpen(false)
      return
    }

    // Auto-populate customer information from database/HighLevel
    const customer = customers.find(c => c.id === newCustomerId)
    if (customer) {
      setCustomerInfo({
        phone: customer.phone,
        email: customer.email,
        address: customer.address,
        city: customer.city,
        state: customer.state,
        zipCode: customer.zipCode,
      })

      // Auto-select first property if available
      const customerProperties = properties.filter(p => p.customerId === newCustomerId)
      if (customerProperties.length === 1) {
        setSelectedProperty(customerProperties[0].id)
      } else if (customerProperties.length === 0) {
        setSelectedProperty("use-customer-address")
      }
    }
    setCustomerSearchOpen(false)
  }

  // Handle prefilled date from calendar slot selection
  const formatDateForInput = (date: Date) => {
    return format(date, 'yyyy-MM-dd')
  }

  // Generate time options in 15-minute increments
  const generateTimeOptions = () => {
    const times = []
    for (let hour = 0; hour < 24; hour++) {
      for (let minute = 0; minute < 60; minute += 15) {
        const timeString = `${hour.toString().padStart(2, '0')}:${minute.toString().padStart(2, '0')}`
        const displayTime = new Date(`2000-01-01T${timeString}`).toLocaleTimeString('en-US', {
          hour: 'numeric',
          minute: '2-digit',
          hour12: true
        })
        times.push({ value: timeString, display: displayTime })
      }
    }
    return times
  }

  const timeOptions = generateTimeOptions()

  // Auto-populate date if provided from calendar slot selection
  useEffect(() => {
    if (prefilledDate && open) {
      setScheduledDate(formatDateForInput(prefilledDate))
      setScheduledTime('09:00')

      // Calculate initial end time
      const calculatedEndTime = calculateEndTime('09:00', estimatedDuration)
      setEndTime(calculatedEndTime)
    }
  }, [prefilledDate, open])

  const handleSubmit = async () => {
    setIsSubmitting(true)
    
    try {
    // Get selected customer and property data
    const selectedCustomerData = customers.find(c => c.id === selectedCustomer)
    const selectedPropertyData = selectedProperty && selectedProperty !== "use-customer-address" ? 
      properties.find(p => p.id === selectedProperty) : null
    
    // Build the job address
    const jobAddress = selectedPropertyData ? 
      `${selectedPropertyData.address}, ${selectedPropertyData.city}, ${selectedPropertyData.state} ${selectedPropertyData.zipCode}` :
      selectedCustomerData ? 
        `${selectedCustomerData.address}, ${selectedCustomerData.city}, ${selectedCustomerData.state} ${selectedCustomerData.zipCode}` : 
        ""

    // Create proper ISO date string to avoid timezone shifts
    const createScheduledDate = () => {
      if (isWholeDay) {
        // For all-day events, use date only format to avoid timezone issues
        return `${scheduledDate}T00:00:00.000Z`
      } else {
        // For timed events, create a proper local datetime
        const dateTime = new Date(`${scheduledDate}T${scheduledTime || "09:00"}:00`)
        return dateTime.toISOString()
      }
    }

    // Create new job with proper typing
    const newJob = {
      jobType: jobType as "Repair" | "Installation" | "Maintenance" | "Quote",
      serviceType: serviceType as "air-cooled" | "liquid-cooled" | "repair" | "install" | undefined,
      status: "Scheduled" as const,
      customerName: selectedCustomerData?.name || "",
      address: jobAddress,
      scheduledDate: createScheduledDate(),
      assignedTeam: (assignedTeam || "Unassigned") as "Team Alpha" | "Team Bravo" | "Unassigned",
      assignedTech: assignedTech && assignedTech !== "none" ? assignedTech : undefined,
      estimatedDuration: parseFloat(estimatedDuration),
      isWholeDay,
      customerNotified: false,
      techEnRoute: false,
    }

    // Add job to global state
    await addJob(newJob)
    
      // Success - close dialog and reset form
      toast({
        title: "Job created successfully",
        description: `Job for ${selectedCustomerData?.name || 'customer'} has been scheduled.`,
      })
      
    onOpenChange(false)
    resetForm()
    // Don't navigate away from calendar - stay on the current page
    // router.push('/dashboard/jobs')
    } catch (error) {
      console.error('Error creating job:', error)
      toast({
        title: "Failed to create job",
        description: error instanceof Error ? error.message : "An unexpected error occurred. Please try again.",
        variant: "destructive",
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  const resetForm = () => {
    setSelectedCustomer("")
    setSelectedProperty("")
    setCustomerSearchOpen(false)
    setCustomerInfo(null)
    setCustomerSearchQuery("")
    setJobType("")
    setServiceType("")
    setScheduledDate("")
    setScheduledTime("")
    setEndTime("")
    setIsWholeDay(false)
    setAssignedTeam("")
    setAssignedTech("")
    setDescription("")
    setPriority("normal")
    setEstimatedDuration(generalSettings.defaultJobDuration.toString())
    setSpecialInstructions("")
  }

  const handleCreateCustomer = () => {
    setCustomerSearchOpen(false)
    setIsAddCustomerOpen(true)
  }

  const handleCustomerCreated = (customerId: string) => {
    // Auto-select the newly created customer
    handleCustomerChange(customerId)
  }

  return (
    <Dialog open={open} onOpenChange={(open) => {
      if (!open) resetForm()
      onOpenChange(open)
    }}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Create New Job</DialogTitle>
          <DialogDescription>
            Fill in the details to schedule a new service job.
          </DialogDescription>
        </DialogHeader>
        
        <Tabs defaultValue="general" className="mt-4">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="general">General</TabsTrigger>
            <TabsTrigger value="scheduling">Scheduling</TabsTrigger>
            <TabsTrigger value="assignment">Assignment</TabsTrigger>
          </TabsList>
          
          <TabsContent value="general" className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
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
                      {selectedCustomerData ? (
                        <span className="truncate">
                          {selectedCustomerData.name} - {selectedCustomerData.type}
                        </span>
                      ) : (
                        "Select customer..."
                      )}
                      <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-[300px] p-0" onWheel={(e) => e.stopPropagation()}>
                    <Command shouldFilter={false}>
                      <CommandInput 
                        placeholder="Search customers..." 
                        value={customerSearchQuery}
                        onValueChange={setCustomerSearchQuery} 
                      />
                      <CommandList className="max-h-[300px] overflow-y-auto">
                        <CommandGroup>
                          <CommandItem
                            onSelect={handleCreateCustomer}
                            className="border-b"
                          >
                            <Plus className="mr-2 h-4 w-4" />
                            <span className="font-medium">Add New Customer</span>
                          </CommandItem>
                        </CommandGroup>
                        <CommandEmpty>
                          <div className="p-4 text-center space-y-2">
                            <p className="text-sm text-muted-foreground">No customer found.</p>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={handleCreateCustomer}
                              className="w-full"
                            >
                              <Plus className="h-4 w-4 mr-2" />
                              Create New Customer
                            </Button>
                          </div>
                        </CommandEmpty>
                        <CommandGroup>
                          {customers
                            .filter(customer => {
                              if (!customerSearchQuery) return true
                              const query = customerSearchQuery.toLowerCase()
                              return (
                                customer.name.toLowerCase().includes(query) ||
                                customer.email.toLowerCase().includes(query) ||
                                customer.type.toLowerCase().includes(query)
                              )
                            })
                            .map((customer) => (
                              <CommandItem
                                key={customer.id}
                                value={`${customer.name} ${customer.type} ${customer.email}`}
                                onSelect={() => handleCustomerChange(customer.id)}
                              >
                                <Check
                                  className={cn(
                                    "mr-2 h-4 w-4",
                                    selectedCustomer === customer.id ? "opacity-100" : "opacity-0"
                                  )}
                                />
                                <div className="flex flex-col">
                                  <span className="font-medium">{customer.name}</span>
                                  <span className="text-sm text-muted-foreground">
                                    {customer.type} • {customer.email}
                                  </span>
                                </div>
                              </CommandItem>
                            ))}
                        </CommandGroup>
                      </CommandList>
                    </Command>
                  </PopoverContent>
                </Popover>
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="property">Property (Optional)</Label>
                <Select
                  value={selectedProperty}
                  onValueChange={setSelectedProperty}
                  disabled={!selectedCustomer}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select property or use customer address" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="use-customer-address">Use customer address</SelectItem>
                    {filteredProperties.map(property => (
                      <SelectItem key={property.id} value={property.id}>
                        {property.name} - {property.address}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            {customerInfo && (
              <div className="rounded-lg border bg-muted/50 p-4">
                <h4 className="text-sm font-medium mb-2">Customer Information</h4>
                <div className="grid grid-cols-2 gap-2 text-sm">
                  <div>
                    <span className="text-muted-foreground">Phone:</span> {customerInfo.phone}
                  </div>
                  <div>
                    <span className="text-muted-foreground">Email:</span> {customerInfo.email}
                  </div>
                  <div className="col-span-2">
                    <span className="text-muted-foreground">Address:</span>{' '}
                    {selectedProperty && selectedProperty !== "use-customer-address"
                      ? properties.find(p => p.id === selectedProperty)?.address
                      : `${customerInfo.address}, ${customerInfo.city}, ${customerInfo.state} ${customerInfo.zipCode}`.trim()
                    }
                  </div>
                </div>
                <p className="text-xs text-muted-foreground mt-2">
                  ✓ Auto-populated from HighLevel
                </p>
              </div>
            )}

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="job-type">Job Type *</Label>
                <Select value={jobType} onValueChange={setJobType}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select job type" />
                  </SelectTrigger>
                  <SelectContent>
                    {jobTypes.filter(jt => jt.isActive).map(jobType => (
                      <SelectItem key={jobType.id} value={jobType.name}>
                        {jobType.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="service-type">Service Type</Label>
                <Select value={serviceType} onValueChange={setServiceType}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select service type" />
                  </SelectTrigger>
                  <SelectContent>
                    {serviceTypes.filter(st => st.isActive).map(serviceType => (
                      <SelectItem key={serviceType.id} value={serviceType.name}>
                        {serviceType.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="description">Description</Label>
              <Textarea 
                id="description"
                placeholder="Describe the work to be performed..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={3}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="priority">Priority</Label>
              <Select value={priority} onValueChange={setPriority}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {priorities.map(priority => (
                    <SelectItem key={priority.id} value={priority.name.toLowerCase()}>
                      {priority.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </TabsContent>
          
          <TabsContent value="scheduling" className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="date">Date *</Label>
                <Input 
                  id="date"
                  type="date"
                  value={scheduledDate}
                  onChange={(e) => setScheduledDate(e.target.value)}
                  min={format(new Date(), "yyyy-MM-dd")}
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="time">Start Time</Label>
                <Select
                  value={scheduledTime}
                  onValueChange={handleTimeChange}
                  disabled={isWholeDay}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select start time" />
                  </SelectTrigger>
                  <SelectContent className="max-h-60">
                    {timeOptions.map((time) => (
                      <SelectItem key={time.value} value={time.value}>
                        {time.display}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {endTime && !isWholeDay && (
                  <p className="text-sm text-muted-foreground">
                    Estimated end time: {new Date(`2000-01-01T${endTime}`).toLocaleTimeString('en-US', {
                      hour: 'numeric',
                      minute: '2-digit',
                      hour12: true
                    })}
                  </p>
                )}
              </div>
            </div>

            <div className="flex items-center justify-between">
              <Label htmlFor="whole-day">All Day Job</Label>
              <Switch
                id="whole-day"
                checked={isWholeDay}
                onCheckedChange={setIsWholeDay}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="duration">Estimated Duration (hours)</Label>
              <Input 
                id="duration"
                type="number"
                min="0.5"
                max="24"
                step="0.5"
                value={estimatedDuration}
                onChange={(e) => handleDurationChange(e.target.value)}
              />
              <p className="text-sm text-muted-foreground">
                Default: {generalSettings.defaultJobDuration} hour{generalSettings.defaultJobDuration !== 1 ? 's' : ''} (configurable in Settings)
              </p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="instructions">Special Instructions</Label>
              <Textarea 
                id="instructions"
                placeholder="Gate codes, parking instructions, customer preferences..."
                value={specialInstructions}
                onChange={(e) => setSpecialInstructions(e.target.value)}
                rows={3}
              />
            </div>
          </TabsContent>
          
          <TabsContent value="assignment" className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="team">Assign Team</Label>
              <Select value={assignedTeam} onValueChange={setAssignedTeam}>
                <SelectTrigger>
                  <SelectValue placeholder="Select team" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Unassigned">Unassigned</SelectItem>
                  {teams.filter(team => team.isActive).map(team => (
                    <SelectItem key={team.id} value={team.name}>
                      {team.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="technician">Assign Technician (Optional)</Label>
              <Select value={assignedTech} onValueChange={setAssignedTech}>
                <SelectTrigger>
                  <SelectValue placeholder="Select technician" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">None</SelectItem>
                  {technicians.filter(tech => tech.isActive).map(tech => (
                    <SelectItem key={tech.id} value={tech.name}>
                      {tech.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="rounded-lg border p-4 bg-muted/50">
              <h4 className="font-medium mb-2">Assignment Notes</h4>
              <ul className="text-sm space-y-1 text-muted-foreground">
                <li>• Jobs can be assigned to a team or specific technician</li>
                <li>• Unassigned jobs will appear in the dispatch board</li>
                <li>• Technicians will be notified of new assignments</li>
              </ul>
            </div>
          </TabsContent>
        </Tabs>

        <DialogFooter className="mt-6">
          <Button 
            variant="outline" 
            onClick={() => onOpenChange(false)}
            disabled={isSubmitting}
          >
            Cancel
          </Button>
          <Button 
            onClick={handleSubmit}
            disabled={!selectedCustomer || !jobType || !scheduledDate || isSubmitting}
          >
            {isSubmitting ? (
              <>Creating...</>
            ) : (
              <>
                <Plus className="h-4 w-4 mr-2" />
                Create Job
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>

      {/* Add Customer Dialog - Opens when "Create New Customer" is clicked */}
      <AddCustomerDialog
        open={isAddCustomerOpen}
        onOpenChange={setIsAddCustomerOpen}
        onCustomerAdded={handleCustomerCreated}
      />
    </Dialog>
  )
}