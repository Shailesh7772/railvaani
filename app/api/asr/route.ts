import { NextRequest, NextResponse } from "next/server"

export async function POST(req: NextRequest) {
  const { audio_url } = await req.json()
  if (!audio_url) {
    return NextResponse.json({ success: false, error: "audio_url is required" }, { status: 400 })
  }
  const apiUrl = process.env.PY_ASR_URL || "http://127.0.0.1:8001/asr"
  try {
    const resp = await fetch(apiUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ audio_url }),
    })
    if (!resp.ok) {
      const err = await resp.text()
      return NextResponse.json({ success: false, error: err || "ASR upstream error" }, { status: 502 })
    }
    const data = await resp.json()
    return NextResponse.json({ success: true, data })
  } catch (e) {
    return NextResponse.json({ success: false, error: "ASR proxy failed" }, { status: 500 })
  }
}
