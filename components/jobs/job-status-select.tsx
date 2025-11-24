"use client"

import { JobStatus } from "@/types/job"
import { useApp } from "@/contexts/app-context"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Badge } from "@/components/ui/badge"
import { cn } from "@/lib/utils"

interface JobStatusSelectProps {
  jobId: string
  currentStatus: JobStatus
}

const statusColors: Record<JobStatus, string> = {
  Scheduled: "bg-blue-100 text-blue-800 border-blue-200",
  "In-Progress": "bg-yellow-100 text-yellow-800 border-yellow-200",
  Completed: "bg-green-100 text-green-800 border-green-200",
  Cancelled: "bg-red-100 text-red-800 border-red-200",
  "On-Hold": "bg-gray-100 text-gray-800 border-gray-200",
  Accepted: "bg-emerald-100 text-emerald-800 border-emerald-200",
}

const statusOptions: JobStatus[] = [
  "Scheduled",
  "In-Progress",
  "Completed",
  "Cancelled",
  "On-Hold",
  "Accepted",
]

export function JobStatusSelect({ jobId, currentStatus }: JobStatusSelectProps) {
  const { updateJob } = useApp()

  const handleStatusChange = (newStatus: JobStatus) => {
    updateJob(jobId, { status: newStatus })
  }

  return (
    <Select value={currentStatus} onValueChange={handleStatusChange}>
      <SelectTrigger className="w-[140px] border-0 p-0 h-auto">
        <SelectValue>
          <Badge variant="outline" className={cn("font-medium", statusColors[currentStatus])}>
            {currentStatus}
          </Badge>
        </SelectValue>
      </SelectTrigger>
      <SelectContent>
        {statusOptions.map((status) => (
          <SelectItem key={status} value={status}>
            <Badge variant="outline" className={cn("font-medium", statusColors[status])}>
              {status}
            </Badge>
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}