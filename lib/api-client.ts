import type { TranslationResponse, TTSResponse } from "./translation"

export class RailwayAPIClient {
  private baseUrl: string

  constructor(baseUrl = "") {
    this.baseUrl = baseUrl
  }

  async translateText(text: string, targetLanguages: string[], sourceLanguage = "en"): Promise<TranslationResponse> {
    try {
      const response = await fetch(`${this.baseUrl}/api/translate`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          text,
          targetLanguages,
        }),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || "Translation failed")
      }

      const translations = data?.data || data?.translations || {}
      return { success: true, translations }
    } catch (error) {
      console.error("Translation API error:", error)
      return {
        success: false,
        translations: {},
        error: error instanceof Error ? error.message : "Translation failed",
      }
    }
  }

  async generateSpeech(text: string, language = "en", voice = "default"): Promise<TTSResponse> {
    try {
      const response = await fetch(`${this.baseUrl}/api/tts`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          text,
          language,
          voice,
        }),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || "TTS generation failed")
      }

      const audioUrl: string | undefined = data?.data?.audioUrl || data?.audio_url
      return {
        success: true,
        audio_url: audioUrl || "",
      }
    } catch (error) {
      console.error("TTS API error:", error)
      return {
        success: false,
        audio_url: "",
        error: error instanceof Error ? error.message : "TTS generation failed",
      }
    }
  }

  async getSupportedLanguages() {
    try {
      const response = await fetch(`${this.baseUrl}/api/translate`)
      const data = await response.json()
      return data.supported_languages || {}
    } catch (error) {
      console.error("Error fetching supported languages:", error)
      return {}
    }
  }

  async playAudio(audioUrl: string): Promise<void> {
    try {
      const audio = new Audio(audioUrl)
      await audio.play()
    } catch (error) {
      console.error("Audio playback error:", error)
    }
  }
}

// Export a singleton instance
export const railwayAPI = new RailwayAPIClient()
