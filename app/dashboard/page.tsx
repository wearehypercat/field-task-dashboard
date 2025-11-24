"use client"

import { useState } from "react"
import { DashboardStatCard } from "@/components/dashboard/dashboard-stat-card"
import { CompactStatCard } from "@/components/dashboard/compact-stat-card"
import { ChartWrapperCard } from "@/components/dashboard/chart-wrapper-card"
import { PlaceholderCard } from "@/components/dashboard/placeholder-card"
import { JobStatusDonutChart } from "@/components/dashboard/job-status-donut-chart"
import { JobsByTeamBarChart } from "@/components/dashboard/jobs-by-team-bar-chart"
import { JobsByCategoryBarChart } from "@/components/dashboard/jobs-by-category-bar-chart"
import { JobMap } from "@/components/dashboard/job-map"
import { TechDailyTasks } from "@/components/dashboard/tech-daily-tasks"
import { CustomizableDashboard, DashboardWidget } from "@/components/dashboard/customizable-dashboard"
import { Button } from "@/components/ui/button"
import { CalendarClock, FileText, Settings2, Map, Users, Plus } from "lucide-react"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { mockJobs } from "@/data/mock-jobs"
import { useApp } from "@/contexts/app-context"
import { AddJobDialog } from "@/components/jobs/add-job-dialog"
import { useRouter } from "next/navigation"

