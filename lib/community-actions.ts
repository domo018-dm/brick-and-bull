'use server'

import { redirect } from 'next/navigation'
import { revalidatePath } from 'next/cache'
import { getAdminClient } from './admin-supabase'
import { getServerSupabase, getViewer, requireMember } from './auth'
import { uploadToCloudinary } from './cloudinary'
import { isUuid } from './community'
import { BOARDS } from './boards'
import { memberHref, normalizeName, isValidName, NAME_HELP } from './slug'
import type { ReportTarget } from '@/types/community'

type Result = { error: string } | { success: true }

function text(formData: FormData, key: string, max: number) {
  const v = formData.get(key)
  return typeof v === 'string' ? v.replace(/\r\n/g, '\n').trim().slice(0, max) : ''
}

function fail(e: unknown): { error: string } {
  return { error: (e as Error).message || 'Something went wrong.' }
}

// Optional photo from a form: jpeg/png/webp, already shrunk in the browser
async function uploadPhoto(formData: FormData, folder: string): Promise<string | null> {
  const photo = formData.get('photo')
  if (!(photo instanceof Blob) || photo.size === 0) return null
  if (!/^image\/(jpeg|png|webp)$/.test(photo.type)) throw new Error('Photo must be a JPEG, PNG or WebP image.')
  if (photo.size > 4 * 1024 * 1024) throw new Error('Photo is too large (max 4 MB).')
  return uploadToCloudinary(photo, folder)
}

// Simple per-member rate limits, counted from what's already in the database
async function checkRate(userId: string, kind: 'thread' | 'reply') {
  const supabase = getAdminClient()
  const since = (mins: number) => new Date(Date.now() - mins * 60_000).toISOString()
  if (kind === 'thread') {
    const { count } = await supabase.from('threads').select('id', { count: 'exact', head: true })
      .eq('user_id', userId).gte('created_at', since(60))
    if ((count ?? 0) >= 3) throw new Error('You can start 3 threads an hour. Try again a bit later.')
  }
  const [posts, comments] = await Promise.all([
    supabase.from('posts').select('id', { count: 'exact', head: true }).eq('user_id', userId).gte('created_at', since(10)),
    supabase.from('listing_comments').select('id', { count: 'exact', head: true }).eq('user_id', userId).gte('created_at', since(10)),
  ])
  if ((posts.count ?? 0) + (comments.count ?? 0) >= 10) {
    throw new Error("You're posting fast. Give it a few minutes.")
  }
}

// ── Account ───────────────────────────────────────────────────────────────────

export async function signOutAction() {
  const supabase = await getServerSupabase()
  await supabase.auth.signOut()
  redirect('/community')
}

export async function saveProfileAction(formData: FormData): Promise<Result> {
  try {
    const viewer = await getViewer()
    if (!viewer) return { error: 'Sign in first.' }
    const display_name = normalizeName(text(formData, 'display_name', 60))
    if (!isValidName(display_name)) {
      return { error: `Display name: ${NAME_HELP}.` }
    }
    const stateRaw = text(formData, 'state', 2).toUpperCase()
    const state = /^[A-Z]{2}$/.test(stateRaw) ? stateRaw : null
    const bio = text(formData, 'bio', 500) || null

    const { error } = await getAdminClient()
      .from('profiles')
      .upsert({ id: viewer.id, display_name, state, bio }, { onConflict: 'id' })
    if (error) {
      if (error.code === '23505') return { error: 'That display name (or one too close to it) is taken.' }
      return { error: error.message }
    }
    revalidatePath('/account')
    return { success: true }
  } catch (e) {
    return fail(e)
  }
}

// ── Member trucks ─────────────────────────────────────────────────────────────

export async function addTruckAction(formData: FormData): Promise<Result> {
  try {
    const viewer = await requireMember()
    const supabase = getAdminClient()
    const { count } = await supabase.from('member_trucks').select('id', { count: 'exact', head: true })
      .eq('user_id', viewer.id).eq('hidden', false)
    if ((count ?? 0) >= 10) return { error: 'You can show up to 10 trucks.' }

    const year = Number(text(formData, 'year', 4))
    if (!Number.isInteger(year) || year < 1980 || year > 1997) return { error: 'Year must be 1980–1997.' }
    const model = text(formData, 'model', 30)
    if (!model) return { error: 'Model is required.' }

    const photo_url = await uploadPhoto(formData, 'bb-members')
    const { error } = await supabase.from('member_trucks').insert({
      user_id: viewer.id,
      year,
      model,
      engine:   text(formData, 'engine', 60) || null,
      drive:    text(formData, 'drive', 10) || null,
      nickname: text(formData, 'nickname', 60) || null,
      story:    text(formData, 'story', 2000) || null,
      photo_url,
    })
    if (error) return { error: error.message }
    revalidatePath('/account')
    revalidatePath(memberHref(viewer.profile.display_name))
    revalidatePath('/community')
    return { success: true }
  } catch (e) {
    return fail(e)
  }
}

