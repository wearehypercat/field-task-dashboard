"use client"

import { useEffect, useState } from "react"
import dynamic from "next/dynamic"
import { Job, ServiceType } from "@/types/job"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Route, MapPin, Users, Zap, Navigation } from "lucide-react"

// Dynamically import react-leaflet components to avoid SSR issues
const MapContainer = dynamic(
  () => import("react-leaflet").then((mod) => mod.MapContainer),
  { ssr: false }
)
const TileLayer = dynamic(
  () => import("react-leaflet").then((mod) => mod.TileLayer),
  { ssr: false }
)
const Marker = dynamic(
  () => import("react-leaflet").then((mod) => mod.Marker),
  { ssr: false }
)
const Popup = dynamic(
  () => import("react-leaflet").then((mod) => mod.Popup),
  { ssr: false }
)
const Polyline = dynamic(
  () => import("react-leaflet").then((mod) => mod.Polyline),
  { ssr: false }
)

interface JobMapProps {
  jobs: Job[]
  onJobSelect?: (job: Job) => void
}

interface RouteOptimization {
  team: string
  jobs: Job[]
  route: [number, number][]
  totalDistance: number
  totalDuration: number
  optimizationScore: number
}

interface MapCluster {
  center: [number, number]
  jobs: Job[]
  radius: number
}

