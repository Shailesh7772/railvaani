export async function translateText(text: string, targetLanguages: string[]): Promise<Record<string, string>> {
  try {
    const res = await fetch("/api/translate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text, targetLanguages }),
    })
    if (!res.ok) {
      // Fallback: mock translations
      const mocked: Record<string, string> = {}
      for (const lang of targetLanguages) {
        mocked[lang] = `[${lang}] ${text}`
      }
      return mocked
    }
    const data = await res.json()
    if (data?.success && data?.data) {
      return data.data as Record<string, string>
    }
    const mocked: Record<string, string> = {}
    for (const lang of targetLanguages) {
      mocked[lang] = `[${lang}] ${text}`
    }
    return mocked
  } catch {
    const mocked: Record<string, string> = {}
    for (const lang of targetLanguages) {
      mocked[lang] = `[${lang}] ${text}`
    }
    return mocked
  }
}

export async function generateSpeech(text: string, language: string): Promise<{ audioUrl?: string }> {
  // Client-side cache for audio URLs
  const cacheKey = `${language}:${text}`
  const cached = sessionStorage.getItem(`tts_${cacheKey}`)
  if (cached) {
    return { audioUrl: cached }
  }

  try {
    // Try server TTS with a generous timeout, especially important for Indic languages
    const controller = new AbortController()
    const indicLangs = new Set(["hi","ta","te","bn","gu","kn","ml","mr","pa","ur"])
    // First run of Coqui/gTTS can take long; allow up to 60-120s for Indic
    const timeoutMs = indicLangs.has(language) ? 120_000 : 60_000
    const timeoutId = setTimeout(() => controller.abort(), timeoutMs)
    
    const res = await fetch("/api/tts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text, language }),
      signal: controller.signal
    })
    
    clearTimeout(timeoutId)
    
    if (res.ok) {
      const data = await res.json()
      const audioUrl: string | undefined = data?.data?.audioUrl || data?.audio_url
      if (data?.success && audioUrl) {
        // Cache the audio URL
        sessionStorage.setItem(`tts_${cacheKey}`, audioUrl)
        return { audioUrl }
      }
      // If server signals fallback with prepared text, speak it here using browser TTS
      if (data?.fallback && data?.text) {
        await speakWithBrowserTTS(data.text, language)
        return {}
      }
    }
  } catch (error) {
    console.warn("Server TTS failed or timed out, falling back to browser:", error)
  }

  // Enhanced browser speech synthesis fallback
  if (typeof window !== "undefined" && "speechSynthesis" in window) {
    try {
      await speakWithBrowserTTS(text, language)
      // We already spoke via browser TTS. Return empty so callers don't try to fetch a non-existent URL.
      return {}
    } catch (error) {
      console.error("Browser TTS failed:", error)
    }
  }
  
  return {}
}

