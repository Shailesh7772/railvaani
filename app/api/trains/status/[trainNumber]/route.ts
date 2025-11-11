import { type NextRequest, NextResponse } from "next/server"
import { irctcAPI, mockTrainData } from "@/lib/train-api"

export async function GET(request: NextRequest, { params }: { params: { trainNumber: string } }) {
  try {
    const { trainNumber } = params

    if (!trainNumber || !/^\d{4,5}$/.test(trainNumber)) {
      return NextResponse.json({ success: false, error: "Invalid train number format" }, { status: 400 })
    }

    // Try IRCTC API first, fallback to mock data
    let trainStatus
    try {
      trainStatus = await irctcAPI.getTrainStatus(trainNumber)
    } catch (error) {
      console.warn("IRCTC API unavailable, using mock data:", error)
      trainStatus = await mockTrainData.getTrainStatus(trainNumber)
    }

    if (!trainStatus) {
      return NextResponse.json({ success: false, error: "Train not found" }, { status: 404 })
    }

    return NextResponse.json({
      success: true,
      data: trainStatus,
    })
  } catch (error) {
    console.error("Train status API error:", error)
    return NextResponse.json({ success: false, error: "Internal server error" }, { status: 500 })
  }
}
