"use client"

import { useState, useEffect } from "react"
import { Calendar, Clock, User, DollarSign, Download, Filter, PlayCircle, StopCircle, Coffee, Edit, ChevronLeft, ChevronRight } from "lucide-react"
import { Card } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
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
} from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { format, startOfWeek, endOfWeek, addDays, isSameDay } from "date-fns"
import { useApp } from "@/contexts/app-context"
import { useAuth } from "@/contexts/auth-context"
import { toast } from "sonner"
import { TimeEntry } from "@/types/time-entry"

interface Employee {
  id: string
  name: string
  role: string
  status: "clocked-in" | "clocked-out" | "on-break"
  currentJobId?: string
  weeklyHours: number
  weeklyOvertime: number
}

export default function TimesheetsPage() {
  const { timeEntries, users, addTimeEntry, updateTimeEntry, deleteTimeEntry, clockIn, clockOut } = useApp()
  const { currentOrganization } = useAuth()
  const [selectedWeek, setSelectedWeek] = useState(new Date())
  const [selectedEmployee, setSelectedEmployee] = useState<string>("all")

  // Get technicians from users
  const employees = users.filter(u => u.role === 'technician')

  const weekStart = startOfWeek(selectedWeek)
  const weekEnd = endOfWeek(selectedWeek)
  const weekDays = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i))

  const [showClockDialog, setShowClockDialog] = useState(false)
  const [selectedAction, setSelectedAction] = useState<"in" | "out" | "break">("in")
  const [selectedEmployeeForAction, setSelectedEmployeeForAction] = useState<string>("")
  const [isManualEntryOpen, setIsManualEntryOpen] = useState(false)
  const [isEditEntryOpen, setIsEditEntryOpen] = useState(false)
  const [editingEntry, setEditingEntry] = useState<TimeEntry | null>(null)
  const [isFiltersOpen, setIsFiltersOpen] = useState(false)
  const [manualEntry, setManualEntry] = useState({
    employeeId: "",
    date: new Date().toISOString().split('T')[0],
    clockIn: "",
    clockOut: "",
    breakStart: "",
    breakEnd: "",
    jobId: "",
    notes: ""
  })

  // Calculate employee states from time entries
  const employeeStates = employees.map(emp => {
    const activeEntry = timeEntries.find(e => e.employeeId === emp.id && e.status === 'active')
    const weeklyEntries = timeEntries.filter(e =>
      e.employeeId === emp.id &&
      new Date(e.date) >= weekStart &&
      new Date(e.date) <= weekEnd
    )

    const weeklyHours = weeklyEntries.reduce((sum, e) => sum + e.regularHours, 0)
    const weeklyOvertime = weeklyEntries.reduce((sum, e) => sum + e.overtimeHours, 0)

    // Determine status: on-break if active entry has breakStart but no breakEnd
    let status: "clocked-in" | "clocked-out" | "on-break" = 'clocked-out'
    if (activeEntry) {
      if (activeEntry.breakStart && !activeEntry.breakEnd) {
        status = 'on-break'
      } else {
        status = 'clocked-in'
      }
    }

    return {
      id: emp.id,
      name: emp.name,
      role: emp.role || 'Technician',
      status,
      currentJobId: activeEntry?.jobId,
      weeklyHours,
      weeklyOvertime
    }
  })

  const filteredEntries = timeEntries.filter(entry => 
    selectedEmployee === "all" || entry.employeeId === selectedEmployee
  )

  const stats = {
    totalEmployees: employeeStates.length,
    clockedIn: employeeStates.filter(e => e.status === "clocked-in").length,
    onBreak: employeeStates.filter(e => e.status === "on-break").length,
    totalWeeklyHours: employeeStates.reduce((sum, e) => sum + e.weeklyHours, 0),
    totalOvertime: employeeStates.reduce((sum, e) => sum + e.weeklyOvertime, 0)
  }

  const handleClockAction = async (action: "in" | "out" | "break", employeeId: string) => {
    setSelectedAction(action)
    setSelectedEmployeeForAction(employeeId)

    const employee = employeeStates.find(e => e.id === employeeId)
    if (!employee) return

    // Handle break toggle
    if (action === "break") {
      const activeEntry = timeEntries.find(e => e.employeeId === employeeId && e.status === 'active')
      if (!activeEntry) {
        toast.error('Employee must be clocked in to take a break')
        return
      }

      try {
        const now = new Date()
        const timeString = now.toTimeString().slice(0, 5)

        // If already on break, end it
        if (activeEntry.breakStart && !activeEntry.breakEnd) {
          await updateTimeEntry(activeEntry.id, {
            breakEnd: timeString
          })
          toast.success('Break ended')
        }
        // Start new break
        else {
          await updateTimeEntry(activeEntry.id, {
            breakStart: timeString
          })
          toast.success('Break started')
        }
      } catch (error) {
        toast.error('Failed to update break time')
        console.error('Break update error:', error)
      }
      return
    }

    // For clock in/out, show dialog for confirmation
    setShowClockDialog(true)
  }

  const handleConfirmClockAction = async () => {
    const employee = employeeStates.find(e => e.id === selectedEmployeeForAction)
    if (!employee) return

    try {
      if (selectedAction === "in") {
        await clockIn(selectedEmployeeForAction, employee.name)
        toast.success(`${employee.name} clocked in`)
      } else {
        // Find active entry to clock out
        const activeEntry = timeEntries.find(e =>
          e.employeeId === selectedEmployeeForAction &&
          e.status === 'active'
        )
        if (activeEntry) {
          await clockOut(activeEntry.id)
          toast.success(`${employee.name} clocked out`)
        } else {
          toast.error('No active time entry found')
        }
      }
    } catch (error) {
      toast.error(`Failed to ${selectedAction === "in" ? "clock in" : "clock out"}`)
      console.error('Clock action error:', error)
    }

    setShowClockDialog(false)
  }

  const handleManualEntry = async () => {
    if (!manualEntry.employeeId || !manualEntry.date || !manualEntry.clockIn) {
      toast.error("Please fill in required fields (Employee, Date, Clock In)")
      return
    }

    const employee = employeeStates.find(e => e.id === manualEntry.employeeId)
    if (!employee) return

    if (!currentOrganization?.id) {
      toast.error("Organization not found")
      return
    }

    try {
      await addTimeEntry({
        organizationId: currentOrganization.id,
        employeeId: manualEntry.employeeId,
        employeeName: employee.name,
        date: manualEntry.date,
        clockIn: manualEntry.clockIn,
        clockOut: manualEntry.clockOut || undefined,
        breakStart: manualEntry.breakStart || undefined,
        breakEnd: manualEntry.breakEnd || undefined,
        jobId: manualEntry.jobId || undefined,
        notes: manualEntry.notes || undefined,
        status: manualEntry.clockOut ? "completed" : "active"
      })

      toast.success("Time entry added successfully")
      setIsManualEntryOpen(false)

      // Reset form
      setManualEntry({
        employeeId: "",
        date: new Date().toISOString().split('T')[0],
        clockIn: "",
        clockOut: "",
        breakStart: "",
        breakEnd: "",
        jobId: "",
        notes: ""
      })
    } catch (error) {
      toast.error("Failed to add time entry")
      console.error('Manual entry error:', error)
    }
  }

  const handleEditEntry = (entry: TimeEntry) => {
    setEditingEntry(entry)
    setIsEditEntryOpen(true)
  }

  const handleSaveEditedEntry = async () => {
    if (!editingEntry) return

    try {
      await updateTimeEntry(editingEntry.id, {
        date: editingEntry.date,
        clockIn: editingEntry.clockIn,
        clockOut: editingEntry.clockOut,
        breakStart: editingEntry.breakStart,
        breakEnd: editingEntry.breakEnd,
        jobId: editingEntry.jobId,
        notes: editingEntry.notes
      })

      toast.success("Time entry updated successfully")
      setIsEditEntryOpen(false)
      setEditingEntry(null)
    } catch (error) {
      toast.error("Failed to update time entry")
      console.error('Edit entry error:', error)
    }
  }

  const handleExportData = () => {
    try {
      const exportData = {
        timeEntries: filteredEntries,
        weekRange: `${format(weekStart, "MMM d")} - ${format(weekEnd, "MMM d, yyyy")}`,
        totalHours: filteredEntries.reduce((sum, entry) => sum + entry.totalHours, 0),
        totalOvertime: filteredEntries.reduce((sum, entry) => sum + entry.overtimeHours, 0),
        exportDate: new Date().toISOString()
      }

      const dataStr = JSON.stringify(exportData, null, 2)
      const dataBlob = new Blob([dataStr], { type: 'application/json' })
      const link = document.createElement('a')
      link.href = URL.createObjectURL(dataBlob)
      link.download = `timesheets-${format(selectedWeek, "yyyy-MM-dd")}.json`
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
      URL.revokeObjectURL(link.href)

      toast.success('Timesheet data exported successfully!')
    } catch (error) {
      console.error('Error exporting data:', error)
      toast.error('Error exporting data. Please try again.')
    }
  }

  const navigateWeek = (direction: 'prev' | 'next') => {
    const newWeek = new Date(selectedWeek)
    newWeek.setDate(newWeek.getDate() + (direction === 'next' ? 7 : -7))
    setSelectedWeek(newWeek)
  }

  const getEmployeeHoursForDay = (employeeId: string, date: Date) => {
    const entries = timeEntries.filter(entry => 
      entry.employeeId === employeeId && 
      isSameDay(new Date(entry.date), date)
    )
    return entries.reduce((sum, entry) => sum + entry.totalHours, 0)
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold">Timesheets</h1>
        <div className="flex items-center gap-2">
          <Select value={selectedEmployee} onValueChange={setSelectedEmployee}>
            <SelectTrigger className="w-[200px]">
              <SelectValue placeholder="All employees" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All employees</SelectItem>
              {employeeStates.map(emp => (
                <SelectItem key={emp.id} value={emp.id}>{emp.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button variant="outline" onClick={() => setIsManualEntryOpen(true)}>
            <Edit className="h-4 w-4 mr-2" />
            Manual Entry
          </Button>
          <Button variant="outline" onClick={() => setIsFiltersOpen(true)}>
            <Filter className="h-4 w-4 mr-2" />
            Filters
          </Button>
          <Button variant="outline" onClick={handleExportData}>
            <Download className="h-4 w-4 mr-2" />
            Export
          </Button>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-5">
        <Card className="p-4">
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium text-muted-foreground">Total Employees</p>
            <User className="h-4 w-4 text-muted-foreground" />
          </div>
          <p className="text-2xl font-bold mt-1">{stats.totalEmployees}</p>
        </Card>
        <Card className="p-4">
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium text-muted-foreground">Clocked In</p>
            <PlayCircle className="h-4 w-4 text-green-500" />
          </div>
          <p className="text-2xl font-bold mt-1 text-green-600">{stats.clockedIn}</p>
        </Card>
        <Card className="p-4">
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium text-muted-foreground">On Break</p>
            <Coffee className="h-4 w-4 text-yellow-500" />
          </div>
          <p className="text-2xl font-bold mt-1 text-yellow-600">{stats.onBreak}</p>
        </Card>
        <Card className="p-4">
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium text-muted-foreground">Weekly Hours</p>
            <Clock className="h-4 w-4 text-muted-foreground" />
          </div>
          <p className="text-2xl font-bold mt-1">{stats.totalWeeklyHours}</p>
        </Card>
        <Card className="p-4">
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium text-muted-foreground">Overtime</p>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </div>
          <p className="text-2xl font-bold mt-1 text-orange-600">{stats.totalOvertime}h</p>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <div className="p-6 border-b">
            <h2 className="text-lg font-semibold">Employee Status</h2>
          </div>
          <div className="p-6">
            <div className="space-y-4">
              {employeeStates.map(employee => (
                <div key={employee.id} className="flex items-center justify-between p-4 border rounded-lg">
                  <div className="flex items-center gap-3">
                    <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center">
                      <User className="h-5 w-5" />
                    </div>
                    <div>
                      <p className="font-medium">{employee.name}</p>
                      <p className="text-sm text-muted-foreground">{employee.role}</p>
                      <p className="text-xs text-muted-foreground">
                        Weekly: {employee.weeklyHours}h
                        {employee.weeklyOvertime > 0 && ` | OT: ${employee.weeklyOvertime}h`}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge
                      variant={
                        employee.status === "clocked-in" ? "default" :
                        employee.status === "on-break" ? "secondary" : "outline"
                      }
                    >
                      {employee.status === "clocked-in" ? "Clocked In" :
                       employee.status === "on-break" ? "On Break" : "Clocked Out"}
                    </Badge>
                    <div className="flex gap-1">
                      <Button
                        size="sm"
                        variant={employee.status === "clocked-in" ? "outline" : "default"}
                        onClick={() => handleClockAction(employee.status === "clocked-in" ? "out" : "in", employee.id)}
                        title={employee.status === "clocked-in" ? "Clock Out" : "Clock In"}
                      >
                        {employee.status === "clocked-in" ?
                          <StopCircle className="h-4 w-4" /> :
                          <PlayCircle className="h-4 w-4" />}
                      </Button>
                      <Button
                        size="sm"
                        variant={employee.status === "on-break" ? "default" : "outline"}
                        onClick={() => handleClockAction("break", employee.id)}
                        disabled={employee.status === "clocked-out"}
                        title={employee.status === "on-break" ? "End Break" : "Start Break"}
                      >
                        <Coffee className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </Card>

        <Card>
          <div className="p-6 border-b">
            <div className="flex justify-between items-center">
              <h2 className="text-lg font-semibold">Weekly Overview</h2>
              <div className="flex items-center gap-2">
                <Button size="sm" variant="outline" onClick={() => navigateWeek('prev')}>
                  <ChevronLeft className="h-4 w-4" />
                </Button>
                <div className="text-sm text-muted-foreground min-w-[120px] text-center">
                  {format(weekStart, "MMM d")} - {format(weekEnd, "MMM d, yyyy")}
                </div>
                <Button size="sm" variant="outline" onClick={() => navigateWeek('next')}>
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </div>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Employee</TableHead>
                  {weekDays.map(day => (
                    <TableHead key={day.toISOString()} className="text-center">
                      <div>{format(day, "EEE")}</div>
                      <div className="text-xs font-normal">{format(day, "d")}</div>
                    </TableHead>
                  ))}
                  <TableHead className="text-center">Total</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {employeeStates.map(employee => {
                  const weeklyTotal = weekDays.reduce((sum, day) =>
                    sum + getEmployeeHoursForDay(employee.id, day), 0
                  )
                  return (
                    <TableRow key={employee.id}>
                      <TableCell className="font-medium">{employee.name}</TableCell>
                      {weekDays.map(day => {
                        const hours = getEmployeeHoursForDay(employee.id, day)
                        return (
                          <TableCell key={day.toISOString()} className="text-center">
                            {hours > 0 ? `${hours}h` : "-"}
                          </TableCell>
                        )
                      })}
                      <TableCell className="text-center font-medium">
                        {weeklyTotal}h
                      </TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          </div>
        </Card>
      </div>

      <Card>
        <div className="p-6 border-b">
          <h2 className="text-lg font-semibold">Recent Time Entries</h2>
        </div>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Employee</TableHead>
              <TableHead>Date</TableHead>
              <TableHead>Clock In</TableHead>
              <TableHead>Clock Out</TableHead>
              <TableHead>Break</TableHead>
              <TableHead>Total Hours</TableHead>
              <TableHead>Overtime</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Job ID</TableHead>
              <TableHead>Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredEntries.map((entry) => (
              <TableRow key={entry.id}>
                <TableCell className="font-medium">{entry.employeeName}</TableCell>
                <TableCell>{format(new Date(entry.date), "MMM d, yyyy")}</TableCell>
                <TableCell>{entry.clockIn}</TableCell>
                <TableCell>{entry.clockOut || "-"}</TableCell>
                <TableCell>
                  {entry.breakStart && entry.breakEnd 
                    ? `${entry.breakStart} - ${entry.breakEnd}` 
                    : "-"}
                </TableCell>
                <TableCell>{entry.totalHours}h</TableCell>
                <TableCell>
                  {entry.overtimeHours > 0 ? (
                    <span className="text-orange-600">{entry.overtimeHours}h</span>
                  ) : "-"}
                </TableCell>
                <TableCell>
                  <Badge variant={
                    entry.status === "active" ? "default" :
                    entry.status === "approved" ? "outline" :
                    entry.status === "rejected" ? "destructive" : "secondary"
                  }>
                    {entry.status}
                  </Badge>
                </TableCell>
                <TableCell>{entry.jobId || "-"}</TableCell>
                <TableCell>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => handleEditEntry(entry)}
                  >
                    <Edit className="h-4 w-4" />
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>

      <Dialog open={showClockDialog} onOpenChange={setShowClockDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {selectedAction === "in" ? "Clock In" :
               selectedAction === "out" ? "Clock Out" : "Start Break"}
            </DialogTitle>
            <DialogDescription>
              Record time entry for the selected action.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="employee">Employee</Label>
              <Select>
                <SelectTrigger>
                  <SelectValue placeholder="Select employee" />
                </SelectTrigger>
                <SelectContent>
                  {employeeStates.map(emp => (
                    <SelectItem key={emp.id} value={emp.id}>{emp.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="job">Job (Optional)</Label>
              <Input id="job" placeholder="Job ID or select from list" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="notes">Notes</Label>
              <Textarea id="notes" placeholder="Add any notes..." />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowClockDialog(false)}>
              Cancel
            </Button>
            <Button onClick={handleConfirmClockAction}>
              {selectedAction === "in" ? "Clock In" :
               selectedAction === "out" ? "Clock Out" : "Start Break"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Manual Entry Dialog */}
      <Dialog open={isManualEntryOpen} onOpenChange={setIsManualEntryOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Manual Time Entry</DialogTitle>
            <DialogDescription>
              Add a time entry manually for any employee
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="manual-employee">Employee *</Label>
                <Select value={manualEntry.employeeId} onValueChange={(value) => setManualEntry({ ...manualEntry, employeeId: value })}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select employee" />
                  </SelectTrigger>
                  <SelectContent>
                    {employeeStates.map(emp => (
                      <SelectItem key={emp.id} value={emp.id}>{emp.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="manual-date">Date *</Label>
                <Input
                  id="manual-date"
                  type="date"
                  value={manualEntry.date}
                  onChange={(e) => setManualEntry({ ...manualEntry, date: e.target.value })}
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="manual-clock-in">Clock In *</Label>
                <Input
                  id="manual-clock-in"
                  type="time"
                  value={manualEntry.clockIn}
                  onChange={(e) => setManualEntry({ ...manualEntry, clockIn: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="manual-clock-out">Clock Out</Label>
                <Input
                  id="manual-clock-out"
                  type="time"
                  value={manualEntry.clockOut}
                  onChange={(e) => setManualEntry({ ...manualEntry, clockOut: e.target.value })}
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="manual-break-start">Break Start</Label>
                <Input
                  id="manual-break-start"
                  type="time"
                  value={manualEntry.breakStart}
                  onChange={(e) => setManualEntry({ ...manualEntry, breakStart: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="manual-break-end">Break End</Label>
                <Input
                  id="manual-break-end"
                  type="time"
                  value={manualEntry.breakEnd}
                  onChange={(e) => setManualEntry({ ...manualEntry, breakEnd: e.target.value })}
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="manual-job">Job ID</Label>
              <Input
                id="manual-job"
                value={manualEntry.jobId}
                onChange={(e) => setManualEntry({ ...manualEntry, jobId: e.target.value })}
                placeholder="Optional job reference"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="manual-notes">Notes</Label>
              <Textarea
                id="manual-notes"
                value={manualEntry.notes}
                onChange={(e) => setManualEntry({ ...manualEntry, notes: e.target.value })}
                placeholder="Optional notes about this time entry"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsManualEntryOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleManualEntry}>
              Save Entry
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Entry Dialog */}
      <Dialog open={isEditEntryOpen} onOpenChange={setIsEditEntryOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Edit Time Entry</DialogTitle>
            <DialogDescription>
              Modify the selected time entry
            </DialogDescription>
          </DialogHeader>
          {editingEntry && (
            <div className="grid gap-4 py-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Employee</Label>
                  <p className="text-sm font-medium">{editingEntry.employeeName}</p>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="edit-date">Date</Label>
                  <Input
                    id="edit-date"
                    type="date"
                    value={editingEntry.date.split('T')[0]}
                    onChange={(e) => setEditingEntry({ ...editingEntry, date: new Date(e.target.value).toISOString() })}
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="edit-clock-in">Clock In</Label>
                  <Input
                    id="edit-clock-in"
                    type="time"
                    value={editingEntry.clockIn}
                    onChange={(e) => setEditingEntry({ ...editingEntry, clockIn: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="edit-clock-out">Clock Out</Label>
                  <Input
                    id="edit-clock-out"
                    type="time"
                    value={editingEntry.clockOut || ""}
                    onChange={(e) => setEditingEntry({ ...editingEntry, clockOut: e.target.value })}
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="edit-break-start">Break Start</Label>
                  <Input
                    id="edit-break-start"
                    type="time"
                    value={editingEntry.breakStart || ""}
                    onChange={(e) => setEditingEntry({ ...editingEntry, breakStart: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="edit-break-end">Break End</Label>
                  <Input
                    id="edit-break-end"
                    type="time"
                    value={editingEntry.breakEnd || ""}
                    onChange={(e) => setEditingEntry({ ...editingEntry, breakEnd: e.target.value })}
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-job">Job ID</Label>
                <Input
                  id="edit-job"
                  value={editingEntry.jobId || ""}
                  onChange={(e) => setEditingEntry({ ...editingEntry, jobId: e.target.value })}
                  placeholder="Optional job reference"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-notes">Notes</Label>
                <Textarea
                  id="edit-notes"
                  value={editingEntry.notes || ""}
                  onChange={(e) => setEditingEntry({ ...editingEntry, notes: e.target.value })}
                  placeholder="Optional notes about this time entry"
                />
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsEditEntryOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleSaveEditedEntry}>
              Save Changes
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Filters Dialog */}
      <Dialog open={isFiltersOpen} onOpenChange={setIsFiltersOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Filter Options</DialogTitle>
            <DialogDescription>
              Filter time entries by various criteria
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="space-y-2">
              <Label>Date Range</Label>
              <div className="grid grid-cols-2 gap-2">
                <Input type="date" placeholder="From date" />
                <Input type="date" placeholder="To date" />
              </div>
            </div>
            <div className="space-y-2">
              <Label>Status</Label>
              <Select>
                <SelectTrigger>
                  <SelectValue placeholder="All statuses" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All statuses</SelectItem>
                  <SelectItem value="active">Active</SelectItem>
                  <SelectItem value="completed">Completed</SelectItem>
                  <SelectItem value="approved">Approved</SelectItem>
                  <SelectItem value="rejected">Rejected</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Overtime Only</Label>
              <div className="flex items-center space-x-2">
                <input type="checkbox" id="overtime-filter" />
                <Label htmlFor="overtime-filter">Show only entries with overtime</Label>
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsFiltersOpen(false)}>
              Clear Filters
            </Button>
            <Button onClick={() => setIsFiltersOpen(false)}>
              Apply Filters
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}