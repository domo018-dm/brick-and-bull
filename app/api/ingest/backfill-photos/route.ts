import { NextRequest, NextResponse } from 'next/server'
import { checkIngestAuth, backfillPhotos } from '@/lib/ingest'

export const dynamic = 'force-dynamic'
export const maxDuration = 300

// POST /api/ingest/backfill-photos
// Authorization: Bearer <INGEST_SECRET>
// Tries the og:image fallback for every visible listing that has no photo yet.
export async function POST(req: NextRequest) {
  const denied = checkIngestAuth(req)
  if (denied) return denied

  try {
    return NextResponse.json(await backfillPhotos())
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 500 })
  }
}
