"use client"

import { useState, useCallback } from "react"
import { t } from "@/lib/i18n"
import { railwayAPI } from "@/lib/api-client"

export function useTranslation() {
  const [isTranslating, setIsTranslating] = useState(false)
  const [isGeneratingAudio, setIsGeneratingAudio] = useState(false)
  const [translations, setTranslations] = useState<Record<string, string>>({})
  const [audioUrls, setAudioUrls] = useState<Record<string, string>>({})
  const [error, setError] = useState<string | null>(null)

  const translateText = useCallback(async (text: string, targetLanguages: string[], sourceLanguage = "en") => {
    setIsTranslating(true)
    setError(null)

    try {
      const response = await railwayAPI.translateText(text, targetLanguages, sourceLanguage)

      if (response.success) {
        setTranslations(response.translations)
        return response.translations
      } else {
        setError(response.error || "Translation failed")
        return {}
      }
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : "Translation failed"
      setError(errorMessage)
      return {}
    } finally {
      setIsTranslating(false)
    }
  }, [])

  const generateSpeech = useCallback(async (text: string, language = "en", voice = "default") => {
    setIsGeneratingAudio(true)
    setError(null)

    try {
      const response = await railwayAPI.generateSpeech(text, language, voice)

      if (response.success) {
        setAudioUrls((prev) => ({
          ...prev,
          [`${language}_${text.substring(0, 50)}`]: response.audio_url,
        }))
        return response.audio_url
      } else {
        setError(response.error || "Audio generation failed")
        return null
      }
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : "Audio generation failed"
      setError(errorMessage)
      return null
    } finally {
      setIsGeneratingAudio(false)
    }
  }, [])

  const playAudio = useCallback(async (audioUrl: string) => {
    try {
      await railwayAPI.playAudio(audioUrl)
    } catch (err) {
      setError("Audio playback failed")
    }
  }, [])

  const clearError = useCallback(() => {
    setError(null)
  }, [])

  const reset = useCallback(() => {
    setTranslations({})
    setAudioUrls({})
    setError(null)
  }, [])

  const translateUI = useCallback((lang: string) => {
    const ui: Record<string, string> = {
      dashboard: t(lang, "passenger_dashboard") || "Dashboard",
      announcements: t(lang, "live_announcements") || "Announcements",
      settings: t(lang, "settings") || "Settings",
      liveTrainStatus: t(lang, "live_train_status") || "Live Train Status",
      refresh: t(lang, "refresh") || "Refresh",
      searchTrains: t(lang, "search_trains") || "Search trains...",
      recentAnnouncements: t(lang, "live_announcements") || "Recent Announcements",
      noAnnouncements: t(lang, "no_announcements") || "No recent announcements",
      currentLocation: t(lang, "current_location") || "Current Location",
      connected: t(lang, "connected") || "Connected",
      disconnected: t(lang, "disconnected") || "Disconnected",
      detectingLocation: t(lang, "detecting_location") || "Detecting your location...",
      detectLocation: t(lang, "detect_location") || "Detect Location",
      language: t(lang, "preview_language") || "Language",
      userInfo: t(lang, "user_info") || "User Information",
      name: t(lang, "name") || "Name",
      role: t(lang, "role") || "Role",
      registeredStation: t(lang, "registered_station") || "Registered Station",
      logout: t(lang, "logout") || "Logout",
      status: t(lang, "status") || "Status",
      platform: t(lang, "platform") || "Platform",
      departure: t(lang, "departure") || "Departure",
      details: t(lang, "details") || "Details",
      aiAssistant: t(lang, "ai_assistant") || "AI Assistant",
    }
    setTranslations(ui)
    return ui
  }, [])

  return {
    // State
    isTranslating,
    isGeneratingAudio,
    translations,
    audioUrls,
    error,

    // Actions
    translateText,
    translateUI,
    generateSpeech,
    playAudio,
    clearError,
    reset,
  }
}
