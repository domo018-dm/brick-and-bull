import { timingSafeEqual } from 'crypto'
import { NextRequest, NextResponse } from 'next/server'
import { getAdminClient } from './admin-supabase'
import { uploadToCloudinary } from './cloudinary'
import { lookupPlace } from './geo'
import type { ExternalListing } from '@/types/listing'

export const MAX_BATCH = 100
const MAY_BE_SOLD_DAYS = 14
const HIDE_DAYS = 30
const MAX_PHOTO_BYTES = 10 * 1024 * 1024
const PHOTO_CONCURRENCY = 5

// ── Auth ──────────────────────────────────────────────────────────────────────

// Returns a 401/500 response if the request is not authorized, otherwise null.
export function checkIngestAuth(req: NextRequest): NextResponse | null {
  const secret = process.env.INGEST_SECRET
  if (!secret) return NextResponse.json({ error: 'INGEST_SECRET not configured' }, { status: 500 })

  const header = req.headers.get('authorization') ?? ''
  const token = header.startsWith('Bearer ') ? header.slice(7).trim() : ''
  const a = Buffer.from(token)
  const b = Buffer.from(secret)
  if (a.length !== b.length || !timingSafeEqual(a, b)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }
  return null
}

// ── Validation ────────────────────────────────────────────────────────────────

type ListingInput = Omit<
  ExternalListing,
  'id' | 'photo_url' | 'first_seen_at' | 'last_seen_at' | 'status' | 'hidden_by_admin'
>

type Parsed = { ok: true; value: ListingInput; photoSource: string | null; photoIssue: string | null } | { ok: false; reason: string }

function str(v: unknown, max: number): string | null {
  if (v === null || v === undefined) return null
  if (typeof v !== 'string' && typeof v !== 'number') return null
  const s = String(v).replace(/\s+/g, ' ').trim()
  return s ? s.slice(0, max) : null
}

function num(v: unknown): number | null {
  if (v === null || v === undefined || v === '') return null
  const n = typeof v === 'number' ? v : Number(String(v).replace(/[$,\s]/g, ''))
  return Number.isFinite(n) ? n : null
}

function oneOf<T extends string>(v: unknown, allowed: readonly T[], fallback: T, aliases: Record<string, T> = {}): T {
  const s = typeof v === 'string' ? v.trim().toLowerCase() : ''
  if ((allowed as readonly string[]).includes(s)) return s as T
  return aliases[s] ?? fallback
}

function httpsUrl(v: unknown): URL | null {
  if (typeof v !== 'string') return null
  try {
    const u = new URL(v.trim())
    return u.protocol === 'https:' ? u : null
  } catch {
    return null
  }
}

function isFacebookHost(host: string) {
  return host === 'facebook.com' || host.endsWith('.facebook.com')
}

// Reject hosts that could point the server at internal addresses
function isPublicHost(host: string) {
  if (host === 'localhost' || host.endsWith('.local') || host.endsWith('.internal')) return false
  if (/^[\d.]+$/.test(host) || host.includes(':') || host.startsWith('[')) return false
  return host.includes('.')
}

function normalizeModel(v: unknown): ListingInput['model'] | null {
  const s = typeof v === 'string' ? v.toUpperCase().replace(/[\s-]/g, '') : ''
  if (s === 'F150') return 'F-150'
  if (s === 'F250') return 'F-250'
  if (s === 'F350') return 'F-350'
  return null
}

