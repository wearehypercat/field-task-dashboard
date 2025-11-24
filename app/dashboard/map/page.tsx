"use client"

import { JobMap } from "@/components/dashboard/job-map"
import { EnhancedJobMap } from "@/components/dashboard/enhanced-job-map"
import { useApp } from "@/contexts/app-context"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { MapPin, Route, Info } from "lucide-react"
import { useState } from "react"

export default function MapPage() {
  const { jobs } = useApp()
  const [useEnhancedMap, setUseEnhancedMap] = useState(false)
  const activeJobs = jobs.filter(job => !["Cancelled", "Completed"].includes(job.status))
  const unassignedJobs = activeJobs.filter(job => job.assignedTeam === "Unassigned")
  const assignedJobs = activeJobs.filter(job => job.assignedTeam !== "Unassigned")

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold text-slate-800 flex items-center gap-2">
          <MapPin className="h-6 w-6" />
          Job Map
        </h1>
        <div className="flex gap-2">
          <Button
            variant={useEnhancedMap ? "default" : "outline"}
            size="sm"
            onClick={() => setUseEnhancedMap(!useEnhancedMap)}
          >
            <Route className="h-4 w-4 mr-1" />
            {useEnhancedMap ? "Enhanced View" : "Enable Routing"}
          </Button>
          <Badge variant="secondary" className="text-sm">
            {activeJobs.length} Active Jobs
          </Badge>
          {unassignedJobs.length > 0 && (
            <Badge variant="destructive" className="text-sm">
              {unassignedJobs.length} Unassigned
            </Badge>
          )}
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Map Legend</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div>
              <h4 className="font-medium mb-2">Service Types</h4>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="flex items-center gap-2">
                  <div className="w-6 h-6 bg-blue-500 rounded-full"></div>
                  <span className="text-sm">Air-Cooled Service</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-6 h-6 bg-purple-500"></div>
                  <span className="text-sm">Liquid-Cooled Service</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-0 h-0 border-l-[12px] border-l-transparent border-r-[12px] border-r-transparent border-b-[20px] border-b-amber-500"></div>
                  <span className="text-sm">Repair</span>
                </div>
                <div className="flex items-center gap-2">
                  <svg className="w-6 h-6 fill-green-500" viewBox="0 0 24 24">
                    <path d="M12,1L9,9L1,9L7,14L4,22L12,17L20,22L17,14L23,9L15,9L12,1Z" />
                  </svg>
                  <span className="text-sm">Install</span>
                </div>
              </div>
            </div>
            <div>
              <h4 className="font-medium mb-2">Assignment Status</h4>
              <div className="flex items-center gap-4">
                <div className="flex items-center gap-2">
                  <div className="relative">
                    <div className="w-6 h-6 bg-gray-400 rounded-full"></div>
                  </div>
                  <span className="text-sm">Assigned to Team</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="relative">
                    <div className="w-6 h-6 bg-gray-400 rounded-full border-2 border-red-500 animate-pulse"></div>
                    <div className="absolute -top-1 -right-1 w-3 h-3 bg-red-500 rounded-full flex items-center justify-center">
                      <span className="text-white text-xs font-bold">!</span>
                    </div>
                  </div>
                  <span className="text-sm">Unassigned (Needs Assignment)</span>
                </div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Routing Capabilities Info */}
      {useEnhancedMap && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Info className="h-5 w-5" />
              Enhanced Map Features
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
              <div>
                <h4 className="font-medium mb-2">Route Optimization</h4>
                <ul className="space-y-1 text-gray-600">
                  <li>• <strong>Team Routes:</strong> Shows optimized paths for each team</li>
                  <li>• <strong>Proximity Groups:</strong> Clusters nearby jobs for efficient scheduling</li>
                  <li>• <strong>Optimization Score:</strong> Lower scores indicate better route efficiency</li>
                </ul>
              </div>
              <div>
                <h4 className="font-medium mb-2">Future Capabilities</h4>
                <ul className="space-y-1 text-gray-600">
                  <li>• Real-time traffic integration</li>
                  <li>• Dynamic re-routing based on job updates</li>
                  <li>• Integration with external routing services (OSRM, Google Maps)</li>
                  <li>• Advanced clustering algorithms</li>
                </ul>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      <Card className="overflow-hidden">
        <CardContent className="p-0">
          {useEnhancedMap ? (
            <EnhancedJobMap
              jobs={jobs}
              onJobSelect={(job) => {
                console.log("Selected job:", job)
                // Here you could open a dialog or navigate to job details
              }}
            />
          ) : (
            <JobMap
              jobs={jobs}
              onJobSelect={(job) => {
                console.log("Selected job:", job)
                // Here you could open a dialog or navigate to job details
              }}
            />
          )}
        </CardContent>
      </Card>
    </div>
  )
}