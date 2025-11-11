import { type NextRequest, NextResponse } from "next/server"
import { broadcastToClients } from "../route"

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const type: string | undefined = body?.type
    const data: any = body?.data
    // Provide sensible defaults if missing
    const station_code: string = (body?.station_code as string) || "DEFAULT"
    const user_id: string = (body?.user_id as string) || `user_${Date.now()}`

    // Validate minimal required input
    if (!type || !data) {
      return NextResponse.json(
        { success: false, error: "Missing required fields: type, data" },
        { status: 400 },
      )
    }

    const message = {
      id: `${type}_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      type,
      station_code,
      data,
      user_id,
      timestamp: new Date(),
    }

    console.log(`[Broadcast Send] Broadcasting message:`, message)

    broadcastToClients(message, station_code)

    return NextResponse.json({
      success: true,
      message_id: message.id,
      station_code,
      timestamp: message.timestamp,
    })
  } catch (error) {
    console.error("Broadcast send error:", error)
    return NextResponse.json({ success: false, error: "Internal server error during broadcast" }, { status: 500 })
  }
}
