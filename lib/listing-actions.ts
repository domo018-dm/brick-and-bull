'use server'

import { randomUUID } from 'crypto'
import { revalidatePath } from 'next/cache'
import { getAdminClient } from './admin-supabase'
import { getViewer, requireMember } from './auth'
import { uploadToCloudinary } from './cloudinary'
import { lookupZip } from './geo'
import { isUuid } from './community'
import type { ListingContact } from '@/types/listing'

// Sellers listing their own trucks. Everything is written with the service role
// after checking who's signed in; contact details go to listing_contacts, which
// the public key can't read.

const MAX_ACTIVE = 3        // live listings per seller
const MAX_NEW_PER_DAY = 5
const MAX_PHOTOS = 12
const MAX_VIDEOS = 3
const PHOTO_FOLDER = 'bb-sellers'

const CABS = ['regular', 'extended', 'crew'] as const
const BEDS = ['short', 'long', 'flatbed'] as const
const TRANSMISSIONS = ['automatic', 'manual'] as const

function text(fd: FormData, key: string, max: number) {
  const v = fd.get(key)
  return typeof v === 'string' ? v.replace(/\r\n/g, '\n').trim().slice(0, max) : ''
}

function pick<T extends string>(v: string, allowed: readonly T[]): T | null {
  return (allowed as readonly string[]).includes(v) ? (v as T) : null
}

function wholeNumber(v: string): number | null {
  const n = Number(v.replace(/[$,\s]/g, ''))
  return v && Number.isFinite(n) && n >= 0 ? Math.round(n) : null
}

