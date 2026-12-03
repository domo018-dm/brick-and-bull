import { NextRequest, NextResponse } from 'next/server'
import { revalidatePath } from 'next/cache'
import { checkIngestAuth, setListingPhoto } from '@/lib/ingest'

export const dynamic = 'force-dynamic'
export const maxDuration = 60

// Vercel rejects request bodies over 4.5 MB, so that is the real ceiling
const MAX_BYTES = 4.5 * 1024 * 1024
const TYPES = ['image/jpeg', 'image/png', 'image/webp']

// POST /api/ingest/photo
// Authorization: Bearer <INGEST_SECRET>
// multipart/form-data: source_id, photo (jpeg/png/webp, max 4.5 MB)
// Uploads to Cloudinary and sets it as the listing's photo, replacing any old one.
export async function POST(req: NextRequest) {
  const denied = checkIngestAuth(req)
  if (denied) return denied

  let form: FormData
  try {
    form = await req.formData()
  } catch {
    return NextResponse.json({ error: 'Body must be multipart/form-data' }, { status: 400 })
  }

  const sourceId = form.get('source_id')
  const photo = form.get('photo')
  if (typeof sourceId !== 'string' || !sourceId.trim()) {
    return NextResponse.json({ error: 'source_id required' }, { status: 400 })
  }
  if (!(photo instanceof Blob) || photo.size === 0) {
    return NextResponse.json({ error: 'photo file required' }, { status: 400 })
  }
  if (!TYPES.includes(photo.type)) {
    return NextResponse.json({ error: `photo must be JPEG, PNG or WebP (got ${photo.type || 'unknown'})` }, { status: 415 })
  }
  if (photo.size > MAX_BYTES) {
    return NextResponse.json({ error: 'photo too large: max 4.5 MB' }, { status: 413 })
  }

  try {
    const row = await setListingPhoto(sourceId.trim(), photo)
    if (!row) return NextResponse.json({ error: 'No listing with that source_id' }, { status: 404 })
    revalidatePath('/')
    return NextResponse.json({ ok: true, ...row })
  } catch (e) {
    console.error('Photo upload failed:', (e as Error).message)
    return NextResponse.json({ error: (e as Error).message }, { status: 500 })
  }
}
