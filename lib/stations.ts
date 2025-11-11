import type { Station } from "./types"

// Sample Indian railway stations with coordinates
export const stations: Station[] = [
  { station_code: "MAS", name: "Chennai Central", latitude: 13.0827, longitude: 80.2707, state: "Tamil Nadu" },
  { station_code: "SBC", name: "Bangalore City", latitude: 12.9716, longitude: 77.5946, state: "Karnataka" },
  { station_code: "NDLS", name: "New Delhi", latitude: 28.6139, longitude: 77.209, state: "Delhi" },
  { station_code: "CSMT", name: "Mumbai CST", latitude: 18.94, longitude: 72.8352, state: "Maharashtra" },
  { station_code: "HWH", name: "Howrah Junction", latitude: 22.5726, longitude: 88.3639, state: "West Bengal" },
  { station_code: "JP", name: "Jaipur Junction", latitude: 26.9124, longitude: 75.7873, state: "Rajasthan" },
  { station_code: "PUNE", name: "Pune Junction", latitude: 18.5204, longitude: 73.8567, state: "Maharashtra" },
  { station_code: "HYB", name: "Hyderabad Deccan", latitude: 17.385, longitude: 78.4867, state: "Telangana" },
]

// Calculate distance between two coordinates using Haversine formula
function calculateDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371 // Earth's radius in kilometers
  const dLat = ((lat2 - lat1) * Math.PI) / 180
  const dLon = ((lon2 - lon1) * Math.PI) / 180
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) * Math.sin(dLon / 2) * Math.sin(dLon / 2)
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
  return R * c
}

export function findNearestStation(latitude: number, longitude: number): Station {
  let nearestStation = stations[0]
  let minDistance = calculateDistance(latitude, longitude, stations[0].latitude, stations[0].longitude)

  for (let i = 1; i < stations.length; i++) {
    const distance = calculateDistance(latitude, longitude, stations[i].latitude, stations[i].longitude)
    if (distance < minDistance) {
      minDistance = distance
      nearestStation = stations[i]
    }
  }

  return nearestStation
}

export function getStationByCode(stationCode: string): Station | undefined {
  return stations.find((station) => station.station_code === stationCode)
}

// Mock function to get user's location
export async function getCurrentLocation(): Promise<{ latitude: number; longitude: number } | null> {
  return new Promise((resolve) => {
    if (!navigator.geolocation) {
      resolve(null)
      return
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        resolve({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
        })
      },
      () => {
        // Fallback to IP-based location (mock)
        resolve({ latitude: 13.0827, longitude: 80.2707 }) // Default to Chennai
      },
      { timeout: 10000 },
    )
  })
}