export function EnhancedJobMap({ jobs, onJobSelect }: JobMapProps) {
  const [routingMode, setRoutingMode] = useState<'none' | 'team' | 'proximity' | 'optimization'>('none')
  const [routes, setRoutes] = useState<RouteOptimization[]>([])
  const [clusters, setClusters] = useState<MapCluster[]>([])
  const [showUnassignedOnly, setShowUnassignedOnly] = useState(false)

  // Filter jobs that should appear on map - only include jobs with coordinates
  const activeJobs = jobs.filter(job =>
    !["Cancelled", "Completed"].includes(job.status) &&
    job.coordinates &&
    job.serviceType
  )

  const filteredJobs = showUnassignedOnly
    ? activeJobs.filter(job => job.assignedTeam === "Unassigned")
    : activeJobs

  // Calculate map center based on visible job locations
  const mapCenter = filteredJobs.length > 0
    ? {
        lat: filteredJobs.reduce((sum, job) => sum + job.coordinates!.lat, 0) / filteredJobs.length,
        lng: filteredJobs.reduce((sum, job) => sum + job.coordinates!.lng, 0) / filteredJobs.length
      }
    : { lat: 40.7128, lng: -74.0060 } // New York City default

  useEffect(() => {
    // Import Leaflet CSS only on client side
    if (typeof window !== "undefined") {
      import("leaflet/dist/leaflet.css")
    }
  }, [])

  // Use jobs that already have coordinates - no need to generate random ones
  const jobsWithCoordinates = filteredJobs

  // Calculate route optimization
  const calculateRouteOptimization = () => {
    const teams = [...new Set(jobsWithCoordinates.map(job => job.assignedTeam))]
      .filter(team => team !== "Unassigned")
    
    const optimizedRoutes: RouteOptimization[] = teams.map(team => {
      const teamJobs = jobsWithCoordinates.filter(job => job.assignedTeam === team)
      
      // Simple TSP approximation using nearest neighbor
      if (teamJobs.length === 0) return null
      
      const sortedJobs = [...teamJobs]
      const route: [number, number][] = []
      let totalDistance = 0
      let totalDuration = 0
      
      // Start from first job
      let currentJob = sortedJobs.shift()!
      route.push([currentJob.coordinates!.lat, currentJob.coordinates!.lng])
      totalDuration += currentJob.estimatedDuration || 1
      
      // Visit remaining jobs in nearest neighbor order
      while (sortedJobs.length > 0) {
        let nearestIndex = 0
        let nearestDistance = Infinity
        
        sortedJobs.forEach((job, index) => {
          const distance = calculateDistance(
            currentJob.coordinates!,
            job.coordinates!
          )
          if (distance < nearestDistance) {
            nearestDistance = distance
            nearestIndex = index
          }
        })
        
        currentJob = sortedJobs.splice(nearestIndex, 1)[0]
        route.push([currentJob.coordinates!.lat, currentJob.coordinates!.lng])
        totalDistance += nearestDistance
        totalDuration += (currentJob.estimatedDuration || 1)
      }
      
      // Calculate optimization score (lower is better)
      const optimizationScore = totalDistance / Math.max(teamJobs.length, 1)
      
      return {
        team,
        jobs: teamJobs,
        route,
        totalDistance: Math.round(totalDistance * 100) / 100,
        totalDuration: Math.round(totalDuration * 10) / 10,
        optimizationScore: Math.round(optimizationScore * 100) / 100
      }
    }).filter(Boolean) as RouteOptimization[]
    
    setRoutes(optimizedRoutes)
  }

  // Calculate proximity-based clusters
  const calculateProximityClusters = () => {
    const clusterRadius = 0.02 // Adjust based on needs
    const newClusters: MapCluster[] = []
    const processedJobs = new Set<string>()
    
    jobsWithCoordinates.forEach(job => {
      if (processedJobs.has(job.id)) return
      
      const cluster: MapCluster = {
        center: [job.coordinates!.lat, job.coordinates!.lng],
        jobs: [job],
        radius: clusterRadius
      }
      
      // Find nearby jobs for this cluster
      jobsWithCoordinates.forEach(otherJob => {
        if (otherJob.id === job.id || processedJobs.has(otherJob.id)) return
        
        const distance = calculateDistance(job.coordinates!, otherJob.coordinates!)
        if (distance <= clusterRadius) {
          cluster.jobs.push(otherJob)
          processedJobs.add(otherJob.id)
        }
      })
      
      processedJobs.add(job.id)
      newClusters.push(cluster)
    })
    
    setClusters(newClusters)
  }

  // Helper function to calculate distance between two coordinates
  const calculateDistance = (coord1: {lat: number, lng: number}, coord2: {lat: number, lng: number}) => {
    const R = 6371 // Earth's radius in km
    const dLat = (coord2.lat - coord1.lat) * Math.PI / 180
    const dLng = (coord2.lng - coord1.lng) * Math.PI / 180
    const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
      Math.cos(coord1.lat * Math.PI / 180) * Math.cos(coord2.lat * Math.PI / 180) *
      Math.sin(dLng/2) * Math.sin(dLng/2)
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a))
    return R * c
  }

  useEffect(() => {
    if (routingMode === 'team' || routingMode === 'optimization') {
      calculateRouteOptimization()
    } else if (routingMode === 'proximity') {
      calculateProximityClusters()
    } else {
      setRoutes([])
      setClusters([])
    }
  }, [routingMode, jobsWithCoordinates])

  if (typeof window === "undefined") {
    return <div className="h-[500px] w-full bg-gray-100 animate-pulse rounded-lg" />
  }

  const L = require("leaflet")
  
  const getMarkerIcon = (serviceType: ServiceType, job: Job) => {
    const isUnassigned = job.assignedTeam === "Unassigned"
    
    const colors = {
      "air-cooled": "#3B82F6", // blue
      "liquid-cooled": "#8B5CF6", // purple
      "repair": "#F59E0B", // amber
      "install": "#10B981", // green
    }

    const shapes = {
      "air-cooled": "50%", // circle
      "liquid-cooled": "0%", // square
      "repair": "polygon(50% 0%, 0% 100%, 100% 100%)", // triangle
      "install": "polygon(50% 0%, 61% 35%, 98% 35%, 68% 57%, 79% 91%, 50% 70%, 21% 91%, 32% 57%, 2% 35%, 39% 35%)", // star
    }

    // Create visual distinction for unassigned jobs with pulsing border
    const borderStyle = isUnassigned ? `
      border: 3px solid #ef4444;
      animation: pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite;
    ` : ""

    const html = `
      <div style="
        width: 30px;
        height: 30px;
        background-color: ${colors[serviceType]};
        clip-path: ${shapes[serviceType]};
        border-radius: ${serviceType === "air-cooled" ? "50%" : "0"};
        ${borderStyle}
        position: relative;
      "></div>
      ${isUnassigned ? `
        <div style="
          position: absolute;
          top: -5px;
          right: -5px;
          width: 12px;
          height: 12px;
          background-color: #ef4444;
          border-radius: 50%;
          color: white;
          font-size: 10px;
          display: flex;
          align-items: center;
          justify-content: center;
          font-weight: bold;
        ">!</div>
      ` : ""}
      <style>
        @keyframes pulse {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.5; }
        }
      </style>
    `

    return L.divIcon({
      html,
      className: "custom-marker",
      iconSize: [30, 30],
      iconAnchor: [15, 15],
    })
  }

  const getRouteColor = (team: string) => {
    const colors = ['#ef4444', '#3b82f6', '#10b981', '#f59e0b', '#8b5cf6']
    const teams = ['Team Alpha', 'Team Bravo', 'Team Charlie', 'Team Delta', 'Team Echo']
    const index = teams.indexOf(team)
    return colors[index] || '#6b7280'
  }

  const unassignedJobsCount = jobsWithCoordinates.filter(job => job.assignedTeam === "Unassigned").length

  return (
    <div className="space-y-4">
      {/* Control Panel */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Navigation className="h-5 w-5" />
            Route Optimization & Grouping
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-2 mb-4">
            <Button
              variant={routingMode === 'none' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setRoutingMode('none')}
            >
              <MapPin className="h-4 w-4 mr-1" />
              Basic View
            </Button>
            <Button
              variant={routingMode === 'team' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setRoutingMode('team')}
            >
              <Users className="h-4 w-4 mr-1" />
              Team Routes
            </Button>
            <Button
              variant={routingMode === 'proximity' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setRoutingMode('proximity')}
            >
              <Zap className="h-4 w-4 mr-1" />
              Proximity Groups
            </Button>
            <Button
              variant={routingMode === 'optimization' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setRoutingMode('optimization')}
            >
              <Route className="h-4 w-4 mr-1" />
              Optimized Routes
            </Button>
            <Button
              variant={showUnassignedOnly ? 'default' : 'outline'}
              size="sm"
              onClick={() => setShowUnassignedOnly(!showUnassignedOnly)}
            >
              Unassigned Only
              {unassignedJobsCount > 0 && (
                <Badge variant="destructive" className="ml-2">
                  {unassignedJobsCount}
                </Badge>
              )}
            </Button>
          </div>

          {/* Route Optimization Stats */}
          {(routingMode === 'team' || routingMode === 'optimization') && routes.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {routes.map((route) => (
                <div key={route.team} className="p-3 bg-gray-50 rounded-lg">
                  <div className="flex items-center gap-2 mb-2">
                    <div 
                      className="w-3 h-3 rounded-full" 
                      style={{ backgroundColor: getRouteColor(route.team) }}
                    />
                    <span className="font-medium text-sm">{route.team}</span>
                  </div>
                  <div className="text-xs space-y-1">
                    <div>{route.jobs.length} jobs</div>
                    <div>{route.totalDuration}h total</div>
                    <div>Score: {route.optimizationScore}</div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Cluster Stats */}
          {routingMode === 'proximity' && clusters.length > 0 && (
            <div className="text-sm text-gray-600">
              Found {clusters.length} job clusters. 
              Largest cluster: {Math.max(...clusters.map(c => c.jobs.length))} jobs.
            </div>
          )}
        </CardContent>
      </Card>

      {/* Map */}
      <Card className="overflow-hidden">
        <CardContent className="p-0">
          <div className="h-[600px] w-full rounded-lg overflow-hidden border relative z-0">
            <MapContainer center={[mapCenter.lat, mapCenter.lng]} zoom={11} className="h-full w-full z-0">
              <TileLayer
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              />
              
              {/* Render job markers */}
              {jobsWithCoordinates.map((job) => (
                job.coordinates && job.serviceType && (
                  <Marker
                    key={job.id}
                    position={[job.coordinates.lat, job.coordinates.lng]}
                    icon={getMarkerIcon(job.serviceType, job)}
                    eventHandlers={{
                      click: () => onJobSelect?.(job)
                    }}
                  >
                    <Popup>
                      <div className="p-2">
                        <div className="flex items-center gap-2 mb-2">
                          <p className="font-semibold">{job.customerName}</p>
                          {job.assignedTeam === "Unassigned" && (
                            <span className="px-2 py-1 text-xs bg-red-100 text-red-800 rounded-full">
                              Unassigned
                            </span>
                          )}
                        </div>
                        <p className="text-sm text-gray-600">{job.address}</p>
                        <p className="text-sm">Type: {job.jobType}</p>
                        <p className="text-sm">Service: {job.serviceType}</p>
                        <p className="text-sm">Status: {job.status}</p>
                        <p className="text-sm">Team: {job.assignedTeam}</p>
                        {job.assignedTech && <p className="text-sm">Tech: {job.assignedTech}</p>}
                        {job.estimatedDuration && (
                          <p className="text-sm">Duration: {job.estimatedDuration}h</p>
                        )}
                      </div>
                    </Popup>
                  </Marker>
                )
              ))}

              {/* Render team routes */}
              {(routingMode === 'team' || routingMode === 'optimization') && routes.map((route) => (
                <Polyline
                  key={route.team}
                  positions={route.route}
                  pathOptions={{
                    color: getRouteColor(route.team),
                    weight: 3,
                    opacity: 0.7,
                    dashArray: routingMode === 'optimization' ? '5, 5' : undefined
                  }}
                />
              ))}

              {/* Render proximity clusters */}
              {routingMode === 'proximity' && clusters.map((cluster, index) => (
                cluster.jobs.length > 1 && (
                  <Marker
                    key={`cluster-${index}`}
                    position={cluster.center}
                    icon={L.divIcon({
                      html: `<div style="
                        width: 40px;
                        height: 40px;
                        background-color: rgba(59, 130, 246, 0.8);
                        border: 2px solid #3b82f6;
                        border-radius: 50%;
                        display: flex;
                        align-items: center;
                        justify-content: center;
                        color: white;
                        font-weight: bold;
                        font-size: 14px;
                      ">${cluster.jobs.length}</div>`,
                      className: "cluster-icon",
                      iconSize: [40, 40],
                      iconAnchor: [20, 20],
                    })}
                  >
                    <Popup>
                      <div className="p-2">
                        <p className="font-semibold mb-2">Job Cluster ({cluster.jobs.length} jobs)</p>
                        {cluster.jobs.map(job => (
                          <p key={job.id} className="text-sm">{job.customerName}</p>
                        ))}
                      </div>
                    </Popup>
                  </Marker>
                )
              ))}
            </MapContainer>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
