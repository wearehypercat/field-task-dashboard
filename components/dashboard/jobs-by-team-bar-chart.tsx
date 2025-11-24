"use client"

import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts"
import type { Job } from "@/types/job"

type Props = { jobs: Job[] }

export function JobsByTeamBarChart({ jobs }: Props) {
  const teamToCount = new Map<string, number>()
  for (const job of jobs) {
    const team = job.assignedTeam || "Unassigned"
    teamToCount.set(team, (teamToCount.get(team) || 0) + 1)
  }
  const chartData = Array.from(teamToCount.entries()).map(([name, count]) => ({ name, count }))

  return (
    <ResponsiveContainer width="100%" height={300}>
      <BarChart data={chartData} margin={{ top: 5, right: 0, left: -25, bottom: 5 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
        <XAxis dataKey="name" stroke="hsl(var(--muted-foreground))" fontSize={12} />
        <YAxis stroke="hsl(var(--muted-foreground))" fontSize={12} />
        <Tooltip
          cursor={{ fill: "hsl(var(--accent))" }}
          contentStyle={{
            backgroundColor: "hsl(var(--card))",
            border: "1px solid hsl(var(--border))",
            borderRadius: "var(--radius)",
          }}
          itemStyle={{ color: "hsl(var(--card-foreground))" }}
        />
        <Bar dataKey="count" radius={[4, 4, 0, 0]} />
      </BarChart>
    </ResponsiveContainer>
  )
}
