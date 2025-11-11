"use client"

import { useState, useEffect } from "react"
import { useAuth } from "@/lib/auth"
import { useRouter } from "next/navigation"
import { useBroadcast } from "@/hooks/use-broadcast"
import { useTrainData, useLocationDetection } from "@/hooks/use-train-data"
import { useTranslation } from "@/hooks/use-translation"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Badge } from "@/components/ui/badge"
import BroadcastStatus from "@/components/broadcast-status"
import { TrainChatbot } from "@/components/train-chatbot"
import { MapPin, Train, Volume2, AlertTriangle, Clock, Navigation, LogOut, RefreshCw, Play, Mic, Search } from "lucide-react"
import { stations, getStationByCode } from "@/lib/stations"
import type { TrainStatus, Announcement } from "@/lib/types"
import { t } from "@/lib/i18n"
import { Input } from "@/components/ui/input"

const languages = [
  { code: "en", name: "English" },
  { code: "hi", name: "हिंदी" },
  { code: "ta", name: "தமிழ்" },
  { code: "te", name: "తెలుగు" },
  { code: "bn", name: "বাংলা" },
  { code: "gu", name: "ગુજરાતી" },
  { code: "kn", name: "ಕನ್ನಡ" },
  { code: "ml", name: "മലയാളം" },
  { code: "mr", name: "मराठी" },
  { code: "pa", name: "ਪੰਜਾਬੀ" },
  { code: "ur", name: "اردو" },
  { code: "es", name: "Español" },
  { code: "fr", name: "Français" },
  { code: "de", name: "Deutsch" },
  { code: "ar", name: "العربية" },
  { code: "zh", name: "中文" },
  { code: "ja", name: "日本語" },
  { code: "ko", name: "한국어" },
  { code: "ru", name: "Русский" },
  { code: "tr", name: "Türkçe" },
]

const mockTrainStatus = [
  {
    train_number: "12627",
    train_name: "Karnataka Express",
    status: "on time",
    departure: "22:45",
    platform: "1",
    delay_minutes: 0,
  },
  {
    train_number: "12643",
    train_name: "Bangalore Express",
    status: "on time", 
    departure: "22:45",
    platform: "1",
    delay_minutes: 0,
  },
  {
    train_number: "12008",
    train_name: "Shatabdi Express",
    status: "delayed",
    departure: "15:30",
    platform: "3",
    delay_minutes: 15,
  },
]

