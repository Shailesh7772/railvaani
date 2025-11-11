"use client"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Wifi, WifiOff, RefreshCw, Users } from "lucide-react"

interface BroadcastStatusProps {
  isConnected: boolean
  isConnecting: boolean
  error: string | null
  lastHeartbeat: Date | null
  reconnectAttempts: number
  onReconnect: () => void
  connectedClients?: number
}

export default function BroadcastStatus({
  isConnected,
  isConnecting,
  error,
  lastHeartbeat,
  reconnectAttempts,
  onReconnect,
  connectedClients,
}: BroadcastStatusProps) {
  const getStatusColor = () => {
    if (isConnected) return "bg-green-100 text-green-800"
    if (isConnecting) return "bg-yellow-100 text-yellow-800"
    return "bg-red-100 text-red-800"
  }

  const getStatusText = () => {
    if (isConnected) return "Connected"
    if (isConnecting) return "Connecting..."
    return error || "Disconnected"
  }

  const getStatusIcon = () => {
    if (isConnected) return <Wifi className="h-3 w-3" />
    if (isConnecting) return <RefreshCw className="h-3 w-3 animate-spin" />
    return <WifiOff className="h-3 w-3" />
  }

  return (
    <div className="flex items-center gap-2 text-sm">
      <Badge className={getStatusColor()}>
        {getStatusIcon()}
        <span className="ml-1">{getStatusText()}</span>
      </Badge>

      {connectedClients !== undefined && (
        <Badge variant="outline" className="text-xs">
          <Users className="h-3 w-3 mr-1" />
          {connectedClients} online
        </Badge>
      )}

      {!isConnected && !isConnecting && (
        <Button variant="ghost" size="sm" onClick={onReconnect}>
          <RefreshCw className="h-3 w-3 mr-1" />
          Reconnect
        </Button>
      )}

      {lastHeartbeat && (
        <span className="text-xs text-muted-foreground">Last: {lastHeartbeat.toLocaleTimeString()}</span>
      )}

      {reconnectAttempts > 0 && <span className="text-xs text-muted-foreground">Attempts: {reconnectAttempts}</span>}
    </div>
  )
}
