"use client"

import type React from "react"

import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { MessageCircle, Send, Bot, User, Loader2 } from "lucide-react"
import { useTrainData } from "@/hooks/use-train-data"

interface ChatMessage {
  id: string
  type: "user" | "bot"
  message: string
  timestamp: Date
  data?: any
}

interface TrainChatbotProps {
  stationCode: string
  language: string
}

export function TrainChatbot({ stationCode, language }: TrainChatbotProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [inputMessage, setInputMessage] = useState("")
  const [isProcessing, setIsProcessing] = useState(false)
  const { getTrainStatus, getStationTrains, isLoading } = useTrainData()

  const addMessage = (type: "user" | "bot", message: string, data?: any) => {
    const newMessage: ChatMessage = {
      id: Date.now().toString(),
      type,
      message,
      timestamp: new Date(),
      data,
    }
    setMessages((prev) => [...prev, newMessage])
  }

  const processMessage = async (msg: string) => {
    setIsProcessing(true)
    try {
      const lower = msg.toLowerCase()

      // 1) Train number path
      const numMatch = msg.match(/\b(\d{4,6})\b/)
      if (numMatch) {
        const trainNumber = numMatch[1]
        const ts = await getTrainStatus(trainNumber)
        if (ts) {
          let response = `TRAIN ${ts.train_number} ${ts.train_name}:\n`
          response += `STATUS: ${(ts.status || '').toString().replace(/_/g, ' ').toUpperCase()}\n`
          if (ts.delay > 0) response += `Delay: ${ts.delay} minutes\n`
          if (ts.platform) response += `Platform: ${ts.platform}\n`
          if (ts.scheduled_arrival) response += `Scheduled Arrival: ${ts.scheduled_arrival}\n`
          if (ts.actual_arrival) response += `Actual Arrival: ${ts.actual_arrival}\n`
          if (ts.scheduled_departure) response += `Scheduled Departure: ${ts.scheduled_departure}\n`
          addMessage("bot", response, ts)
          return
        }
      }

      // 2) Station trains with name lookup
      if (lower.includes("station") || lower.includes("trains")) {
        const list = await getStationTrains(stationCode)
        if (list && list.trains.length > 0) {
          let response = `Trains at ${list.station_name}:\n\n`
          list.trains.slice(0, 5).forEach((train: any) => {
            response += `${train.train_number} ${train.train_name}\n`
            response += `Status: ${train.status}`
            if (train.delay > 0) response += ` (${train.delay} min delay)`
            if (train.platform) response += ` - Platform ${train.platform}`
            response += "\n\n"
          })
          addMessage("bot", response, list)
          return
        }
      }

      // 3) Try resolving by name from station list even if not asked for station
      const list = await getStationTrains(stationCode)
      const q = lower.trim()
      const candidate = list?.trains.find((t: any) => t.train_name.toLowerCase().includes(q))
      if (candidate) {
        const ts = await getTrainStatus(candidate.train_number)
        if (ts) {
          let response = `Train ${ts.train_number} ${ts.train_name}:\n`
          response += `Status: ${ts.status}\n`
          if (ts.delay > 0) response += `Delay: ${ts.delay} minutes\n`
          if (ts.platform) response += `Platform: ${ts.platform}\n`
          if (ts.scheduled_arrival) response += `Scheduled Arrival: ${ts.scheduled_arrival}\n`
          if (ts.actual_arrival) response += `Actual Arrival: ${ts.actual_arrival}\n`
          if (ts.scheduled_departure) response += `Scheduled Departure: ${ts.scheduled_departure}\n`
          addMessage("bot", response, ts)
          return
        }
      }

      // 4) Help
      if (lower.includes("help")) {
        const helpMessage = `I can help you with:
\n• Train status - Just mention a train number (e.g., "12627")
• Station trains - Ask about "trains at this station"
• Platform information - Included in train status
• Delay information - Real-time updates
\nTry: "What's the status of train 12627?" or "Trains at this station"`
        addMessage("bot", helpMessage)
        return
      }

      // 5) Fallback
      // Default: if nothing matched, try to resolve again by station list; otherwise short prompt
      const hint = "Please provide a train number (e.g., 12627) or a train name."
      addMessage("bot", hint)
    } catch (err) {
      console.error("Chatbot processing error:", err)
      addMessage("bot", "Sorry, I'm having trouble right now. Please try again later.")
    } finally {
      setIsProcessing(false)
    }
  }

  const handleSendMessage = async () => {
    if (!inputMessage.trim() || isProcessing) return

    const userMessage = inputMessage.trim()
    setInputMessage("")

    addMessage("user", userMessage)
    await processMessage(userMessage)
  }

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault()
      handleSendMessage()
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <MessageCircle className="h-5 w-5" />
          Train Assistant
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-3 mb-4 max-h-80 overflow-y-auto">
          {messages.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <Bot className="h-8 w-8 mx-auto mb-2 opacity-50" />
              <p className="text-sm">Ask me about train schedules, platforms, or delays!</p>
              <p className="text-xs mt-1">Try: "Status of train 12627" or "Trains at this station"</p>
            </div>
          ) : (
            messages.map((message) => (
              <div
                key={message.id}
                className={`flex gap-2 ${message.type === "user" ? "justify-end" : "justify-start"}`}
              >
                <div
                  className={`max-w-[80%] p-3 rounded-lg text-sm ${
                    message.type === "user" ? "bg-primary text-primary-foreground" : "bg-muted"
                  }`}
                >
                  <div className="flex items-center gap-2 mb-1">
                    {message.type === "user" ? <User className="h-3 w-3" /> : <Bot className="h-3 w-3" />}
                    <span className="text-xs opacity-70">{message.timestamp.toLocaleTimeString()}</span>
                  </div>
                  <div className="whitespace-pre-line">{message.message}</div>

                  {message.data && message.type === "bot" && (
                    <div className="mt-2 pt-2 border-t border-border/20">
                      <Badge variant="outline" className="text-xs">
                        Live Data
                      </Badge>
                    </div>
                  )}
                </div>
              </div>
            ))
          )}

          {(isProcessing || isLoading) && (
            <div className="flex justify-start">
              <div className="bg-muted p-3 rounded-lg text-sm flex items-center gap-2">
                <Loader2 className="h-3 w-3 animate-spin" />
                <span>Fetching train information...</span>
              </div>
            </div>
          )}
        </div>

        <div className="flex gap-2">
          <Input
            placeholder="Ask about trains, schedules, or platforms..."
            value={inputMessage}
            onChange={(e) => setInputMessage(e.target.value)}
            onKeyPress={handleKeyPress}
            disabled={isProcessing}
          />
          <Button size="sm" onClick={handleSendMessage} disabled={!inputMessage.trim() || isProcessing}>
            {isProcessing ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}
