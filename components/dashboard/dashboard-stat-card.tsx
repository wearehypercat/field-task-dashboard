import { cn } from "@/lib/utils"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { type LucideIcon, Info } from "lucide-react"
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip"

interface StatItem {
  label: string
  value: string | number
  icon?: LucideIcon
  iconColor?: string
}

interface DashboardStatCardProps {
  title: string
  description?: string
  stats: StatItem[]
  gridCols?: string
  tooltipText?: string
  className?: string
}

export function DashboardStatCard({
  title,
  description,
  stats,
  gridCols = "grid-cols-3",
  tooltipText,
  className,
}: DashboardStatCardProps) {
  return (
    <Card className={cn("shadow-soft hover:shadow-soft-md transition-shadow", className)}>
      <CardHeader className="pb-3">
        {" "}
        {/* Reduced bottom padding for header */}
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg font-semibold">{title}</CardTitle> {/* Slightly larger title */}
          {tooltipText && (
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Info className="h-4 w-4 text-muted-foreground cursor-pointer hover:text-foreground" />
                </TooltipTrigger>
                <TooltipContent>
                  <p>{tooltipText}</p>
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
          )}
        </div>
        {description && <CardDescription className="text-xs">{description}</CardDescription>}
      </CardHeader>
      <CardContent className={cn("grid gap-x-4 gap-y-2 pt-2", gridCols)}>
        {" "}
        {/* Adjusted gap and top padding */}
        {stats.map((stat) => (
          <div key={stat.label}>
            <p className="text-xs text-muted-foreground uppercase tracking-wider">{stat.label}</p>
            <div className="flex items-baseline gap-2">
              {" "}
              {/* Use baseline alignment for icon and text */}
              {stat.icon && <stat.icon className={cn("h-5 w-5 flex-shrink-0", stat.iconColor)} />}
              <p className="text-3xl font-bold text-foreground">{stat.value}</p>
            </div>
          </div>
        ))}
      </CardContent>
    </Card>
  )
}

DashboardStatCard.defaultProps = {
  title: "Statistics",
  stats: [{ label: "Default Stat", value: 0 }],
  gridCols: "grid-cols-3",
}