export function parseListing(raw: unknown): Parsed {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return { ok: false, reason: 'not an object' }
  const r = raw as Record<string, unknown>

  const source = r.source === undefined ? 'facebook' : r.source
  if (source !== 'facebook') return { ok: false, reason: 'source must be "facebook"' }

  const source_id = str(r.source_id, 100)
  if (!source_id) return { ok: false, reason: 'source_id required' }

  const sourceUrl = httpsUrl(r.source_url)
  if (!sourceUrl || !isFacebookHost(sourceUrl.hostname)) {
    return { ok: false, reason: 'source_url must be an https facebook.com URL' }
  }

  const year = num(r.year)
  if (year === null || !Number.isInteger(year) || year < 1980 || year > 1997) {
    return { ok: false, reason: 'year must be 1980–1997' }
  }

  const model = normalizeModel(r.model)
  if (!model) return { ok: false, reason: 'model must be F-150, F-250 or F-350' }

  const priceN = num(r.price)
  const price = priceN !== null && priceN >= 0 && priceN <= 1_000_000 ? Math.round(priceN) : null

  const stateRaw = str(r.state, 20)
  const state = stateRaw && /^[A-Za-z]{2}$/.test(stateRaw) ? stateRaw.toUpperCase() : null

  const city = str(r.city, 80)
  // Coordinates from the scraper if it sent them, otherwise the town's centre
  const latIn = num(r.lat)
  const lngIn = num(r.lng)
  const sent = latIn !== null && lngIn !== null && latIn >= -90 && latIn <= 90 && lngIn >= -180 && lngIn <= 180
  const point = sent ? { lat: latIn, lng: lngIn } : lookupPlace(city, state)

  const photo = httpsUrl(r.photo_url)
  const photoSource = photo && isPublicHost(photo.hostname) ? photo.toString() : null
  const photoIssue = photoSource || r.photo_url === undefined || r.photo_url === null || r.photo_url === ''
    ? null
    : 'photo_url must be a public https image URL (will try og:image instead)'

  return {
    ok: true,
    photoSource,
    photoIssue,
    value: {
      source: 'facebook',
      source_id,
      source_url: sourceUrl.toString(),
      year,
      model,
      cab:          str(r.cab, 60),
      bed:          str(r.bed, 60),
      engine:       str(r.engine, 80),
      fuel:         oneOf(r.fuel, ['diesel', 'gas', 'unknown'] as const, 'unknown', { gasoline: 'gas', petrol: 'gas' }),
      drive:        oneOf(r.drive, ['4x4', '2wd', 'unknown'] as const, 'unknown', { '4×4': '4x4', '4wd': '4x4', '4x2': '2wd', '4×2': '2wd', rwd: '2wd' }),
      transmission: str(r.transmission, 80),
      price,
      city,
      state,
      lat:          point?.lat ?? null,
      lng:          point?.lng ?? null,
      title_status: oneOf(r.title_status, ['clean', 'rebuilt', 'none', 'unknown'] as const, 'unknown', { salvage: 'rebuilt', 'no title': 'none' }),
      runs:         oneOf(r.runs, ['yes', 'no', 'unknown'] as const, 'unknown', { true: 'yes', false: 'no' }),
      summary:      str(r.summary, 600),
    },
  }
}

// ── Photos ────────────────────────────────────────────────────────────────────

// Download the (short-lived) Facebook image and re-host it on our Cloudinary.
async function rehostPhoto(sourceId: string, url: string): Promise<string> {
  const res = await fetch(url, {
    signal: AbortSignal.timeout(15_000),
    headers: { 'User-Agent': BROWSER_UA },
  })
  if (!res.ok) throw new Error(`photo download failed: ${res.status}`)
  const type = res.headers.get('content-type') ?? ''
  if (!type.startsWith('image/')) throw new Error(`photo is not an image (${type || 'no type'})`)
  const blob = await res.blob()
  if (blob.size === 0 || blob.size > MAX_PHOTO_BYTES) throw new Error('photo size out of range')

  const publicId = 'fb-' + sourceId.replace(/[^A-Za-z0-9_-]/g, '_')
  return uploadToCloudinary(blob, 'bb-marketplace', { public_id: publicId, overwrite: 'true' })
}

async function mapLimit<T>(items: T[], limit: number, fn: (item: T) => Promise<void>) {
  let i = 0
  const workers = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (i < items.length) await fn(items[i++])
  })
  await Promise.all(workers)
}

// ── Ingest ────────────────────────────────────────────────────────────────────

export interface IngestResult {
  created: number
  updated: number
  skipped: number
  photos_uploaded: number
  photos_failed: number
  photo_errors: { source_id: string; reason: string }[]
  photo_backfill_queued: number
  expired: { may_be_sold: number; hidden: number }
  errors: { index: number; source_id: string | null; reason: string }[]
}

