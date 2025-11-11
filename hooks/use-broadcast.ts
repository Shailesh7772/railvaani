"use client"

import { useState, useEffect, useCallback, useRef } from "react"
import type { BroadcastMessage } from "@/lib/broadcast"

interface UseBroadcastOptions {
  stationCode: string
  userId: string
  autoReconnect?: boolean
  reconnectInterval?: number
}

export function useBroadcast({
  stationCode,
  userId,
  autoReconnect = true,
  reconnectInterval = 3000, // Faster reconnection for better real-time updates
}: UseBroadcastOptions) {
  const [isConnected, setIsConnected] = useState(false)
  const [isConnecting, setIsConnecting] = useState(false)
  const [messages, setMessages] = useState<BroadcastMessage[]>([])
  const [error, setError] = useState<string | null>(null)
  const [lastHeartbeat, setLastHeartbeat] = useState<Date | null>(null)

  const eventSourceRef = useRef<EventSource | null>(null)
  const reconnectTimeoutRef = useRef<NodeJS.Timeout | null>(null)
  const reconnectAttemptsRef = useRef(0)
  const maxReconnectAttempts = 5 // Increased for better reliability
  const isManuallyDisconnectedRef = useRef(false)

  const connect = useCallback(() => {
    if (isManuallyDisconnectedRef.current) {
      console.log("[Broadcast] Skipping connection - manually disconnected")
      return
    }

    if (
      eventSourceRef.current?.readyState === EventSource.CONNECTING ||
      eventSourceRef.current?.readyState === EventSource.OPEN
    ) {
      console.log("[Broadcast] Already connected or connecting")
      return
    }

    if (eventSourceRef.current) {
      eventSourceRef.current.close()
    }

    setIsConnecting(true)
    setError(null)

    try {
      const url = `/api/broadcast?station_code=${encodeURIComponent(stationCode)}&user_id=${encodeURIComponent(userId)}`
      console.log(`[Broadcast] Connecting to SSE: ${url}`)
      const eventSource = new EventSource(url)

      eventSource.onopen = () => {
        console.log("[Broadcast] SSE connection opened successfully")
        setIsConnected(true)
        setIsConnecting(false)
        setError(null)
        reconnectAttemptsRef.current = 0
      }

      eventSource.onmessage = (event) => {
        try {
          const message: BroadcastMessage = JSON.parse(event.data)
          console.log("[Broadcast] Received message:", message.type)

          if (message.type === "system") {
            if (message.data.message === "heartbeat") {
              setLastHeartbeat(new Date())
            }
          } else {
            setMessages((prev) => [...prev.slice(-49), message]) // Keep last 50 messages
          }
        } catch (err) {
          console.error("[Broadcast] Error parsing message:", err)
        }
      }

      eventSource.onerror = (event) => {
        console.error("[Broadcast] SSE error occurred")
        setIsConnected(false)
        setIsConnecting(false)

        if (eventSource.readyState === EventSource.CLOSED && !isManuallyDisconnectedRef.current) {
          if (autoReconnect && reconnectAttemptsRef.current < maxReconnectAttempts) {
            reconnectAttemptsRef.current++
            const delay = Math.min(reconnectInterval * Math.pow(2, reconnectAttemptsRef.current - 1), 30000) // Exponential backoff

            console.log(
              `[Broadcast] Scheduling reconnect in ${delay}ms (attempt ${reconnectAttemptsRef.current}/${maxReconnectAttempts})`,
            )

            setError(`Connection lost. Reconnecting... (${reconnectAttemptsRef.current}/${maxReconnectAttempts})`)

            reconnectTimeoutRef.current = setTimeout(() => {
              connect()
            }, delay)
          } else {
            setError(`Connection failed. Please refresh the page.`)
            console.log("[Broadcast] Max reconnection attempts reached")
          }
        }
      }

      eventSourceRef.current = eventSource
    } catch (err) {
      console.error("[Broadcast] Connection error:", err)
      setIsConnecting(false)
      setError("Failed to connect to broadcast service")
    }
  }, [stationCode, userId, autoReconnect, reconnectInterval])

  const disconnect = useCallback(() => {
    console.log("[Broadcast] Manually disconnecting SSE")
    isManuallyDisconnectedRef.current = true // Mark as manually disconnected

    if (eventSourceRef.current) {
      eventSourceRef.current.close()
      eventSourceRef.current = null
    }

    if (reconnectTimeoutRef.current) {
      clearTimeout(reconnectTimeoutRef.current)
      reconnectTimeoutRef.current = null
    }

    setIsConnected(false)
    setIsConnecting(false)
    setError(null)
    reconnectAttemptsRef.current = 0
  }, [])

  const reconnect = useCallback(() => {
    console.log("[Broadcast] Manual reconnect requested")
    isManuallyDisconnectedRef.current = false // Allow reconnection
    reconnectAttemptsRef.current = 0
    disconnect()
    setTimeout(() => connect(), 1000)
  }, [connect, disconnect])

  const sendBroadcast = useCallback(
    async (type: string, data: any) => {
      try {
        console.log("[Broadcast] Sending broadcast:", type)
        const response = await fetch("/api/broadcast/send", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            type,
            station_code: stationCode,
            data,
            user_id: userId,
          }),
        })

        const result = await response.json()

        if (!response.ok) {
          throw new Error(result.error || "Broadcast failed")
        }

        console.log("[Broadcast] Broadcast sent successfully")
        return result
      } catch (err) {
        console.error("[Broadcast] Send error:", err)
        throw err
      }
    },
    [stationCode, userId],
  )

  const clearMessages = useCallback(() => {
    setMessages([])
  }, [])

  // Auto-connect on mount
  useEffect(() => {
    if (stationCode && userId) {
      isManuallyDisconnectedRef.current = false
      connect()
    }

    return () => {
      disconnect()
    }
  }, [stationCode, userId, connect, disconnect])

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      disconnect()
    }
  }, [disconnect])

  return {
    // Connection state
    isConnected,
    isConnecting,
    error,
    lastHeartbeat,

    // Messages
    messages,

    // Actions
    connect,
    disconnect,
    reconnect, // Added manual reconnect function
    sendBroadcast,
    clearMessages,

    // Stats
    reconnectAttempts: reconnectAttemptsRef.current,
  }
}
