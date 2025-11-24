"use client"

import { useState, useEffect } from "react"
import { useParams, useRouter } from "next/navigation"
import { ArrowLeft, Save } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { useApp } from "@/contexts/app-context"
import { format } from "date-fns"
import { Separator } from "@/components/ui/separator"
import { toast } from "sonner"

export default function EditJobPage() {
  const params = useParams()
  const router = useRouter()
  const jobId = params.id as string
  const { jobs, customers, properties, generalSettings, updateJob, jobTypes, serviceTypes, teams, technicians, priorities } = useApp()
  
  const job = jobs.find(j => j.id === jobId)
  
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [jobData, setJobData] = useState({
    customerName: "",
    customerId: "",
    propertyId: "",
    jobType: "",
    serviceType: "",
    status: "",
    scheduledDate: "",
    scheduledTime: "",
    isWholeDay: false,
    assignedTeam: "",
    assignedTech: "",
    description: "",
    priority: "normal",
    estimatedDuration: generalSettings.defaultJobDuration.toString(),
    specialInstructions: "",
    customerNotified: false,
    techEnRoute: false,
  })

  useEffect(() => {
    if (job) {
      const customer = customers.find(c => c.name === job.customerName)
      const property = properties.find(p => p.address.includes(job.address.split(",")[0]))
      const jobDate = new Date(job.scheduledDate)
      
      setJobData({
        customerName: job.customerName,
        customerId: customer?.id || "",
        propertyId: property?.id || "",
        jobType: job.jobType,
        serviceType: job.serviceType || "",
        status: job.status,
        scheduledDate: format(jobDate, "yyyy-MM-dd"),
        scheduledTime: format(jobDate, "HH:mm"),
        isWholeDay: job.isWholeDay || false,
        assignedTeam: job.assignedTeam || "Unassigned",
        assignedTech: job.assignedTech || "",
        description: "",
        priority: "normal",
        estimatedDuration: (job.estimatedDuration || generalSettings.defaultJobDuration).toString(),
        specialInstructions: "",
        customerNotified: job.customerNotified || false,
        techEnRoute: job.techEnRoute || false,
      })
    }
  }, [job, customers, properties, generalSettings])

  if (!job) {
    return (
      <div className="flex items-center justify-center h-[50vh]">
        <div className="text-center">
          <h2 className="text-2xl font-semibold mb-2">Job not found</h2>
          <p className="text-muted-foreground mb-4">The job with ID {jobId} could not be found.</p>
          <Button onClick={() => router.push("/dashboard/jobs")}>
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Jobs
          </Button>
        </div>
      </div>
    )
  }

  const filteredProperties = properties.filter(prop => 
    !jobData.customerId || 
    prop.customerId === jobData.customerId || 
    prop.organizationId === jobData.customerId
  )

  const handleSubmit = async () => {
    setIsSubmitting(true)
    
    // Update the job in the app context
    const updatedData = {
      customerName: jobData.customerName,
      jobType: jobData.jobType as "Repair" | "Installation" | "Maintenance" | "Quote",
      serviceType: jobData.serviceType as "air-cooled" | "liquid-cooled" | "repair" | "install" | undefined,
      status: jobData.status as "Scheduled" | "In-Progress" | "Completed" | "On-Hold" | "Cancelled",
      scheduledDate: `${jobData.scheduledDate}T${jobData.scheduledTime}`,
      isWholeDay: jobData.isWholeDay,
      assignedTeam: (jobData.assignedTeam || "Unassigned") as "Team Alpha" | "Team Bravo" | "Unassigned",
      assignedTech: jobData.assignedTech || undefined,
      estimatedDuration: parseFloat(jobData.estimatedDuration),
      customerNotified: jobData.customerNotified,
      techEnRoute: jobData.techEnRoute,
    }

    updateJob(jobId, updatedData)
    toast.success("Job updated successfully!")
    
    // Show success message and redirect
    setTimeout(() => {
      setIsSubmitting(false)
      router.push(`/dashboard/jobs/${jobId}`)
    }, 500)
  }

  const updateJobData = (field: string, value: any) => {
    setJobData(prev => ({ ...prev, [field]: value }))
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => router.push(`/dashboard/jobs/${jobId}`)}
          >
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div>
            <h1 className="text-3xl font-bold">Edit Job #{job.id}</h1>
            <p className="text-muted-foreground">Update job details and assignments</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" onClick={() => router.push(`/dashboard/jobs/${jobId}`)}>
            Cancel
          </Button>
          <Button onClick={handleSubmit} disabled={isSubmitting}>
            <Save className="h-4 w-4 mr-2" />
            {isSubmitting ? "Saving..." : "Save Changes"}
          </Button>
        </div>
      </div>

      <Tabs defaultValue="general" className="space-y-4">
        <TabsList>
          <TabsTrigger value="general">General Information</TabsTrigger>
          <TabsTrigger value="scheduling">Scheduling</TabsTrigger>
          <TabsTrigger value="assignment">Assignment</TabsTrigger>
          <TabsTrigger value="status">Status & Notifications</TabsTrigger>
        </TabsList>

        <TabsContent value="general" className="space-y-6">
          <Card className="p-6">
            <h2 className="text-lg font-semibold mb-4">Job Information</h2>
            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="customer">Customer</Label>
                <Select 
                  value={jobData.customerId} 
                  onValueChange={(value) => updateJobData("customerId", value)}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select customer" />
                  </SelectTrigger>
                  <SelectContent>
                    {customers.map(customer => (
                      <SelectItem key={customer.id} value={customer.id}>
                        {customer.name} - {customer.type}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="property">Property</Label>
                <Select 
                  value={jobData.propertyId} 
                  onValueChange={(value) => updateJobData("propertyId", value)}
                  disabled={!jobData.customerId}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select property" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="">Use customer address</SelectItem>
                    {filteredProperties.map(property => (
                      <SelectItem key={property.id} value={property.id}>
                        {property.name} - {property.address}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="job-type">Job Type</Label>
                <Select 
                  value={jobData.jobType} 
                  onValueChange={(value) => updateJobData("jobType", value)}
                >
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
                <Select 
                  value={jobData.serviceType} 
                  onValueChange={(value) => updateJobData("serviceType", value)}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select service type" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="">None</SelectItem>
                    {serviceTypes.filter(st => st.isActive).map(serviceType => (
                      <SelectItem key={serviceType.id} value={serviceType.name}>
                        {serviceType.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="mt-4 space-y-2">
              <Label htmlFor="description">Description</Label>
              <Textarea 
                id="description"
                placeholder="Describe the work to be performed..."
                value={jobData.description}
                onChange={(e) => updateJobData("description", e.target.value)}
                rows={3}
              />
            </div>

            <div className="mt-4 space-y-2">
              <Label htmlFor="priority">Priority</Label>
              <Select 
                value={jobData.priority} 
                onValueChange={(value) => updateJobData("priority", value)}
              >
                <SelectTrigger className="w-[200px]">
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
          </Card>
        </TabsContent>

        <TabsContent value="scheduling" className="space-y-6">
          <Card className="p-6">
            <h2 className="text-lg font-semibold mb-4">Schedule Details</h2>
            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="date">Date</Label>
                <Input 
                  id="date"
                  type="date"
                  value={jobData.scheduledDate}
                  onChange={(e) => updateJobData("scheduledDate", e.target.value)}
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="time">Time</Label>
                <Input 
                  id="time"
                  type="time"
                  value={jobData.scheduledTime}
                  onChange={(e) => updateJobData("scheduledTime", e.target.value)}
                  disabled={jobData.isWholeDay}
                />
              </div>
            </div>

            <div className="mt-4 flex items-center justify-between">
              <Label htmlFor="whole-day">All Day Job</Label>
              <Switch
                id="whole-day"
                checked={jobData.isWholeDay}
                onCheckedChange={(checked) => updateJobData("isWholeDay", checked)}
              />
            </div>

            <div className="mt-4 space-y-2">
              <Label htmlFor="duration">Estimated Duration (hours)</Label>
              <Input 
                id="duration"
                type="number"
                min="0.5"
                max="24"
                step="0.5"
                value={jobData.estimatedDuration}
                onChange={(e) => updateJobData("estimatedDuration", e.target.value)}
                className="w-[200px]"
              />
            </div>

            <Separator className="my-6" />

            <div className="space-y-2">
              <Label htmlFor="instructions">Special Instructions</Label>
              <Textarea 
                id="instructions"
                placeholder="Gate codes, parking instructions, customer preferences..."
                value={jobData.specialInstructions}
                onChange={(e) => updateJobData("specialInstructions", e.target.value)}
                rows={3}
              />
            </div>
          </Card>
        </TabsContent>

        <TabsContent value="assignment" className="space-y-6">
          <Card className="p-6">
            <h2 className="text-lg font-semibold mb-4">Team Assignment</h2>
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="team">Assigned Team</Label>
                <Select 
                  value={jobData.assignedTeam} 
                  onValueChange={(value) => updateJobData("assignedTeam", value)}
                >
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
                <Label htmlFor="technician">Assigned Technician</Label>
                <Select 
                  value={jobData.assignedTech} 
                  onValueChange={(value) => updateJobData("assignedTech", value)}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select technician" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="">None</SelectItem>
                    {technicians.filter(tech => tech.isActive).map(tech => (
                      <SelectItem key={tech.id} value={tech.name}>
                        {tech.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="rounded-lg border p-4 bg-muted/50">
                <h4 className="font-medium mb-2">Assignment History</h4>
                <div className="text-sm space-y-1 text-muted-foreground">
                  <p>Original Assignment: {job.assignedTeam}</p>
                  {job.assignedTech && <p>Original Tech: {job.assignedTech}</p>}
                </div>
              </div>
            </div>
          </Card>
        </TabsContent>

        <TabsContent value="status" className="space-y-6">
          <Card className="p-6">
            <h2 className="text-lg font-semibold mb-4">Status & Notifications</h2>
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="status">Job Status</Label>
                <Select 
                  value={jobData.status} 
                  onValueChange={(value) => updateJobData("status", value)}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Scheduled">Scheduled</SelectItem>
                    <SelectItem value="In-Progress">In-Progress</SelectItem>
                    <SelectItem value="Completed">Completed</SelectItem>
                    <SelectItem value="On-Hold">On-Hold</SelectItem>
                    <SelectItem value="Cancelled">Cancelled</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <Separator />

              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label htmlFor="customer-notified">Customer Notified</Label>
                    <p className="text-sm text-muted-foreground">Customer has been notified about this job</p>
                  </div>
                  <Switch
                    id="customer-notified"
                    checked={jobData.customerNotified}
                    onCheckedChange={(checked) => updateJobData("customerNotified", checked)}
                  />
                </div>

                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label htmlFor="tech-route">Technician En Route</Label>
                    <p className="text-sm text-muted-foreground">Technician is on the way to the job site</p>
                  </div>
                  <Switch
                    id="tech-route"
                    checked={jobData.techEnRoute}
                    onCheckedChange={(checked) => updateJobData("techEnRoute", checked)}
                  />
                </div>
              </div>
            </div>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}