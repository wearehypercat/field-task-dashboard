"use client"

import { useState, useCallback, useMemo } from "react"
import { Calendar, momentLocalizer, View, NavigateAction } from "react-big-calendar"
import withDragAndDrop from "react-big-calendar/lib/addons/dragAndDrop"
import "react-big-calendar/lib/addons/dragAndDrop/styles.css"
import moment from "moment"
import "react-big-calendar/lib/css/react-big-calendar.css"
import "./calendar.css"
import { useApp } from "@/contexts/app-context"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Label } from "@/components/ui/label"
import { cn } from "@/lib/utils"
import { ChevronLeft, ChevronRight, Calendar as CalendarIcon, Plus, X, RefreshCw } from "lucide-react"
import { toast } from "sonner"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Checkbox } from "@/components/ui/checkbox"
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Job, JobStatus } from "@/types/job"
import { AddJobDialog } from "@/components/jobs/add-job-dialog"
import { AddCustomerDialog } from "@/components/customers/add-customer-dialog"

const localizer = momentLocalizer(moment)
const DnDCalendar = withDragAndDrop(Calendar)

const statusColors: Record<JobStatus, string> = {
  Scheduled: "bg-blue-500",
  "In-Progress": "bg-yellow-500",
  Completed: "bg-green-500",
  Cancelled: "bg-red-500",
  "On-Hold": "bg-gray-500",
  Accepted: "bg-emerald-500",
}

interface CalendarEvent {
  id: string
  title: string
  start: Date
  end: Date
  resource: Job
}

interface CustomEventProps {
  event: CalendarEvent
  technicians: any[] // Pass technicians from parent
}

const CustomEvent = ({ event, technicians }: CustomEventProps) => {
  const job = event.resource

  // Find technician by name to get their color
  const technician = technicians.find(t => t.name === job.assignedTech)
  const techColor = technician?.color || '#9ca3af' // Gray for unassigned

  return (
    <div
      className="p-1 h-full text-white rounded text-xs"
      style={{ backgroundColor: techColor }}
    >
      <div className="font-semibold truncate">{job.customerName}</div>
      <div className="truncate opacity-90">{job.jobType}</div>
      <div className="truncate opacity-75">{job.address}</div>
    </div>
  )
}