/** YouTube link (watch, youtu.be, shorts, embed, live) → its 11-character id */
function youtubeId(url: string): string | null {
  const m = url.match(/(?:youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|embed\/|live\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/)
  return m ? m[1] : null
}

/** US phone → (786) 555-0100, or null if it isn't 10 digits */
function usPhone(v: string): string | null {
  let d = v.replace(/\D/g, '')
  if (d.length === 11 && d.startsWith('1')) d = d.slice(1)
  return d.length === 10 ? `(${d.slice(0, 3)}) ${d.slice(3, 6)}-${d.slice(6)}` : null
}

// Only photos uploaded through uploadListingPhotoAction (our Cloudinary, sellers' folder)
function isOurPhoto(url: string) {
  const cloud = process.env.CLOUDINARY_CLOUD_NAME
  return typeof url === 'string' && !!cloud &&
    url.startsWith(`https://res.cloudinary.com/${cloud}/image/upload/`) && url.includes(`/${PHOTO_FOLDER}/`)
}

function revalidate(id?: string) {
  revalidatePath('/')
  revalidatePath('/account')
  if (id) revalidatePath(`/truck/${id}`)
}

// ── Photos ────────────────────────────────────────────────────────────────────

// One photo at a time (already shrunk in the browser), so a dozen photos never
// hit the request size limit. Returns the hosted URL for the form to keep.
export async function uploadListingPhotoAction(fd: FormData): Promise<{ error: string } | { url: string }> {
  try {
    await requireMember()
    const photo = fd.get('photo')
    if (!(photo instanceof Blob) || photo.size === 0) return { error: 'No photo received.' }
    if (!/^image\/(jpeg|png|webp)$/.test(photo.type)) return { error: 'Photos must be JPEG, PNG or WebP.' }
    if (photo.size > 4 * 1024 * 1024) return { error: 'That photo is too large (max 4 MB).' }
    return { url: await uploadToCloudinary(photo, PHOTO_FOLDER) }
  } catch (e) {
    return { error: (e as Error).message || 'Upload failed.' }
  }
}

// ── Create / edit ─────────────────────────────────────────────────────────────

export async function saveListingAction(
  listingId: string | null,
  fd: FormData,
): Promise<{ error: string } | { id: string }> {
  try {
    const viewer = await requireMember()
    const supabase = getAdminClient()

    const year = Number(text(fd, 'year', 4))
    if (!Number.isInteger(year) || year < 1980 || year > 1997) return { error: 'Year must be 1980–1997.' }
    const model = pick(text(fd, 'model', 10), ['F-150', 'F-250', 'F-350'] as const)
    if (!model) return { error: 'Pick F-150, F-250 or F-350.' }

    const price = wholeNumber(text(fd, 'price', 12))
    if (price === null || price < 100 || price > 1_000_000) return { error: 'Enter an asking price.' }
    const milesRaw = text(fd, 'miles', 12)
    const miles = milesRaw ? wholeNumber(milesRaw) : null
    if (milesRaw && (miles === null || miles > 3_000_000)) return { error: 'Mileage should be a number.' }

    const city = text(fd, 'city', 80)
    const state = text(fd, 'state', 2).toUpperCase()
    const zip = text(fd, 'zip', 5)
    if (!city) return { error: 'Enter the city the truck is in.' }
    if (!/^[A-Z]{2}$/.test(state)) return { error: 'Pick the state the truck is in.' }
    // ZIP isn't stored; when editing, a blank ZIP keeps the current location
    const point = zip ? lookupZip(zip) : null
    if (!point && (zip || !listingId)) return { error: 'Enter the 5-digit ZIP code the truck is in.' }

    const description = text(fd, 'description', 5000)
    if (description.length < 20) return { error: 'Tell buyers a little about the truck (a few sentences).' }

    let photos: string[] = []
    try { photos = JSON.parse(text(fd, 'photos', 20_000) || '[]') } catch { /* checked below */ }
    if (!Array.isArray(photos) || !photos.every(isOurPhoto)) return { error: 'Something went wrong with the photos. Try adding them again.' }
    photos = [...new Set(photos)].slice(0, MAX_PHOTOS)
    if (photos.length === 0) return { error: 'Add at least one photo.' }

    const videos: string[] = []
    for (const v of fd.getAll('video')) {
      if (typeof v !== 'string' || !v.trim()) continue
      const id = youtubeId(v.trim())
      if (!id) return { error: `"${v.trim().slice(0, 60)}" isn't a YouTube link.` }
      if (!videos.includes(id)) videos.push(id)
    }
    if (videos.length > MAX_VIDEOS) return { error: `Up to ${MAX_VIDEOS} videos.` }

    const phoneRaw = text(fd, 'phone', 30)
    const phone = phoneRaw ? usPhone(phoneRaw) : null
    if (phoneRaw && !phone) return { error: 'Phone should be a 10-digit US number.' }
    const email = text(fd, 'email', 200) || null
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { error: 'That email doesn’t look right.' }
    const urlRaw = text(fd, 'url', 500)
    let url: string | null = null
    if (urlRaw) {
      try {
        const u = new URL(urlRaw)
        if (u.protocol !== 'https:') throw new Error()
        url = u.toString()
      } catch { return { error: 'The listing link should start with https://' } }
    }
    if (!phone && !email && !url) return { error: 'Give buyers at least one way to reach you.' }
    const contact: ListingContact = { phone, texts_ok: fd.get('texts_ok') === 'on', email, url }

    const now = new Date().toISOString()
    const fields = {
      year, model, price, miles, city, state,
      ...(point ? { lat: point.lat, lng: point.lng } : {}),
      cab:          pick(text(fd, 'cab', 20), CABS),
      bed:          pick(text(fd, 'bed', 20), BEDS),
      engine:       text(fd, 'engine', 80) || null,
      fuel:         pick(text(fd, 'fuel', 10), ['diesel', 'gas'] as const) ?? 'unknown',
      drive:        pick(text(fd, 'drive', 10), ['4x4', '2wd'] as const) ?? 'unknown',
      transmission: pick(text(fd, 'transmission', 20), TRANSMISSIONS),
      title_status: pick(text(fd, 'title_status', 10), ['clean', 'rebuilt', 'none'] as const) ?? 'unknown',
      runs:         pick(text(fd, 'runs', 5), ['yes', 'no'] as const) ?? 'unknown',
      description,
      summary:      description.replace(/\s+/g, ' ').slice(0, 600),
      photos,
      photo_url:    photos[0],
      videos,
      updated_at:   now,
    }

    let id = listingId
    if (id) {
      if (!isUuid(id)) return { error: 'Listing not found.' }
      const { data, error } = await supabase.from('external_listings').update(fields)
        .eq('id', id).eq('user_id', viewer.id).eq('source', 'owner').neq('status', 'hidden').select('id')
      if (error) return { error: error.message }
      if (!data?.length) return { error: 'You can only edit your own live listings.' }
    } else {
      const since = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString()
      const [live, recent] = await Promise.all([
        supabase.from('external_listings').select('id', { count: 'exact', head: true })
          .eq('user_id', viewer.id).eq('source', 'owner').neq('status', 'hidden'),
        supabase.from('external_listings').select('id', { count: 'exact', head: true })
          .eq('user_id', viewer.id).eq('source', 'owner').gte('first_seen_at', since),
      ])
      if ((live.count ?? 0) >= MAX_ACTIVE) return { error: `You can have ${MAX_ACTIVE} trucks listed at once. Mark one sold first.` }
      if ((recent.count ?? 0) >= MAX_NEW_PER_DAY) return { error: 'That’s a lot of listings for one day. Try again tomorrow.' }

      const { data, error } = await supabase.from('external_listings').insert({
        ...fields,
        source: 'owner',
        source_id: `owner-${randomUUID()}`,
        source_url: null,
        user_id: viewer.id,
        status: 'active',
        first_seen_at: now,
        last_seen_at: now,
      }).select('id').single()
      if (error) return { error: error.message }
      id = data.id as string
    }

    const { error: cErr } = await supabase.from('listing_contacts').upsert({ listing_id: id, ...contact })
    if (cErr) return { error: cErr.message }

    revalidate(id)
    return { id }
  } catch (e) {
    return { error: (e as Error).message || 'Something went wrong.' }
  }
}

// ── Sold / remove ─────────────────────────────────────────────────────────────

export async function closeListingAction(id: string, reason: 'sold' | 'removed'): Promise<{ error: string } | { success: true }> {
  try {
    const viewer = await getViewer()
    if (!viewer) return { error: 'Sign in first.' }
    if (!isUuid(id)) return { error: 'Listing not found.' }
    const { data, error } = await getAdminClient().from('external_listings')
      .update({ status: 'hidden', sold_at: reason === 'sold' ? new Date().toISOString() : null, updated_at: new Date().toISOString() })
      .eq('id', id).eq('user_id', viewer.id).eq('source', 'owner').select('id')
    if (error) return { error: error.message }
    if (!data?.length) return { error: 'You can only change your own listings.' }
    revalidate(id)
    return { success: true }
  } catch (e) {
    return { error: (e as Error).message }
  }
}

// ── Contact ───────────────────────────────────────────────────────────────────

// Fetched when a buyer taps "Message seller", so numbers aren't sitting in the page for scrapers
export async function getListingContactAction(id: string): Promise<{ error: string } | ListingContact> {
  if (!isUuid(id)) return { error: 'Listing not found.' }
  const supabase = getAdminClient()
  const { data: listing } = await supabase.from('external_listings').select('id, status, source').eq('id', id).maybeSingle()
  if (!listing || listing.status === 'hidden' || listing.source !== 'owner') return { error: 'This truck is no longer listed.' }
  const { data } = await supabase.from('listing_contacts').select('phone, texts_ok, email, url').eq('listing_id', id).maybeSingle()
  if (!data) return { error: 'The seller didn’t leave contact details.' }
  return data as ListingContact
}
