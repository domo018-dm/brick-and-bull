import { NextResponse } from 'next/server'
import { lookupZip } from '@/lib/geo'

// GET /api/geo/zip?zip=79901 → { zip, lat, lng }  (404 when the ZIP isn't known)
export function GET(req: Request) {
  const zip = new URL(req.url).searchParams.get('zip')?.trim() ?? ''
  if (!/^\d{5}$/.test(zip)) {
    return NextResponse.json({ error: 'Enter a 5-digit ZIP code.' }, { status: 400 })
  }
  const point = lookupZip(zip)
  if (!point) return NextResponse.json({ error: "We don't know that ZIP code." }, { status: 404 })
  return NextResponse.json(
    { zip, ...point },
    { headers: { 'Cache-Control': 'public, max-age=86400, s-maxage=2592000, immutable' } },
  )
}
