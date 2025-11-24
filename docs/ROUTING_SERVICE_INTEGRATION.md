# Routing Service Integration Guide

## Overview

This guide provides implementation examples for integrating external routing services with the enhanced map component.

## OSRM Integration Example

### Installation
```bash
npm install osrm
# or for web client
npm install @project-osrm/osrm
```

### Implementation

```typescript
// lib/routing/osrm-service.ts
interface OSRMResponse {
  routes: Array<{
    geometry: {
      coordinates: [number, number][]
    }
    distance: number
    duration: number
    legs: Array<{
      distance: number
      duration: number
    }>
  }>
  waypoints: Array<{
    location: [number, number]
    name?: string
  }>
}

class OSRMRoutingService {
  private baseUrl: string

  constructor(baseUrl = 'https://router.project-osrm.org') {
    this.baseUrl = baseUrl
  }

  async calculateRoute(coordinates: [number, number][]): Promise<RouteResult> {
    const coordinateString = coordinates.map(coord => `${coord[1]},${coord[0]}`).join(';')
    const url = `${this.baseUrl}/route/v1/driving/${coordinateString}?steps=true&geometries=geojson`

    try {
      const response = await fetch(url)
      const data: OSRMResponse = await response.json()

      if (data.routes.length === 0) {
        throw new Error('No route found')
      }

      const route = data.routes[0]
      return {
        coordinates: route.geometry.coordinates.map(coord => [coord[1], coord[0]] as [number, number]),
        distance: route.distance / 1000, // Convert to km
        duration: route.duration / 3600, // Convert to hours
        optimizationScore: this.calculateOptimizationScore(route)
      }
    } catch (error) {
      console.error('OSRM routing error:', error)
      throw new Error('Failed to calculate route')
    }
  }

  async optimizeRoute(waypoints: [number, number][]): Promise<OptimizedRoute> {
    // Use OSRM's trip service for TSP optimization
    const coordinateString = waypoints.map(coord => `${coord[1]},${coord[0]}`).join(';')
    const url = `${this.baseUrl}/trip/v1/driving/${coordinateString}?source=first&destination=last&roundtrip=false`

    try {
      const response = await fetch(url)
      const data = await response.json()

      if (data.trips.length === 0) {
        throw new Error('No optimized route found')
      }

      const trip = data.trips[0]
      return {
        coordinates: trip.geometry.coordinates.map(coord => [coord[1], coord[0]] as [number, number]),
        distance: trip.distance / 1000,
        duration: trip.duration / 3600,
        optimizationScore: this.calculateOptimizationScore(trip),
        waypointOrder: data.waypoints.map(wp => wp.waypoint_index)
      }
    } catch (error) {
      console.error('OSRM optimization error:', error)
      throw new Error('Failed to optimize route')
    }
  }

  private calculateOptimizationScore(route: any): number {
    // Simple optimization score based on distance and duration
    return (route.distance / 1000) / Math.max(route.legs?.length || 1, 1)
  }
}
```

### Integration with Enhanced Map

```typescript
// components/dashboard/enhanced-job-map.tsx (updated)
import { OSRMRoutingService } from '@/lib/routing/osrm-service'

export function EnhancedJobMap({ jobs, onJobSelect }: JobMapProps) {
  const [routingService] = useState(() => new OSRMRoutingService())
  
  const calculateRouteOptimization = async () => {
    const teams = [...new Set(jobsWithCoordinates.map(job => job.assignedTeam))]
      .filter(team => team !== "Unassigned")
    
    const optimizedRoutes: RouteOptimization[] = []
    
    for (const team of teams) {
      const teamJobs = jobsWithCoordinates.filter(job => job.assignedTeam === team)
      
      if (teamJobs.length === 0) continue
      
      try {
        const waypoints: [number, number][] = teamJobs.map(job => 
          [job.coordinates!.lat, job.coordinates!.lng]
        )
        
        // Use external routing service
        const optimizedRoute = await routingService.optimizeRoute(waypoints)
        
        optimizedRoutes.push({
          team,
          jobs: teamJobs,
          route: optimizedRoute.coordinates,
          totalDistance: optimizedRoute.distance,
          totalDuration: optimizedRoute.duration,
          optimizationScore: optimizedRoute.optimizationScore
        })
      } catch (error) {
        console.error(`Failed to optimize route for ${team}:`, error)
        // Fallback to simple optimization
        optimizedRoutes.push(calculateSimpleRoute(team, teamJobs))
      }
    }
    
    setRoutes(optimizedRoutes)
  }
  
  // ... rest of component
}
```

## Google Maps Integration Example

### Installation
```bash
npm install @googlemaps/routing
```

### Implementation

```typescript
// lib/routing/google-maps-service.ts
import { Client } from '@googlemaps/routing'

class GoogleMapsRoutingService {
  private client: Client

  constructor(apiKey: string) {
    this.client = new Client({ apiKey })
  }

  async calculateRoute(waypoints: [number, number][]): Promise<RouteResult> {
    const request = {
      origin: {
        location: {
          latLng: {
            latitude: waypoints[0][0],
            longitude: waypoints[0][1]
          }
        }
      },
      destination: {
        location: {
          latLng: {
            latitude: waypoints[waypoints.length - 1][0],
            longitude: waypoints[waypoints.length - 1][1]
          }
        }
      },
      intermediates: waypoints.slice(1, -1).map(coord => ({
        location: {
          latLng: {
            latitude: coord[0],
            longitude: coord[1]
          }
        }
      })),
      travelMode: 'DRIVE',
      routingPreference: 'TRAFFIC_AWARE_OPTIMAL',
      computeAlternativeRoutes: false,
      routeModifiers: {
        avoidTolls: false,
        avoidHighways: false,
        avoidFerries: false
      }
    }

    try {
      const response = await this.client.computeRoutes(request)
      const route = response.routes[0]

      return {
        coordinates: this.decodePolyline(route.polyline.encodedPolyline),
        distance: parseFloat(route.distanceMeters) / 1000,
        duration: parseFloat(route.duration.replace('s', '')) / 3600,
        optimizationScore: this.calculateScore(route)
      }
    } catch (error) {
      console.error('Google Maps routing error:', error)
      throw new Error('Failed to calculate route')
    }
  }

  private decodePolyline(encoded: string): [number, number][] {
    // Implementation for decoding Google's polyline format
    // You can use a library like @mapbox/polyline for this
    return []
  }

  private calculateScore(route: any): number {
    const distance = parseFloat(route.distanceMeters) / 1000
    const duration = parseFloat(route.duration.replace('s', '')) / 3600
    return distance / Math.max(duration, 0.1)
  }
}
```

