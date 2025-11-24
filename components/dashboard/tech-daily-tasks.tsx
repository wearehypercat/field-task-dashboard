"use client"

import { DndContext, DragEndEvent, DragOverlay, DragStartEvent, closestCenter, PointerSensor, useSensor, useSensors, rectIntersection, useDroppable } from "@dnd-kit/core"
import { SortableContext, arrayMove, verticalListSortingStrategy } from "@dnd-kit/sortable"
import { useSortable } from "@dnd-kit/sortable"
import { CSS } from "@dnd-kit/utilities"
import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { MapPin, Navigation } from "lucide-react"
import { Job } from "@/types/job"
import { useRouter } from "next/navigation"
import { useApp } from "@/contexts/app-context"
import { toast } from "sonner"

interface TechColumn {
  id: string
  name: string
  jobs: Job[]
}

interface TaskCardProps {
  job: Job
  onNavigate?: (job: Job) => void
  onClick?: (job: Job) => void
}

function SortableTaskCard({ job, onNavigate, onClick }: TaskCardProps) {
  const router = useRouter()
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
    opacity: isDragging ? 0.5 : 1,
  }

  const handleCardClick = () => {
    if (onClick) {
      onClick(job)
    } else {
      // Default behavior: navigate to job details
      router.push(`/dashboard/jobs/${job.id}`)
    }
  }

  return (
    <div ref={setNodeRef} style={style} {...attributes} {...listeners}>
      <Card
        className="mb-3 cursor-move hover:shadow-md transition-shadow"
        onClick={handleCardClick}
      >
        <CardContent className="p-4">
          <div className="flex justify-between items-start mb-2">
            <h4 className="font-semibold text-sm">{job.customerName}</h4>
            <Badge variant={job.status === "In-Progress" ? "default" : "secondary"} className="text-xs">
              {job.status}
            </Badge>
          </div>
          <p className="text-xs text-gray-600 mb-1">{job.address}</p>
          <p className="text-xs text-gray-500 mb-2">{job.jobType}</p>
          {job.isWholeDay && (
            <Badge variant="outline" className="text-xs mb-2">
              Whole Day
            </Badge>
          )}
          <div className="flex justify-between items-center mt-3">
            <Badge variant="outline" className="text-xs">
              {job.assignedTeam}
            </Badge>
            <Button
              size="sm"
              variant="ghost"
              onClick={(e) => {
                e.stopPropagation()
                onNavigate?.(job)
              }}
              className="h-7 px-2"
            >
              <Navigation className="h-3 w-3 mr-1" />
              Navigate
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

function DroppableColumn({ column, children }: { column: TechColumn; children: React.ReactNode }) {
  const { isOver, setNodeRef } = useDroppable({
    id: column.id,
  })

  return (
    <div 
      ref={setNodeRef}
      className={`flex flex-col ${isOver ? 'bg-blue-50 dark:bg-blue-900/20 transition-colors' : ''}`}
    >
      <Card className="h-full">
        <CardHeader>
          <CardTitle className="text-lg flex items-center justify-between">
            {column.name}
            <Badge variant="secondary">{column.jobs.length}</Badge>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="min-h-[400px]" data-column-id={column.id}>
            {children}
            {column.jobs.length === 0 && (
              <div className={`text-center text-gray-400 text-sm py-8 rounded-lg border-2 border-dashed ${isOver ? 'border-blue-400 bg-blue-50/50 dark:bg-blue-900/10' : 'border-gray-200 dark:border-gray-700'} transition-colors`}>
                Drop jobs here
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

export function TechDailyTasks({ jobs }: { jobs: Job[] }) {
  const { updateJob } = useApp()
  const router = useRouter()
  const [techColumns, setTechColumns] = useState<TechColumn[]>([
    { id: "tech1", name: "John Smith", jobs: [] },
    { id: "tech2", name: "Jane Doe", jobs: [] },
    { id: "tech3", name: "Mike Johnson", jobs: [] },
    { id: "unassigned", name: "Unassigned", jobs: [] },
  ])
  const [activeId, setActiveId] = useState<string | null>(null)
  const [activeJob, setActiveJob] = useState<Job | null>(null)

  // Update columns when jobs change
  useEffect(() => {
    setTechColumns([
      { id: "tech1", name: "John Smith", jobs: jobs.filter(j => j.assignedTech === "John Smith") },
      { id: "tech2", name: "Jane Doe", jobs: jobs.filter(j => j.assignedTech === "Jane Doe") },
      { id: "tech3", name: "Mike Johnson", jobs: jobs.filter(j => j.assignedTech === "Mike Johnson") },
      { id: "unassigned", name: "Unassigned", jobs: jobs.filter(j => !j.assignedTech) },
    ])
  }, [jobs])

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 10,
      },
    })
  )

  const handleDragStart = (event: DragStartEvent) => {
    const { active } = event
    const activeJobId = active.id as string
    setActiveId(activeJobId)

    // Find and set the active job for the overlay
    for (const column of techColumns) {
      const job = column.jobs.find(j => j.id === activeJobId)
      if (job) {
        setActiveJob(job)
        break
      }
    }
  }

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event

    if (!over) {
      setActiveId(null)
      setActiveJob(null)
      return
    }

    const activeJobId = active.id as string
    const overId = over.id as string

    // Check if dropping on a column or another job
    let targetColumnId: string | null = null
    
    // First check if it's a column
    if (techColumns.some(col => col.id === overId)) {
      targetColumnId = overId
    } else {
      // If it's a job, find which column it belongs to
      for (const column of techColumns) {
        if (column.jobs.some(j => j.id === overId)) {
          targetColumnId = column.id
          break
        }
      }
    }

    if (!targetColumnId) {
      setActiveId(null)
      setActiveJob(null)
      return
    }

    // Find the job being dragged
    let draggedJob: Job | undefined
    let sourceColumn: TechColumn | undefined

    for (const column of techColumns) {
      const job = column.jobs.find(j => j.id === activeJobId)
      if (job) {
        draggedJob = job
        sourceColumn = column
        break
      }
    }

    if (!draggedJob || !sourceColumn) {
      setActiveId(null)
      setActiveJob(null)
      return
    }

    const targetColumn = techColumns.find(col => col.id === targetColumnId)
    if (!targetColumn) {
      setActiveId(null)
      setActiveJob(null)
      return
    }

    // Update the job's assigned tech in the app context
    const newAssignedTech = targetColumn.name === "Unassigned" ? undefined : targetColumn.name
    updateJob(draggedJob.id, { assignedTech: newAssignedTech })

    // Show success toast
    toast.success(`Job moved to ${targetColumn.name}`)

    setActiveId(null)
    setActiveJob(null)
  }

  const handleNavigate = (job: Job) => {
    // Update job status to indicate tech is en route
    updateJob(job.id, { techEnRoute: true })
    toast.success(`Customer notified: Tech is on the way to ${job.address}`)
  }

  const handleJobClick = (job: Job) => {
    router.push(`/dashboard/jobs/${job.id}`)
  }

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={rectIntersection}
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
    >
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {techColumns.map((column) => (
          <DroppableColumn key={column.id} column={column}>
            <SortableContext
              items={column.jobs.map(j => j.id)}
              strategy={verticalListSortingStrategy}
              id={column.id}
            >
              {column.jobs.map((job) => (
                <SortableTaskCard key={job.id} job={job} onNavigate={handleNavigate} onClick={handleJobClick} />
              ))}
            </SortableContext>
          </DroppableColumn>
        ))}
      </div>
      <DragOverlay>
        {activeJob ? (
          <Card className="shadow-lg rotate-3">
            <CardContent className="p-4">
              <div className="flex justify-between items-start mb-2">
                <h4 className="font-semibold text-sm">{activeJob.customerName}</h4>
                <Badge variant={activeJob.status === "In-Progress" ? "default" : "secondary"} className="text-xs">
                  {activeJob.status}
                </Badge>
              </div>
              <p className="text-xs text-gray-600 mb-1">{activeJob.address}</p>
              <p className="text-xs text-gray-500">{activeJob.jobType}</p>
            </CardContent>
          </Card>
        ) : null}
      </DragOverlay>
    </DndContext>
  )
}