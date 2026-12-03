import { NextRequest, NextResponse } from 'next/server'
import { revalidatePath } from 'next/cache'
import { checkIngestAuth, setListingHidden } from '@/lib/ingest'

export const dynamic = 'force-dynamic'

// POST /api/ingest/hide
// Authorization: Bearer <INGEST_SECRET>
// Body: { "source_id": "...", "hidden": true }   (hidden: false un-hides)
// Hidden-by-admin listings stay hidden even if the daily job sees them again.
export async function POST(req: NextRequest) {
  const denied = checkIngestAuth(req)
  if (denied) return denied

  let body: { source_id?: unknown; hidden?: unknown }
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: 'Body must be JSON' }, { status: 400 })
  }
  if (typeof body.source_id !== 'string' || !body.source_id.trim()) {
    return NextResponse.json({ error: 'source_id required' }, { status: 400 })
  }

  try {
    const row = await setListingHidden(body.source_id.trim(), body.hidden !== false)
    if (!row) return NextResponse.json({ error: 'No listing with that source_id' }, { status: 404 })
    revalidatePath('/')
    return NextResponse.json(row)
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 500 })
  }
}
