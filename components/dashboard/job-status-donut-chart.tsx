"use client"

import { PieChart, Pie, Cell, Tooltip, Legend, ResponsiveContainer } from "recharts"
import type { Job, JobStatus } from "@/types/job"

type Props = {
  jobs: Job[]
}

const statusToColor: Record<JobStatus, string> = {
  Scheduled: "#3B82F6",
  "In-Progress": "#F59E0B",
  Completed: "#10B981",
  Cancelled: "#EF4444",
  "On-Hold": "#6B7280",
  Accepted: "#8B5CF6",
}

export function JobStatusDonutChart({ jobs }: Props) {
  const counts: Record<JobStatus, number> = {
    Scheduled: 0,
    "In-Progress": 0,
    Completed: 0,
    Cancelled: 0,
    "On-Hold": 0,
    Accepted: 0,
  }
  for (const job of jobs) {
    counts[job.status] = (counts[job.status] ?? 0) + 1
  }
  const chartData = (Object.keys(counts) as JobStatus[])
    .map((status) => ({ name: status, value: counts[status], color: statusToColor[status] }))
    .filter((d) => d.value > 0)

  return (
    <ResponsiveContainer width="100%" height={300}>
      <PieChart>
        <Pie
          data={chartData}
          cx="50%"
          cy="50%"
          labelLine={false}
          outerRadius={80}
          innerRadius={50}
          fill="#8884d8"
          dataKey="value"
          paddingAngle={2}
        >
          {chartData.map((entry, index) => (
            <Cell key={`cell-${index}`} fill={entry.color} />
          ))}
        </Pie>
        <Tooltip
          contentStyle={{
            backgroundColor: "hsl(var(--card))",
            border: "1px solid hsl(var(--border))",
            borderRadius: "var(--radius)",
          }}
          itemStyle={{ color: "hsl(var(--card-foreground))" }}
        />
        <Legend
          iconType="circle"
          formatter={(value, entry) => (
            <span style={{ color: "hsl(var(--foreground))" }}>
              {value} ({(entry as any).payload?.value})
            </span>
          )}
        />
      </PieChart>
    </ResponsiveContainer>
  )
}
