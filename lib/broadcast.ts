export interface BroadcastMessage {
  id: string
  type: "announcement" | "train_status" | "emergency" | "system"
  station_code: string
  data: any
  timestamp: Date
}

export interface AnnouncementBroadcast extends BroadcastMessage {
  type: "announcement"
  data: {
    announcement_id: string
    train_number?: string
    message: string
    translated_messages: Record<string, string>
    audio_files: Record<string, string>
    announcement_type: string
    priority: "low" | "medium" | "high" | "emergency"
  }
}

export interface TrainStatusBroadcast extends BroadcastMessage {
  type: "train_status"
  data: {
    train_number: string
    train_name: string
    status: string
    platform?: string
    delay_minutes?: number
    scheduled_arrival?: string
    actual_arrival?: string
    scheduled_departure?: string
    actual_departure?: string
  }
}

export interface EmergencyBroadcast extends BroadcastMessage {
  type: "emergency"
  data: {
    alert_id: string
    message: string
    translated_messages: Record<string, string>
    severity: "warning" | "critical" | "evacuation"
    expires_at?: Date
  }
}

// In-memory store for connected clients (in production, use Redis or similar)
export class BroadcastManager {
  private clients: Map<string, { response: Response; station_code: string; user_id: string }> = new Map()
  private messageHistory: Map<string, BroadcastMessage[]> = new Map()

  addClient(clientId: string, response: Response, stationCode: string, userId: string) {
    this.clients.set(clientId, { response, station_code: stationCode, user_id: userId })

    // Send recent messages to new client
    const recentMessages = this.getRecentMessages(stationCode)
    for (const message of recentMessages) {
      this.sendToClient(clientId, message)
    }
  }

  removeClient(clientId: string) {
    this.clients.delete(clientId)
  }

  broadcast(message: BroadcastMessage) {
    // Store message in history
    if (!this.messageHistory.has(message.station_code)) {
      this.messageHistory.set(message.station_code, [])
    }

    const stationHistory = this.messageHistory.get(message.station_code)!
    stationHistory.push(message)

    // Keep only last 50 messages per station
    if (stationHistory.length > 50) {
      stationHistory.splice(0, stationHistory.length - 50)
    }

    // Send to all clients for this station
    for (const [clientId, client] of this.clients.entries()) {
      if (client.station_code === message.station_code) {
        this.sendToClient(clientId, message)
      }
    }
  }

  private sendToClient(clientId: string, message: BroadcastMessage) {
    const client = this.clients.get(clientId)
    if (!client) return

    try {
      const encoder = new TextEncoder()
      const data = `data: ${JSON.stringify(message)}\n\n`

      // Note: In a real implementation, you'd use the Response object properly
      // This is a simplified version for demonstration
      console.log(`[Broadcast] Sending to ${clientId}:`, message)
    } catch (error) {
      console.error(`Error sending message to client ${clientId}:`, error)
      this.removeClient(clientId)
    }
  }

  private getRecentMessages(stationCode: string, limit = 10): BroadcastMessage[] {
    const history = this.messageHistory.get(stationCode) || []
    return history.slice(-limit)
  }

  getConnectedClients(stationCode?: string): number {
    if (stationCode) {
      return Array.from(this.clients.values()).filter((client) => client.station_code === stationCode).length
    }
    return this.clients.size
  }
}

// Singleton instance
export const broadcastManager = new BroadcastManager()