export default function CalendarPage() {
  const { jobs, technicians, updateJob } = useApp()
  const [view, setView] = useState<View>("month")
  const [date, setDate] = useState(new Date())
  const [selectedTeam, setSelectedTeam] = useState<string>("all")
  const [selectedStatuses, setSelectedStatuses] = useState<JobStatus[]>(["Scheduled", "In-Progress", "Accepted"])
  const [isAddJobOpen, setIsAddJobOpen] = useState(false)
  const [selectedSlotDate, setSelectedSlotDate] = useState<Date | null>(null)
  const [isAddCustomerOpen, setIsAddCustomerOpen] = useState(false)
  const [selectedJob, setSelectedJob] = useState<Job | null>(null)
  const [isJobDetailsOpen, setIsJobDetailsOpen] = useState(false)
  const [isSyncing, setIsSyncing] = useState(false)

  const calculateDurationHours = (start: Date, end: Date) =>
    Math.max(0.25, Number(((end.getTime() - start.getTime()) / (1000 * 60 * 60)).toFixed(2)))

  const handleToggleCustomerNotified = async (checked: boolean | "indeterminate") => {
    if (!selectedJob) return
    const value = !!checked
    try {
      await updateJob(selectedJob.id, { customerNotified: value })
      setSelectedJob(prev => prev ? { ...prev, customerNotified: value } : prev)
      toast.success(value ? "Marked customer as notified" : "Customer notification cleared")
    } catch (error) {
      console.error("Error updating customer notified status:", error)
      toast.error("Failed to update customer notification status")
    }
  }

  const handleToggleTechEnRoute = async (checked: boolean | "indeterminate") => {
    if (!selectedJob) return
    const value = !!checked
    try {
      await updateJob(selectedJob.id, { techEnRoute: value })
      setSelectedJob(prev => prev ? { ...prev, techEnRoute: value } : prev)
      toast.success(value ? "Technician marked en route" : "Technician en route cleared")
    } catch (error) {
      console.error("Error updating tech en route status:", error)
      toast.error("Failed to update technician status")
    }
  }

  // Create a wrapper component that has access to technicians
  const EventWrapper = useCallback(
    (props: any) => <CustomEvent {...props} technicians={technicians} />,
    [technicians]
  )

  // Convert jobs to calendar events
  const events = useMemo(() => {
    return jobs
      .filter(job => {
        if (selectedTeam !== "all" && job.assignedTeam !== selectedTeam) return false
        if (selectedStatuses.length > 0 && !selectedStatuses.includes(job.status)) return false
        return true
      })
      .map(job => {
        // Parse date more carefully to avoid timezone issues
        const parseJobDate = (dateString: string) => {
          if (job.isWholeDay) {
            // For all-day jobs, create date in local timezone
            const date = new Date(dateString)
            const localDate = new Date(date.getTime() + date.getTimezoneOffset() * 60000)
            return localDate
          } else {
            // For timed jobs, parse normally
            return new Date(dateString)
          }
        }

        const startDate = parseJobDate(job.scheduledDate)
        const endDate = new Date(startDate)

        // If it's a whole day job, set it to span the whole day
        if (job.isWholeDay) {
          startDate.setHours(0, 0, 0, 0)
          endDate.setHours(23, 59, 59, 999)
        } else {
          // Use estimated duration if available, otherwise default to 2 hours
          const duration = job.estimatedDuration || 2
          endDate.setTime(startDate.getTime() + (duration * 60 * 60 * 1000))
        }

        return {
          id: job.id,
          title: `${job.customerName} - ${job.jobType}`,
          start: startDate,
          end: endDate,
          resource: job,
        }
      })
  }, [jobs, selectedTeam, selectedStatuses])

  const handleNavigate = useCallback((action: NavigateAction) => {
    const newDate = new Date(date)
    if (action === "PREV") {
      if (view === "month") {
        newDate.setMonth(newDate.getMonth() - 1)
      } else if (view === "week") {
        newDate.setDate(newDate.getDate() - 7)
      } else if (view === "day") {
        newDate.setDate(newDate.getDate() - 1)
      }
    } else if (action === "NEXT") {
      if (view === "month") {
        newDate.setMonth(newDate.getMonth() + 1)
      } else if (view === "week") {
        newDate.setDate(newDate.getDate() + 7)
      } else if (view === "day") {
        newDate.setDate(newDate.getDate() + 1)
      }
    } else if (action === "TODAY") {
      return setDate(new Date())
    }
    setDate(newDate)
  }, [date, view])

  const handleSelectEvent = useCallback((event: CalendarEvent) => {
    setSelectedJob(event.resource)
    setIsJobDetailsOpen(true)
  }, [])

  const handleSelectSlot = useCallback(({ start }: { start: Date }) => {
    // Store the selected date for pre-filling in the dialog
    setSelectedSlotDate(start)
    setIsAddJobOpen(true)
  }, [])

  const handleEventDrop = async ({ event, start, end, allDay }: { event: CalendarEvent; start: Date; end: Date; allDay: boolean }) => {
    const job = event.resource
    if (!job) return

    const normalizedStart = new Date(start)
    if (allDay) {
      normalizedStart.setHours(0, 0, 0, 0)
    }

    const updates: Partial<Job> = {
      scheduledDate: normalizedStart.toISOString(),
      isWholeDay: allDay ?? job.isWholeDay,
    }

    if (!allDay && end) {
      updates.estimatedDuration = calculateDurationHours(normalizedStart, end)
    }

    try {
      await updateJob(job.id, updates)
      toast.success("Job rescheduled")
    } catch (error) {
      console.error("Error moving job:", error)
      toast.error("Failed to reschedule job")
    }
  }

  const handleEventResize = async ({ event, start, end }: { event: CalendarEvent; start: Date; end: Date }) => {
    const job = event.resource
    if (!job || !end) return

    const normalizedStart = new Date(start)
    const normalizedEnd = new Date(end)

    const updates: Partial<Job> = {
      scheduledDate: start.toISOString(),
      estimatedDuration: calculateDurationHours(normalizedStart, normalizedEnd),
      isWholeDay: job.isWholeDay,
    }

    try {
      await updateJob(job.id, updates)
      toast.success("Job duration updated")
    } catch (error) {
      console.error("Error resizing job:", error)
      toast.error("Failed to update job duration")
    }
  }

  // Get unique teams for filtering
  const teams = useMemo(() => {
    const uniqueTeams = new Set(jobs.map(job => job.assignedTeam).filter(Boolean))
    return Array.from(uniqueTeams)
  }, [jobs])

  const handleStatusToggle = (status: JobStatus) => {
    setSelectedStatuses(prev =>
      prev.includes(status)
        ? prev.filter(s => s !== status)
        : [...prev, status]
    )
  }

  const handleSelectAllStatuses = () => {
    const allStatuses: JobStatus[] = ["Scheduled", "In-Progress", "Completed", "Cancelled", "On-Hold", "Accepted"]
    setSelectedStatuses(allStatuses)
  }

  const handleClearAllStatuses = () => {
    setSelectedStatuses([])
  }

  const handleSyncAppointments = async () => {
    setIsSyncing(true)
    try {
      const response = await fetch('/api/jobs/sync-appointments', {
        method: 'POST'
      })

      if (!response.ok) {
        const error = await response.json()
        if (error.needsAuth) {
          toast.error('Please connect to HighLevel first')
        } else {
          throw new Error(error.error || 'Sync failed')
        }
        return
      }

      const result = await response.json()
      toast.success(result.message || 'Appointments synced successfully')

      // Refresh page to show new jobs
      window.location.reload()
    } catch (error: any) {
      console.error('Error syncing appointments:', error)
      toast.error(error.message || 'Failed to sync appointments')
    } finally {
      setIsSyncing(false)
    }
  }

  const statusOptions: JobStatus[] = ["Scheduled", "In-Progress", "Completed", "Cancelled", "On-Hold", "Accepted"]

  return (
    <>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-3xl font-bold tracking-tight">Calendar</h1>
          <div className="flex gap-2">
            <Button
              onClick={handleSyncAppointments}
              variant="outline"
              disabled={isSyncing}
            >
              <RefreshCw className={`h-4 w-4 mr-2 ${isSyncing ? 'animate-spin' : ''}`} />
              Sync from HighLevel
            </Button>
            <Button onClick={() => setIsAddCustomerOpen(true)} variant="outline">
              <Plus className="h-4 w-4 mr-2" />
              Add Customer
            </Button>
            <Button onClick={() => setIsAddJobOpen(true)}>
              <Plus className="h-4 w-4 mr-2" />
              Add Job
            </Button>
          </div>
        </div>

        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="icon"
                    onClick={() => handleNavigate("PREV")}
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="outline"
                    onClick={() => handleNavigate("TODAY")}
                  >
                    Today
                  </Button>
                  <Button
                    variant="outline"
                    size="icon"
                    onClick={() => handleNavigate("NEXT")}
                  >
                    <ChevronRight className="h-4 w-4" />
                  </Button>
                </div>
                
                <h2 className="text-xl font-semibold">
                  {moment(date).format(view === "month" ? "MMMM YYYY" : "MMM DD, YYYY")}
                </h2>
              </div>

              <div className="flex items-center gap-4">
                <Select value={selectedTeam} onValueChange={setSelectedTeam}>
                  <SelectTrigger className="w-[180px]">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Teams</SelectItem>
                    {teams.map(team => (
                      <SelectItem key={team} value={team}>
                        {team}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>

                <Popover>
                  <PopoverTrigger asChild>
                    <Button variant="outline" className="w-[180px] justify-between">
                      {selectedStatuses.length === 0
                        ? "Select statuses..."
                        : selectedStatuses.length === statusOptions.length
                        ? "All Statuses"
                        : `${selectedStatuses.length} selected`}
                      <ChevronRight className="h-4 w-4 rotate-90" />
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-[200px] p-0">
                    <Command>
                      <CommandInput placeholder="Search statuses..." />
                      <CommandList>
                        <CommandEmpty>No status found.</CommandEmpty>
                        <CommandGroup>
                          <CommandItem onSelect={handleSelectAllStatuses}>
                            <Checkbox checked={selectedStatuses.length === statusOptions.length} />
                            <span className="ml-2">Select All</span>
                          </CommandItem>
                          <CommandItem onSelect={handleClearAllStatuses}>
                            <span className="ml-6">Clear All</span>
                          </CommandItem>
                          {statusOptions.map((status) => (
                            <CommandItem
                              key={status}
                              onSelect={() => handleStatusToggle(status)}
                            >
                              <Checkbox checked={selectedStatuses.includes(status)} />
                              <span className="ml-2">{status}</span>
                            </CommandItem>
                          ))}
                        </CommandGroup>
                      </CommandList>
                    </Command>
                  </PopoverContent>
                </Popover>

                <Select value={view} onValueChange={(v) => setView(v as View)}>
                  <SelectTrigger className="w-[120px]">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="month">Month</SelectItem>
                    <SelectItem value="week">Week</SelectItem>
                    <SelectItem value="day">Day</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div className="h-[600px]">
              <DnDCalendar
                localizer={localizer}
                events={events}
                startAccessor="start"
                endAccessor="end"
                style={{ height: "100%" }}
                view={view}
                onView={setView}
                date={date}
                onNavigate={setDate}
                onSelectEvent={handleSelectEvent}
                onSelectSlot={handleSelectSlot}
                selectable
                components={{
                  event: EventWrapper,
                }}
                views={["month", "week", "day"]}
                popup
                onEventDrop={handleEventDrop}
                onEventResize={handleEventResize}
                resizable
                draggableAccessor={() => true}
              />
            </div>
          </CardContent>
        </Card>

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          {/* Unassigned Jobs Section */}
          <Card className="lg:col-span-1">
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <X className="h-5 w-5 text-red-500" />
                Unassigned Jobs
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {jobs
                .filter(job => !job.assignedTech || job.assignedTech === "")
                .map(job => {
                  // Extract city from address
                  const addressParts = job.address.split(", ")
                  const city = addressParts.length >= 2 ? addressParts[addressParts.length - 2] : job.address

                  return (
                    <div key={job.id} className="p-3 border rounded-lg bg-muted/50">
                      <div className="font-semibold text-sm">{job.customerName}</div>
                      <div className="text-xs text-muted-foreground">{job.jobType}</div>
                      <div className="text-xs text-muted-foreground flex items-center gap-1">
                        <Badge variant="outline" className="text-xs">
                          {new Date(job.scheduledDate).toLocaleDateString()}
                        </Badge>
                      </div>
                      <div className="text-xs text-muted-foreground mt-1">
                        📍 {city}
                      </div>
                    </div>
                  )
                })
              }
              {jobs.filter(job => !job.assignedTech || job.assignedTech === "").length === 0 && (
                <div className="text-sm text-muted-foreground text-center py-4">
                  No unassigned jobs
                </div>
              )}
            </CardContent>
          </Card>

          {/* Technician Color Legend */}
          <Card className="lg:col-span-3">
            <CardHeader>
              <CardTitle className="text-lg">Technician Schedule Legend</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
                {technicians.filter(tech => tech.isActive).map(tech => (
                  <div key={tech.id} className="flex items-center gap-2">
                    <div
                      className="w-4 h-4 rounded"
                      style={{ backgroundColor: tech.color || '#9ca3af' }}
                    />
                    <span className="text-sm font-medium truncate">{tech.name}</span>
                    <Badge variant="outline" className="text-xs">
                      {jobs.filter(job => job.assignedTech === tech.name).length}
                    </Badge>
                  </div>
                ))}
                <div className="flex items-center gap-2">
                  <div
                    className="w-4 h-4 rounded"
                    style={{ backgroundColor: '#9ca3af' }}
                  />
                  <span className="text-sm font-medium">Unassigned</span>
                  <Badge variant="outline" className="text-xs">
                    {jobs.filter(job => !job.assignedTech || job.assignedTech === "").length}
                  </Badge>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>


      <AddJobDialog
        open={isAddJobOpen}
        onOpenChange={(open) => {
          setIsAddJobOpen(open)
          if (!open) setSelectedSlotDate(null)
        }}
        prefilledDate={selectedSlotDate}
      />
      <AddCustomerDialog
        open={isAddCustomerOpen}
        onOpenChange={setIsAddCustomerOpen}
      />

      {/* Job Details Dialog */}
      <Dialog open={isJobDetailsOpen} onOpenChange={setIsJobDetailsOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Job Details</DialogTitle>
            <DialogDescription>
              {selectedJob?.customerName} - {selectedJob?.jobType}
            </DialogDescription>
          </DialogHeader>
          {selectedJob && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label className="text-sm font-medium text-muted-foreground">Customer</Label>
                  <p className="text-sm">{selectedJob.customerName}</p>
                </div>
                <div>
                  <Label className="text-sm font-medium text-muted-foreground">Job Type</Label>
                  <p className="text-sm">{selectedJob.jobType}</p>
                </div>
                <div>
                  <Label className="text-sm font-medium text-muted-foreground">Status</Label>
                  <Badge className={statusColors[selectedJob.status]}>{selectedJob.status}</Badge>
                </div>
                <div>
                  <Label className="text-sm font-medium text-muted-foreground">Job ID</Label>
                  <p className="text-sm font-mono">{selectedJob.id}</p>
                </div>
              </div>

              <div>
                <Label className="text-sm font-medium text-muted-foreground">Address</Label>
                <p className="text-sm">{selectedJob.address}</p>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label className="text-sm font-medium text-muted-foreground">Scheduled Date</Label>
                  <p className="text-sm">{new Date(selectedJob.scheduledDate).toLocaleString()}</p>
                </div>
                <div>
                  <Label className="text-sm font-medium text-muted-foreground">Duration</Label>
                  <p className="text-sm">{selectedJob.estimatedDuration || 'N/A'} hours</p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label className="text-sm font-medium text-muted-foreground">Assigned Team</Label>
                  <p className="text-sm">{selectedJob.assignedTeam || 'Unassigned'}</p>
                </div>
                <div>
                  <Label className="text-sm font-medium text-muted-foreground">Assigned Technician</Label>
                  <p className="text-sm">{selectedJob.assignedTech || 'Unassigned'}</p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="flex items-center gap-2">
                  <Checkbox
                    checked={selectedJob.customerNotified}
                    onCheckedChange={handleToggleCustomerNotified}
                  />
                  <Label className="text-sm">Customer Notified</Label>
                </div>
                <div className="flex items-center gap-2">
                  <Checkbox
                    checked={selectedJob.techEnRoute}
                    onCheckedChange={handleToggleTechEnRoute}
                  />
                  <Label className="text-sm">Tech En Route</Label>
                </div>
              </div>

              {selectedJob.notes && (
                <div>
                  <Label className="text-sm font-medium text-muted-foreground">Notes</Label>
                  <p className="text-sm whitespace-pre-wrap">{selectedJob.notes}</p>
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  )
}