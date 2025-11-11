import { type NextRequest, NextResponse } from "next/server"

export async function GET(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const { id } = params

    console.log("[v0] Audio request for ID:", id)

    if (!id || !id.match(/^[a-zA-Z0-9-]+\.wav$/)) {
      return NextResponse.json({ error: "Invalid audio file ID" }, { status: 400 })
    }

    const language = id.split("-")[0] || "en"
    const supportedLanguages = ["en", "hi", "ta", "te", "bn", "gu", "kn", "ml", "mr", "pa", "ur"]

    if (!supportedLanguages.includes(language)) {
      return NextResponse.json({ error: "Unsupported language in audio ID" }, { status: 400 })
    }

    const mockAudioBuffer = new ArrayBuffer(1024) // Mock audio data

    return new Response(mockAudioBuffer, {
      headers: {
        "Content-Type": "audio/wav",
        "Content-Length": "1024",
        "Cache-Control": "public, max-age=3600",
        "X-Audio-Language": language,
        "X-Audio-Generated": new Date().toISOString(),
      },
    })
  } catch (error) {
    console.error("[v0] Audio serving error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