export default function PassengerDashboard() {
  const { user, logout } = useAuth()
  const router = useRouter()
  const [selectedLanguage, setSelectedLanguage] = useState("en")
  const [currentLocation, setCurrentLocation] = useState<string>("")
  const [activeTab, setActiveTab] = useState<"dashboard" | "announcements" | "settings">("dashboard")
  const [isDetectingLocation, setIsDetectingLocation] = useState(false)
  const [announcements, setAnnouncements] = useState<Announcement[]>([])
  const [trainStatus, setTrainStatus] = useState(mockTrainStatus)
  const [searchQuery, setSearchQuery] = useState("")

  const { translations, translateUI } = useTranslation()
  const { location, isDetecting, detectLocation } = useLocationDetection()
  const { getStationTrains, isLoading: isLoadingTrains } = useTrainData()

  const {
    isConnected,
    isConnecting,
    error: broadcastError,
    messages,
    reconnectAttempts,
    connect: reconnectBroadcast,
  } = useBroadcast({
    stationCode: currentLocation,
    userId: user?.id || "",
    autoReconnect: true,
  })

  useEffect(() => {
    if (!user || user.role !== "passenger") {
      router.push("/")
      return
    }

    const savedLanguage = localStorage.getItem("passenger_language") || user.language || "en"
    setSelectedLanguage(savedLanguage)
    translateUI(savedLanguage)

    if ((user as any).registered_station) {
      setCurrentLocation((user as any).registered_station)
    } else if (location?.nearest_station?.station_code) {
      setCurrentLocation(location.nearest_station.station_code)
    }
  }, [user, router, location, translateUI])

  // Auto-detect location on first load if none set
  useEffect(() => {
    if (!currentLocation) {
      detectLocation().catch(() => {})
    }
  }, [currentLocation, detectLocation])

  // Auto-refresh trains when location is set
  useEffect(() => {
    let interval: any
    const fetchTrains = async () => {
      if (!currentLocation) return
      const list = await getStationTrains(currentLocation)
      if (list && Array.isArray((list as any).trains)) {
        const mapped = (list as any).trains.map((t: any) => ({
          train_number: t.train_number,
          train_name: t.train_name,
          status: t.status,
          departure: t.scheduled_departure || t.departure || "",
          platform: t.platform || "",
          delay_minutes: t.delay || 0,
        }))
        setTrainStatus(mapped)
      }
    }
    fetchTrains()
    interval = setInterval(fetchTrains, 30000)
    return () => clearInterval(interval)
  }, [currentLocation, getStationTrains])

  useEffect(() => {
    const lastMessage = messages[messages.length - 1]
    if (lastMessage && lastMessage.type === "announcement") {
      const newAnnouncement: Announcement = {
        id: lastMessage.data.announcement_id,
        station_code: currentLocation,
        train_number: lastMessage.data.train_number,
        message: lastMessage.data.message,
        translated_messages: lastMessage.data.translated_messages || {},
        audio_files: lastMessage.data.audio_files || {},
        type: lastMessage.data.announcement_type || "general",
        created_by: "",
        created_at: new Date(),
        is_active: true,
      }
      setAnnouncements(prev => [newAnnouncement, ...prev.slice(0, 4)])
    }
    
    // Handle train status updates
    if (lastMessage && lastMessage.type === "train_status_update") {
      const updatedTrains = lastMessage.data.train_status
      if (updatedTrains && Array.isArray(updatedTrains)) {
        setTrainStatus(updatedTrains)
      }
    }
  }, [messages, currentLocation])

  const handleLanguageChange = (langCode: string) => {
    setSelectedLanguage(langCode)
    localStorage.setItem("passenger_language", langCode)
    translateUI(langCode)
  }

  const handleLocationDetection = async () => {
    setIsDetectingLocation(true)
    try {
      const result = await detectLocation()
      if (result?.station_code) {
        setCurrentLocation(result.station_code)
      }
    } catch (error) {
      console.error("Location detection failed:", error)
    } finally {
      setIsDetectingLocation(false)
    }
  }

  const playAnnouncement = async (announcement: Announcement) => {
    const text = announcement.translated_messages[selectedLanguage] || announcement.message
    if ('speechSynthesis' in window) {
      const utterance = new SpeechSynthesisUtterance(text)
      utterance.lang = selectedLanguage === 'en' ? 'en-US' : `${selectedLanguage}-IN`
      speechSynthesis.speak(utterance)
    }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case "on time":
        return "text-green-600"
      case "delayed":
        return "text-orange-600"
      case "cancelled":
        return "text-red-600"
      default:
        return "text-gray-600"
    }
  }

  if (!user) return null

  const currentStation = getStationByCode(currentLocation)
  const filteredTrains = trainStatus.filter(train => 
    train.train_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    train.train_number.includes(searchQuery)
  )

  return (
    <div className="min-h-screen floating-elements">
      <div className="max-w-7xl mx-auto px-6 py-8 space-y-8">
        
        {/* Navigation Tabs */}
        <div className="glass-card rounded-2xl p-2">
          <div className="flex space-x-1">
            <button 
              onClick={() => setActiveTab("dashboard")}
              className={`flex-1 px-6 py-3 text-sm font-medium rounded-xl transition-colors ${activeTab === 'dashboard' ? 'bg-orange-500 text-white shadow-sm' : 'text-gray-600 hover:bg-gray-50'}`}
            >
              {translations.dashboard || "Dashboard"}
            </button>
            <button 
              onClick={() => setActiveTab("announcements")}
              className={`flex-1 px-6 py-3 text-sm font-medium rounded-xl transition-colors ${activeTab === 'announcements' ? 'bg-orange-500 text-white shadow-sm' : 'text-gray-600 hover:bg-gray-50'}`}
            >
              {translations.announcements || "Announcements"}
            </button>
            <button 
              onClick={() => setActiveTab("settings")}
              className={`flex-1 px-6 py-3 text-sm font-medium rounded-xl transition-colors ${activeTab === 'settings' ? 'bg-orange-500 text-white shadow-sm' : 'text-gray-600 hover:bg-gray-50'}`}
            >
              {translations.settings || "Settings"}
            </button>
          </div>
        </div>

        {/* User Info pinned at top (single block) */}
        <div className="glass-card rounded-2xl p-6 mb-6">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-semibold text-gray-800">{translations.userInfo || "User Information"}</h3>
          </div>
          <div className="mt-4 grid sm:grid-cols-3 gap-4">
            <div>
              <div className="text-sm text-gray-500">{translations.name || "Name"}</div>
              <div className="text-base font-semibold">{user?.name}</div>
            </div>
            <div>
              <div className="text-sm text-gray-500">{translations.role || "Role"}</div>
              <div className="text-base font-semibold capitalize">{user?.role?.replace("_", " ")}</div>
            </div>
            {(user as any)?.registered_station && (
              <div>
                <div className="text-sm text-gray-500">{translations.registeredStation || "Registered Station"}</div>
                <div className="text-base font-semibold">{getStationByCode((user as any).registered_station)?.name}</div>
              </div>
            )}
          </div>
        </div>

        {activeTab === 'dashboard' && (
        <div className="grid lg:grid-cols-3 gap-8">
          
          {/* Left Column - Live Train Status */}
          <div className="lg:col-span-2 space-y-6">
            
            {/* Live Train Status Card */}
            <div className="glass-card rounded-2xl p-8">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-2xl font-bold text-gray-800">
                  {translations.liveTrainStatus || "Live Train Status"}
                </h2>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={async () => {
                    if (!currentLocation) return
                    const list = await getStationTrains(currentLocation)
                    if (list && Array.isArray((list as any).trains)) {
                      const mapped = (list as any).trains.map((t: any) => ({
                        train_number: t.train_number,
                        train_name: t.train_name,
                        status: t.status,
                        departure: t.scheduled_departure || t.departure || "",
                        platform: t.platform || "",
                        delay_minutes: t.delay || 0,
                      }))
                      setTrainStatus(mapped)
                    }
                  }}
                  disabled={isLoadingTrains}
                  className="rounded-xl"
                >
                  <RefreshCw className={`w-4 h-4 mr-2 ${isLoadingTrains ? 'animate-spin' : ''}`} />
                  {translations.refresh || "Refresh"}
                </Button>
              </div>

              {/* Search */}
              <div className="relative mb-6">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                <Input
                  placeholder={translations.searchTrains || "Search trains..."}
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10 rounded-xl border-gray-200"
                />
              </div>

              {/* Train List */}
              <div className="space-y-4">
                {filteredTrains.map((train) => (
                  <div key={train.train_number} className="bg-white rounded-xl p-6 border border-gray-100 shadow-sm">
          <div className="flex items-center justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-3 mb-2">
                          <h3 className="font-semibold text-gray-800">{train.train_name}</h3>
                          <Badge variant="outline" className="text-xs">
                            {train.train_number}
                          </Badge>
                        </div>
                        
                        <div className="grid md:grid-cols-3 gap-4 text-sm">
                          <div>
                            <span className="text-gray-500">{translations.departure || "Departure"}:</span>
                            <span className="ml-2 font-medium">{train.departure}</span>
                          </div>
                          <div>
                            <span className="text-gray-500">{translations.platform || "Platform"}:</span>
                            <span className="ml-2 font-medium">{train.platform}</span>
                          </div>
                          <div>
                            <span className="text-gray-500">{translations.status || "Status"}:</span>
                            <span className={`ml-2 font-medium ${getStatusColor(train.status)}`}>
                              {(() => {
                                const status = (train.status || '').toString().toLowerCase()
                                if (status === 'on_time' || status === 'on time') return 'On Time'
                                if (status === 'delayed') return 'Delayed'
                                if (status === 'cancelled') return 'Cancelled'
                                return status.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())
                              })()}
                              {train.delay_minutes > 0 && ` (${train.delay_minutes} min delay)`}
                            </span>
                          </div>
                        </div>
                      </div>
                      
                      {/* Details button removed as requested */}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Recent Announcements */}
            <div className="glass-card rounded-2xl p-6">
              <h3 className="text-xl font-semibold text-gray-800 mb-4">
                {translations.recentAnnouncements || "Recent Announcements"}
              </h3>
              
              {announcements.length === 0 ? (
                <div className="text-center py-8">
                  <AlertTriangle className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                  <p className="text-gray-500">{translations.noAnnouncements || "No recent announcements"}</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {announcements.slice(0, 3).map((announcement) => (
                    <div key={announcement.id} className="bg-white rounded-xl p-4 border border-gray-100">
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-2">
                            <Badge variant="secondary" className="text-xs">
                              {announcement.type.toUpperCase()}
                            </Badge>
                            {announcement.train_number && (
                              <Badge variant="outline" className="text-xs">
                                {announcement.train_number}
                              </Badge>
                            )}
                          </div>
                          <p className="text-sm text-gray-700">
                            {announcement.translated_messages[selectedLanguage] || announcement.message}
                          </p>
                          <p className="text-xs text-gray-500 mt-2">
                            {announcement.created_at.toLocaleString()}
                          </p>
                        </div>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => playAnnouncement(announcement)}
                          className="ml-2"
                        >
                          <Volume2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Right Column - Station Info & Controls */}
          <div className="space-y-6">
            
            {/* Current Location */}
            <div className="glass-card rounded-2xl p-6">
              <h3 className="text-lg font-semibold text-gray-800 mb-4">
                {translations.currentLocation || "Current Location"}
              </h3>
              
              {currentLocation ? (
              <div className="space-y-3">
                  <div className="flex items-center gap-3">
                    <MapPin className="w-5 h-5 text-blue-500" />
                    <div>
                      <p className="font-medium">{currentStation?.name || currentLocation}</p>
                      <p className="text-sm text-gray-500">{currentLocation}</p>
                    </div>
                  </div>
                  
                  <div className="flex items-center gap-2 text-sm">
                  <div className={`w-2 h-2 rounded-full ${isConnected ? 'bg-green-500' : 'bg-red-500'}`}></div>
                  <span className="text-gray-600">
                    {(isConnected ? (translations.connected || "Connected") : (translations.disconnected || "Disconnected")).toUpperCase()}
                  </span>
                  </div>
                </div>
              ) : (
                <div className="text-center py-4">
                  <Navigation className="w-8 h-8 text-gray-300 mx-auto mb-2" />
                  <p className="text-sm text-gray-500 mb-3">
                    {translations.detectingLocation || "Detecting your location..."}
                  </p>
                  <Button
                    onClick={handleLocationDetection}
                    disabled={isDetectingLocation}
                    size="sm"
                    className="rounded-lg"
                  >
                    {isDetectingLocation ? (
                      <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                    ) : (
                      <MapPin className="w-4 h-4 mr-2" />
                    )}
                    {translations.detectLocation || "Detect Location"}
                  </Button>
                </div>
              )}
            </div>

            {/* Removed body language selector; header control will be used */}

            {/* User Info block removed to avoid duplication */}

            {/* AI Assistant */}
            <div className="glass-card rounded-2xl p-6">
              <h3 className="text-lg font-semibold text-gray-800 mb-4">
                {translations.aiAssistant || "AI Assistant"}
              </h3>
              <TrainChatbot stationCode={currentLocation} language={selectedLanguage} />
                    </div>
          </div>
        </div>
        )}

        {activeTab === 'announcements' && (
          <div className="space-y-6">
            <div className="glass-card rounded-2xl p-6">
              <h3 className="text-xl font-semibold text-gray-800 mb-4">{translations.live_announcements || 'Live Announcements'}</h3>
              {announcements.length === 0 ? (
                <div className="text-center py-8 text-gray-500">{translations.no_announcements || 'No recent announcements'}</div>
              ) : (
                <div className="space-y-4">
                  {announcements.map((announcement) => (
                    <div key={announcement.id} className="bg-white rounded-xl p-4 border border-gray-100">
                      <div className="flex items-center gap-2 mb-2">
                        <Badge variant="secondary" className="text-xs">{announcement.type.toUpperCase()}</Badge>
                        {announcement.train_number && (
                          <Badge variant="outline" className="text-xs">{announcement.train_number}</Badge>
                        )}
                      </div>
                      <p className="text-sm text-gray-700">{announcement.translated_messages[selectedLanguage] || announcement.message}</p>
                      <p className="text-xs text-gray-400 mt-2">{announcement.created_at.toLocaleString()}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {activeTab === 'settings' && (
          <div className="space-y-6">
            <div className="glass-card rounded-2xl p-6">
              <h3 className="text-xl font-semibold text-gray-800 mb-4">{translations.settings || 'Settings'}</h3>
              <p className="text-sm text-gray-600">{translations.language || 'Language'}: {selectedLanguage.toUpperCase()}</p>
              <p className="text-sm text-gray-600 mt-2">Station: {currentStation?.name || currentLocation}</p>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}