import { NextRequest, NextResponse } from "next/server"

function preserveTrainNames(text: string): { placeholder: string; names: string[] } {
  const pattern = /\b[A-Z][a-zA-Z]+\s+Express\b/g
  const names = text.match(pattern) || []
  let placeholder = text
  names.forEach((n, i) => (placeholder = placeholder.replace(n, `TRAIN_NAME_${i}`)))
  return { placeholder, names }
}

function restoreTrainNames(text: string, names: string[]): string {
  let t = text
  names.forEach((n, i) => {
    // Handle various case variations and language-specific patterns that M2M-100 might produce
    const patterns = [
      `TRAIN_NAME_${i}`,
      `train_NAME_${i}`,
      `Train_NAME_${i}`,
      `TRAIN_name_${i}`,
      `train_name_${i}`,
      `Train_name_${i}`,
      `TRAIN_NAME ${i}`,  // Arabic with space
      `train_NAME ${i}`,
      `Train_NAME ${i}`,
      `TRAIN_name ${i}`,
      `train_name ${i}`,
      `Train_name ${i}`,
      // Language-specific variations
      `Latih_NAME_${i}`,  // Indonesian
      `latih_NAME_${i}`,
      `LATIH_NAME_${i}`,
      `Latih_name_${i}`,
      `latih_name_${i}`,
      `LATIH_name_${i}`,
      `Latih_NAME ${i}`,
      `latih_NAME ${i}`,
      `LATIH_NAME ${i}`,
      `Latih_name ${i}`,
      `latih_name ${i}`,
      `LATIH_name ${i}`,
      // Additional patterns for problematic languages
      `train_NAME_${i}`,  // Urdu/Arabic
      `Train_NAME_${i}`,
      `TRAIN_NAME_${i}`,
      `train_name_${i}`,
      `Train_name_${i}`,
      `TRAIN_name_${i}`,
      // With spaces (common in Arabic/Urdu)
      `train_NAME ${i}`,
      `Train_NAME ${i}`,
      `TRAIN_NAME ${i}`,
      `train_name ${i}`,
      `Train_name ${i}`,
      `TRAIN_name ${i}`,
      // More aggressive patterns for stubborn cases
      `TRAIN_NAME_${i}`,
      `train_NAME_${i}`,
      `Train_NAME_${i}`,
      `TRAIN_name_${i}`,
      `train_name_${i}`,
      `Train_name_${i}`,
      // With different spacing
      `TRAIN_NAME_${i}`,
      `train_NAME_${i}`,
      `Train_NAME_${i}`,
      `TRAIN_name_${i}`,
      `train_name_${i}`,
      `Train_name_${i}`,
    ]
    patterns.forEach(pattern => t = t.replace(pattern, n))
    
    // Also try regex-based replacement for stubborn cases
    // Match any variation of TRAIN_NAME_X with any case and spacing
    const patternRegex = new RegExp(`train\\s*name\\s*_${i}`, 'gi')
    t = t.replace(patternRegex, n)
    
    // Match any variation with spaces
    const patternRegex2 = new RegExp(`train\\s*name\\s*${i}`, 'gi')
    t = t.replace(patternRegex2, n)
    
    // Handle language-specific variations that external APIs might produce
    if (i === 0) { // Only for first train name
      const langPatterns = [
        `రైలు_NAME_${i}`,  // Telugu
        `रैलु_NAME_${i}`,  // Hindi
        `ரயில்_NAME_${i}`,  // Tamil
        `ট্রেন_NAME_${i}`,  // Bengali
        `ટ્રેન_NAME_${i}`,  // Gujarati
        `ರೈಲು_NAME_${i}`,  // Kannada
        `ട്രെയിൻ_NAME_${i}`,  // Malayalam
        `ट्रेन_NAME_${i}`,  // Marathi
        `ਟ੍ਰੇਨ_NAME_${i}`,  // Punjabi
        `ٹرین_NAME_${i}`,  // Urdu
        `قطار_NAME_${i}`,  // Arabic
        `รถไฟ_NAME_${i}`,  // Thai
      ]
      langPatterns.forEach(pattern => t = t.replace(pattern, n))
    }
  })
  return t
}

