"use client"

import React, { useState, useRef } from "react"
import { Calendar, Clock, MapPin, User, AlertCircle, CheckCircle, Truck, Wrench, LayoutGrid, List, Send, ArrowDown, BarChart3, Mail, MessageSquare } from "lucide-react"
import { Card } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Job } from "@/types/job"
import { format, startOfDay, endOfDay, startOfWeek, endOfWeek, startOfMonth, endOfMonth, addDays } from "date-fns"
import { useApp } from "@/contexts/app-context"
import { sendResendNotification } from "@/lib/email-utils"
import { toast } from "sonner"
import {
  DndContext,
  DragEndEvent,
  DragOverlay,
  DragStartEvent,
  closestCenter,
  PointerSensor,
  useSensor,
  useSensors,
  useDroppable,
} from "@dnd-kit/core"
import {
  SortableContext,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable"
import { useSortable } from "@dnd-kit/sortable"
import { CSS } from "@dnd-kit/utilities"
import { useRouter } from "next/navigation"

interface Technician {
  id: string
  name: string
  avatar?: string
  status: "available" | "busy" | "offline"
  currentJob?: string
  skills: string[]
  location?: string
}

// Removed hardcoded technicians - will use from context

function JobCard({ job, isDragging, onResend }: { job: Job; isDragging?: boolean; onResend?: (job: Job) => void }) {
  const statusColors = {
    Scheduled: "bg-blue-100 text-blue-700 border-blue-200",
    "In-Progress": "bg-yellow-100 text-yellow-700 border-yellow-200",
    Completed: "bg-green-100 text-green-700 border-green-200",
    Cancelled: "bg-gray-100 text-gray-700 border-gray-200",
    "On-Hold": "bg-orange-100 text-orange-700 border-orange-200",
    Accepted: "bg-emerald-100 text-emerald-700 border-emerald-200",
  }

  // Extract city from address
  const addressParts = job.address.split(", ")
  const city = addressParts.length >= 2 ? addressParts[addressParts.length - 2] : job.address

  return (
    <Card className={`p-3 cursor-grab active:cursor-grabbing hover:shadow-md transition-all ${isDragging ? "opacity-50 rotate-2" : ""}`}>
      <div className="space-y-2.5">
        <div className="flex justify-between items-start gap-2">
          <div className="flex-1 min-w-0">
            <p className="font-semibold text-sm truncate">{job.customerName}</p>
            <p className="text-xs text-muted-foreground font-mono">#{job.id}</p>
          </div>
          <Badge className={`text-xs whitespace-nowrap ${statusColors[job.status]}`}>
            {job.status}
          </Badge>
        </div>

        <div className="space-y-1.5 text-xs">
          <div className="flex items-center gap-1.5 text-muted-foreground">
            <MapPin className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">{city}</span>
          </div>
          <div className="flex items-center gap-1.5 text-muted-foreground">
            <Clock className="h-3.5 w-3.5 shrink-0" />
            <span>{format(new Date(job.scheduledDate), "h:mm a")}</span>
          </div>
          <div className="flex items-center gap-1.5 font-medium">
            <Wrench className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">{job.jobType}</span>
          </div>
        </div>

        {onResend && !job.assignedTech && (
          <div className="pt-2 border-t">
            <Button
              size="sm"
              variant="outline"
              onClick={(e) => {
                e.stopPropagation()
                onResend(job)
              }}
              className="w-full h-7 text-xs"
            >
              <Send className="h-3 w-3 mr-1.5" />
              Notify Customer
            </Button>
          </div>
        )}
      </div>
    </Card>
  )
}

function DraggableJob({ job, onResend }: { job: Job; onResend?: (job: Job) => void }) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: job.id })

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  }

  return (
    <div ref={setNodeRef} style={style} {...attributes} {...listeners}>
      <JobCard job={job} isDragging={isDragging} onResend={onResend} />
    </div>
  )
}