## Mapbox Integration Example

### Installation
```bash
npm install @mapbox/mapbox-sdk
```

### Implementation

```typescript
// lib/routing/mapbox-service.ts
import MapboxClient from '@mapbox/mapbox-sdk'
import DirectionsApi from '@mapbox/mapbox-sdk/services/directions'

class MapboxRoutingService {
  private directions: any

  constructor(accessToken: string) {
    const mapboxClient = MapboxClient({ accessToken })
    this.directions = DirectionsApi(mapboxClient)
  }

  async calculateRoute(waypoints: [number, number][]): Promise<RouteResult> {
    const coordinates = waypoints.map(coord => [coord[1], coord[0]]) // Mapbox uses lng,lat

    try {
      const response = await this.directions.getDirections({
        profile: 'driving-traffic',
        waypoints: coordinates.map(coord => ({
          coordinates: coord
        })),
        geometries: 'geojson',
        overview: 'full',
        alternatives: false,
        steps: true
      }).send()

      const route = response.body.routes[0]

      return {
        coordinates: route.geometry.coordinates.map(coord => [coord[1], coord[0]] as [number, number]),
        distance: route.distance / 1000,
        duration: route.duration / 3600,
        optimizationScore: this.calculateScore(route)
      }
    } catch (error) {
      console.error('Mapbox routing error:', error)
      throw new Error('Failed to calculate route')
    }
  }

  private calculateScore(route: any): number {
    return (route.distance / 1000) / Math.max(route.duration / 3600, 0.1)
  }
}
```

## Configuration & Environment Setup

### Environment Variables
```bash
# .env.local
NEXT_PUBLIC_GOOGLE_MAPS_API_KEY=your_google_maps_api_key
NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN=your_mapbox_access_token
OSRM_SERVER_URL=https://router.project-osrm.org
```

### Service Factory Pattern

```typescript
// lib/routing/routing-factory.ts
export type RoutingProvider = 'osrm' | 'google' | 'mapbox' | 'simple'

export class RoutingServiceFactory {
  static createService(provider: RoutingProvider): RoutingService {
    switch (provider) {
      case 'osrm':
        return new OSRMRoutingService(process.env.OSRM_SERVER_URL)
      case 'google':
        return new GoogleMapsRoutingService(process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY!)
      case 'mapbox':
        return new MapboxRoutingService(process.env.NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN!)
      case 'simple':
      default:
        return new SimpleRoutingService()
    }
  }
}
```

### Error Handling & Fallbacks

```typescript
// lib/routing/routing-service-with-fallback.ts
export class RoutingServiceWithFallback {
  private primaryService: RoutingService
  private fallbackService: RoutingService

  constructor(primary: RoutingProvider, fallback: RoutingProvider = 'simple') {
    this.primaryService = RoutingServiceFactory.createService(primary)
    this.fallbackService = RoutingServiceFactory.createService(fallback)
  }

  async calculateRoute(waypoints: [number, number][]): Promise<RouteResult> {
    try {
      return await this.primaryService.calculateRoute(waypoints)
    } catch (error) {
      console.warn('Primary routing service failed, using fallback:', error)
      return await this.fallbackService.calculateRoute(waypoints)
    }
  }

  async optimizeRoute(waypoints: [number, number][]): Promise<OptimizedRoute> {
    try {
      return await this.primaryService.optimizeRoute(waypoints)
    } catch (error) {
      console.warn('Primary optimization failed, using fallback:', error)
      return await this.fallbackService.optimizeRoute(waypoints)
    }
  }
}
```

## Usage in Components

```typescript
// components/dashboard/enhanced-job-map.tsx
import { RoutingServiceWithFallback } from '@/lib/routing/routing-service-with-fallback'

export function EnhancedJobMap({ jobs, onJobSelect }: JobMapProps) {
  const [routingService] = useState(() => 
    new RoutingServiceWithFallback('osrm', 'simple')
  )
  
  // Use the service with automatic fallback handling
  const calculateRouteOptimization = async () => {
    try {
      const routes = await Promise.all(teams.map(async (team) => {
        const teamJobs = getTeamJobs(team)
        const waypoints = teamJobs.map(job => [job.coordinates.lat, job.coordinates.lng])
        
        const optimizedRoute = await routingService.optimizeRoute(waypoints)
        
        return {
          team,
          jobs: teamJobs,
          route: optimizedRoute.coordinates,
          totalDistance: optimizedRoute.distance,
          totalDuration: optimizedRoute.duration,
          optimizationScore: optimizedRoute.optimizationScore
        }
      }))
      
      setRoutes(routes)
    } catch (error) {
      console.error('Route optimization failed:', error)
      // Could show user notification here
    }
  }
}
```

This integration approach provides robust routing capabilities with proper error handling and fallback mechanisms, ensuring the map functionality remains available even if external services fail.
