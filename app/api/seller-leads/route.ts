import { NextRequest, NextResponse } from 'next/server'
import { getAdminClient } from '@/lib/admin-supabase'

export const dynamic = 'force-dynamic'

function clean(v: unknown, max: number) {
  return typeof v === 'string' ? v.trim().slice(0, max) : ''
}

// POST /api/seller-leads — public "List yours free" form. Reviewed in /admin/marketplace.
export async function POST(req: NextRequest) {
  let body: Record<string, unknown>
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: 'Invalid request' }, { status: 400 })
  }

  // Honeypot: bots fill every field
  if (clean(body.website, 200)) return NextResponse.json({ ok: true })

  const lead = {
    year:    clean(body.year, 10) || null,
    model:   clean(body.model, 40) || null,
    state:   clean(body.state, 20) || null,
    price:   clean(body.price, 20) || null,
    name:    clean(body.name, 100),
    contact: clean(body.contact, 200),
    notes:   clean(body.notes, 2000) || null,
  }
  if (!lead.name || !lead.contact) {
    return NextResponse.json({ error: 'Please add your name and a way to reach you.' }, { status: 400 })
  }

  const { error } = await getAdminClient().from('seller_leads').insert(lead)
  if (error) {
    console.error('Seller lead failed:', error.message)
    return NextResponse.json({ error: 'Could not send. Please try again later.' }, { status: 500 })
  }
  return NextResponse.json({ ok: true })
}
