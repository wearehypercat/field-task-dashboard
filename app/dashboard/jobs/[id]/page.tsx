"use client"

import { useState, useEffect } from "react"
import { useParams, useRouter } from "next/navigation"
import { useApp } from "@/contexts/app-context"
import { useAuth } from "@/contexts/auth-context"
import { toast } from "sonner"
import { ArrowLeft, Edit, MoreHorizontal, Calendar, Clock, MapPin, User, DollarSign, FileText, MessageSquare, Paperclip, CheckCircle, AlertCircle, Truck, Phone, Mail, Plus } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Separator } from "@/components/ui/separator"
import { format } from "date-fns"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { ScrollArea } from "@/components/ui/scroll-area"
import type { JobNote } from "@/types/job-note"
import type { JobAttachment } from "@/types/job-attachment"

export default function JobDetailsPage() {
  const params = useParams()
  const router = useRouter()
  const jobId = params.id as string

  const { jobs, updateJob, customers, properties, technicians, addJob, updateProperty } = useApp()
  const { currentUser } = useAuth()
  
  const job = jobs.find(j => j.id === jobId)
  const customer = job ? customers.find(c => c.name === job.customerName) : null
  const property = job ? properties.find(p => p.address.includes(job.address.split(",")[0])) : null

  const [isEditStatusOpen, setIsEditStatusOpen] = useState(false)
  const [isAddNoteOpen, setIsAddNoteOpen] = useState(false)
  const [isAssignTechOpen, setIsAssignTechOpen] = useState(false)
  const [isUploadDialogOpen, setIsUploadDialogOpen] = useState(false)
  const [isAddEquipmentOpen, setIsAddEquipmentOpen] = useState(false)
  const [selectedFiles, setSelectedFiles] = useState<FileList | null>(null)
  const [newEquipment, setNewEquipment] = useState({
    type: "",
    brand: "",
    model: "",
    serialNumber: "",
    warrantyExpiration: ""
  })
  const [newStatus, setNewStatus] = useState(job?.status || "")
  const [newNote, setNewNote] = useState("")
  const [assignedTech, setAssignedTech] = useState(job?.assignedTech || "")
  const [jobNotes, setJobNotes] = useState<JobNote[]>([])
  const [attachments, setAttachments] = useState<JobAttachment[]>([])
  const [isLoadingNotes, setIsLoadingNotes] = useState(true)
  const [isLoadingAttachments, setIsLoadingAttachments] = useState(true)

  // Fetch job notes from API
  useEffect(() => {
    if (!jobId) return

    async function fetchNotes() {
      try {
        const response = await fetch(`/api/jobs/${jobId}/notes`)
        if (response.ok) {
          const notes = await response.json()
          setJobNotes(notes)
        }
      } catch (error) {
        console.error('Error fetching job notes:', error)
      } finally {
        setIsLoadingNotes(false)
      }
    }

    fetchNotes()
  }, [jobId])

  // Fetch job attachments from API
  useEffect(() => {
    if (!jobId) return

    async function fetchAttachments() {
      try {
        const response = await fetch(`/api/jobs/${jobId}/attachments`)
        if (response.ok) {
          const data = await response.json()
          setAttachments(data)
        }
      } catch (error) {
        console.error('Error fetching job attachments:', error)
      } finally {
        setIsLoadingAttachments(false)
      }
    }

    fetchAttachments()
  }, [jobId])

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

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "Completed": return <CheckCircle className="h-4 w-4" />
      case "In-Progress": return <Truck className="h-4 w-4" />
      case "On-Hold": return <AlertCircle className="h-4 w-4" />
      default: return <Calendar className="h-4 w-4" />
    }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case "Completed": return "default"
      case "In-Progress": return "secondary"
      case "Cancelled": return "destructive"
      case "On-Hold": return "outline"
      default: return "outline"
    }
  }

  const handleStatusUpdate = async () => {
    if (!job || !newStatus) return

    updateJob(job.id, { status: newStatus as any })

    // Add a note about the status change to database
    try {
      const response = await fetch(`/api/jobs/${jobId}/notes`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          authorId: currentUser?.id,
          authorName: currentUser?.name || "System",
          content: `Job status changed to ${newStatus}`,
          noteType: "status_change"
        })
      })

      if (response.ok) {
        const savedNote = await response.json()
        setJobNotes(prev => [savedNote, ...prev])
      }
    } catch (error) {
      console.error('Error adding status change note:', error)
    }

    toast.success(`Job status updated to ${newStatus}`)
    setIsEditStatusOpen(false)
  }

  const handleAddNote = async () => {
    if (!newNote.trim()) {
      toast.error('Please enter a note before saving')
      return
    }

    try {
      const response = await fetch(`/api/jobs/${jobId}/notes`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          authorId: currentUser?.id,
          authorName: currentUser?.name || "User",
          content: newNote.trim(),
          noteType: "note"
        })
      })

      if (!response.ok) throw new Error('Failed to add note')

      const savedNote = await response.json()
      setJobNotes(prev => [savedNote, ...prev])

      toast.success('Note added to job timeline')
      setNewNote("")
      setIsAddNoteOpen(false)
    } catch (error) {
      console.error('Error adding note:', error)
      toast.error('Failed to add note')
    }
  }

  const handleAssignTech = async () => {
    if (!job) return

    const techName = assignedTech === "none" ? undefined : assignedTech
    updateJob(job.id, { assignedTech: techName })

    // Add a note about the technician assignment to database
    try {
      const response = await fetch(`/api/jobs/${jobId}/notes`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          authorId: currentUser?.id,
          authorName: currentUser?.name || "System",
          content: techName ? `Technician assigned: ${techName}` : "Technician unassigned",
          noteType: "note"
        })
      })

      if (response.ok) {
        const savedNote = await response.json()
        setJobNotes(prev => [savedNote, ...prev])
      }
    } catch (error) {
      console.error('Error adding assignment note:', error)
    }

    toast.success(techName ? `Technician ${techName} assigned to job` : "Technician unassigned from job")
    setIsAssignTechOpen(false)
  }

  const handlePrintJob = () => {
    // Create a print-friendly version of the job details
    const printWindow = window.open('', '_blank')
    if (!printWindow) {
      toast.error('Unable to open print window. Please check your popup blocker.')
      return
    }
    
    const printContent = `
      <html>
        <head>
          <title>Job #${job?.id} - Print</title>
          <style>
            body { font-family: Arial, sans-serif; margin: 20px; }
            .header { border-bottom: 2px solid #333; padding-bottom: 10px; margin-bottom: 20px; }
            .section { margin-bottom: 20px; }
            .label { font-weight: bold; }
          </style>
        </head>
        <body>
          <div class="header">
            <h1>Job Details - #${job?.id}</h1>
            <p>Generated on ${format(new Date(), "MMMM d, yyyy h:mm a")}</p>
          </div>
          <div class="section">
            <h2>Job Information</h2>
            <p><span class="label">Status:</span> ${job?.status}</p>
            <p><span class="label">Type:</span> ${job?.jobType}</p>
            <p><span class="label">Customer:</span> ${job?.customerName}</p>
            <p><span class="label">Address:</span> ${job?.address}</p>
            <p><span class="label">Scheduled:</span> ${job ? format(new Date(job.scheduledDate), "MMMM d, yyyy h:mm a") : ''}</p>
            <p><span class="label">Assigned Team:</span> ${job?.assignedTeam}</p>
            ${job?.assignedTech ? `<p><span class="label">Assigned Tech:</span> ${job.assignedTech}</p>` : ''}
          </div>
          ${customer ? `
            <div class="section">
              <h2>Customer Information</h2>
              <p><span class="label">Name:</span> ${customer.name}</p>
              <p><span class="label">Phone:</span> ${customer.phone}</p>
              <p><span class="label">Email:</span> ${customer.email}</p>
              <p><span class="label">Type:</span> ${customer.type}</p>
            </div>
          ` : ''}
        </body>
      </html>
    `
    
    printWindow.document.write(printContent)
    printWindow.document.close()
    printWindow.print()
    printWindow.close()
    
    toast.success('Print dialog opened')
  }

  const handleCloneJob = () => {
    if (!job) return
    
    // Create a new job with the same details but new ID and scheduled date
    const clonedJob = {
      ...job,
      scheduledDate: new Date().toISOString(), // Set to current date
      status: "Scheduled" as const,
      customerNotified: false,
      techEnRoute: false
    }
    
    // Remove the id to let addJob generate a new one
    const { id, ...jobData } = clonedJob
    
    // Add the cloned job to the system using the already destructured addJob
    addJob(jobData)
    
    toast.success(`Job cloned successfully as a new scheduled job`)
    
    // Navigate back to jobs list to see the new job
    router.push('/dashboard/jobs')
  }

  const handleCancelJob = () => {
    // In a real app, this would cancel the job
    console.log("Cancelling job:", job?.id)
    // You could show a confirmation dialog and then update the job status
    router.push('/dashboard/jobs')
  }

  const handleFileSelect = (files: FileList | null) => {
    setSelectedFiles(files)
  }

  const handleUploadFiles = async () => {
    if (!selectedFiles || selectedFiles.length === 0) {
      toast.error('Please select files to upload')
      return
    }

    // Validate file types and sizes
    const maxFileSize = 10 * 1024 * 1024 // 10MB
    const allowedTypes = ['image/jpeg', 'image/png', 'image/gif', 'application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'text/plain']

    const invalidFiles = Array.from(selectedFiles).filter(file =>
      file.size > maxFileSize || !allowedTypes.includes(file.type)
    )

    if (invalidFiles.length > 0) {
      const invalidNames = invalidFiles.map(f => f.name).join(', ')
      toast.error(`Invalid files: ${invalidNames}. Please check file size (<10MB) and type.`)
      return
    }

    try {
      // TODO: Upload files to Supabase Storage first, then save metadata
      // For now, we'll save metadata with placeholder URLs
      const uploadPromises = Array.from(selectedFiles).map(async (file) => {
        const response = await fetch(`/api/jobs/${jobId}/attachments`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            uploadedById: currentUser?.id,
            uploadedByName: currentUser?.name || "User",
            fileName: file.name,
            fileSize: file.size,
            fileType: file.type,
            fileUrl: `/uploads/${jobId}/${file.name}`, // TODO: Replace with actual Supabase Storage URL
            storagePath: `jobs/${jobId}/${file.name}` // TODO: Replace with actual storage path
          })
        })

        if (!response.ok) throw new Error('Failed to save attachment')
        return response.json()
      })

      const savedAttachments = await Promise.all(uploadPromises)
      setAttachments(prev => [...prev, ...savedAttachments])

      toast.success(`${selectedFiles.length} file${selectedFiles.length > 1 ? 's' : ''} uploaded successfully`)
      setSelectedFiles(null)
      setIsUploadDialogOpen(false)
    } catch (error) {
      console.error('Error uploading files:', error)
      toast.error('Failed to upload files')
    }
  }

  const formatFileSize = (bytes: number): string => {
    if (bytes === 0) return '0 Bytes'
    const k = 1024
    const sizes = ['Bytes', 'KB', 'MB', 'GB']
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
  }

  const handleAddEquipment = async () => {
    if (!newEquipment.type || !newEquipment.brand || !newEquipment.model) {
      toast.error('Please fill in all required fields (Type, Brand, Model)')
      return
    }

    if (!property) {
      toast.error('No property found for this job')
      return
    }

    const equipment = {
      id: Date.now().toString(),
      type: newEquipment.type,
      brand: newEquipment.brand,
      model: newEquipment.model,
      serialNumber: newEquipment.serialNumber || undefined,
      warrantyExpiration: newEquipment.warrantyExpiration || undefined
    }

    // Add equipment to the property
    const updatedEquipment = [...(property.equipment || []), equipment]
    updateProperty(property.id, { equipment: updatedEquipment })

    // Add a note about the equipment addition to database
    try {
      const response = await fetch(`/api/jobs/${jobId}/notes`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          authorId: currentUser?.id,
          authorName: currentUser?.name || "User",
          content: `Equipment added: ${equipment.type} - ${equipment.brand} ${equipment.model}`,
          noteType: "note"
        })
      })

      if (response.ok) {
        const savedNote = await response.json()
        setJobNotes(prev => [savedNote, ...prev])
      }
    } catch (error) {
      console.error('Error adding equipment note:', error)
    }

    toast.success(`Equipment ${equipment.type} added to property`)

    // Reset form
    setNewEquipment({
      type: "",
      brand: "",
      model: "",
      serialNumber: "",
      warrantyExpiration: ""
    })

    setIsAddEquipmentOpen(false)
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => router.push("/dashboard/jobs")}
          >
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div>
            <h1 className="text-3xl font-bold">Job #{job.id}</h1>
            <p className="text-muted-foreground">{job.jobType} - {job.customerName}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" onClick={() => router.push(`/dashboard/jobs/${job.id}/edit`)}>
            <Edit className="h-4 w-4 mr-2" />
            Edit Job
          </Button>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="icon">
                <MoreHorizontal className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuLabel>Actions</DropdownMenuLabel>
              <DropdownMenuItem onClick={() => setIsEditStatusOpen(true)}>
                Update Status
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => setIsAssignTechOpen(true)}>
                Assign Technician
              </DropdownMenuItem>
              <DropdownMenuItem onClick={handlePrintJob}>
                Print Job Details
              </DropdownMenuItem>
              <DropdownMenuItem onClick={handleCloneJob}>
                Clone Job
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem className="text-destructive" onClick={handleCancelJob}>
                Cancel Job
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-6">
          <Card className="p-6">
            <h2 className="text-lg font-semibold mb-4">Job Information</h2>
            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-3">
                <div>
                  <Label className="text-muted-foreground">Status</Label>
                  <div className="flex items-center gap-2 mt-1">
                    {getStatusIcon(job.status)}
                    <Badge variant={getStatusColor(job.status)}>
                      {job.status}
                    </Badge>
                  </div>
                </div>
                <div>
                  <Label className="text-muted-foreground">Job Type</Label>
                  <p className="mt-1">{job.jobType}</p>
                </div>
                <div>
                  <Label className="text-muted-foreground">Service Type</Label>
                  <p className="mt-1 capitalize">{job.serviceType || "General Service"}</p>
                </div>
                <div>
                  <Label className="text-muted-foreground">Assigned Team</Label>
                  <p className="mt-1">{job.assignedTeam}</p>
                </div>
                {job.assignedTech && (
                  <div>
                    <Label className="text-muted-foreground">Assigned Technician</Label>
                    <p className="mt-1">{job.assignedTech}</p>
                  </div>
                )}
              </div>
              <div className="space-y-3">
                <div>
                  <Label className="text-muted-foreground">Scheduled Date</Label>
                  <div className="flex items-center gap-2 mt-1">
                    <Calendar className="h-4 w-4 text-muted-foreground" />
                    {format(new Date(job.scheduledDate), "MMMM d, yyyy")}
                  </div>
                </div>
                <div>
                  <Label className="text-muted-foreground">Time</Label>
                  <div className="flex items-center gap-2 mt-1">
                    <Clock className="h-4 w-4 text-muted-foreground" />
                    {format(new Date(job.scheduledDate), "h:mm a")}
                    {job.isWholeDay && <Badge variant="outline">All Day</Badge>}
                  </div>
                </div>
                <div>
                  <Label className="text-muted-foreground">Duration</Label>
                  <p className="mt-1">
                    Estimated {job.estimatedDuration || 1} hour{job.estimatedDuration !== 1 ? 's' : ''}
                  </p>
                </div>
                <div>
                  <Label className="text-muted-foreground">Priority</Label>
                  <Badge variant="destructive">High</Badge>
                </div>
              </div>
            </div>
          </Card>

          <Card className="p-6">
            <h2 className="text-lg font-semibold mb-4">Location Details</h2>
            <div className="space-y-3">
              <div>
                <Label className="text-muted-foreground">Service Address</Label>
                <div className="flex items-start gap-2 mt-1">
                  <MapPin className="h-4 w-4 text-muted-foreground mt-0.5" />
                  <div>
                    <p>{job.address}</p>
                    {property && property.accessInstructions && (
                      <p className="text-sm text-muted-foreground mt-1">
                        Access: {property.accessInstructions}
                      </p>
                    )}
                  </div>
                </div>
              </div>
              {property && property.gateCode && (
                <div>
                  <Label className="text-muted-foreground">Gate Code</Label>
                  <p className="mt-1 font-mono">{property.gateCode}</p>
                </div>
              )}
              {job.coordinates && (
                <Button variant="outline" className="w-full">
                  <MapPin className="h-4 w-4 mr-2" />
                  View on Map
                </Button>
              )}
            </div>
          </Card>

          <Tabs defaultValue="notes" className="w-full">
            <TabsList className="grid w-full grid-cols-3">
              <TabsTrigger value="notes">Notes & History</TabsTrigger>
              <TabsTrigger value="attachments">Attachments</TabsTrigger>
              <TabsTrigger value="equipment">Equipment</TabsTrigger>
            </TabsList>
            <TabsContent value="notes" className="space-y-4">
              <div className="flex justify-between items-center">
                <h3 className="font-semibold">Activity Timeline</h3>
                <Button size="sm" onClick={() => setIsAddNoteOpen(true)}>
                  <MessageSquare className="h-4 w-4 mr-2" />
                  Add Note
                </Button>
              </div>
              <ScrollArea className="h-[400px]">
                <div className="space-y-4">
                  {isLoadingNotes ? (
                    <div className="text-center text-muted-foreground py-8">Loading notes...</div>
                  ) : jobNotes.length === 0 ? (
                    <div className="text-center text-muted-foreground py-8">No notes yet. Add the first one!</div>
                  ) : (
                    jobNotes.map((note) => (
                      <Card key={note.id} className="p-4">
                        <div className="flex justify-between items-start mb-2">
                          <div className="flex items-center gap-2">
                            <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center">
                              <User className="h-4 w-4" />
                            </div>
                            <div>
                              <p className="font-medium text-sm">{note.authorName}</p>
                              <p className="text-xs text-muted-foreground">
                                {format(new Date(note.createdAt), "MMM d, yyyy h:mm a")}
                              </p>
                            </div>
                          </div>
                          <Badge variant="outline" className="text-xs">
                            {note.noteType.replace("_", " ")}
                          </Badge>
                        </div>
                        <p className="text-sm ml-10">{note.content}</p>
                      </Card>
                    ))
                  )}
                </div>
              </ScrollArea>
            </TabsContent>
            <TabsContent value="attachments" className="space-y-4">
              <div className="flex justify-between items-center">
                <h3 className="font-semibold">Files & Documents</h3>
                <Button size="sm" onClick={() => setIsUploadDialogOpen(true)}>
                  <Paperclip className="h-4 w-4 mr-2" />
                  Upload File
                </Button>
              </div>
              {isLoadingAttachments ? (
                <div className="text-center text-muted-foreground py-8">Loading attachments...</div>
              ) : attachments.length === 0 ? (
                <div className="text-center text-muted-foreground py-8">No attachments yet. Upload the first one!</div>
              ) : (
                <div className="grid gap-4 md:grid-cols-2">
                  {attachments.map((attachment) => (
                    <Card key={attachment.id} className="p-4">
                      <div className="flex items-start justify-between">
                        <div className="flex items-start gap-3">
                          <div className="h-10 w-10 rounded bg-primary/10 flex items-center justify-center">
                            <FileText className="h-5 w-5" />
                          </div>
                          <div>
                            <p className="font-medium text-sm">{attachment.fileName}</p>
                            <p className="text-xs text-muted-foreground">
                              {formatFileSize(attachment.fileSize)} • {attachment.uploadedByName}
                            </p>
                            <p className="text-xs text-muted-foreground">
                              {format(new Date(attachment.createdAt), "MMM d, yyyy")}
                            </p>
                          </div>
                        </div>
                        <Button variant="ghost" size="sm">
                          Download
                        </Button>
                      </div>
                    </Card>
                  ))}
                </div>
              )}
            </TabsContent>
            <TabsContent value="equipment" className="space-y-4">
              <div className="flex justify-between items-center">
                <h3 className="font-semibold">Equipment at Location</h3>
                <Button size="sm" onClick={() => setIsAddEquipmentOpen(true)}>
                  <Plus className="h-4 w-4 mr-2" />
                  Add Equipment
                </Button>
              </div>
              {property && property.equipment.length > 0 ? (
                <div className="space-y-4">
                  {property.equipment.map((equip) => (
                    <Card key={equip.id} className="p-4">
                      <div className="flex justify-between items-start">
                        <div>
                          <h4 className="font-medium">{equip.type}</h4>
                          <p className="text-sm text-muted-foreground">
                            {equip.brand} - {equip.model}
                          </p>
                          {equip.serialNumber && (
                            <p className="text-xs text-muted-foreground mt-1">
                              Serial: {equip.serialNumber}
                            </p>
                          )}
                        </div>
                        <Badge variant="outline">
                          {equip.warrantyExpiration && new Date(equip.warrantyExpiration) > new Date() 
                            ? "Under Warranty" 
                            : "No Warranty"}
                        </Badge>
                      </div>
                    </Card>
                  ))}
                </div>
              ) : (
                <p className="text-muted-foreground">No equipment information available</p>
              )}
            </TabsContent>
          </Tabs>
        </div>

        <div className="space-y-6">
          <Card className="p-6">
            <h2 className="text-lg font-semibold mb-4">Customer Information</h2>
            <div className="space-y-3">
              <div>
                <Label className="text-muted-foreground">Customer</Label>
                <p className="mt-1 font-medium">{job.customerName}</p>
              </div>
              {customer && (
                <>
                  <div>
                    <Label className="text-muted-foreground">Contact</Label>
                    <div className="space-y-1 mt-1">
                      <div className="flex items-center gap-2 text-sm">
                        <Phone className="h-3 w-3" />
                        {customer.phone}
                      </div>
                      <div className="flex items-center gap-2 text-sm">
                        <Mail className="h-3 w-3" />
                        {customer.email}
                      </div>
                    </div>
                  </div>
                  <div>
                    <Label className="text-muted-foreground">Customer Type</Label>
                    <Badge variant="outline" className="mt-1">{customer.type}</Badge>
                  </div>
                  {customer.serviceAgreement && (
                    <Badge variant="default">Service Agreement</Badge>
                  )}
                </>
              )}
              <Separator />
              <Button
                variant="outline"
                className="w-full"
                onClick={() => {
                  if (customer) {
                    // Navigate to customer profile page
                    router.push(`/dashboard/customers?view=${customer.id}`)
                    toast.success(`Opening ${customer.name}'s profile`)
                  } else {
                    toast.error('Customer information not found')
                  }
                }}
              >
                View Customer Profile
              </Button>
            </div>
          </Card>

          <Card className="p-6">
            <h2 className="text-lg font-semibold mb-4">Job Summary</h2>
            <div className="space-y-3">
              <div>
                <Label className="text-muted-foreground">Estimated Cost</Label>
                <p className="mt-1 text-2xl font-bold">$450.00</p>
              </div>
              <div>
                <Label className="text-muted-foreground">Parts Required</Label>
                <p className="mt-1 text-sm">2x Air Filters, 1x Capacitor</p>
              </div>
              <div>
                <Label className="text-muted-foreground">Labor Hours</Label>
                <p className="mt-1">2.5 hours</p>
              </div>
              <Separator />
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-sm">
                  <CheckCircle className="h-4 w-4 text-green-500" />
                  Customer Notified: {job.customerNotified ? "Yes" : "No"}
                </div>
                <div className="flex items-center gap-2 text-sm">
                  <Truck className="h-4 w-4 text-blue-500" />
                  Tech En Route: {job.techEnRoute ? "Yes" : "No"}
                </div>
              </div>
            </div>
          </Card>

          <Card className="p-6">
            <h2 className="text-lg font-semibold mb-4">Quick Actions</h2>
            <div className="space-y-2">
              <Button
                variant="outline"
                className="w-full justify-start"
                onClick={() => {
                  if (customer) {
                    window.open(`tel:${customer.phone}`, '_self')
                    toast.success(`Initiating call to ${customer.name}`)
                  } else {
                    toast.error('Customer phone number not available')
                  }
                }}
              >
                <Phone className="h-4 w-4 mr-2" />
                Call Customer
              </Button>
              <Button
                variant="outline"
                className="w-full justify-start"
                onClick={() => {
                  if (customer) {
                    window.open(`sms:${customer.phone}`, '_self')
                    toast.success(`Opening SMS to ${customer.name}`)
                  } else {
                    toast.error('Customer phone number not available')
                  }
                }}
              >
                <MessageSquare className="h-4 w-4 mr-2" />
                Send SMS Update
              </Button>
              <Button
                variant="outline"
                className="w-full justify-start"
                onClick={() => {
                  if (job) {
                    const encodedAddress = encodeURIComponent(job.address)
                    window.open(`https://www.google.com/maps/search/?api=1&query=${encodedAddress}`, '_blank')
                    toast.success(`Opening directions to ${job.address}`)
                  } else {
                    toast.error('Job address not available')
                  }
                }}
              >
                <MapPin className="h-4 w-4 mr-2" />
                Get Directions
              </Button>
              <Button
                variant="outline"
                className="w-full justify-start"
                onClick={() => {
                  if (job) {
                    // Navigate to invoice generation page
                    router.push(`/dashboard/invoice?jobId=${job.id}`)
                    toast.success(`Creating invoice for Job #${job.id}`)
                  } else {
                    toast.error('Job information not available')
                  }
                }}
              >
                <FileText className="h-4 w-4 mr-2" />
                Generate Invoice
              </Button>
            </div>
          </Card>
        </div>
      </div>

      <Dialog open={isEditStatusOpen} onOpenChange={setIsEditStatusOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Update Job Status</DialogTitle>
            <DialogDescription>
              Change the current status of this job.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="status">New Status</Label>
              <Select value={newStatus} onValueChange={setNewStatus}>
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
            <div className="space-y-2">
              <Label htmlFor="status-note">Note (Optional)</Label>
              <Textarea 
                id="status-note" 
                placeholder="Add a note about this status change..."
                rows={3}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsEditStatusOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleStatusUpdate}>
              Update Status
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={isAddNoteOpen} onOpenChange={setIsAddNoteOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add Note</DialogTitle>
            <DialogDescription>
              Add a note to this job's timeline.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="note">Note</Label>
              <Textarea 
                id="note" 
                placeholder="Enter your note..."
                rows={4}
                value={newNote}
                onChange={(e) => setNewNote(e.target.value)}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsAddNoteOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleAddNote}>
              Add Note
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={isAssignTechOpen} onOpenChange={setIsAssignTechOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Assign Technician</DialogTitle>
            <DialogDescription>
              Assign a technician to this job.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="technician">Technician</Label>
              <Select value={assignedTech} onValueChange={setAssignedTech}>
                <SelectTrigger>
                  <SelectValue placeholder="Select technician" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">Unassigned</SelectItem>
                  {technicians.map((tech) => (
                    <SelectItem key={tech.id} value={tech.name}>
                      {tech.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsAssignTechOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleAssignTech}>
              Assign Technician
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={isUploadDialogOpen} onOpenChange={setIsUploadDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Upload Files</DialogTitle>
            <DialogDescription>
              Select files to upload to this job.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="file-upload">Files</Label>
              <Input
                id="file-upload"
                type="file"
                multiple
                onChange={(e) => handleFileSelect(e.target.files)}
                accept="image/*,.pdf,.doc,.docx,.txt"
              />
              {selectedFiles && selectedFiles.length > 0 && (
                <div className="text-sm text-muted-foreground">
                  {selectedFiles.length} file{selectedFiles.length !== 1 ? 's' : ''} selected
                </div>
              )}
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsUploadDialogOpen(false)}>
              Cancel
            </Button>
            <Button
              onClick={handleUploadFiles}
              disabled={!selectedFiles || selectedFiles.length === 0}
            >
              Upload Files
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={isAddEquipmentOpen} onOpenChange={setIsAddEquipmentOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add Equipment</DialogTitle>
            <DialogDescription>
              Add equipment information for this location.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="equipment-type">Equipment Type *</Label>
                <Input
                  id="equipment-type"
                  placeholder="e.g., HVAC Unit, Water Heater"
                  value={newEquipment.type}
                  onChange={(e) => setNewEquipment(prev => ({ ...prev, type: e.target.value }))}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="brand">Brand *</Label>
                <Input
                  id="brand"
                  placeholder="e.g., Carrier, Rheem"
                  value={newEquipment.brand}
                  onChange={(e) => setNewEquipment(prev => ({ ...prev, brand: e.target.value }))}
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="model">Model *</Label>
                <Input
                  id="model"
                  placeholder="e.g., 123ABC"
                  value={newEquipment.model}
                  onChange={(e) => setNewEquipment(prev => ({ ...prev, model: e.target.value }))}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="serial">Serial Number</Label>
                <Input
                  id="serial"
                  placeholder="Optional"
                  value={newEquipment.serialNumber}
                  onChange={(e) => setNewEquipment(prev => ({ ...prev, serialNumber: e.target.value }))}
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="warranty">Warranty Expiration</Label>
              <Input
                id="warranty"
                type="date"
                value={newEquipment.warrantyExpiration}
                onChange={(e) => setNewEquipment(prev => ({ ...prev, warrantyExpiration: e.target.value }))}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsAddEquipmentOpen(false)}>
              Cancel
            </Button>
            <Button
              onClick={handleAddEquipment}
              disabled={!newEquipment.type || !newEquipment.brand || !newEquipment.model}
            >
              Add Equipment
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}