// Returns the result plus the source_ids still without a photo, for the
// og:image fallback to process after the response is sent.
export async function ingestListings(items: unknown[]): Promise<IngestResult & { needPhoto: string[] }> {
  const supabase = getAdminClient()
  const now = new Date().toISOString()
  const result: IngestResult = {
    created: 0, updated: 0, skipped: 0, photos_uploaded: 0, photos_failed: 0, photo_errors: [], photo_backfill_queued: 0,
    expired: { may_be_sold: 0, hidden: 0 }, errors: [],
  }

  // 1. Look up what we already have, so updates can merge with stored values
  const rawIds = items
    .map(raw => (raw && typeof raw === 'object' ? (raw as Record<string, unknown>).source_id : null))
    .filter((v): v is string => typeof v === 'string' && v.trim() !== '')
    .map(v => v.trim().slice(0, 100))
  const existing = new Map<string, Record<string, unknown> & { photo_url: string | null; hidden_by_admin: boolean }>()
  if (rawIds.length > 0) {
    const { data, error } = await supabase
      .from('external_listings')
      .select('*')
      .in('source_id', [...new Set(rawIds)])
    if (error) throw new Error(error.message)
    for (const row of data ?? []) existing.set(row.source_id, row)
  }

  // 2. Validate, drop duplicates within the batch.
  // For a listing we already have, only the fields sent are changed (missing or
  // null fields keep their stored value), so { "source_id": "..." } alone just
  // marks the listing as still seen.
  const valid: { index: number; value: ListingInput; photoSource: string | null; photoIssue: string | null }[] = []
  const seen = new Set<string>()
  items.forEach((raw, index) => {
    const rawObj = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw as Record<string, unknown> : null
    const rawId = typeof rawObj?.source_id === 'string' ? rawObj.source_id.trim().slice(0, 100) : null
    const prev = rawId ? existing.get(rawId) : undefined
    let input: unknown = raw
    if (prev && rawObj) {
      const { photo_url: _stored, ...base } = prev
      const sent = Object.fromEntries(Object.entries(rawObj).filter(([, v]) => v !== null && v !== undefined && v !== ''))
      input = { ...base, ...sent }
    }
    const p = parseListing(input)
    if (!p.ok) {
      result.skipped++
      result.errors.push({ index, source_id: rawId, reason: p.reason })
      return
    }
    if (seen.has(p.value.source_id)) {
      result.skipped++
      result.errors.push({ index, source_id: p.value.source_id, reason: 'duplicate source_id in batch' })
      return
    }
    seen.add(p.value.source_id)
    valid.push({ index, ...p })
  })

  // 3. Upload photos for listings that don't have one yet
  const photos = new Map<string, string>()
  const needPhoto = valid.filter(v => v.photoSource && !existing.get(v.value.source_id)?.photo_url)
  for (const v of valid) {
    if (!v.photoSource && v.photoIssue && !existing.get(v.value.source_id)?.photo_url) {
      result.photo_errors.push({ source_id: v.value.source_id, reason: v.photoIssue })
    }
  }
  await mapLimit(needPhoto, PHOTO_CONCURRENCY, async v => {
    try {
      photos.set(v.value.source_id, await rehostPhoto(v.value.source_id, v.photoSource!))
      result.photos_uploaded++
    } catch (e) {
      result.photos_failed++
      result.photo_errors.push({ source_id: v.value.source_id, reason: (e as Error).message })
      console.error(`Photo upload failed for ${v.value.source_id}:`, (e as Error).message)
    }
  })

  // 4. Upsert
  const rows: Record<string, unknown>[] = []
  for (const v of valid) {
    const prev = existing.get(v.value.source_id)
    if (prev?.hidden_by_admin) {
      result.skipped++
      result.errors.push({ index: v.index, source_id: v.value.source_id, reason: 'hidden by admin' })
      continue
    }
    const photo = photos.get(v.value.source_id)
    rows.push({
      ...v.value,
      ...(photo ? { photo_url: photo } : {}),
      last_seen_at: now,
      status: 'active',
    })
    if (prev) result.updated++
    else result.created++
  }

  if (rows.length > 0) {
    // Rows are upserted one shape at a time so that rows without a new photo
    // never overwrite an existing photo_url with null.
    const withPhoto = rows.filter(r => 'photo_url' in r)
    const withoutPhoto = rows.filter(r => !('photo_url' in r))
    for (const batch of [withPhoto, withoutPhoto]) {
      if (batch.length === 0) continue
      const { error } = await supabase
        .from('external_listings')
        .upsert(batch, { onConflict: 'source_id' })
      if (error) throw new Error(error.message)
    }
  }

  // 5. Expiry
  result.expired = await expireListings()

  const needPhotoIds = rows
    .filter(r => !('photo_url' in r) && !existing.get(r.source_id as string)?.photo_url)
    .map(r => r.source_id as string)
  result.photo_backfill_queued = needPhotoIds.length
  return { ...result, needPhoto: needPhotoIds }
}