function DroppableTechnicianColumn({ technician, jobs, isCompact = false }: { technician: Technician; jobs: Job[]; isCompact?: boolean }) {
  const { setNodeRef, isOver } = useDroppable({
    id: technician.id,
    data: {
      techId: technician.id,
      technician: technician,
    }
  })

  const statusIcon = technician.status === "available" ? <CheckCircle className="h-4 w-4 text-green-500" /> :
                    technician.status === "busy" ? <Truck className="h-4 w-4 text-yellow-500" /> :
                    <AlertCircle className="h-4 w-4 text-gray-400" />

  if (isCompact) {
    return (
      <Card
        ref={setNodeRef}
        className={`min-w-[150px] flex flex-col h-full transition-all duration-200 hover:shadow-md ${isOver ? 'ring-2 ring-blue-500' : ''}`}
      >
        <div className="p-2 border-b">
          <div className="flex flex-col items-center gap-2">
            <Avatar className="h-8 w-8">
              <AvatarImage src={technician.avatar} />
              <AvatarFallback className="text-xs">{technician.name.split(" ").map(n => n[0]).join("")}</AvatarFallback>
            </Avatar>
            <div className="text-center">
              <h3 className="font-semibold text-xs truncate max-w-[120px]" title={technician.name}>
                {technician.name.split(" ")[0]}
              </h3>
              <div className="flex items-center justify-center gap-1">
                {React.cloneElement(statusIcon, { className: "h-3 w-3" })}
                <Badge variant="outline" className="text-xs px-1 py-0">
                  {jobs.length}
                </Badge>
              </div>
            </div>
          </div>
        </div>
        <ScrollArea className="flex-1 p-1">
          <div className="space-y-1 min-h-[100px]">
            <SortableContext items={jobs.map(j => j.id)} strategy={verticalListSortingStrategy}>
              {jobs.map((job) => (
                <div key={job.id} className="p-1 border rounded text-xs bg-card hover:bg-accent transition-colors cursor-move">
                  <div className="truncate font-medium" title={job.customerName}>{job.customerName}</div>
                  <div className="text-muted-foreground truncate" title={job.jobType}>{job.jobType}</div>
                </div>
              ))}
            </SortableContext>
          </div>
        </ScrollArea>
      </Card>
    )
  }

  const statusStyles = {
    available: "bg-green-50 border-green-200",
    busy: "bg-yellow-50 border-yellow-200",
    offline: "bg-gray-50 border-gray-200"
  }

  return (
    <Card
      ref={setNodeRef}
      className={`min-w-[320px] flex flex-col h-full transition-all duration-200 ${isOver ? 'ring-2 ring-primary shadow-lg scale-[1.02]' : 'hover:shadow-md'}`}
    >
      <div className={`p-4 border-b-2 ${statusStyles[technician.status]}`}>
        <div className="flex items-center gap-3">
          <Avatar className="h-12 w-12 ring-2 ring-background shadow-sm">
            <AvatarImage src={technician.avatar} />
            <AvatarFallback className="font-semibold">{technician.name.split(" ").map(n => n[0]).join("")}</AvatarFallback>
          </Avatar>
          <div className="flex-1 min-w-0">
            <h3 className="font-semibold text-base truncate">{technician.name}</h3>
            <div className="flex items-center gap-2 mt-0.5">
              {statusIcon}
              <span className="text-xs font-medium capitalize">{technician.status}</span>
            </div>
          </div>
          <div className="text-right">
            <Badge variant="secondary" className="text-xs font-semibold">
              {jobs.length}
            </Badge>
            <p className="text-xs text-muted-foreground mt-0.5">jobs</p>
          </div>
        </div>
        {technician.skills && technician.skills.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {technician.skills.slice(0, 3).map((skill, idx) => (
              <Badge key={idx} variant="outline" className="text-xs">
                {skill}
              </Badge>
            ))}
            {technician.skills.length > 3 && (
              <Badge variant="outline" className="text-xs">
                +{technician.skills.length - 3}
              </Badge>
            )}
          </div>
        )}
      </div>
      <ScrollArea className="flex-1 p-3">
        <div className="space-y-2.5 min-h-[200px]">
          <SortableContext items={jobs.map(j => j.id)} strategy={verticalListSortingStrategy}>
            {jobs.length > 0 ? (
              jobs.map((job) => (
                <DraggableJob key={job.id} job={job} />
              ))
            ) : (
              <div className="flex flex-col items-center justify-center py-8 text-center text-muted-foreground">
                <Truck className="h-8 w-8 mb-2 opacity-50" />
                <p className="text-sm">No jobs assigned</p>
                <p className="text-xs mt-1">Drag jobs here</p>
              </div>
            )}
          </SortableContext>
        </div>
      </ScrollArea>
    </Card>
  )
}

