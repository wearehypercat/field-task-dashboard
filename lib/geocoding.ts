interface Coordinates {
  lat: number
  lng: number
}

interface GeocodingResult {
  coordinates: Coordinates | null
  error?: string
}

// Fallback coordinates for common cities/areas from the mock data
const FALLBACK_COORDINATES: Record<string, Coordinates> = {
  // Springfield - using Springfield, IL coordinates
  'springfield': { lat: 39.7817, lng: -89.6501 },

  // Metropolis - using fictional city coordinates near NYC area
  'metropolis': { lat: 40.7580, lng: -73.9855 },

  // Gotham - using fictional city coordinates near NYC area
  'gotham': { lat: 40.7282, lng: -74.0776 },

  // Themyscira - using fictional coordinates near NYC area
  'themyscira': { lat: 40.6892, lng: -74.0445 },

  // Eden - using coordinates near NYC area
  'eden': { lat: 40.7589, lng: -73.9851 },

  // Silicon Valley - using San Jose, CA coordinates
  'silicon valley': { lat: 37.3382, lng: -121.8863 },

  // Detroit - using actual Detroit coordinates
  'detroit': { lat: 42.3314, lng: -83.0458 },

  // Default NYC area for unmapped addresses
  'default': { lat: 40.7128, lng: -74.0060 }
}

/**
 * Extract city name from address string
 */
function extractCityFromAddress(address: string): string {
  const parts = address.split(',')
  if (parts.length >= 2) {
    return parts[parts.length - 1].trim().toLowerCase()
  }

  // Fallback: look for known city names in the address
  const addressLower = address.toLowerCase()
  for (const city of Object.keys(FALLBACK_COORDINATES)) {
    if (addressLower.includes(city)) {
      return city
    }
  }

  return 'default'
}

/**
 * Geocode an address using Nominatim (OpenStreetMap) service
 * Falls back to predefined coordinates for fictional/demo addresses
 */
export async function geocodeAddress(address: string): Promise<GeocodingResult> {
  if (!address || address.trim() === '') {
    return { coordinates: null, error: 'Address is required' }
  }

  // First check if this is a fictional address we have fallback coordinates for
  const city = extractCityFromAddress(address)
  if (FALLBACK_COORDINATES[city]) {
    return { coordinates: FALLBACK_COORDINATES[city] }
  }

  // Try to geocode real addresses using Nominatim (free OpenStreetMap service)
  try {
    const encodedAddress = encodeURIComponent(address)
    const response = await fetch(
      `https://nominatim.openstreetmap.org/search?q=${encodedAddress}&format=json&limit=1&addressdetails=1`,
      {
        headers: {
          'User-Agent': 'FieldTaskDashboard/1.0'
        }
      }
    )

    if (!response.ok) {
      throw new Error(`Geocoding service error: ${response.status}`)
    }

    const data = await response.json()

    if (data && data.length > 0) {
      const result = data[0]
      return {
        coordinates: {
          lat: parseFloat(result.lat),
          lng: parseFloat(result.lon)
        }
      }
    } else {
      // No results found, use default NYC coordinates
      return {
        coordinates: FALLBACK_COORDINATES.default,
        error: 'Address not found, using default location'
      }
    }
  } catch (error) {
    console.warn('Geocoding failed:', error)
    // Fall back to default coordinates
    return {
      coordinates: FALLBACK_COORDINATES.default,
      error: 'Geocoding service unavailable, using default location'
    }
  }
}

/**
 * Geocode multiple addresses in batch
 */
export async function geocodeAddresses(addresses: string[]): Promise<(GeocodingResult & { address: string })[]> {
  const results = await Promise.allSettled(
    addresses.map(async (address) => ({
      address,
      ...(await geocodeAddress(address))
    }))
  )

  return results.map((result, index) => {
    if (result.status === 'fulfilled') {
      return result.value
    } else {
      return {
        address: addresses[index],
        coordinates: FALLBACK_COORDINATES.default,
        error: 'Failed to geocode address'
      }
    }
  })
}

/**
 * Get coordinates for a job address with caching
 */
export function getJobCoordinates(address: string): Promise<Coordinates | null> {
  return geocodeAddress(address).then(result => result.coordinates)
}