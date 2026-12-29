import { getPublicClient } from './supabase'
import type { BoardId } from '@/types/community'
import type { Thread, Post, ListingComment, MemberTruck, Profile } from '@/types/community'
import type { ExternalListing } from '@/types/listing'

import { BOARDS } from './boards'
import { nameSlug } from './slug'
export { BOARDS, boardById } from './boards'

const AUTHOR = 'profiles(id, display_name)'
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
export const isUuid = (s: string) => UUID.test(s)

function db() {
  const c = getPublicClient()
  if (!c) throw new Error('Supabase not configured')
  return c
}

export async function getThreads(opts: { board?: BoardId; limit?: number } = {}): Promise<Thread[]> {
  let q = db().from('threads').select(`*, ${AUTHOR}`).eq('hidden', false)
  if (opts.board) q = q.eq('board', opts.board).order('pinned', { ascending: false })
  const { data, error } = await q.order('last_reply_at', { ascending: false }).limit(opts.limit ?? 50)
  if (error) { console.error('getThreads:', error.message); return [] }
  return data as Thread[]
}

export async function getBoardStats(): Promise<Record<string, { threads: number; latest: Thread | null }>> {
  const threads = await getThreads({ limit: 500 })
  const stats: Record<string, { threads: number; latest: Thread | null }> = {}
  for (const b of BOARDS) stats[b.id] = { threads: 0, latest: null }
  for (const t of threads) {
    const s = stats[t.board]
    if (!s) continue
    s.threads++
    if (!s.latest) s.latest = t
  }
  return stats
}

export async function getThread(id: string): Promise<{ thread: Thread; posts: Post[] } | null> {
  if (!isUuid(id)) return null
  const { data: thread } = await db().from('threads').select(`*, ${AUTHOR}`).eq('id', id).eq('hidden', false).maybeSingle()
  if (!thread) return null
  const { data: posts } = await db()
    .from('posts').select(`*, ${AUTHOR}`).eq('thread_id', id).eq('hidden', false)
    .order('created_at', { ascending: true })
  return { thread: thread as Thread, posts: (posts ?? []) as Post[] }
}

export async function getListingComments(listingId: string): Promise<ListingComment[]> {
  const { data, error } = await db()
    .from('listing_comments').select(`*, ${AUTHOR}`).eq('listing_id', listingId).eq('hidden', false)
    .order('created_at', { ascending: true })
  if (error) { console.error('getListingComments:', error.message); return [] }
  return data as ListingComment[]
}

export async function getMemberTrucks(opts: { userId?: string; limit?: number } = {}): Promise<MemberTruck[]> {
  let q = db().from('member_trucks').select(`*, ${AUTHOR}`).eq('hidden', false)
  if (opts.userId) q = q.eq('user_id', opts.userId)
  const { data, error } = await q.order('created_at', { ascending: false }).limit(opts.limit ?? 50)
  if (error) { console.error('getMemberTrucks:', error.message); return [] }
  return data as MemberTruck[]
}

// First truck per member, used as a "flair" next to their posts
export async function getFlair(userIds: string[]): Promise<Record<string, string>> {
  const ids = [...new Set(userIds)]
  if (ids.length === 0) return {}
  const { data } = await db()
    .from('member_trucks').select('user_id, year, model, created_at').in('user_id', ids).eq('hidden', false)
    .order('created_at', { ascending: true })
  const flair: Record<string, string> = {}
  for (const t of data ?? []) if (!flair[t.user_id]) flair[t.user_id] = `${t.year} ${t.model}`
  return flair
}

// By page address: /members/william-sans. Older links (/members/IDI_Dom,
// /members/William%20Sans) turn into the same slug.
export async function getProfileByName(name: string): Promise<Profile | null> {
  let raw = name
  try { raw = decodeURIComponent(name) } catch { /* use as is */ }
  const slug = nameSlug(raw)
  if (!slug || slug.length > 40) return null
  const { data } = await db().from('profiles').select('*').eq('slug', slug).maybeSingle()
  return (data as Profile) ?? null
}

export async function getMemberActivity(userId: string): Promise<{ threads: Thread[]; posts: (Post & { threads: { id: string; title: string } | null })[] }> {
  const [threads, posts] = await Promise.all([
    db().from('threads').select('*').eq('user_id', userId).eq('hidden', false).order('created_at', { ascending: false }).limit(10),
    db().from('posts').select('*, threads(id, title, hidden)').eq('user_id', userId).eq('hidden', false).order('created_at', { ascending: false }).limit(10),
  ])
  return {
    threads: (threads.data ?? []) as Thread[],
    posts: ((posts.data ?? []) as (Post & { threads: { id: string; title: string; hidden: boolean } | null })[])
      .filter(p => p.threads && !p.threads.hidden),
  }
}

export type Featured =
  | { kind: 'member_truck'; blurb: string | null; truck: MemberTruck }
  | { kind: 'listing'; blurb: string | null; listing: ExternalListing }

// Current Truck of the Week: the newest pick whose truck is still visible
export async function getFeatured(): Promise<Featured | null> {
  const { data: picks } = await db().from('featured_trucks').select('*').order('created_at', { ascending: false }).limit(5)
  for (const p of picks ?? []) {
    if (p.target_type === 'member_truck') {
      const { data } = await db().from('member_trucks').select(`*, ${AUTHOR}`).eq('id', p.target_id).eq('hidden', false).maybeSingle()
      if (data) return { kind: 'member_truck', blurb: p.blurb, truck: data as MemberTruck }
    } else {
      const { data } = await db().from('external_listings').select('*').eq('id', p.target_id).neq('status', 'hidden').maybeSingle()
      if (data) return { kind: 'listing', blurb: p.blurb, listing: data as ExternalListing }
    }
  }
  return null
}

export function timeAgo(iso: string) {
  const s = Math.max(0, (Date.now() - Date.parse(iso)) / 1000)
  if (s < 60) return 'just now'
  if (s < 3600) return `${Math.floor(s / 60)}m ago`
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`
  if (s < 86400 * 7) return `${Math.floor(s / 86400)}d ago`
  return new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
}
