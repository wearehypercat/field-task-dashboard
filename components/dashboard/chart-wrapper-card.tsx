"use client"

import type React from "react"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Download, Info } from "lucide-react"
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip"
import { cn } from "@/lib/utils"

interface ChartWrapperCardProps {
  title: string
  description?: string
  children: React.ReactNode
  className?: string
  tooltipText?: string
  onDownload?: () => void
  contentClassName?: string // Added for more control over content area
}

export function ChartWrapperCard({
  title,
  description,
  children,
  className,
  tooltipText,
  onDownload,
  contentClassName,
}: ChartWrapperCardProps) {
  return (
    <Card className={cn("shadow-soft hover:shadow-soft-md transition-shadow h-full flex flex-col", className)}>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg font-semibold">{title}</CardTitle>
          <div className="flex items-center gap-2">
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
            {onDownload && (
              <Button variant="ghost" size="icon" onClick={onDownload} aria-label="Download chart data">
                <Download className="h-4 w-4" />
              </Button>
            )}
          </div>
        </div>
        {description && <CardDescription className="text-xs">{description}</CardDescription>}
      </CardHeader>
      <CardContent className={cn("flex-grow pt-2", contentClassName)}>{children}</CardContent>
    </Card>
  )
}

ChartWrapperCard.defaultProps = {
  title: "Chart Title",
  children: (
    <div className="h-64 bg-muted/50 rounded-md flex items-center justify-center">
      <p>Chart Placeholder</p>
    </div>
  ),
}
