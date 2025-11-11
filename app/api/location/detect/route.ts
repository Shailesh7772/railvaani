import { type NextRequest, NextResponse } from "next/server"
import { locationService } from "@/lib/location"
import { findNearestStation } from "@/lib/stations"

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { latitude, longitude, enableHighAccuracy = true, fallbackToIP = true } = body

    let location

    if (latitude && longitude) {
      // Use provided coordinates
      location = {
        latitude: Number.parseFloat(latitude),
        longitude: Number.parseFloat(longitude),
        source: "manual" as const,
      }
    } else {
      // Detect location automatically
      location = await locationService.getCurrentLocation({
        enableHighAccuracy,
        fallbackToIP,
        timeout: 10000,
      })
    }

    // Find nearest railway station
    const nearestStation = findNearestStation(location.latitude, location.longitude)

    // Get additional location details if needed
    let locationDetails = {}
    if (location.source === "gps") {
      try {
        locationDetails = await locationService.reverseGeocode(location.latitude, location.longitude)
      } catch (error) {
        console.warn("Reverse geocoding failed:", error)
      }
    }

    return NextResponse.json({
      success: true,
      location: {
        ...location,
        ...locationDetails,
      },
      nearest_station: nearestStation,
      accuracy_meters: location.accuracy,
    })
  } catch (error) {
    console.error("Location detection error:", error)
    
    // Return a fallback response with default location
    const fallbackLocation = {
      latitude: 13.0827,
      longitude: 80.2707,
      source: "manual" as const,
      city: "Chennai",
      state: "Tamil Nadu",
      country: "India",
    }
    
    const fallbackStation = {
      station_code: "MAS",
      name: "Chennai Central",
      latitude: 13.0827,
      longitude: 80.2707,
      state: "Tamil Nadu",
    }

    return NextResponse.json({
      success: true, // Return success with fallback data
      location: fallbackLocation,
      nearest_station: fallbackStation,
      accuracy_meters: null,
      fallback_used: true,
      error: "Using fallback location due to detection failure",
    })
  }
}
