"use client"

import type { ColumnDef } from "@tanstack/react-table"
import type { Job, JobStatus } from "@/types/job"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { ArrowUpDown, MoreHorizontal } from "lucide-react"
import { Checkbox } from "@/components/ui/checkbox"
import { cn } from "@/lib/utils"
import Link from "next/link"
import { JobStatusSelect } from "@/components/jobs/job-status-select"
import { useApp } from "@/contexts/app-context"

const statusColors: Record<JobStatus, string> = {
  Scheduled: "bg-blue-100 text-blue-800 border-blue-200",
  "In-Progress": "bg-yellow-100 text-yellow-800 border-yellow-200",
  Completed: "bg-green-100 text-green-800 border-green-200",
  Cancelled: "bg-red-100 text-red-800 border-red-200",
  "On-Hold": "bg-gray-100 text-gray-800 border-gray-200",
  Accepted: "bg-emerald-100 text-emerald-800 border-emerald-200",
}

// Actions cell component to properly handle hooks
function ActionsCell({ job, deleteJob }: { job: Job; deleteJob: (id: string) => void }) {
  const handleDelete = () => {
    if (confirm('Are you sure you want to delete this job?')) {
      deleteJob(job.id)
    }
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" className="h-8 w-8 p-0">
          <span className="sr-only">Open menu</span>
          <MoreHorizontal className="h-4 w-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuLabel>Actions</DropdownMenuLabel>
        <DropdownMenuItem onClick={() => navigator.clipboard.writeText(job.id)}>
          Copy Job ID
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link href={`/dashboard/jobs/${job.id}`}>View Details</Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link href={`/dashboard/jobs/${job.id}/edit`}>Edit Job</Link>
        </DropdownMenuItem>
        <DropdownMenuItem className="text-red-600" onClick={handleDelete}>
          Delete Job
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

export const createColumns = (deleteJob: (id: string) => void): ColumnDef<Job>[] => [
  {
    id: "select",
    header: ({ table }) => (
      <Checkbox
        checked={table.getIsAllPageRowsSelected() || (table.getIsSomePageRowsSelected() && "indeterminate")}
        onCheckedChange={(value) => table.toggleAllPageRowsSelected(!!value)}
        aria-label="Select all"
      />
    ),
    cell: ({ row }) => (
      <Checkbox
        checked={row.getIsSelected()}
        onCheckedChange={(value) => row.toggleSelected(!!value)}
        aria-label="Select row"
      />
    ),
    enableSorting: false,
    enableHiding: false,
  },
  {
    accessorKey: "id",
    header: "Job ID",
    size: 90, // Reduced ID column width
    cell: ({ row }) => {
      const id = row.getValue("id") as string
      return (
        <Link 
          href={`/dashboard/jobs/${id}`}
          className="font-medium text-primary hover:underline text-sm"
        >
          #{id}
        </Link>
      )
    },
  },
  {
    accessorKey: "status",
    header: "Status",
    size: 120, // Reduced column width
    cell: ({ row }) => {
      const job = row.original
      return <JobStatusSelect jobId={job.id} currentStatus={job.status} />
    },
  },
  {
    accessorKey: "jobType",
    header: "Type",
    size: 100, // Reduced job type column width and shorter header
    cell: ({ row }) => {
      const jobType = row.getValue("jobType") as string
      return (
        <span className="text-sm" title={jobType}>
          {jobType}
        </span>
      )
    },
  },
  {
    accessorKey: "customerName",
    header: ({ column }) => {
      return (
        <Button variant="ghost" onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}>
          Customer
          <ArrowUpDown className="ml-2 h-4 w-4" />
        </Button>
      )
    },
  },
  {
    accessorKey: "address",
    header: "Address",
    size: 300, // Increased column width for better visibility
    cell: ({ row }) => {
      const address = row.getValue("address") as string
      return (
        <div className="max-w-[300px]">
          <span className="text-sm" title={address}>
            {address}
          </span>
        </div>
      )
    },
  },
  {
    accessorKey: "scheduledDate",
    header: "Date",
    size: 110, // Reduced scheduled date column width and shorter header
    cell: ({ row }) => {
      const date = new Date(row.getValue("scheduledDate"))
      return <span className="text-sm">{date.toLocaleDateString()}</span>
    },
  },
  {
    accessorKey: "assignedTeam",
    header: "Team",
    size: 100, // Reduced team column width
    cell: ({ row }) => {
      const team = row.getValue("assignedTeam") as string
      return (
        <div className="max-w-[100px]">
          <span className="text-sm truncate block" title={team || "Unassigned"}>
            {team === "Team Alpha" ? "Alpha" : team === "Team Bravo" ? "Bravo" : team || "Unassigned"}
          </span>
        </div>
      )
    },
  },
  {
    accessorKey: "assignedTech",
    header: "Technician",
    size: 120,
    cell: ({ row }) => {
      const tech = row.getValue("assignedTech") as string | undefined
      return (
        <div className="max-w-[120px]">
          <span className="text-sm truncate block" title={tech || "Unassigned"}>
            {tech || "Unassigned"}
          </span>
        </div>
      )
    },
  },
  {
    id: "actions",
    size: 50,
    cell: ({ row }) => <ActionsCell job={row.original} deleteJob={deleteJob} />,
  },
]
