import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import type { LucideIcon } from "lucide-react"
import { cn } from "@/lib/utils"

interface CompactStat {
  label: string
  value: string | number
  icon?: LucideIcon
  iconColor?: string
}

interface CompactStatCardProps {
  title: string
  stats: CompactStat[]
  className?: string
}

export function CompactStatCard({ title, stats, className }: CompactStatCardProps) {
  return (
    <Card className={cn("shadow-soft hover:shadow-soft-md transition-shadow", className)}>
      <CardHeader className="pb-2 pt-4">
        {" "}
        {/* Adjusted padding */}
        <CardTitle className="text-md font-medium">{title}</CardTitle> {/* Consistent with other cards */}
      </CardHeader>
      <CardContent className="space-y-3 pb-4">
        {" "}
        {/* Adjusted spacing and padding */}
        {stats.map((stat) => (
          <div key={stat.label} className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              {stat.icon && <stat.icon className={cn("h-4 w-4 text-muted-foreground", stat.iconColor)} />}
              <p className="text-sm text-foreground">{stat.label}</p>
            </div>
            <p className="text-md font-semibold text-foreground">{stat.value}</p>
          </div>
        ))}
      </CardContent>
    </Card>
  )
}

CompactStatCard.defaultProps = {
  title: "Compact Stats",
  stats: [{ label: "Default", value: 0 }],
}
