import { NextRequest, NextResponse } from 'next/server'
import { checkIngestAuth, getAllSourceIds } from '@/lib/ingest'

export const dynamic = 'force-dynamic'

// GET /api/ingest/known
// Authorization: Bearer <INGEST_SECRET>
// Returns every source_id we have (including hidden ones) so the daily job can skip them.
export async function GET(req: NextRequest) {
  const denied = checkIngestAuth(req)
  if (denied) return denied

  try {
    const source_ids = await getAllSourceIds()
    return NextResponse.json({ count: source_ids.length, source_ids })
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 500 })
  }
}
