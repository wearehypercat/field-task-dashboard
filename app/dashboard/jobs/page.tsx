"use client"

import { useState } from "react"
import { createColumns } from "@/components/jobs/jobs-columns"
import { JobsDataTable } from "@/components/jobs/jobs-data-table"
import { useApp } from "@/contexts/app-context"
import { Button } from "@/components/ui/button"
import { PlusCircle } from "lucide-react"
import { AddJobDialog } from "@/components/jobs/add-job-dialog"

export default function JobsPage() {
  const { jobs, deleteJob } = useApp()
  const [isAddJobOpen, setIsAddJobOpen] = useState(false)
  const columns = createColumns(deleteJob)

  return (
    <>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-semibold text-slate-800">Jobs</h1>
        <Button onClick={() => setIsAddJobOpen(true)}>
          <PlusCircle className="mr-2 h-4 w-4" />
          Add Job
        </Button>
      </div>
      <div className="bg-background p-6 rounded-lg shadow-soft">
        <JobsDataTable columns={columns} data={jobs} />
      </div>
      <AddJobDialog open={isAddJobOpen} onOpenChange={setIsAddJobOpen} />
    </>
  )
}