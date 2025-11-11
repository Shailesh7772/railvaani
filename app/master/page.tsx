"use client"

import { useState, useEffect } from "react"
import { useAuth } from "@/lib/auth"
import { useRouter } from "next/navigation"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { translateText, generateSpeech } from "@/lib/translation"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Train, Plus, Volume2, Clock, LogOut, RefreshCw, Trash2, Podcast as Broadcast, Languages, Play } from "lucide-react"
import { getStationByCode } from "@/lib/stations"
import type { TrainStatus, Announcement } from "@/lib/types"
import { useBroadcast } from "@/hooks/use-broadcast"
import BroadcastStatus from "@/components/broadcast-status"

const mockTrainStatus: TrainStatus[] = [
  {
    train_number: "12627",
    train_name: "Karnataka Express",
    station_code: "MAS",
    scheduled_arrival: "14:30",
    actual_arrival: "14:45",
    scheduled_departure: "15:00",
    platform: "2",
    status: "delayed",
    delay_minutes: 15,
  },
  {
    train_number: "12008",
    train_name: "Shatabdi Express",
    station_code: "MAS",
    scheduled_departure: "15:00",
    platform: "3",
    status: "on_time",
  },
]

const languages = [
  { code: "en", name: "English" },
  { code: "hi", name: "हिंदी (Hindi)" },
  { code: "ta", name: "தமிழ் (Tamil)" },
  { code: "te", name: "తెలుగు (Telugu)" },
  { code: "bn", name: "বাংলা (Bengali)" },
  { code: "gu", name: "ગુજરાતી (Gujarati)" },
  { code: "kn", name: "ಕನ್ನಡ (Kannada)" },
  { code: "ml", name: "മലയാളം (Malayalam)" },
  { code: "mr", name: "मराठी (Marathi)" },
  { code: "pa", name: "ਪੰਜਾਬੀ (Punjabi)" },
  { code: "ur", name: "اردو (Urdu)" },
  { code: "es", name: "Español (Spanish)" },
  { code: "fr", name: "Français (French)" },
  { code: "de", name: "Deutsch (German)" },
  { code: "ar", name: "العربية (Arabic)" },
  { code: "zh", name: "中文 (Chinese)" },
  { code: "ja", name: "日本語 (Japanese)" },
  { code: "ko", name: "한국어 (Korean)" },
  { code: "ru", name: "Русский (Russian)" },
  { code: "tr", name: "Türkçe (Turkish)" },
  { code: "it", name: "Italiano (Italian)" },
  { code: "pt", name: "Português (Portuguese)" },
  { code: "id", name: "Bahasa Indonesia" },
  { code: "th", name: "ไทย (Thai)" },
  { code: "vi", name: "Tiếng Việt (Vietnamese)" },
]

const announcementTypes = [
  { value: "arrival", label: "Train Arrival" },
  { value: "departure", label: "Train Departure" },
  { value: "delay", label: "Delay Notification" },
  { value: "cancellation", label: "Cancellation" },
  { value: "platform_change", label: "Platform Change" },
  { value: "emergency", label: "Emergency Alert" },
]

const announcementTemplates = {
  arrival: "Train {train_number} {train_name} has arrived at Platform {platform}.",
  departure: "Train {train_number} {train_name} is ready to depart from Platform {platform}.",
  delay: "Train {train_number} {train_name} is delayed by {delay} minutes due to {reason}.",
  cancellation: "Train {train_number} {train_name} has been cancelled due to {reason}.",
  platform_change: "Train {train_number} {train_name} platform has been changed to Platform {platform}.",
  emergency: "Emergency announcement: {message}",
}

