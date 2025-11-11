import { type NextRequest, NextResponse } from "next/server"
import { irctcAPI, mockTrainData } from "@/lib/train-api"

export async function GET(request: NextRequest, { params }: { params: { stationCode: string } }) {
  try {
    const { stationCode } = params

    if (!stationCode || !/^[A-Z]{2,5}$/.test(stationCode)) {
      return NextResponse.json({ success: false, error: "Invalid station code format" }, { status: 400 })
    }

    // Try IRCTC API first, fallback to mock data
    let stationTrains
    try {
      stationTrains = await irctcAPI.getStationTrains(stationCode)
    } catch (error) {
      console.warn("IRCTC API unavailable, using mock data:", error)
      stationTrains = await mockTrainData.getStationTrains(stationCode)
    }

    if (!stationTrains) {
      return NextResponse.json({ success: false, error: "Station not found or no trains available" }, { status: 404 })
    }

    return NextResponse.json({
      success: true,
      data: stationTrains,
    })
  } catch (error) {
    console.error("Station trains API error:", error)
    return NextResponse.json({ success: false, error: "Internal server error" }, { status: 500 })
  }
}
