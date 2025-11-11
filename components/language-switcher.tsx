"use client"

import { useEffect, useState } from "react"

export default function LanguageSwitcher() {
  const [value, setValue] = useState("en")

  useEffect(() => {
    try {
      const stored = localStorage.getItem("railway_user")
      if (stored) {
        const u = JSON.parse(stored)
        if (u?.language) setValue(u.language)
      }
    } catch {}
  }, [])

  const handleChange = (lang: string) => {
    setValue(lang)
    try {
      const stored = localStorage.getItem("railway_user")
      if (stored) {
        const u = JSON.parse(stored)
        u.language = lang
        localStorage.setItem("railway_user", JSON.stringify(u))
      }
      localStorage.setItem("passenger_language", lang)
    } catch {}
    // Reload to ensure all server/client components pick up language
    if (typeof window !== "undefined") window.location.reload()
  }

  return (
    <select
      onChange={(e) => handleChange(e.target.value)}
      value={value}
      className="px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
    >
      {/* Indian languages */}
      <option value="en">English</option>
      <option value="hi">हिन्दी</option>
      <option value="ta">தமிழ்</option>
      <option value="te">తెలుగు</option>
      <option value="bn">বাংলা</option>
      <option value="gu">ગુજરાતી</option>
      <option value="kn">ಕನ್ನಡ</option>
      <option value="ml">മലയാളം</option>
      <option value="mr">मराठी</option>
      <option value="pa">ਪੰਜਾਬੀ</option>
      <option value="ur">اردو</option>
      {/* International languages */}
      <option value="es">Español</option>
      <option value="fr">Français</option>
      <option value="de">Deutsch</option>
      <option value="ar">العربية</option>
      <option value="zh">中文</option>
      <option value="ja">日本語</option>
      <option value="ko">한국어</option>
      <option value="ru">Русский</option>
      <option value="tr">Türkçe</option>
      <option value="it">Italiano</option>
      <option value="pt">Português</option>
      <option value="id">Bahasa Indonesia</option>
      <option value="th">ไทย</option>
      <option value="vi">Tiếng Việt</option>
    </select>
  )
}


