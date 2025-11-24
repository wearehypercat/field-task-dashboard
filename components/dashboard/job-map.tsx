"use client"

import { useEffect, useState } from "react"
import dynamic from "next/dynamic"
import { Job, ServiceType } from "@/types/job"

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

interface JobMapProps {
  jobs: Job[]
  onJobSelect?: (job: Job) => void
}

export function JobMap({ jobs, onJobSelect }: JobMapProps) {
  const [jobsWithCoordinates, setJobsWithCoordinates] = useState<Job[]>([])
  const [isGeocoding, setIsGeocoding] = useState(false)

  // Geocode an address to coordinates using Nominatim (OpenStreetMap)
  const geocodeAddress = async (address: string): Promise<{ lat: number; lng: number } | null> => {
    try {
      const response = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(address)}&limit=1`,
        {
          headers: {
            'User-Agent': 'ServiceTaskPro-Dashboard'
          }
        }
      )
      const data = await response.json()

      if (data && data.length > 0) {
        return {
          lat: parseFloat(data[0].lat),
          lng: parseFloat(data[0].lon)
        }
      }
      return null
    } catch (error) {
      console.error('Geocoding error for address:', address, error)
      return null
    }
  }

  // Geocode jobs that don't have coordinates
  useEffect(() => {
    const geocodeJobs = async () => {
      setIsGeocoding(true)
      const activeJobs = jobs.filter(job => !["Cancelled", "Completed"].includes(job.status))

      const geocodedJobs = await Promise.all(
        activeJobs.map(async (job) => {
          // If job already has coordinates, use them
          if (job.coordinates) {
            return job
          }

          // Otherwise, try to geocode the address
          if (job.address) {
            const coords = await geocodeAddress(job.address)
            if (coords) {
              return { ...job, coordinates: coords }
            }
          }

          return job
        })
      )

      // Filter to only jobs with coordinates and service type
      const validJobs = geocodedJobs.filter(job => job.coordinates && job.serviceType)
      setJobsWithCoordinates(validJobs)
      setIsGeocoding(false)
    }

    if (jobs.length > 0) {
      geocodeJobs()
    }
  }, [jobs])

  // Calculate map center based on job locations, defaulting to Columbus, OH if no jobs
  const mapCenter = jobsWithCoordinates.length > 0
    ? {
        lat: jobsWithCoordinates.reduce((sum, job) => sum + job.coordinates!.lat, 0) / jobsWithCoordinates.length,
        lng: jobsWithCoordinates.reduce((sum, job) => sum + job.coordinates!.lng, 0) / jobsWithCoordinates.length
      }
    : { lat: 39.9612, lng: -82.9988 } // Columbus, OH default

  useEffect(() => {
    // Import Leaflet CSS only on client side
    if (typeof window !== "undefined") {
      import("leaflet/dist/leaflet.css")
    }
  }, [])

  if (typeof window === "undefined") {
    return <div className="h-[500px] w-full bg-gray-100 animate-pulse rounded-lg" />
  }

  if (isGeocoding) {
    return (
      <div className="h-[500px] w-full bg-gray-100 rounded-lg flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading map and geocoding addresses...</p>
        </div>
      </div>
    )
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

  return (
    <div className="h-[500px] w-full rounded-lg overflow-hidden border relative z-0">
      <MapContainer center={[mapCenter.lat, mapCenter.lng]} zoom={11} className="h-full w-full z-0">
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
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
      </MapContainer>
    </div>
  )
}