function UnassignedJobsColumn({ jobs, isCompact = false, onResend }: { jobs: Job[]; isCompact?: boolean; onResend?: (job: Job) => void }) {
  const { setNodeRef, isOver } = useDroppable({
    id: 'unassigned',
    data: {
      type: 'unassigned',
    }
  })

  return (
    <Card
      ref={setNodeRef}
      className={`${isCompact ? 'min-w-[150px]' : 'min-w-[320px]'} flex flex-col h-full transition-all duration-200 ${isOver ? 'ring-2 ring-red-500 shadow-lg scale-[1.02]' : 'hover:shadow-md'}`}
    >
      <div className={`${isCompact ? 'p-2' : 'p-4'} border-b-2 bg-red-50 border-red-200`}>
        <div className="flex items-center justify-between gap-2">
          <h3 className={`font-semibold flex items-center gap-2 ${isCompact ? 'text-sm' : 'text-base'}`}>
            <AlertCircle className={`${isCompact ? 'h-4 w-4' : 'h-5 w-5'} text-red-600`} />
            <span>{isCompact ? 'Unassigned' : 'Unassigned Jobs'}</span>
          </h3>
          <div className="text-right">
            <Badge variant="destructive" className="text-xs font-semibold">
              {jobs.length}
            </Badge>
            {!isCompact && <p className="text-xs text-muted-foreground mt-0.5">pending</p>}
          </div>
        </div>
        {!isCompact && jobs.length > 0 && (
          <p className="text-sm text-red-700 mt-2 font-medium">
            Drag jobs to assign technicians
          </p>
        )}
      </div>
      <ScrollArea className={`flex-1 ${isCompact ? 'p-1' : 'p-3'}`}>
        <div className={`space-y-${isCompact ? '1' : '2.5'} min-h-[300px]`}>
          <SortableContext items={jobs.map(j => j.id)} strategy={verticalListSortingStrategy}>
            {jobs.length > 0 ? (
              jobs.map((job) => (
                isCompact ? (
                  <div key={job.id} className="p-1 border rounded text-xs bg-card hover:bg-accent transition-colors cursor-move">
                    <div className="truncate font-medium" title={job.customerName}>{job.customerName}</div>
                    <div className="text-muted-foreground truncate" title={job.jobType}>{job.jobType}</div>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={(e) => {
                        e.stopPropagation()
                        onResend?.(job)
                      }}
                      className="w-full h-4 text-xs mt-1 px-1"
                    >
                      <Send className="h-2 w-2 mr-1" />
                      Notify
                    </Button>
                  </div>
                ) : (
                  <DraggableJob key={job.id} job={job} onResend={onResend} />
                )
              ))
            ) : (
              <div className="flex flex-col items-center justify-center py-8 text-center text-muted-foreground">
                <CheckCircle className="h-8 w-8 mb-2 opacity-50 text-green-500" />
                <p className="text-sm font-medium">All jobs assigned!</p>
                <p className="text-xs mt-1">Great work 🎉</p>
              </div>
            )}
          </SortableContext>
        </div>
      </ScrollArea>
    </Card>
  )
}

function TechnicianColumn({ technician, jobs, isCompact = false }: { technician: Technician; jobs: Job[]; isCompact?: boolean }) {
  return <DroppableTechnicianColumn technician={technician} jobs={jobs} isCompact={isCompact} />
}