const MYMEMORY_BASE = "https://api.mymemory.translated.net/get"
const LIBRE_DEFAULT = "https://libretranslate.com/translate"

const ISO_MAP: Record<string, string> = {
  en: "en", hi: "hi", ta: "ta", te: "te", bn: "bn", gu: "gu", kn: "kn", ml: "ml", mr: "mr", pa: "pa",
  ur: "ur", es: "es", fr: "fr", de: "de", it: "it", pt: "pt", ru: "ru", tr: "tr", ar: "ar",
  zh: "zh", ja: "ja", ko: "ko", id: "id", th: "th", vi: "vi",
}

async function translateWithLibre(text: string, target: string, opts?: { source?: string; timeoutMs?: number }) {
  const url = process.env.LIBRETRANSLATE_URL || LIBRE_DEFAULT
  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), opts?.timeoutMs ?? 5000)
  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ q: text, source: opts?.source || "en", target: ISO_MAP[target] || target, format: "text" }),
      signal: controller.signal,
    })
    if (!res.ok) throw new Error("libre failed")
    const data = await res.json()
    const translation = data?.translatedText as string
    if (translation && translation.trim() && translation !== text) {
      return translation
    }
    throw new Error("No valid translation")
  } finally {
    clearTimeout(timeout)
  }
}

async function translateWithMyMemory(text: string, target: string, opts?: { timeoutMs?: number }) {
  const langpair = `en|${ISO_MAP[target] || target}`
  const url = `${MYMEMORY_BASE}?q=${encodeURIComponent(text)}&langpair=${encodeURIComponent(langpair)}`
  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), opts?.timeoutMs ?? 5000)
  try {
    const res = await fetch(url, { signal: controller.signal })
    if (!res.ok) throw new Error("memory failed")
    const data = await res.json()
    const translation = data?.responseData?.translatedText as string
    if (translation && translation.trim() && translation !== text) {
      return translation
    }
    throw new Error("No valid translation")
  } finally {
    clearTimeout(timeout)
  }
}

function isIndicLanguage(lang: string): boolean {
  return ["hi","ta","te","bn","gu","kn","ml","mr","pa","ur"].includes(lang)
}

function isMostlyAscii(str: string): boolean {
  if (!str) return true
  const ascii = [...str].filter((c) => c.charCodeAt(0) < 128).length
  return ascii / Math.max(1, str.length) > 0.3
}

function hasLatinWord(str: string): boolean {
  return /[a-zA-Z]{2,}/.test(str)
}



// Collapse excessive repeated tokens that external MT may produce
function collapseRepetitions(s: string): string {
  let out = s
  // 1) Collapse single-word repeats (3+ times) to single instance
  out = out.replace(/(?:\b(\S{2,})\b)(?:\s+\1){2,}/g, "$1")
  // 2) Collapse bigram repeats (e.g., "A B A B A B" -> "A B")
  out = out.replace(/\b(\S{2,}\s+\S{2,})\b(?:\s+\1){1,}/g, "$1")
  // 3) Collapse trigram repeats (up to 3-word phrases)
  out = out.replace(/\b(\S{2,}(?:\s+\S{2,}){2})\b(?:\s+\1){1,}/g, "$1")
  // 4) Handle repeats separated by punctuation
  out = out.replace(/\b(\S{2,})([\s,.;।،]+\1){2,}\b/g, "$1")
  // 5) Language-specific noisy phrases often repeated by MT
  const noisyPhrases = [
    /ಅತ್ಯಾರಷ್ಟು|ಅತ್ಯಾರ/i, // generic guard (Kannada variants sometimes)
    /ಕಾಯ್ದುಕೊಳ್ಳುವ ಮೂಲಕ/i,
    /ಅತ್ಯಾರ/i,
    /અત્યાર સુધીમાં/i,
  ]
  for (const rx of noisyPhrases) {
    // reduce 2+ repeats to single
    out = out.replace(new RegExp(`(${rx.source})(?:\s+${rx.source}){1,}`, rx.flags), "$1")
  }
  // 6) Normalize extra spaces
  out = out.replace(/\s{2,}/g, " ").trim()
  return out
}

