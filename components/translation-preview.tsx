"use client"

import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Badge } from "@/components/ui/badge"
import { Volume2, Languages, Loader2 } from "lucide-react"
import { useTranslation } from "@/hooks/use-translation"

interface TranslationPreviewProps {
  originalText: string
  translations: Record<string, string>
  onTranslate?: (translations: Record<string, string>) => void
  onGenerateAudio?: (language: string, audioUrl: string) => void
}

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
]

export function TranslationPreview({
  originalText,
  translations,
  onTranslate,
  onGenerateAudio,
}: TranslationPreviewProps) {
  const [selectedLanguage, setSelectedLanguage] = useState("en")
  const { isTranslating, isGeneratingAudio, translateText, generateSpeech, playAudio, error } = useTranslation()

  const handleTranslate = async () => {
    if (!originalText) return

    const targetLanguages = languages.map((lang) => lang.code).filter((code) => code !== "en")
    const result = await translateText(originalText, targetLanguages)

    if (onTranslate) {
      onTranslate(result)
    }
  }

  const handleGenerateAudio = async (language: string) => {
    const text = translations[language] || originalText
    const audioUrl = await generateSpeech(text, language)
    if (audioUrl && onGenerateAudio) {
      onGenerateAudio(language, audioUrl)
    }
    if (audioUrl) {
      await playAudio(audioUrl)
      return
    }
    await handlePlayAudio(language)
  }

  const handlePlayAudio = async (language: string) => {
    const text = translations[language] || originalText

    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      console.error("Speech synthesis not supported")
      return
    }

    try {
      const prepared = text.replace(/\d{2,}/g, (m) => m.split("").join(" "))
      
      // Comprehensive language to BCP47 mapping
      const bcp47Map: Record<string, string> = {
        hi: "hi-IN", ta: "ta-IN", te: "te-IN", bn: "bn-IN", gu: "gu-IN", kn: "kn-IN", 
        ml: "ml-IN", mr: "mr-IN", pa: "pa-IN", ur: "ur-PK",
        es: "es-ES", fr: "fr-FR", de: "de-DE", it: "it-IT", pt: "pt-BR", ru: "ru-RU", 
        tr: "tr-TR", ar: "ar-SA", zh: "zh-CN", ja: "ja-JP", ko: "ko-KR", 
        id: "id-ID", th: "th-TH", vi: "vi-VN", en: "en-US"
      }

      // Preferred voice names for each language
      const voicePreferences: Record<string, string[]> = {
        hi: ["Microsoft Madhur", "Microsoft Heera", "Microsoft Hemant", "Google हिन्दी", "Hindi (India)", "Hindi"],
        ta: ["Microsoft Valluvar", "Google தமிழ்", "Tamil (India)", "Tamil"],
        te: ["Microsoft Mohan", "Microsoft Shruti", "Google తెలుగు", "Telugu (India)", "Telugu"],
        bn: ["Microsoft Sayan", "Google বাংলা", "Bengali (India)", "Bengali"],
        gu: ["Microsoft Dhwani", "Google ગુજરાતી", "Gujarati (India)", "Gujarati"],
        kn: ["Microsoft Gagan", "Google ಕನ್ನಡ", "Kannada (India)", "Kannada"],
        ml: ["Microsoft Midhun", "Google മലയാളം", "Malayalam (India)", "Malayalam"],
        mr: ["Microsoft Manohar", "Google मराठी", "Marathi (India)", "Marathi"],
        pa: ["Microsoft NoorPreet", "Google ਪੰਜਾਬੀ", "Punjabi (India)", "Punjabi"],
        ur: ["Microsoft Asad", "Google اردو", "Urdu (Pakistan)", "Urdu"],
        es: ["Microsoft Alvaro", "Google Español", "Spanish (Spain)", "Spanish"],
        fr: ["Microsoft Denise", "Google Français", "French (France)", "French"],
        de: ["Microsoft Katja", "Google Deutsch", "German (Germany)", "German"],
        it: ["Microsoft Isabella", "Google Italiano", "Italian (Italy)", "Italian"],
        pt: ["Microsoft Antonio", "Google Português", "Portuguese (Brazil)", "Portuguese"],
        ru: ["Microsoft Dmitry", "Google Русский", "Russian (Russia)", "Russian"],
        tr: ["Microsoft Ahmet", "Google Türkçe", "Turkish (Turkey)", "Turkish"],
        ar: ["Microsoft Hamed", "Google العربية", "Arabic (Saudi Arabia)", "Arabic"],
        zh: ["Microsoft Xiaoxiao", "Google 中文", "Chinese (China)", "Chinese"],
        ja: ["Microsoft Nanami", "Google 日本語", "Japanese (Japan)", "Japanese"],
        ko: ["Microsoft SunHi", "Google 한국어", "Korean (Korea)", "Korean"],
        id: ["Microsoft Ardi", "Google Bahasa Indonesia", "Indonesian (Indonesia)", "Indonesian"],
        th: ["Microsoft Premwadee", "Google ไทย", "Thai (Thailand)", "Thai"],
        vi: ["Microsoft HoaiMy", "Google Tiếng Việt", "Vietnamese (Vietnam)", "Vietnamese"],
        en: ["Microsoft Heera", "Microsoft Zira", "Google US English", "English"]
      }

      const utterance = new SpeechSynthesisUtterance(prepared)
      const bcp47 = bcp47Map[language] || "en-US"
      utterance.lang = bcp47
      
      // Set voice properties for better pronunciation
      utterance.rate = 0.9
      utterance.pitch = 1.0
      utterance.volume = 1.0

      // Find the best voice for the language
      const findBestVoice = () => {
        const voices = window.speechSynthesis.getVoices()
        if (voices.length === 0) return null

        const preferences = voicePreferences[language] || []
        
        // First, try exact language match with preferred names
        const exactLangVoices = voices.filter(v => v.lang?.toLowerCase() === bcp47.toLowerCase())
        for (const preference of preferences) {
          const voice = exactLangVoices.find(v => v.name.includes(preference))
          if (voice) return voice
        }

        // Try any voice with exact language match
        if (exactLangVoices.length > 0) return exactLangVoices[0]

        // Try language prefix match (e.g., "te" for "te-IN")
        const langPrefix = bcp47.split("-")[0]
        const prefixVoices = voices.filter(v => v.lang?.toLowerCase().startsWith(langPrefix))
        for (const preference of preferences) {
          const voice = prefixVoices.find(v => v.name.includes(preference))
          if (voice) return voice
        }

        // Try any voice with language prefix
        if (prefixVoices.length > 0) return prefixVoices[0]

        // Fallback to English
        const englishVoices = voices.filter(v => v.lang?.toLowerCase().startsWith("en"))
        return englishVoices[0] || voices[0]
      }

      const speak = () => {
        const voice = findBestVoice()
        if (voice) {
          utterance.voice = voice
          console.log(`Using voice: ${voice.name} (${voice.lang}) for ${language}`)
        } else {
          console.log(`No specific voice found for ${language}, using default`)
        }
        window.speechSynthesis.speak(utterance)
      }

      // Wait for voices to load if needed
      if (window.speechSynthesis.getVoices().length === 0) {
        window.speechSynthesis.onvoiceschanged = () => {
          speak()
        }
        window.speechSynthesis.getVoices()
      } else {
        speak()
      }
    } catch (error) {
      console.error("Browser TTS failed:", error)
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          <span className="flex items-center gap-2">
            <Languages className="h-5 w-5" />
            Translation Preview
          </span>
          <Button onClick={handleTranslate} disabled={!originalText || isTranslating} size="sm">
            {isTranslating ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                Translating...
              </>
            ) : (
              <>
                <Languages className="h-4 w-4 mr-2" />
                Translate All
              </>
            )}
          </Button>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {error && <div className="p-3 bg-destructive/10 text-destructive rounded-md text-sm">{error}</div>}

        <div className="flex items-center gap-2">
          <label className="text-sm font-medium">Preview Language:</label>
          <Select value={selectedLanguage} onValueChange={setSelectedLanguage}>
            <SelectTrigger className="w-48">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {languages.map((lang) => (
                <SelectItem key={lang.code} value={lang.code}>
                  {lang.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button
            variant="outline"
            size="sm"
            onClick={() => handlePlayAudio(selectedLanguage)}
            disabled={isGeneratingAudio}
          >
            {isGeneratingAudio ? <Loader2 className="h-4 w-4 animate-spin" /> : <Volume2 className="h-4 w-4" />}
          </Button>
        </div>

        <div className="p-4 bg-muted rounded-md">
          <div className="flex items-center gap-2 mb-2">
            <Badge variant="outline" className="text-xs">
              {languages.find((l) => l.code === selectedLanguage)?.name}
            </Badge>
          </div>
          <p className="text-sm leading-relaxed">{translations[selectedLanguage] || originalText}</p>
        </div>

        {Object.keys(translations).length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {languages
              .filter((lang) => translations[lang.code])
              .map((lang) => (
                <div key={lang.code} className="p-3 border rounded-md">
                  <div className="flex items-center justify-between mb-2">
                    <Badge variant="secondary" className="text-xs">
                      {lang.name}
                    </Badge>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleGenerateAudio(lang.code)}
                      disabled={isGeneratingAudio}
                    >
                      <Volume2 className="h-3 w-3" />
                    </Button>
                  </div>
                  <p className="text-xs text-muted-foreground line-clamp-2">{translations[lang.code]}</p>
                </div>
              ))}
          </div>
        )}
      </CardContent>
    </Card>
  )
}