async function speakWithBrowserTTS(inputText: string, language: string): Promise<void> {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return

  // Read only the train number digit-by-digit; keep other numbers normal
  const prepareTrainNumberOnly = (input: string): string => {
    let replacedOnce = false
    return input.replace(/(^|\b[Tt]rain\s+)(\d{3,6})(\b)/, (full, prefix: string, digits: string, suffix: string) => {
      if (replacedOnce) return full
      replacedOnce = true
      const spaced = digits.split("").join(" ")
      return `${prefix}${spaced}${suffix}`
    })
  }
  const prepared = prepareTrainNumberOnly(inputText)
  
  const bcp47Map: Record<string, string> = {
    hi: "hi-IN", ta: "ta-IN", te: "te-IN", bn: "bn-IN", gu: "gu-IN", kn: "kn-IN", 
    ml: "ml-IN", mr: "mr-IN", pa: "pa-IN", ur: "ur-PK",
    es: "es-ES", fr: "fr-FR", de: "de-DE", it: "it-IT", pt: "pt-BR", ru: "ru-RU", 
    tr: "tr-TR", ar: "ar-SA", zh: "zh-CN", ja: "ja-JP", ko: "ko-KR", 
    id: "id-ID", th: "th-TH", vi: "vi-VN", en: "en-US"
  }
  const voicePreferences: Record<string, string[]> = {
    hi: ["Microsoft Madhur", "Microsoft Heera", "Microsoft Hemant", "Google हिन्दी", "Hindi (India)", "Hindi"],
    ta: ["Microsoft Valluvar", "Google தமிழ்", "Tamil (India)", "Tamil"],
    te: ["Microsoft Mohan", "Microsoft Shruti", "Microsoft Gagan", "Google తెలుగు", "Telugu (India)", "Telugu", "Telugu Female", "Telugu Male"],
    bn: ["Microsoft Sayan", "Microsoft Ravi", "Google বাংলা", "Bengali (India)", "Bengali", "Bengali Female", "Bengali Male"],
    gu: ["Microsoft Dhwani", "Microsoft Swara", "Google ગુજરાતી", "Gujarati (India)", "Gujarati", "Gujarati Female", "Gujarati Male"],
    kn: ["Microsoft Gagan", "Microsoft Chitra", "Google ಕನ್ನಡ", "Kannada (India)", "Kannada", "Kannada Female", "Kannada Male"],
    ml: ["Microsoft Midhun", "Microsoft Sobhana", "Google മലയാളം", "Malayalam (India)", "Malayalam", "Malayalam Female", "Malayalam Male"],
    mr: ["Microsoft Manohar", "Microsoft Swara", "Google मराठी", "Marathi (India)", "Marathi", "Marathi Female", "Marathi Male"],
    pa: ["Microsoft NoorPreet", "Microsoft Preet", "Google ਪੰਜਾਬੀ", "Punjabi (India)", "Punjabi", "Punjabi Female", "Punjabi Male"],
    ur: ["Microsoft Asad", "Microsoft Salma", "Google اردو", "Urdu (Pakistan)", "Urdu", "Urdu Female", "Urdu Male"],
    th: ["Microsoft Premwadee", "Microsoft Niwat", "Google ไทย", "Thai (Thailand)", "Thai", "Thai Female", "Thai Male"],
    es: ["Microsoft Alvaro", "Google Español", "Spanish (Spain)", "Spanish"],
    fr: ["Microsoft Denise", "Google Français", "French (France)", "French"],
    de: ["Microsoft Katja", "Google Deutsch", "German (Germany)", "German"],
    it: ["Microsoft Isabella", "Google Italiano", "Italian (Italy)", "Italian"],
    pt: ["Microsoft Antonio", "Google Português", "Portuguese (Brazil)", "Portuguese"],
    ru: ["Microsoft Dmitry", "Google Русский", "Russian (Russia)", "Russian"],
    tr: ["Microsoft Ahmet", "Google Türkçe", "Turkish (Turkey)", "Turkish"],
    ar: ["Microsoft Hamed", "Microsoft Zira", "Google العربية", "Arabic (Saudi Arabia)", "Arabic", "Arabic Female", "Arabic Male"],
    zh: ["Microsoft Xiaoxiao", "Google 中文", "Chinese (China)", "Chinese"],
    ja: ["Microsoft Nanami", "Google 日本語", "Japanese (Japan)", "Japanese"],
    ko: ["Microsoft SunHi", "Google 한국어", "Korean (Korea)", "Korean"],
    id: ["Microsoft Ardi", "Google Bahasa Indonesia", "Indonesian (Indonesia)", "Indonesian"],
    vi: ["Microsoft HoaiMy", "Google Tiếng Việt", "Vietnamese (Vietnam)", "Vietnamese"],
    en: ["Microsoft Heera", "Microsoft Zira", "Google US English", "English"]
  }

  const utterance = new SpeechSynthesisUtterance(prepared)
  const bcp47 = bcp47Map[language] || "en-US"
  utterance.lang = bcp47
  utterance.rate = 0.9
  utterance.pitch = 1.0
  utterance.volume = 1.0

  const findBestVoice = () => {
    const voices = window.speechSynthesis.getVoices()
    if (voices.length === 0) return null
    const preferences = voicePreferences[language] || []
    const exactLangVoices = voices.filter(v => v.lang?.toLowerCase() === bcp47.toLowerCase())
    for (const preference of preferences) {
      const voice = exactLangVoices.find(v => v.name.includes(preference))
      if (voice) return voice
    }
    if (exactLangVoices.length > 0) return exactLangVoices[0]
    const langPrefix = bcp47.split("-")[0]
    const prefixVoices = voices.filter(v => v.lang?.toLowerCase().startsWith(langPrefix))
    for (const preference of preferences) {
      const voice = prefixVoices.find(v => v.name.includes(preference))
      if (voice) return voice
    }
    if (prefixVoices.length > 0) return prefixVoices[0]
    const englishVoices = voices.filter(v => v.lang?.toLowerCase().startsWith("en"))
    return englishVoices[0] || voices[0]
  }

  const speak = () => {
    const voice = findBestVoice()
    if (voice) utterance.voice = voice
    window.speechSynthesis.speak(utterance)
  }

  if (window.speechSynthesis.getVoices().length === 0) {
    return new Promise((resolve) => {
      window.speechSynthesis.onvoiceschanged = () => {
        speak()
        resolve()
      }
      window.speechSynthesis.getVoices()
    })
  }
  speak()
}

export interface TranslationRequest {
  text: string
  source_language: string
  target_languages: string[]
}

export interface TranslationResponse {
  translations: Record<string, string>
  success: boolean
  error?: string
}

export interface TTSRequest {
  text: string
  language: string
  voice?: string
}

export interface TTSResponse {
  audio_url: string
  success: boolean
  error?: string
}

// Language mappings for IndicTrans2
export const SUPPORTED_LANGUAGES = {
  en: { name: "English", code: "eng_Latn" },
  hi: { name: "Hindi", code: "hin_Deva" },
  ta: { name: "Tamil", code: "tam_Taml" },
  te: { name: "Telugu", code: "tel_Telu" },
  bn: { name: "Bengali", code: "ben_Beng" },
  gu: { name: "Gujarati", code: "guj_Gujr" },
  kn: { name: "Kannada", code: "kan_Knda" },
  ml: { name: "Malayalam", code: "mal_Mlym" },
  mr: { name: "Marathi", code: "mar_Deva" },
  pa: { name: "Punjabi", code: "pan_Guru" },
  ur: { name: "Urdu", code: "urd_Arab" },
}

// Mock translation templates for demonstration
export const TRANSLATION_TEMPLATES: Record<string, Record<string, string>> = {}

// Note: Template and language constants retained for potential future enhancements.

// Utility function to detect language
export function detectLanguage(text: string): string {
  // Simple language detection - in production, use a proper language detection library
  const hindiPattern = /[\u0900-\u097F]/
  const tamilPattern = /[\u0B80-\u0BFF]/
  const teluguPattern = /[\u0C00-\u0C7F]/
  const bengaliPattern = /[\u0980-\u09FF]/

  if (hindiPattern.test(text)) return "hi"
  if (tamilPattern.test(text)) return "ta"
  if (teluguPattern.test(text)) return "te"
  if (bengaliPattern.test(text)) return "bn"

  return "en" // Default to English
}
