"use client"

import { useState } from "react"
import GridLayout from "react-grid-layout"
import "react-grid-layout/css/styles.css"
import "react-resizable/css/styles.css"
import { Card } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { X, GripVertical } from "lucide-react"

export interface DashboardWidget {
  id: string
  component: React.ReactNode
  minW?: number
  minH?: number
  maxW?: number
  maxH?: number
}

interface CustomizableDashboardProps {
  widgets: DashboardWidget[]
  onLayoutChange?: (layout: any[]) => void
  isEditMode?: boolean
}

const defaultLayout = [
  { i: "job-stats", x: 0, y: 0, w: 6, h: 4 },
  { i: "team-availability", x: 6, y: 0, w: 6, h: 4 },
  { i: "job-status-chart", x: 0, y: 4, w: 8, h: 6 },
  { i: "job-map", x: 8, y: 4, w: 4, h: 6 },
  { i: "tech-tasks", x: 0, y: 10, w: 12, h: 8 },
]

export function CustomizableDashboard({ widgets, onLayoutChange, isEditMode = false }: CustomizableDashboardProps) {
  const [layout, setLayout] = useState(defaultLayout)
  const [removedWidgets, setRemovedWidgets] = useState<string[]>([])

  const handleLayoutChange = (newLayout: any[]) => {
    setLayout(newLayout)
    onLayoutChange?.(newLayout)
  }

  const removeWidget = (widgetId: string) => {
    setRemovedWidgets([...removedWidgets, widgetId])
  }

  const restoreWidget = (widgetId: string) => {
    setRemovedWidgets(removedWidgets.filter(id => id !== widgetId))
  }

  const visibleWidgets = widgets.filter(w => !removedWidgets.includes(w.id))

  return (
    <div className="relative">
      {isEditMode && removedWidgets.length > 0 && (
        <div className="mb-4 p-4 bg-gray-100 rounded-lg">
          <p className="text-sm font-medium mb-2">Hidden Widgets:</p>
          <div className="flex flex-wrap gap-2">
            {removedWidgets.map(widgetId => {
              const widget = widgets.find(w => w.id === widgetId)
              return widget ? (
                <Button
                  key={widgetId}
                  size="sm"
                  variant="outline"
                  onClick={() => restoreWidget(widgetId)}
                >
                  Restore {widgetId}
                </Button>
              ) : null
            })}
          </div>
        </div>
      )}
      
      <GridLayout
        className="layout"
        layout={layout}
        cols={12}
        rowHeight={60}
        width={1200}
        onLayoutChange={handleLayoutChange}
        isDraggable={isEditMode}
        isResizable={isEditMode}
        compactType="vertical"
        preventCollision={false}
      >
        {visibleWidgets.map((widget) => (
          <div key={widget.id} className="relative group">
            {isEditMode && (
              <div className="absolute top-2 right-2 z-10 opacity-0 group-hover:opacity-100 transition-opacity flex gap-2">
                <div className="bg-white rounded p-1 cursor-move shadow-sm">
                  <GripVertical className="h-4 w-4 text-gray-500" />
                </div>
                <Button
                  size="sm"
                  variant="destructive"
                  className="h-6 w-6 p-0"
                  onClick={() => removeWidget(widget.id)}
                >
                  <X className="h-3 w-3" />
                </Button>
              </div>
            )}
            <Card className="h-full w-full overflow-hidden">
              {widget.component}
            </Card>
          </div>
        ))}
      </GridLayout>
    </div>
  )
}