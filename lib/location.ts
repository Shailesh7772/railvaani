export interface LocationResult {
  latitude: number
  longitude: number
  accuracy?: number
  source: "gps" | "ip" | "manual"
  city?: string
  state?: string
  country?: string
}

export interface IPLocationResponse {
  lat: number
  lon: number
  city: string
  region: string
  country: string
  timezone: string
}

export class LocationService {
  private static instance: LocationService
  private lastKnownLocation: LocationResult | null = null
  private locationCache: Map<string, { location: LocationResult; timestamp: number }> = new Map()
  private readonly CACHE_DURATION = 5 * 60 * 1000 // 5 minutes

  static getInstance(): LocationService {
    if (!LocationService.instance) {
      LocationService.instance = new LocationService()
    }
    return LocationService.instance
  }

  async getCurrentLocation(
    options: {
      enableHighAccuracy?: boolean
      timeout?: number
      maximumAge?: number
      fallbackToIP?: boolean
    } = {},
  ): Promise<LocationResult> {
    const {
      enableHighAccuracy = true,
      timeout = 10000,
      maximumAge = 300000, // 5 minutes
      fallbackToIP = true,
    } = options

    // Try GPS first
    try {
      const gpsLocation = await this.getGPSLocation({
        enableHighAccuracy,
        timeout,
        maximumAge,
      })

      this.lastKnownLocation = gpsLocation
      return gpsLocation
    } catch (gpsError) {
      console.warn("GPS location failed:", gpsError)

      // Fallback to IP-based location
      if (fallbackToIP) {
        try {
          const ipLocation = await this.getIPLocation()
          this.lastKnownLocation = ipLocation
          return ipLocation
        } catch (ipError) {
          console.warn("IP location failed:", ipError)
        }
      }

      // Return last known location if available
      if (this.lastKnownLocation) {
        return { ...this.lastKnownLocation, source: "manual" }
      }

      // Final fallback to default location (Chennai Central)
      return {
        latitude: 13.0827,
        longitude: 80.2707,
        source: "manual",
        city: "Chennai",
        state: "Tamil Nadu",
        country: "India",
      }
    }
  }

  private async getGPSLocation(options: {
    enableHighAccuracy: boolean
    timeout: number
    maximumAge: number
  }): Promise<LocationResult> {
    return new Promise((resolve, reject) => {
      if (!navigator.geolocation) {
        reject(new Error("Geolocation is not supported by this browser"))
        return
      }

      navigator.geolocation.getCurrentPosition(
        (position) => {
          resolve({
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
            accuracy: position.coords.accuracy,
            source: "gps",
          })
        },
        (error) => {
          let errorMessage = "Unknown geolocation error"
          switch (error.code) {
            case error.PERMISSION_DENIED:
              errorMessage = "Location access denied by user"
              break
            case error.POSITION_UNAVAILABLE:
              errorMessage = "Location information unavailable"
              break
            case error.TIMEOUT:
              errorMessage = "Location request timed out"
              break
          }
          reject(new Error(errorMessage))
        },
        options,
      )
    })
  }

  private async getIPLocation(): Promise<LocationResult> {
    const cacheKey = "ip_location"
    const cached = this.locationCache.get(cacheKey)

    if (cached && Date.now() - cached.timestamp < this.CACHE_DURATION) {
      return cached.location
    }

    // Try multiple IP geolocation services as fallbacks
    const services = [
      {
        name: "ipapi.co",
        url: "https://ipapi.co/json/",
        parser: (data: any) => ({
          latitude: data.latitude,
          longitude: data.longitude,
          city: data.city,
          state: data.region,
          country: data.country,
        }),
      },
      {
        name: "ip-api.com",
        url: "http://ip-api.com/json/",
        parser: (data: any) => ({
          latitude: data.lat,
          longitude: data.lon,
          city: data.city,
          state: data.regionName,
          country: data.country,
        }),
      },
      {
        name: "ipinfo.io",
        url: "https://ipinfo.io/json",
        parser: (data: any) => {
          const [lat, lon] = data.loc?.split(',') || ['0', '0']
          return {
            latitude: parseFloat(lat),
            longitude: parseFloat(lon),
            city: data.city,
            state: data.region,
            country: data.country,
          }
        },
      },
    ]

    for (const service of services) {
      try {
        console.log(`[Location] Trying ${service.name} for IP geolocation`)
        const response = await fetch(service.url, {
          method: "GET",
          headers: {
            Accept: "application/json",
          },
        })

        if (!response.ok) {
          console.warn(`[Location] ${service.name} failed with status: ${response.status}`)
          continue
        }

        const data = await response.json()
        const parsed = service.parser(data)

        const location: LocationResult = {
          latitude: parsed.latitude,
          longitude: parsed.longitude,
          source: "ip",
          city: parsed.city,
          state: parsed.state,
          country: parsed.country,
        }

        // Cache the result
        this.locationCache.set(cacheKey, {
          location,
          timestamp: Date.now(),
        })

        console.log(`[Location] Successfully got location from ${service.name}:`, location)
        return location
      } catch (error) {
        console.warn(`[Location] ${service.name} failed:`, error)
        continue
      }
    }

    // If all services fail, return a default location (Chennai Central)
    console.warn("[Location] All IP geolocation services failed, using default location")
    const defaultLocation: LocationResult = {
      latitude: 13.0827,
      longitude: 80.2707,
      source: "ip",
      city: "Chennai",
      state: "Tamil Nadu",
      country: "India",
    }

    this.locationCache.set(cacheKey, {
      location: defaultLocation,
      timestamp: Date.now(),
    })

    return defaultLocation
  }

  async reverseGeocode(
    latitude: number,
    longitude: number,
  ): Promise<{
    city?: string
    state?: string
    country?: string
    address?: string
  }> {
    try {
      // Using OpenStreetMap Nominatim for reverse geocoding (free)
      const response = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}&zoom=10&addressdetails=1`,
        {
          headers: {
            "User-Agent": "Railway-Announcements-System/1.0",
          },
        },
      )

      if (!response.ok) {
        throw new Error(`Reverse geocoding failed: ${response.status}`)
      }

      const data = await response.json()

      return {
        city: data.address?.city || data.address?.town || data.address?.village,
        state: data.address?.state,
        country: data.address?.country,
        address: data.display_name,
      }
    } catch (error) {
      console.error("Reverse geocoding failed:", error)
      return {}
    }
  }

  getLastKnownLocation(): LocationResult | null {
    return this.lastKnownLocation
  }

  clearCache(): void {
    this.locationCache.clear()
    this.lastKnownLocation = null
  }
}

// Export singleton instance
export const locationService = LocationService.getInstance()