export default function DispatchPage() {
  const { jobs, updateJob, customers, technicians: appTechnicians } = useApp()
  const router = useRouter()
  const [activeId, setActiveId] = useState<string | null>(null)
  const [dateFilter, setDateFilter] = useState("today")
  const [isCompactView, setIsCompactView] = useState(false)
  const [viewMode, setViewMode] = useState<"dispatch" | "dashboard">("dispatch")
  const scrollContainerRef = useRef<HTMLDivElement>(null)

  // Map app technicians to dispatch technician format
  const technicians: Technician[] = appTechnicians
    .filter(tech => tech.isActive)
    .map(tech => ({
      id: tech.id,
      name: tech.name,
      status: jobs.some(j => j.assignedTech === tech.name && j.status === "In-Progress") ? "busy" as const : "available" as const,
      skills: tech.skills || [],
      location: undefined,
    }))

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 8,
      },
    })
  )

  // Date filtering logic
  const getDateRange = () => {
    const today = new Date()
    switch (dateFilter) {
      case "today":
        return { start: startOfDay(today), end: endOfDay(today) }
      case "tomorrow":
        const tomorrow = addDays(today, 1)
        return { start: startOfDay(tomorrow), end: endOfDay(tomorrow) }
      case "week":
        return { start: startOfWeek(today), end: endOfWeek(today) }
      default:
        return { start: startOfDay(today), end: endOfDay(today) }
    }
  }

  const { start: dateStart, end: dateEnd } = getDateRange()

  // Filter jobs by date and assignment status
  const unassignedJobs = jobs.filter(job => {
    const isAssigned =
      job.assignedTech !== undefined &&
      job.assignedTech !== null &&
      job.assignedTech !== ""
    if (isAssigned) return false
    const jobDate = new Date(job.scheduledDate)
    return jobDate >= dateStart && jobDate <= dateEnd
  })

  const getJobsByTech = (techName: string) => jobs.filter(job => {
    if (!job.assignedTech) return false
    if (job.assignedTech !== techName) return false
    const jobDate = new Date(job.scheduledDate)
    return jobDate >= dateStart && jobDate <= dateEnd
  })

  const handleDragStart = (event: DragStartEvent) => {
    setActiveId(event.active.id as string)
  }

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event

    if (!over) {
      setActiveId(null)
      return
    }

    const jobId = active.id as string
    const overElement = over.data?.current || {}
    const currentJob = jobs.find(j => j.id === jobId)

    // Check if dropped on the unassigned column
    if (over.id === 'unassigned') {
      updateJob(jobId, {
        assignedTech: null,
        assignedTeam: "Unassigned",
        status: currentJob?.status === "In-Progress" ? "Scheduled" : currentJob?.status || "Scheduled"
      })
      toast.success('Job unassigned')
      setActiveId(null)
      return
    }

    // Check if dropped on a technician column
    let targetTechnician = null

    // Try to find technician by ID first
    if (over.id) {
      targetTechnician = technicians.find(t => t.id === over.id)
    }

    // If not found, check the data-tech-id attribute
    if (!targetTechnician && overElement.techId) {
      targetTechnician = technicians.find(t => t.id === overElement.techId)
    }

    // If still not found, try to find by checking parent elements
    if (!targetTechnician) {
      const overId = over.id as string
      if (overId && overId.startsWith('tech')) {
        targetTechnician = technicians.find(t => t.id === overId)
      }
    }

    if (targetTechnician) {
      updateJob(jobId, {
        assignedTech: targetTechnician.name,
        assignedTeam: "Team Alpha",
        status: currentJob?.status || "Scheduled"
      })

      toast.success(`Job assigned to ${targetTechnician.name}`)
    }

    setActiveId(null)
  }

  const handleScheduleView = () => {
    router.push('/dashboard/calendar')
  }

  const handleNotifyCustomer = async (job: Job) => {
    try {
      // Find customer by job name for now - in real app would use customer ID
      const customer = customers.find(c => c.name === job.customerName)
      if (!customer) {
        toast.error("Customer contact info not found")
        return
      }

      // Show options for email/text notification
      const notificationMethod = await new Promise<'email' | 'text' | null>((resolve) => {
        const userChoice = confirm(`Send notification via:\n\nOK - Email (${customer.email})\nCancel - Text (${customer.phone})\n\nClick OK for email, Cancel for text, or close for neither.`)
        if (userChoice) {
          resolve('email')
        } else {
          const textChoice = confirm(`Send text notification to ${customer.phone}?`)
          resolve(textChoice ? 'text' : null)
        }
      })

      if (!notificationMethod) {
        return
      }

      if (notificationMethod === 'email') {
        const success = await sendResendNotification(job.id, customer.email, job)
        if (success) {
          toast.success(`Email notification sent to ${customer.email}`)
        } else {
          toast.error("Failed to send email notification")
        }
      } else {
        // Simulate text notification
        toast.success(`Text notification sent to ${customer.phone}`)
      }
    } catch (error) {
      toast.error("Error sending notification")
      console.error(error)
    }
  }

  const scrollToBottom = () => {
    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollTo({
        left: scrollContainerRef.current.scrollWidth,
        behavior: 'smooth'
      })
    }
  }

  const activeJob = activeId ? jobs.find(j => j.id === activeId) : null

  const stats = {
    totalJobs: jobs.length,
    unassigned: unassignedJobs.length,
    inProgress: jobs.filter(j => j.status === "In-Progress").length,
    completed: jobs.filter(j => j.status === "Completed").length,
  }

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
    >
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <div className="flex items-center gap-4">
            <h1 className="text-3xl font-bold">Dispatch Board</h1>
            <div className="flex items-center border rounded-lg p-1 bg-muted/50">
              <Button
                variant={viewMode === "dispatch" ? "default" : "ghost"}
                size="sm"
                onClick={() => setViewMode("dispatch")}
                className="px-3 h-8 transition-all duration-200"
              >
                <Truck className="h-4 w-4 mr-1" />
                Dispatch
              </Button>
              <Button
                variant={viewMode === "dashboard" ? "default" : "ghost"}
                size="sm"
                onClick={() => {
                  setViewMode("dashboard")
                  router.push('/dashboard')
                }}
                className="px-3 h-8 transition-all duration-200"
              >
                <BarChart3 className="h-4 w-4 mr-1" />
                Dashboard
              </Button>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <div className="flex items-center border rounded-lg p-1 bg-muted/50">
              <Button
                variant={!isCompactView ? "default" : "ghost"}
                size="sm"
                onClick={() => setIsCompactView(false)}
                className="px-3 h-8 transition-all duration-200"
              >
                <LayoutGrid className="h-4 w-4" />
              </Button>
              <Button
                variant={isCompactView ? "default" : "ghost"}
                size="sm"
                onClick={() => setIsCompactView(true)}
                className="px-3 h-8 transition-all duration-200"
              >
                <List className="h-4 w-4" />
              </Button>
            </div>
            <Select value={dateFilter} onValueChange={setDateFilter}>
              <SelectTrigger className="w-[150px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="today">Today</SelectItem>
                <SelectItem value="tomorrow">Tomorrow</SelectItem>
                <SelectItem value="week">This Week</SelectItem>
              </SelectContent>
            </Select>
            <Button variant="outline" onClick={handleScheduleView}>
              <Calendar className="h-4 w-4 mr-2" />
              Schedule View
            </Button>
            <Button variant="outline" onClick={scrollToBottom}>
              <ArrowDown className="h-4 w-4 mr-2" />
              Scroll to End
            </Button>
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-4">
          <Card className="p-5 hover:shadow-md transition-shadow">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Total Jobs</p>
                <p className="text-3xl font-bold mt-2">{stats.totalJobs}</p>
              </div>
              <div className="h-12 w-12 rounded-full bg-blue-100 flex items-center justify-center">
                <Calendar className="h-6 w-6 text-blue-600" />
              </div>
            </div>
          </Card>
          <Card className="p-5 hover:shadow-md transition-shadow">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Unassigned</p>
                <p className="text-3xl font-bold mt-2 text-red-600">{stats.unassigned}</p>
              </div>
              <div className="h-12 w-12 rounded-full bg-red-100 flex items-center justify-center">
                <AlertCircle className="h-6 w-6 text-red-600" />
              </div>
            </div>
          </Card>
          <Card className="p-5 hover:shadow-md transition-shadow">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">In Progress</p>
                <p className="text-3xl font-bold mt-2 text-yellow-600">{stats.inProgress}</p>
              </div>
              <div className="h-12 w-12 rounded-full bg-yellow-100 flex items-center justify-center">
                <Truck className="h-6 w-6 text-yellow-600" />
              </div>
            </div>
          </Card>
          <Card className="p-5 hover:shadow-md transition-shadow">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Completed</p>
                <p className="text-3xl font-bold mt-2 text-green-600">{stats.completed}</p>
              </div>
              <div className="h-12 w-12 rounded-full bg-green-100 flex items-center justify-center">
                <CheckCircle className="h-6 w-6 text-green-600" />
              </div>
            </div>
          </Card>
        </div>

        <div
          ref={scrollContainerRef}
          className={`flex gap-${isCompactView ? '2' : '4'} overflow-x-auto pb-4 transition-all duration-200 scroll-smooth h-[calc(100vh-400px)] min-h-[500px]`}
          style={{ scrollbarWidth: 'thin' }}
        >
          <UnassignedJobsColumn
            jobs={unassignedJobs}
            isCompact={isCompactView}
            onResend={handleNotifyCustomer}
          />

          {technicians.map((tech) => (
            <div key={tech.id} id={tech.id}>
              <TechnicianColumn 
                technician={tech} 
                jobs={getJobsByTech(tech.name)}
                isCompact={isCompactView}
              />
            </div>
          ))}
        </div>

        <DragOverlay>
          {activeJob ? <JobCard job={activeJob} /> : null}
        </DragOverlay>
      </div>
    </DndContext>
  )
}