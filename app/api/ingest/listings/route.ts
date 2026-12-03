import { NextRequest, NextResponse } from 'next/server'
import { revalidatePath } from 'next/cache'
import { checkIngestAuth, ingestListings, MAX_BATCH } from '@/lib/ingest'

export const dynamic = 'force-dynamic'
export const maxDuration = 120

// POST /api/ingest/listings
// Authorization: Bearer <INGEST_SECRET>
// Body: array of listings (max 100). Upserts by source_id.
export async function POST(req: NextRequest) {
  const denied = checkIngestAuth(req)
  if (denied) return denied

  let body: unknown
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: 'Body must be JSON' }, { status: 400 })
  }
  if (!Array.isArray(body)) {
    return NextResponse.json({ error: 'Body must be an array of listings' }, { status: 400 })
  }
  if (body.length > MAX_BATCH) {
    return NextResponse.json({ error: `Batch too large: max ${MAX_BATCH} listings` }, { status: 413 })
  }

  try {
    const result = await ingestListings(body)
    revalidatePath('/')
    return NextResponse.json(result)
  } catch (e) {
    console.error('Ingest failed:', (e as Error).message)
    return NextResponse.json({ error: (e as Error).message }, { status: 500 })
  }
}
