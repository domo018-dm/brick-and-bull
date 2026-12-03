import { NextRequest, NextResponse } from 'next/server'
import { getAdminClient } from '@/lib/admin-supabase'

export const dynamic = 'force-dynamic'

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

function clean(v: unknown, max: number) {
  return typeof v === 'string' ? v.trim().slice(0, max) : ''
}

// POST /api/listing-requests — public "Is this your truck?" form.
// Requests are stored for review in /admin/marketplace; nothing is hidden automatically.
export async function POST(req: NextRequest) {
  let body: Record<string, unknown>
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: 'Invalid request' }, { status: 400 })
  }

  // Honeypot: bots fill every field
  if (clean(body.website, 200)) return NextResponse.json({ ok: true })

  const listing_id = clean(body.listing_id, 64)
  const kind = body.kind === 'claim' ? 'claim' : body.kind === 'remove' ? 'remove' : null
  const name = clean(body.name, 100)
  const contact = clean(body.contact, 200)
  const message = clean(body.message, 1000) || null

  if (!UUID.test(listing_id) || !kind || !name || !contact) {
    return NextResponse.json({ error: 'Please fill in your name and a way to reach you.' }, { status: 400 })
  }

  const supabase = getAdminClient()
  const { error } = await supabase
    .from('listing_requests')
    .insert({ listing_id, kind, name, contact, message })
  if (error) {
    console.error('Listing request failed:', error.message)
    return NextResponse.json({ error: 'Could not send your request. Please call us instead.' }, { status: 500 })
  }
  return NextResponse.json({ ok: true })
}