// ── og:image fallback ─────────────────────────────────────────────────────────

const BROWSER_UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36'
const FB_CRAWLER_UA = 'facebookexternalhit/1.1'

function decodeEntities(s: string) {
  return s
    .replace(/&amp;/g, '&')
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCharCode(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d) => String.fromCharCode(Number(d)))
    .replace(/&quot;/g, '"')
}

function extractOgImage(html: string): string | null {
  for (const tag of html.match(/<meta\b[^>]*>/gi) ?? []) {
    if (!/(property|name)\s*=\s*["']og:image(:secure_url|:url)?["']/i.test(tag)) continue
    const m = tag.match(/content\s*=\s*"([^"]*)"/i) ?? tag.match(/content\s*=\s*'([^']*)'/i)
    if (!m) continue
    const url = httpsUrl(decodeEntities(m[1]))
    if (url && isPublicHost(url.hostname)) return url.toString()
  }
  return null
}

async function fetchOgImage(sourceUrl: string, ua: string): Promise<{ image: string | null; status: string }> {
  try {
    const res = await fetch(sourceUrl, {
      signal: AbortSignal.timeout(15_000),
      redirect: 'follow',
      headers: { 'User-Agent': ua, 'Accept': 'text/html,application/xhtml+xml', 'Accept-Language': 'en-US,en;q=0.9' },
    })
    if (!res.ok) return { image: null, status: `HTTP ${res.status}` }
    const html = await res.text()
    const image = extractOgImage(html)
    if (image) return { image, status: 'ok' }
    if (/login|log in to facebook/i.test(html.slice(0, 20000)) && new URL(res.url).pathname.includes('login')) {
      return { image: null, status: 'redirected to login' }
    }
    return { image: null, status: 'no og:image' }
  } catch (e) {
    return { image: null, status: (e as Error).name === 'TimeoutError' ? 'timeout' : (e as Error).message }
  }
}

async function findOgImage(sourceUrl: string): Promise<{ image: string | null; reason: string }> {
  const first = await fetchOgImage(sourceUrl, BROWSER_UA)
  if (first.image) return { image: first.image, reason: 'browser UA' }
  const second = await fetchOgImage(sourceUrl, FB_CRAWLER_UA)
  if (second.image) return { image: second.image, reason: 'crawler UA' }
  return { image: null, reason: `browser UA: ${first.status}; crawler UA: ${second.status}` }
}

export interface BackfillResult {
  attempted: number
  got: number
  failed: number
  failures: { source_id: string; reason: string }[]
}

// Finds photos via the listing page's og:image for listings without one.
// With sourceIds, only those listings; otherwise every listing missing a photo.
// Never throws for a single listing; a failed one is retried on its next ingest.
export async function backfillPhotos(sourceIds?: string[]): Promise<BackfillResult> {
  const supabase = getAdminClient()
  const result: BackfillResult = { attempted: 0, got: 0, failed: 0, failures: [] }
  if (sourceIds && sourceIds.length === 0) return result

  let query = supabase
    .from('external_listings')
    .select('source_id, source_url')
    .is('photo_url', null)
    .neq('status', 'hidden')
  if (sourceIds) query = query.in('source_id', sourceIds)
  const { data, error } = await query
  if (error) throw new Error(error.message)

  const todo = data ?? []
  result.attempted = todo.length
  await mapLimit(todo, PHOTO_CONCURRENCY, async row => {
    try {
      const og = await findOgImage(row.source_url)
      if (!og.image) throw new Error(og.reason)
      const url = await rehostPhoto(row.source_id, og.image)
      const { error: upErr } = await supabase
        .from('external_listings')
        .update({ photo_url: url })
        .eq('source_id', row.source_id)
        .is('photo_url', null)
      if (upErr) throw new Error(upErr.message)
      result.got++
    } catch (e) {
      result.failed++
      result.failures.push({ source_id: row.source_id, reason: (e as Error).message })
      console.error(`og:image photo failed for ${row.source_id}:`, (e as Error).message)
    }
  })
  return result
}

export async function expireListings(): Promise<{ may_be_sold: number; hidden: number }> {
  const supabase = getAdminClient()
  const day = 24 * 60 * 60 * 1000
  const hideBefore = new Date(Date.now() - HIDE_DAYS * day).toISOString()
  const soldBefore = new Date(Date.now() - MAY_BE_SOLD_DAYS * day).toISOString()

  const hidden = await supabase
    .from('external_listings')
    .update({ status: 'hidden' })
    .neq('status', 'hidden')
    .lt('last_seen_at', hideBefore)
    .select('id')
  if (hidden.error) throw new Error(hidden.error.message)

  const sold = await supabase
    .from('external_listings')
    .update({ status: 'may_be_sold' })
    .eq('status', 'active')
    .lt('last_seen_at', soldBefore)
    .select('id')
  if (sold.error) throw new Error(sold.error.message)

  return { may_be_sold: sold.data.length, hidden: hidden.data.length }
}

// All source_ids, plus the visible listings that still need a photo
export async function getKnownSourceIds(): Promise<{ source_ids: string[]; missing_photo: string[] }> {
  const supabase = getAdminClient()
  const source_ids: string[] = []
  const missing_photo: string[] = []
  const page = 1000
  for (let from = 0; ; from += page) {
    const { data, error } = await supabase
      .from('external_listings')
      .select('source_id, photo_url, status')
      .order('source_id')
      .range(from, from + page - 1)
    if (error) throw new Error(error.message)
    for (const r of data) {
      source_ids.push(r.source_id)
      if (!r.photo_url && r.status !== 'hidden') missing_photo.push(r.source_id)
    }
    if (data.length < page) break
  }
  return { source_ids, missing_photo }
}

// Upload a photo file for a listing, replacing any existing one. Null if unknown source_id.
export async function setListingPhoto(sourceId: string, photo: Blob) {
  const supabase = getAdminClient()
  const { data: found, error: findErr } = await supabase
    .from('external_listings')
    .select('id')
    .eq('source_id', sourceId)
    .maybeSingle()
  if (findErr) throw new Error(findErr.message)
  if (!found) return null

  const publicId = 'fb-' + sourceId.replace(/[^A-Za-z0-9_-]/g, '_')
  const url = await uploadToCloudinary(photo, 'bb-marketplace', { public_id: publicId, overwrite: 'true', invalidate: 'true' })
  const { error } = await supabase.from('external_listings').update({ photo_url: url }).eq('id', found.id)
  if (error) throw new Error(error.message)
  return { source_id: sourceId, photo_url: url }
}

export async function setListingHidden(sourceId: string, hide: boolean) {
  const supabase = getAdminClient()
  const updates = hide
    ? { status: 'hidden', hidden_by_admin: true }
    : { status: 'active', hidden_by_admin: false, last_seen_at: new Date().toISOString() }
  const { data, error } = await supabase
    .from('external_listings')
    .update(updates)
    .eq('source_id', sourceId)
    .select('source_id, status')
  if (error) throw new Error(error.message)
  return data[0] ?? null
}