export default function DashboardPage() {
  const [isEditMode, setIsEditMode] = useState(false)
  const [viewMode, setViewMode] = useState<"dashboard" | "map" | "tech-tasks">("dashboard")
  const [isAddJobOpen, setIsAddJobOpen] = useState(false)
  const { jobs } = useApp()
  const router = useRouter()
  
  const jobStats = [
    { label: "Total Jobs", value: jobs.length },
    { label: "Yet to Start", value: jobs.filter(j => j.status === "Scheduled").length },
    { label: "In-Progress", value: jobs.filter(j => j.status === "In-Progress").length },
    { label: "Completed", value: jobs.filter(j => j.status === "Completed").length },
  ]

  const teamAvailabilityStats = [
    { label: "Total Users", value: 5 },
    { label: "Punched In", value: 2 },
    { label: "On Break", value: 0 },
    { label: "Punched Out", value: 1 },
  ]

  const jobsByTypeStats = [
    { label: "Repair", value: jobs.filter(j => j.jobType === "Repair").length },
    { label: "Installation", value: jobs.filter(j => j.jobType === "Installation").length },
    { label: "Maintenance", value: jobs.filter(j => j.jobType === "Maintenance").length },
    { label: "Quote", value: jobs.filter(j => j.jobType === "Quote").length },
  ]

  const jobsByRecurrenceStats = [
    { label: "Cancelled", value: jobs.filter(j => j.status === "Cancelled").length },
    { label: "On-Hold", value: jobs.filter(j => j.status === "On-Hold").length },
  ]

  const widgets: DashboardWidget[] = [
    {
      id: "job-stats",
      component: (
        <DashboardStatCard
          title="Job Statistics"
          stats={jobStats}
          gridCols="grid-cols-2"
          tooltipText="Key job metrics for today."
        />
      ),
      minW: 3,
      minH: 3,
    },
    {
      id: "team-availability",
      component: (
        <DashboardStatCard
          title="Team Availability"
          stats={teamAvailabilityStats}
          gridCols="grid-cols-2"
          tooltipText="Current team member status."
        />
      ),
      minW: 3,
      minH: 3,
    },
    {
      id: "job-status-chart",
      component: (
        <ChartWrapperCard
          title="Job Status Breakdown"
          tooltipText="Distribution of jobs by their current schedule status."
          contentClassName="p-0"
        >
          <JobStatusDonutChart jobs={jobs} />
        </ChartWrapperCard>
      ),
      minW: 4,
      minH: 4,
    },
    {
      id: "job-map",
      component: (
        <ChartWrapperCard
          title="Accepted Jobs Map"
          tooltipText="Map view of accepted jobs with service type indicators."
          contentClassName="p-0"
        >
          <JobMap jobs={jobs} />
        </ChartWrapperCard>
      ),
      minW: 4,
      minH: 6,
    },
    {
      id: "tech-tasks",
      component: (
        <ChartWrapperCard
          title="Tech Daily Tasks"
          tooltipText="Drag and drop to assign jobs to technicians."
          contentClassName="p-4"
        >
          <TechDailyTasks jobs={jobs} />
        </ChartWrapperCard>
      ),
      minW: 8,
      minH: 6,
    },
  ]

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row justify-between items-center gap-4">
        <h1 className="text-2xl font-semibold text-slate-800">Dashboard Overview</h1>
        <div className="flex flex-wrap items-center gap-3">
          <Button
            onClick={() => setIsAddJobOpen(true)}
            className="bg-blue-600 hover:bg-blue-700 text-white"
          >
            <Plus className="mr-2 h-4 w-4" />
            New Job
          </Button>
          <Select value={viewMode} onValueChange={(value: any) => setViewMode(value)}>
            <SelectTrigger className="w-[180px] bg-white shadow-sm">
              <SelectValue placeholder="View Mode" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="dashboard">Dashboard View</SelectItem>
              <SelectItem value="map">Map View</SelectItem>
              <SelectItem value="tech-tasks">Tech Tasks View</SelectItem>
            </SelectContent>
          </Select>
          <Select defaultValue="today">
            <SelectTrigger className="w-[150px] bg-white shadow-sm">
              <SelectValue placeholder="Date Range" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="today">Today</SelectItem>
              <SelectItem value="this_week">This Week</SelectItem>
              <SelectItem value="this_month">This Month</SelectItem>
            </SelectContent>
          </Select>
          <Button 
            variant={isEditMode ? "default" : "outline"} 
            className="bg-white shadow-sm"
            onClick={() => setIsEditMode(!isEditMode)}
          >
            <Settings2 className="mr-2 h-4 w-4" />
            {isEditMode ? "Save Layout" : "Customize"}
          </Button>
        </div>
      </div>

      {viewMode === "dashboard" && (
        <>
          {isEditMode ? (
            <CustomizableDashboard widgets={widgets} isEditMode={isEditMode} />
          ) : (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-3 lg:gap-8">
              <div className="lg:col-span-2 space-y-6 lg:space-y-8">
                <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                  <DashboardStatCard
                    title="Job Statistics"
                    stats={jobStats}
                    gridCols="grid-cols-2"
                    tooltipText="Key job metrics for today."
                  />
                  <DashboardStatCard
                    title="Team Availability"
                    stats={teamAvailabilityStats}
                    gridCols="grid-cols-2"
                    tooltipText="Current team member status."
                  />
                </div>
                <ChartWrapperCard
                  title="Job Status Breakdown"
                  tooltipText="Distribution of jobs by their current schedule status."
                  contentClassName="p-0"
                >
                  <JobStatusDonutChart jobs={jobs} />
                </ChartWrapperCard>
                <ChartWrapperCard
                  title="Jobs By Team Performance"
                  tooltipText="Number of jobs assigned per team."
                  contentClassName="pr-4"
                >
          <JobsByTeamBarChart jobs={jobs} />
                </ChartWrapperCard>
              </div>
              <div className="lg:col-span-1 space-y-6 lg:space-y-8">
                <CompactStatCard title="Job Types Overview" stats={jobsByTypeStats} />
                <CompactStatCard title="Job Recurrence" stats={jobsByRecurrenceStats} />
                <ChartWrapperCard
                  title="Jobs By Category"
                  tooltipText="Jobs categorized by service type."
                  contentClassName="pr-4"
                >
          <JobsByCategoryBarChart jobs={jobs} />
                </ChartWrapperCard>
                <PlaceholderCard title="Pending Timeoff Requests" message="No Pending Requests" icon={CalendarClock} />
                <PlaceholderCard title="Quotes Expiring Soon" message="No Quotes Expiring" icon={FileText} />
              </div>
            </div>
          )}
        </>
      )}

      {viewMode === "map" && (
        <div className="bg-white rounded-lg shadow-sm p-6">
          <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
            <Map className="h-5 w-5" />
            Accepted Jobs Map
          </h2>
          <JobMap jobs={jobs} />
        </div>
      )}

      {viewMode === "tech-tasks" && (
        <div className="bg-white rounded-lg shadow-sm p-6">
          <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
            <Users className="h-5 w-5" />
            Tech Daily Tasks
          </h2>
          <TechDailyTasks jobs={jobs} />
        </div>
      )}

      <AddJobDialog open={isAddJobOpen} onOpenChange={setIsAddJobOpen} />
    </div>
  )
}