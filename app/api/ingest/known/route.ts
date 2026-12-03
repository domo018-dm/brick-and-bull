import { NextRequest, NextResponse } from 'next/server'
import { checkIngestAuth, getKnownSourceIds } from '@/lib/ingest'

export const dynamic = 'force-dynamic'

// GET /api/ingest/known
// Authorization: Bearer <INGEST_SECRET>
// Returns every source_id we have (including hidden ones) so the daily job can skip them,
// and missing_photo: visible listings with no photo yet (upload via /ingest/photo).
export async function GET(req: NextRequest) {
  const denied = checkIngestAuth(req)
  if (denied) return denied

  try {
    const { source_ids, missing_photo } = await getKnownSourceIds()
    return NextResponse.json({ count: source_ids.length, source_ids, missing_photo })
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 500 })
  }
}
