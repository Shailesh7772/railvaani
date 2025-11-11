"use client"

import { useState, useCallback } from "react"
import type { IRCTCTrainStatus, IRCTCStationTrains } from "@/lib/train-api"

export function useTrainData() {
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const getTrainStatus = useCallback(async (trainNumber: string): Promise<IRCTCTrainStatus | null> => {
    setIsLoading(true)
    setError(null)

    try {
      const response = await fetch(`/api/trains/status/${trainNumber}`)
      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || "Failed to fetch train status")
      }

      return data.data
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : "Failed to fetch train status"
      setError(errorMessage)
      return null
    } finally {
      setIsLoading(false)
    }
  }, [])

  const getStationTrains = useCallback(async (stationCode: string): Promise<IRCTCStationTrains | null> => {
    setIsLoading(true)
    setError(null)

    try {
      const response = await fetch(`/api/trains/station/${stationCode}`)
      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || "Failed to fetch station trains")
      }

      return data.data
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : "Failed to fetch station trains"
      setError(errorMessage)
      return null
    } finally {
      setIsLoading(false)
    }
  }, [])

  const clearError = useCallback(() => {
    setError(null)
  }, [])

  return {
    isLoading,
    error,
    getTrainStatus,
    getStationTrains,
    clearError,
  }
}

export function useLocationDetection() {
  const [isDetecting, setIsDetecting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [lastLocation, setLastLocation] = useState<any | null>(null)

  const detectLocation = useCallback(
    async (
      options: {
        enableHighAccuracy?: boolean
        fallbackToIP?: boolean
      } = {},
    ) => {
      setIsDetecting(true)
      setError(null)

      try {
        const response = await fetch("/api/location/detect", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(options),
        })

        const data = await response.json()

        if (!response.ok) {
          throw new Error(data.error || "Location detection failed")
        }

        setLastLocation(data)
        return data
      } catch (err) {
        const errorMessage = err instanceof Error ? err.message : "Location detection failed"
        setError(errorMessage)
        throw err
      } finally {
        setIsDetecting(false)
      }
    },
    [],
  )

  const detectLocationFromCoords = useCallback(async (latitude: number, longitude: number) => {
    setIsDetecting(true)
    setError(null)

    try {
      const response = await fetch("/api/location/detect", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ latitude, longitude }),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || "Location detection failed")
      }

      setLastLocation(data)
      return data
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : "Location detection failed"
      setError(errorMessage)
      throw err
    } finally {
      setIsDetecting(false)
    }
  }, [])

  const clearError = useCallback(() => {
    setError(null)
  }, [])

  return {
    isDetecting,
    error,
    location: lastLocation,
    detectLocation,
    detectLocationFromCoords,
    clearError,
  }
}
