import { NextRequest, NextResponse } from "next/server"

export async function POST(req: NextRequest) {
  try {
    const { text, language } = await req.json()

    if (!text || !language) {
      return NextResponse.json({ success: false, error: "Invalid payload" }, { status: 400 })
    }

    const apiUrl = process.env.COQUI_TTS_URL || process.env.PY_TTS_URL || "http://127.0.0.1:8001/tts"
    const apiKey = process.env.COQUI_TTS_API_KEY

    // If not configured (and no local server), return a simple SSML or text stub that the client can synthesize
    if (!apiUrl) {
      return NextResponse.json({ success: true, data: { stub: true, ssml: `<speak>${text}</speak>` }, fallback_used: true })
    }

    const resp = await fetch(apiUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(apiKey ? { Authorization: `Bearer ${apiKey}` } : {}),
      },
      body: JSON.stringify({ text, language }),
    })

    if (!resp.ok) {
      return NextResponse.json({ success: true, data: { stub: true, ssml: `<speak>${text}</speak>` }, fallback_used: true })
    }

    // Expect binary audio or data URL; normalize to dataUrl for client playback
    const contentType = resp.headers.get("content-type") || ""
    if (contentType.startsWith("audio/")) {
      const buffer = Buffer.from(await resp.arrayBuffer())
      const base64 = buffer.toString("base64")
      const dataUrl = `data:${contentType};base64,${base64}`
      return NextResponse.json({ success: true, data: { audioUrl: dataUrl } })
    }

    const data = await resp.json().catch(() => null)
    // Pass through server fallback for browser synthesis with correct script
    if (data && (data.fallback === true) && typeof data.text === "string") {
      return NextResponse.json({ success: true, fallback: true, text: data.text })
    }
    if (data?.audioUrl) {
      return NextResponse.json({ success: true, data: { audioUrl: data.audioUrl } })
    }

    return NextResponse.json({ success: true, data: { stub: true, ssml: `<speak>${typeof text === 'string' ? text : ''}</speak>` }, fallback_used: true })
  } catch (error) {
    // Fallback without referencing possibly undefined variables
    return NextResponse.json({ success: true, data: { stub: true, ssml: "<speak></speak>" }, fallback_used: true })
  }
}