// ── Forum ─────────────────────────────────────────────────────────────────────

export async function createThreadAction(formData: FormData): Promise<{ error: string } | { id: string }> {
  try {
    const viewer = await requireMember()
    const board = text(formData, 'board', 20)
    if (!BOARDS.some(b => b.id === board)) return { error: 'Pick a board.' }
    const title = text(formData, 'title', 120)
    const body = text(formData, 'body', 5000)
    if (title.length < 4) return { error: 'Give your thread a title.' }
    if (body.length < 2) return { error: 'Write something in the post.' }
    await checkRate(viewer.id, 'thread')

    const photo_url = await uploadPhoto(formData, 'bb-community')
    const { data, error } = await getAdminClient()
      .from('threads')
      .insert({ board, user_id: viewer.id, title, body, photo_url })
      .select('id')
      .single()
    if (error) return { error: error.message }
    revalidatePath('/community')
    revalidatePath(`/community/${board}`)
    revalidatePath('/')
    return { id: data.id }
  } catch (e) {
    return fail(e)
  }
}

export async function replyAction(threadId: string, formData: FormData): Promise<Result> {
  try {
    const viewer = await requireMember()
    if (!isUuid(threadId)) return { error: 'Thread not found.' }
    const body = text(formData, 'body', 5000)
    if (body.length < 2) return { error: 'Write something first.' }
    await checkRate(viewer.id, 'reply')

    const supabase = getAdminClient()
    const { data: thread } = await supabase.from('threads').select('id, board, hidden').eq('id', threadId).maybeSingle()
    if (!thread || thread.hidden) return { error: 'Thread not found.' }
    const { error } = await supabase.from('posts').insert({ thread_id: threadId, user_id: viewer.id, body })
    if (error) return { error: error.message }
    revalidatePath(`/community/t/${threadId}`)
    revalidatePath(`/community/${thread.board}`)
    revalidatePath('/community')
    return { success: true }
  } catch (e) {
    return fail(e)
  }
}

export async function commentOnListingAction(listingId: string, formData: FormData): Promise<Result> {
  try {
    const viewer = await requireMember()
    if (!isUuid(listingId)) return { error: 'Listing not found.' }
    const body = text(formData, 'body', 2000)
    if (body.length < 2) return { error: 'Write something first.' }
    await checkRate(viewer.id, 'reply')

    const supabase = getAdminClient()
    const { data: listing } = await supabase.from('external_listings').select('id, status').eq('id', listingId).maybeSingle()
    if (!listing || listing.status === 'hidden') return { error: 'Listing not found.' }
    const { error } = await supabase.from('listing_comments').insert({ listing_id: listingId, user_id: viewer.id, body })
    if (error) return { error: error.message }
    revalidatePath(`/truck/${listingId}`)
    return { success: true }
  } catch (e) {
    return fail(e)
  }
}

// ── Own content + reports ─────────────────────────────────────────────────────

const TABLES: Record<ReportTarget, string> = {
  thread: 'threads',
  post: 'posts',
  listing_comment: 'listing_comments',
  member_truck: 'member_trucks',
}

// Members can remove their own posts, threads, comments and trucks
export async function deleteOwnAction(type: ReportTarget, id: string): Promise<Result> {
  try {
    const viewer = await getViewer()
    if (!viewer) return { error: 'Sign in first.' }
    if (!TABLES[type] || !isUuid(id)) return { error: 'Not found.' }
    const { data, error } = await getAdminClient()
      .from(TABLES[type]).update({ hidden: true }).eq('id', id).eq('user_id', viewer.id).select('id')
    if (error) return { error: error.message }
    if (!data?.length) return { error: 'You can only delete your own posts.' }
    revalidatePath('/', 'layout')
    return { success: true }
  } catch (e) {
    return fail(e)
  }
}

export async function reportAction(type: ReportTarget, id: string, reason: string): Promise<Result> {
  try {
    const viewer = await getViewer()
    if (!viewer?.profile?.display_name) return { error: 'Sign in to report posts.' }
    if (!TABLES[type] || !isUuid(id)) return { error: 'Not found.' }
    const { error } = await getAdminClient().from('reports').insert({
      target_type: type,
      target_id: id,
      reporter_id: viewer.id,
      reason: reason.trim().slice(0, 500) || null,
    })
    if (error && error.code !== '23505') return { error: error.message }   // 23505 = already reported
    return { success: true }
  } catch (e) {
    return fail(e)
  }
}