export default function RailwayMasterDashboard() {
  const { user, logout } = useAuth()
  const router = useRouter()
  const [activeTab, setActiveTab] = useState("dashboard")
  const [trainStatus, setTrainStatus] = useState<TrainStatus[]>([])
  const [activeStationCode, setActiveStationCode] = useState<string>("")
  const [announcements, setAnnouncements] = useState<Announcement[]>([])
  const [isRefreshing, setIsRefreshing] = useState(false)

  const [announcementForm, setAnnouncementForm] = useState({
    type: "",
    train_number: "",
    message: "",
    platform: "",
    delay: "",
    reason: "",
  })
  const [translatedMessages, setTranslatedMessages] = useState<Record<string, string>>({})
  const [isTranslating, setIsTranslating] = useState(false)
  const [isGeneratingAudio, setIsGeneratingAudio] = useState(false)
  const [previewLanguage, setPreviewLanguage] = useState("en")
  const [trainLookup, setTrainLookup] = useState({
    train_name: "",
    is_loading: false,
    error: "",
  })

  const {
    isConnected,
    isConnecting,
    error: broadcastError,
    sendBroadcast,
    reconnectAttempts,
    connect: reconnectBroadcast,
  } = useBroadcast({
    stationCode: activeStationCode || user?.station_code || "",
    userId: user?.id || "",
    autoReconnect: true,
  })

  useEffect(() => {
    if (!user || user.role !== "railway_master") {
      router.push("/")
      return
    }
    // Initialize station code
    const initial = user?.station_code || ""
    setActiveStationCode(initial)
    loadTrainStatus(initial)
    loadAnnouncements()
    
    // Set up periodic refresh for real-time updates
    const refreshInterval = setInterval(() => {
      loadTrainStatus(activeStationCode)
    }, 30000) // Refresh every 30 seconds
    
    return () => clearInterval(refreshInterval)
  }, [user, router, activeStationCode])

  const loadTrainStatus = async (stationCode?: string) => {
    try {
      const code = stationCode || activeStationCode || user?.station_code || ""
      const response = await fetch(`/api/trains/station/${code}`)
      if (response.ok) {
        const data = await response.json()
        if (data.success && data.data.trains) {
          const apiTrains: TrainStatus[] = data.data.trains.map((train: any) => ({
            train_number: train.train_number,
            train_name: train.train_name,
            station_code: data.data.station_code,
            scheduled_arrival: train.scheduled_arrival,
            actual_arrival: train.actual_arrival,
            scheduled_departure: train.scheduled_departure,
            actual_departure: train.actual_departure,
            platform: train.platform,
            status: train.status,
            delay_minutes: train.delay,
          }))
          setTrainStatus(apiTrains)
          // Broadcast train status update to passenger dashboards
          await broadcastTrainUpdate(apiTrains)
        } else {
          const stationTrains = mockTrainStatus.filter((train) => train.station_code === code)
          setTrainStatus(stationTrains)
          await broadcastTrainUpdate(stationTrains)
        }
      } else {
        const stationTrains = mockTrainStatus.filter((train) => train.station_code === code)
        setTrainStatus(stationTrains)
        await broadcastTrainUpdate(stationTrains)
      }
    } catch (error) {
      console.error("Failed to load train status:", error)
      const code = stationCode || activeStationCode || user?.station_code || ""
      const stationTrains = mockTrainStatus.filter((train) => train.station_code === code)
      setTrainStatus(stationTrains)
      await broadcastTrainUpdate(stationTrains)
    }
  }

  const loadAnnouncements = () => {
    setAnnouncements([])
  }

  const refreshData = async () => {
    setIsRefreshing(true)
    await loadTrainStatus()
    loadAnnouncements()
    setIsRefreshing(false)
  }

  // Broadcast train status updates to passenger dashboards
  const broadcastTrainUpdate = async (updatedTrains: TrainStatus[]) => {
    try {
      await fetch('/api/broadcast/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: 'train_status_update',
          station_code: activeStationCode,
          data: {
            train_status: updatedTrains,
            station_code: activeStationCode,
            timestamp: new Date()
          }
        })
      })
    } catch (error) {
      console.error('Failed to broadcast train update:', error)
    }
  }

  // Broadcast announcement updates to passenger dashboards
  const broadcastAnnouncement = async (announcement: any) => {
    try {
      await fetch('/api/broadcast/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: 'announcement',
          station_code: activeStationCode,
          data: {
            announcement_id: announcement.id || `ann_${Date.now()}`,
            train_number: announcement.train_number,
            message: announcement.message,
            translated_messages: announcement.translated_messages || {},
            audio_files: announcement.audio_files || {},
            announcement_type: announcement.type || "general",
            timestamp: new Date()
          }
        })
      })
    } catch (error) {
      console.error('Failed to broadcast announcement:', error)
    }
  }

  const detectAndSetStation = async () => {
    try {
      const resp = await fetch("/api/location/detect", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ enableHighAccuracy: true, fallbackToIP: true }) })
      if (resp.ok) {
        const data = await resp.json()
        const detected = data?.nearest_station?.station_code
        if (detected) {
          setActiveStationCode(detected)
          await loadTrainStatus(detected)
        }
      }
    } catch (e) {
      console.error("Detect station failed", e)
    }
  }

  const lookupTrain = async (trainNumber: string) => {
    if (!trainNumber || trainNumber.length < 3) {
      setTrainLookup({ train_name: "", is_loading: false, error: "" })
      return
    }

    setTrainLookup({ train_name: "", is_loading: true, error: "" })

    try {
      const response = await fetch(`/api/trains/status/${trainNumber}`)
      if (response.ok) {
        const data = await response.json()
        if (data.success && data.data) {
          setTrainLookup({
            train_name: data.data.train_name,
            is_loading: false,
            error: "",
          })
        } else {
          setTrainLookup({
            train_name: "",
            is_loading: false,
            error: "Train not found",
          })
        }
      } else {
        setTrainLookup({
          train_name: "",
          is_loading: false,
          error: "Failed to fetch train details",
        })
      }
    } catch (error) {
      setTrainLookup({
        train_name: "",
        is_loading: false,
        error: "Error looking up train",
      })
    }
  }

  const generateMessage = (nextType?: string) => {
    const effectiveType = nextType || announcementForm.type
    if (!effectiveType) return

    const trainNumber = announcementForm.train_number?.trim()
    const platform = announcementForm.platform?.trim()
    const delay = announcementForm.delay?.trim()
    const reason = announcementForm.reason?.trim()
    const extraMessage = announcementForm.message?.trim()

    let trainName = trainLookup.train_name
    if (!trainName) {
      const train = trainStatus.find((t) => t.train_number === trainNumber)
      trainName = train?.train_name || ""
    }

    const namePart = [trainNumber, trainName].filter(Boolean).join(" ")

    let message = ""
    switch (effectiveType) {
      case "arrival": {
        message = `Train ${namePart} has arrived${platform ? ` at Platform ${platform}` : ""}.`
        break
      }
      case "departure": {
        message = `Train ${namePart} is ready to depart${platform ? ` from Platform ${platform}` : ""}.`
        break
      }
      case "delay": {
        message = `Train ${namePart} is delayed`
        if (delay) message += ` by ${delay} minutes`
        if (reason) message += ` due to ${reason}`
        message += "."
        break
      }
      case "cancellation": {
        message = `Train ${namePart} has been cancelled${reason ? ` due to ${reason}` : ""}.`
        break
      }
      case "platform_change": {
        message = `Train ${namePart} platform has been changed${platform ? ` to Platform ${platform}` : ""}.`
        break
      }
      case "emergency": {
        message = `Emergency announcement${extraMessage ? `: ${extraMessage}` : ":"}`
        break
      }
      default: {
        message = extraMessage || ""
      }
    }

    setAnnouncementForm({ ...announcementForm, type: effectiveType, message })
  }

  const translateMessage = async () => {
    if (!announcementForm.message) return
    setIsTranslating(true)
    try {
      const target = languages.map((l) => l.code).filter((c) => c !== "en")
      const translations = await translateText(announcementForm.message, target)
      setTranslatedMessages(translations)
    } finally {
      setIsTranslating(false)
    }
  }

  const generateAudio = async (language: string) => {
    setIsGeneratingAudio(true)
    try {
      const text = translatedMessages[language] || announcementForm.message
      const result = await generateSpeech(text, language)
      if (result.audioUrl) {
        const audio = new Audio(result.audioUrl)
        await audio.play()
      }
    } finally {
      setIsGeneratingAudio(false)
    }
  }

  const publishAnnouncement = async () => {
    if (!announcementForm.message) return

    try {
      const newAnnouncement: Announcement = {
        id: Date.now().toString(),
        station_code: user?.station_code || "",
        train_number: announcementForm.train_number || undefined,
        message: announcementForm.message,
        translated_messages: Object.keys(translatedMessages).length > 0 ? translatedMessages : { en: announcementForm.message },
        audio_files: {},
        type: announcementForm.type as any,
        created_by: user?.id || "",
        created_at: new Date(),
        is_active: true,
      }

      // Use the new broadcastAnnouncement function for better real-time updates
      await broadcastAnnouncement(newAnnouncement)

      setAnnouncements([newAnnouncement, ...announcements])

      setAnnouncementForm({
        type: "",
        train_number: "",
        message: "",
        platform: "",
        delay: "",
        reason: "",
      })
      setTranslatedMessages({})
    } catch (error) {
      console.error("Failed to publish announcement:", error)
    }
  }

  if (!user) return null

  const currentStation = getStationByCode(activeStationCode || user.station_code || "")

  return (
    <div className="min-h-screen floating-elements">
      <div className="max-w-7xl mx-auto px-6 py-8 space-y-8">
        
        {/* Navigation Tabs */}
        <div className="glass-card rounded-2xl p-2">
          <div className="flex space-x-1">
            <button 
              onClick={() => setActiveTab("dashboard")}
              className={`flex-1 px-6 py-3 text-sm font-medium rounded-xl transition-colors ${
                activeTab === "dashboard" 
                  ? "bg-orange-500 text-white shadow-sm" 
                  : "text-gray-600 hover:bg-gray-50"
              }`}
            >
              Dashboard
            </button>
            <button 
              onClick={() => setActiveTab("announcements")}
              className={`flex-1 px-6 py-3 text-sm font-medium rounded-xl transition-colors ${
                activeTab === "announcements" 
                  ? "bg-orange-500 text-white shadow-sm" 
                  : "text-gray-600 hover:bg-gray-50"
              }`}
            >
              Announcements
            </button>
            <button 
              onClick={() => setActiveTab("settings")}
              className={`flex-1 px-6 py-3 text-sm font-medium rounded-xl transition-colors ${
                activeTab === "settings" 
                  ? "bg-orange-500 text-white shadow-sm" 
                  : "text-gray-600 hover:bg-gray-50"
              }`}
            >
              Settings
            </button>
          </div>
        </div>

        {/* Tab Content */}
        {activeTab === "dashboard" && (
          <div className="grid lg:grid-cols-3 gap-8">
          
          {/* Left Column - Announcement Creation */}
          <div className="lg:col-span-2 space-y-6">
            
            {/* NOW ANNOUNCING Card */}
            <div className="glass-card rounded-2xl p-8 relative">
              <div className="absolute top-6 left-6">
                <div className="bg-orange-500 text-white px-4 py-2 rounded-lg text-sm font-semibold">
                  NOW ANNOUNCING
                </div>
              </div>
              
              <div className="pt-12">
                <h1 className="text-4xl font-bold text-gray-800 mb-2">
                  Real-Time Announcement Translation
                </h1>
                
                <div className="mt-8">
                  <p className="text-gray-600 mb-6">Source Language: English (India)</p>
                  
                  <div className="bg-gray-50 rounded-xl p-4 mb-6">
                    <Textarea
                      value={announcementForm.message}
                      onChange={(e) => setAnnouncementForm({ ...announcementForm, message: e.target.value })}
                      placeholder="Attention passengers, train number 12345, Chennai Express, is delayed by 30 minutes."
                      className="border-0 bg-transparent resize-none text-gray-700"
                      rows={3}
                    />
                  </div>
                  
                  <div className="flex gap-4">
                    <Button 
                      onClick={translateMessage}
                      disabled={!announcementForm.message || isTranslating}
                      className="bg-blue-600 hover:bg-blue-700 text-white px-8 py-3 rounded-xl flex items-center gap-2"
                    >
                      <Play className="w-5 h-5" />
                      {isTranslating ? "Translating..." : "Translate"}
                    </Button>
                  </div>
                </div>
              </div>
            </div>

            {/* Quick Templates */}
            <div className="glass-card rounded-2xl p-6">
              <h3 className="text-lg font-semibold text-gray-800 mb-4">Quick Templates</h3>
              <div className="grid md:grid-cols-2 gap-4">
                {announcementTypes.map((type) => (
                  <button
                    key={type.value}
                    onClick={() => {
                      setAnnouncementForm({ ...announcementForm, type: type.value })
                      generateMessage(type.value)
                    }}
                    className="p-4 rounded-xl border border-gray-200 hover:border-blue-300 hover:bg-blue-50 text-left transition-colors"
                  >
                    <div className="font-medium text-gray-800">{type.label}</div>
                    <div className="text-sm text-gray-500 mt-1">
                      {type.value === "arrival" && "Train arrival announcement"}
                      {type.value === "departure" && "Train departure announcement"}
                      {type.value === "delay" && "Delay notification"}
                      {type.value === "cancellation" && "Cancellation notice"}
                      {type.value === "platform_change" && "Platform change alert"}
                      {type.value === "emergency" && "Emergency announcement"}
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {/* Template Form */}
            {announcementForm.type && (
              <div className="glass-card rounded-2xl p-6">
                <h3 className="text-lg font-semibold text-gray-800 mb-4">Template Details</h3>
                <div className="grid md:grid-cols-2 gap-4">
                  <div>
                    <Label className="text-gray-700 font-medium">Train Number</Label>
                    <Input
                      value={announcementForm.train_number}
                      onChange={(e) => {
                        setAnnouncementForm({ ...announcementForm, train_number: e.target.value })
                        setTimeout(() => lookupTrain(e.target.value), 500)
                      }}
                      placeholder="12627"
                      className="mt-2"
                    />
                    {trainLookup.train_name && (
                      <p className="text-sm text-green-600 mt-1">{trainLookup.train_name}</p>
                    )}
                  </div>

                  {(announcementForm.type === "arrival" || announcementForm.type === "departure" || announcementForm.type === "platform_change") && (
                    <div>
                      <Label className="text-gray-700 font-medium">Platform</Label>
                      <Input
                        value={announcementForm.platform}
                        onChange={(e) => setAnnouncementForm({ ...announcementForm, platform: e.target.value })}
                        placeholder="4"
                        className="mt-2"
                      />
                    </div>
                  )}

                  {announcementForm.type === "delay" && (
                    <>
                      <div>
                        <Label className="text-gray-700 font-medium">Delay (minutes)</Label>
                        <Input
                          value={announcementForm.delay}
                          onChange={(e) => setAnnouncementForm({ ...announcementForm, delay: e.target.value })}
                          placeholder="30"
                          className="mt-2"
                        />
                      </div>
                      <div>
                        <Label className="text-gray-700 font-medium">Reason</Label>
                        <Input
                          value={announcementForm.reason}
                          onChange={(e) => setAnnouncementForm({ ...announcementForm, reason: e.target.value })}
                          placeholder="signal issue"
                          className="mt-2"
                        />
                      </div>
                    </>
                  )}

                  {(announcementForm.type === "cancellation" || announcementForm.type === "emergency") && (
                    <div className="md:col-span-2">
                      <Label className="text-gray-700 font-medium">
                        {announcementForm.type === "emergency" ? "Emergency Message" : "Reason"}
                      </Label>
                      <Input
                        value={announcementForm.reason}
                        onChange={(e) => setAnnouncementForm({ ...announcementForm, reason: e.target.value })}
                        placeholder={announcementForm.type === "emergency" ? "Emergency message" : "technical issues"}
                        className="mt-2"
                      />
                    </div>
                  )}
                </div>
                
                <Button 
                  onClick={generateMessage}
                  className="mt-4 bg-gray-800 hover:bg-gray-900 text-white"
                >
                  Generate Message
                </Button>
              </div>
            )}
          </div>

          {/* Right Column - Translated Languages */}
          <div className="space-y-6">
            {Object.keys(translatedMessages).length > 0 && (
              <div className="glass-card rounded-2xl p-6">
                <h3 className="text-lg font-semibold text-gray-800 mb-4">Translated Languages</h3>
                <div className="space-y-4 max-h-96 overflow-y-auto">
                  {languages.filter(lang => translatedMessages[lang.code]).map((lang) => (
                    <div key={lang.code} className="space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="font-medium text-gray-700">{lang.name}</span>
                        <button
                          onClick={() => generateAudio(lang.code)}
                          disabled={isGeneratingAudio}
                          className="w-10 h-10 bg-green-500 hover:bg-green-600 rounded-full flex items-center justify-center text-white"
                        >
                          <Play className="w-4 h-4" />
                        </button>
                      </div>
                      <div className="text-sm text-gray-600 bg-gray-50 rounded-lg p-3">
                        {translatedMessages[lang.code] || "Translating..."}
                      </div>
                    </div>
                  ))}
                </div>
                
                {Object.keys(translatedMessages).length > 0 && (
                  <Button 
                    onClick={publishAnnouncement}
                    className="w-full mt-6 bg-orange-500 hover:bg-orange-600 text-white py-3 rounded-xl"
                  >
                    <Broadcast className="w-5 h-5 mr-2" />
                    Broadcast Announcement
                  </Button>
                )}
              </div>
            )}

            {/* Station Info */}
            <div className="glass-card rounded-2xl p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold text-gray-800">Station Information</h3>
                <Button variant="outline" size="sm" onClick={detectAndSetStation}>
                  Detect Station
                </Button>
              </div>
              <div className="space-y-3">
                <div className="flex justify-between">
                  <span className="text-gray-600">Station</span>
                  <span className="font-medium">{currentStation?.name}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Code</span>
                  <span className="font-medium">{activeStationCode || user.station_code}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Master</span>
                  <span className="font-medium">{user.name}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Status</span>
                  <span className="flex items-center gap-2">
                    <div className={`w-2 h-2 rounded-full ${isConnected ? 'bg-green-500' : 'bg-red-500'}`}></div>
                    <span className="text-sm">{isConnected ? 'Connected' : 'Disconnected'}</span>
                  </span>
                </div>
              </div>
              
              <Button 
                onClick={logout}
                variant="outline"
                className="w-full mt-4"
              >
                <LogOut className="w-4 h-4 mr-2" />
                Logout
              </Button>
            </div>
          </div>
        </div>
        )}

        {/* Announcements Tab */}
        {activeTab === "announcements" && (
          <div className="space-y-6">
            <div className="glass-card rounded-2xl p-8">
              <h2 className="text-2xl font-bold text-gray-800 mb-6">Active Announcements</h2>
              
              {announcements.length === 0 ? (
                <div className="text-center py-12">
                  <Broadcast className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                  <p className="text-gray-500 text-lg">No active announcements</p>
                  <p className="text-gray-400 text-sm mt-2">Create announcements from the Dashboard tab</p>
                </div>
              ) : (
                <div className="grid gap-6">
                  {announcements.map((announcement) => (
                    <div key={announcement.id} className="bg-white rounded-xl p-6 border border-gray-100 shadow-sm">
                      <div className="flex items-start justify-between mb-4">
                        <div className="flex items-center gap-3">
                          <Badge className="bg-orange-100 text-orange-800">
                            {announcement.type.replace("_", " ").toUpperCase()}
                          </Badge>
                          {announcement.train_number && (
                            <Badge variant="outline">
                              {announcement.train_number}
                            </Badge>
                          )}
                        </div>
                        <div className="flex items-center gap-2">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => generateAudio("en")}
                          >
                            <Volume2 className="w-4 h-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="text-red-600 hover:text-red-700"
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      </div>
                      
                      <p className="text-gray-700 mb-3">{announcement.message}</p>
                      
                      <div className="flex items-center justify-between text-sm text-gray-500">
                        <span>Created: {announcement.created_at.toLocaleString()}</span>
                        <span>Languages: {Object.keys(announcement.translated_messages).length}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Settings Tab */}
        {activeTab === "settings" && (
          <div className="space-y-6">
            <div className="glass-card rounded-2xl p-8">
              <h2 className="text-2xl font-bold text-gray-800 mb-6">Settings</h2>
              
              <div className="space-y-8">
                {/* Station Information */}
                <div>
                  <h3 className="text-lg font-semibold text-gray-800 mb-4">Station Information</h3>
                  <div className="bg-white rounded-xl p-6 border border-gray-100">
                    <div className="grid md:grid-cols-2 gap-6">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Station Name</label>
                        <p className="text-gray-900">{currentStation?.name}</p>
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Station Code</label>
                        <p className="text-gray-900">{user.station_code}</p>
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Master Name</label>
                        <p className="text-gray-900">{user.name}</p>
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Connection Status</label>
                        <div className="flex items-center gap-2">
                          <div className={`w-3 h-3 rounded-full ${isConnected ? 'bg-green-500' : 'bg-red-500'}`}></div>
                          <span className={isConnected ? 'text-green-600' : 'text-red-600'}>
                            {isConnected ? 'Connected' : 'Disconnected'}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Language Settings */}
                <div>
                  <h3 className="text-lg font-semibold text-gray-800 mb-4">Supported Languages</h3>
                  <div className="bg-white rounded-xl p-6 border border-gray-100">
                    <div className="grid md:grid-cols-3 gap-3">
                      {languages.map((lang) => (
                        <div key={lang.code} className="flex items-center gap-2 p-2 rounded-lg bg-gray-50">
                          <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                          <span className="text-sm">{lang.name}</span>
                        </div>
                      ))}
                    </div>
                    <p className="text-sm text-gray-500 mt-4">
                      Total: {languages.length} languages supported
                    </p>
                  </div>
                </div>

                {/* System Settings */}
                <div>
                  <h3 className="text-lg font-semibold text-gray-800 mb-4">System Settings</h3>
                  <div className="bg-white rounded-xl p-6 border border-gray-100 space-y-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-medium text-gray-900">Auto-refresh train data</p>
                        <p className="text-sm text-gray-500">Automatically refresh train status every 30 seconds</p>
                      </div>
                      <Button variant="outline" size="sm">
                        Enable
                      </Button>
                    </div>
                    
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-medium text-gray-900">Sound notifications</p>
                        <p className="text-sm text-gray-500">Play sound when new announcements are received</p>
                      </div>
                      <Button variant="outline" size="sm">
                        Enable
                      </Button>
                    </div>
                    
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-medium text-gray-900">Emergency mode</p>
                        <p className="text-sm text-gray-500">Priority broadcasting for emergency announcements</p>
                      </div>
                      <Button variant="outline" size="sm">
                        Configure
                      </Button>
                    </div>
                  </div>
                </div>

                {/* Account Actions */}
                <div>
                  <h3 className="text-lg font-semibold text-gray-800 mb-4">Account</h3>
                  <div className="bg-white rounded-xl p-6 border border-gray-100">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-medium text-gray-900">Sign out</p>
                        <p className="text-sm text-gray-500">Sign out of your railway master account</p>
                      </div>
                      <Button 
                        onClick={logout}
                        variant="outline" 
                        className="text-red-600 border-red-200 hover:bg-red-50"
                      >
                        <LogOut className="w-4 h-4 mr-2" />
                        Sign Out
                      </Button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

      </div>
    </div>
  )
}