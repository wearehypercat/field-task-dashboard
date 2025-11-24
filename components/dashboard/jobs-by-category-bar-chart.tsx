"use client"

import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LabelList, Cell } from "recharts"
import type { Job, ServiceType } from "@/types/job"

type Props = { jobs: Job[] }

const colorByServiceType: Record<ServiceType, string> = {
  "air-cooled": "#3B82F6",
  "liquid-cooled": "#8B5CF6",
  repair: "#10B981",
  install: "#F97316",
}

export function JobsByCategoryBarChart({ jobs }: Props) {
  const counts: Record<ServiceType, number> = {
    "air-cooled": 0,
    "liquid-cooled": 0,
    repair: 0,
    install: 0,
  }
  for (const job of jobs) {
    if (job.serviceType) counts[job.serviceType] += 1
  }
  const chartData = (Object.keys(counts) as ServiceType[]).map((k) => ({
    name: k.replace(/\b\w/g, (c) => c.toUpperCase()).replace("-", " "),
    value: counts[k],
    fill: colorByServiceType[k],
  }))

  return (
    <ResponsiveContainer width="100%" height={200}>
      <BarChart data={chartData} layout="vertical" margin={{ top: 5, right: 30, left: 10, bottom: 5 }}>
        <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="hsl(var(--border))" />
        <XAxis type="number" stroke="hsl(var(--muted-foreground))" fontSize={12} />
        <YAxis dataKey="name" type="category" stroke="hsl(var(--muted-foreground))" fontSize={12} width={80} />
        <Tooltip
          cursor={{ fill: "hsl(var(--accent))" }}
          contentStyle={{
            backgroundColor: "hsl(var(--card))",
            border: "1px solid hsl(var(--border))",
            borderRadius: "var(--radius)",
          }}
          itemStyle={{ color: "hsl(var(--card-foreground))" }}
        />
        <Bar dataKey="value" barSize={20} radius={[0, 4, 4, 0]}>
          {chartData.map((entry, index) => (
            <Cell key={`cell-${index}`} fill={entry.fill} />
          ))}
          <LabelList dataKey="value" position="right" style={{ fill: "hsl(var(--foreground))", fontSize: 12 }} />
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  )
}
