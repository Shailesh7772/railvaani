import type { NextRequest } from "next/server"

// Simple in-memory client management for SSE
const clients = new Map<
  string,
  {
    controller: ReadableStreamDefaultController<Uint8Array>
    encoder: TextEncoder
    stationCode: string
    userId: string
    lastHeartbeat: Date
  }
>()

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const stationCode = searchParams.get("station_code") || "DEFAULT"
  const userId = searchParams.get("user_id") || `user_${Date.now()}`

  console.log(`[SSE] New connection for station ${stationCode}, user ${userId}`)

  // Create SSE response
  const stream = new ReadableStream({
    start(controller) {
      const clientId = `${userId}_${Date.now()}`
      const encoder = new TextEncoder()

      try {
        clients.set(clientId, {
          controller,
          encoder,
          stationCode,
          userId,
          lastHeartbeat: new Date(),
        })

        // Send initial connection message
        const initialMessage = {
          id: "connection",
          type: "system" as const,
          station_code: stationCode,
          data: { message: "Connected to broadcast stream", client_id: clientId },
          timestamp: new Date(),
        }

        controller.enqueue(encoder.encode(`data: ${JSON.stringify(initialMessage)}\n\n`))
        console.log(`[SSE] Client ${clientId} connected successfully`)
      } catch (error) {
        console.error(`[SSE] Error during connection setup:`, error)
        return
      }

      const heartbeat = setInterval(() => {
        const client = clients.get(clientId)
        if (!client) {
          clearInterval(heartbeat)
          return
        }

        try {
          const heartbeatMessage = {
            id: "heartbeat",
            type: "system" as const,
            station_code: stationCode,
            data: { message: "heartbeat" },
            timestamp: new Date(),
          }

          client.controller.enqueue(client.encoder.encode(`data: ${JSON.stringify(heartbeatMessage)}\n\n`))
          client.lastHeartbeat = new Date()
        } catch (error) {
          console.error(`[SSE] Heartbeat error for client ${clientId}:`, error)
          clearInterval(heartbeat)
          clients.delete(clientId)
        }
      }, 10000) // Reduced to 10 seconds for faster updates

      const cleanup = () => {
        console.log(`[SSE] Cleaning up client ${clientId}`)
        clearInterval(heartbeat)
        clients.delete(clientId)
      }

      // Handle client disconnect
      request.signal.addEventListener("abort", cleanup)
    },
  })

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache",
      Connection: "keep-alive",
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Headers": "Cache-Control",
    },
  })
}

export function broadcastToClients(message: any, targetStationCode?: string) {
  console.log(`[SSE] Broadcasting message to ${clients.size} clients`, { message: message.type, targetStationCode })

  let successCount = 0
  let errorCount = 0

  for (const [clientId, client] of clients.entries()) {
    // Filter by station if specified
    if (targetStationCode && client.stationCode !== targetStationCode) {
      continue
    }

    try {
      const messageData = {
        id: `msg_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        type: message.type || "announcement",
        station_code: client.stationCode,
        data: message,
        timestamp: new Date(),
      }

      client.controller.enqueue(client.encoder.encode(`data: ${JSON.stringify(messageData)}\n\n`))
      successCount++
    } catch (error) {
      console.error(`[SSE] Error sending message to client ${clientId}:`, error)
      clients.delete(clientId)
      errorCount++
    }
  }

  console.log(`[SSE] Broadcast complete: ${successCount} success, ${errorCount} errors`)
}

// New function for broadcasting train status updates
export function broadcastTrainStatusUpdate(trainStatus: any, stationCode: string) {
  const message = {
    type: "train_status_update",
    data: {
      train_status: trainStatus,
      station_code: stationCode,
      timestamp: new Date()
    }
  }
  
  broadcastToClients(message, stationCode)
}

// New function for broadcasting announcement updates
export function broadcastAnnouncementUpdate(announcement: any, stationCode: string) {
  const message = {
    type: "announcement",
    data: {
      announcement_id: announcement.id || `ann_${Date.now()}`,
      train_number: announcement.train_number,
      message: announcement.message,
      translated_messages: announcement.translated_messages || {},
      audio_files: announcement.audio_files || {},
      announcement_type: announcement.type || "general",
      timestamp: new Date()
    }
  }
  
  broadcastToClients(message, stationCode)
}