export async function POST(req: NextRequest) {
  const { text, targetLanguages } = await req.json()
  if (!text || !Array.isArray(targetLanguages) || targetLanguages.length === 0) {
    return NextResponse.json({ success: false, error: "Invalid payload" }, { status: 400 })
  }

  const { placeholder, names } = preserveTrainNames(text)

  const out: Record<string, string> = {}

  // Simple in-memory cache with TTL
  const globalAny = global as any
  if (!globalAny.__translateCache) {
    globalAny.__translateCache = new Map<string, { value: string; expires: number }>()
  }
  const CACHE_TTL_MS = 10 * 60 * 1000
  const cache: Map<string, { value: string; expires: number }> = globalAny.__translateCache
  const getCache = (lang: string) => {
    const k = `${lang}::${placeholder}`
    const v = cache.get(k)
    if (v && v.expires > Date.now()) return v.value
    if (v) cache.delete(k)
    return null
  }
  const setCache = (lang: string, value: string) => {
    const k = `${lang}::${placeholder}`
    cache.set(k, { value, expires: Date.now() + CACHE_TTL_MS })
  }

  const apiUrl = process.env.INDIC_API_URL || "http://127.0.0.1:8001/translate"
  let serverResult: Record<string, string> | null = null
  try {
    const resp = await fetch(apiUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text: placeholder, targetLanguages }),
    })
    if (resp.ok) {
      const data = await resp.json()
      if (data?.translations && typeof data.translations === "object") serverResult = data.translations
      if (data?.data && typeof data.data === "object") serverResult = data.data
    }
  } catch {}

  const uniqueTargets = Array.from(new Set(targetLanguages.filter((l: string) => l && l !== "en")))

  const perLang = async (lang: string) => {
    // Cache
    const cached = getCache(lang)
    if (cached) return { lang, value: cached }

    // Server result first
    const tryServer = () => {
      if (serverResult && typeof serverResult[lang] === "string") {
        const candidate = restoreTrainNames(serverResult[lang], names)
        if (!candidate || candidate.trim().length === 0) return null
        const normalizedCandidate = candidate.trim()
        const normalizedSource = text.trim()
        const normalizedPlaceholder = placeholder.trim()
        if (
          normalizedCandidate === normalizedSource ||
          normalizedCandidate === normalizedPlaceholder
        ) {
          return null
        }
        // Ignore known backend error messages (torch vulnerability warnings, CVE text, etc.)
        const errSig = /(torch\.load|CVE-20\d{2}-\d+|vulnerability issue)/i
        if (errSig.test(normalizedCandidate)) return null
        // For Indic targets, reject if still mostly ASCII (likely untranslated)
        if (isIndicLanguage(lang) && (isMostlyAscii(normalizedCandidate) || hasLatinWord(normalizedCandidate))) {
          return null
        }
        return candidate
      }
      return null
    }

    let translated: string | null = tryServer()

    if (!translated) {
      // Race providers first
      try {
        const libreP = translateWithLibre(placeholder, lang, { timeoutMs: 4000 })
        const memoryP = translateWithMyMemory(placeholder, lang, { timeoutMs: 4000 })
        const raced = await Promise.any([libreP, memoryP])
        translated = restoreTrainNames(raced || placeholder, names)
      } catch {
        // Fallback sequential attempts with longer timeout
        try {
          const libre = await translateWithLibre(placeholder, lang, { timeoutMs: 6000 })
          translated = restoreTrainNames(libre || placeholder, names)
        } catch {
          try {
            const mm = await translateWithMyMemory(placeholder, lang, { timeoutMs: 6000 })
            translated = restoreTrainNames(mm || placeholder, names)
          } catch {
            translated = text
          }
        }
      }
    }

    if ((translated ?? "") && (isMostlyAscii(translated as string) || hasLatinWord(translated as string))) {
      try {
        const cleaned = await translateWithLibre(translated as string, lang, { source: "auto", timeoutMs: 1500 })
        translated = cleaned
      } catch {}
    }

    const finalValue = collapseRepetitions((translated as string) || text)
    setCache(lang, finalValue)
    return { lang, value: finalValue }
  }

  const results = await Promise.allSettled(uniqueTargets.map((l) => perLang(l)))
  for (const r of results) {
    if (r.status === "fulfilled") {
      out[r.value.lang] = r.value.value
    }
  }
  out["en"] = text

  return NextResponse.json({ success: true, data: out })
}
