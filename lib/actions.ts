'use server'

import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { revalidatePath } from 'next/cache'
import { getAdminClient } from './admin-supabase'
import { uploadToCloudinary } from './cloudinary'
import { setListingHidden } from './ingest'

// ── Auth ─────────────────────────────────────────────────────────────────────

async function requireAdmin() {
  const expected = process.env.ADMIN_PASSWORD
  const jar = await cookies()
  if (!expected || jar.get('bb_admin')?.value !== expected) throw new Error('Not authorized')
}

export async function loginAction(formData: FormData) {
  const password = formData.get('password') as string
  if (process.env.ADMIN_PASSWORD && password === process.env.ADMIN_PASSWORD) {
    const jar = await cookies()
    jar.set('bb_admin', process.env.ADMIN_PASSWORD!, {
      httpOnly: true,
      sameSite: 'strict',
      maxAge: 60 * 60 * 24 * 7,
      path: '/',
    })
    redirect('/admin')
  }
  redirect('/admin/login?error=1')
}

export async function logoutAction() {
  const jar = await cookies()
  jar.delete('bb_admin')
  redirect('/admin/login')
}

// ── Image upload ──────────────────────────────────────────────────────────────

export async function uploadImageAction(
  formData: FormData,
): Promise<{ url: string } | { error: string }> {
  try {
    await requireAdmin()
    const file = formData.get('file') as File | null
    if (!file || file.size === 0) return { error: 'No file provided' }
    const url = await uploadToCloudinary(file, 'bb-trucks')
    return { url }
  } catch (e) {
    return { error: (e as Error).message }
  }
}

// ── Image helpers ─────────────────────────────────────────────────────────────

function getImageUrls(formData: FormData): string[] {
  const count = parseInt((formData.get('image_count') as string) ?? '0', 10)
  const urls: string[] = []
  for (let i = 0; i < count; i++) {
    const u = ((formData.get(`image_url_${i}`) as string) ?? '').trim()
    if (u) urls.push(u)
  }
  return urls
}

type AdminClient = ReturnType<typeof getAdminClient>

async function insertImages(supabase: AdminClient, truckId: string, urls: string[]) {
  if (urls.length === 0) return
  await supabase.from('truck_images').insert(
    urls.map((url, position) => ({ truck_id: truckId, url, position })),
  )
}

async function replaceImages(supabase: AdminClient, truckId: string, urls: string[]) {
  await supabase.from('truck_images').delete().eq('truck_id', truckId)
  await insertImages(supabase, truckId, urls)
}

// ── Helpers ───────────────────────────────────────────────────────────────────

function eraLabel(era: string) {
  return era === 'bull' ? 'BULLNOSE' : 'BRICKNOSE'
}

function pickFields(formData: FormData) {
  const era = formData.get('era') as string
  return {
    era,
    era_label:  eraLabel(era),
    year:       Number(formData.get('year')),
    model:      formData.get('model') as string,
    trim:       formData.get('trim') as string,
    engine:     formData.get('engine') as string,
    drive:      formData.get('drive') as string,
    cab:        formData.get('cab') as string,
    trans:      formData.get('trans') as string,
    miles:      Number(formData.get('miles')),
    color:      formData.get('color') as string,
    price:      Number(formData.get('price')),
    status:     formData.get('status') as string,
    location:   formData.get('location') as string,
    tone:        (formData.get('tone') as string) || null,
    description: (formData.get('description') as string) || null,
  }
}

// ── Truck CRUD ────────────────────────────────────────────────────────────────

export async function createTruckAction(
  formData: FormData,
): Promise<{ error: string } | { success: true }> {
  const supabase = getAdminClient()
  try {
    await requireAdmin()
    const id = (formData.get('id') as string).trim()
    const imageUrls = getImageUrls(formData)
    const truck: Record<string, unknown> = {
      id,
      ...pickFields(formData),
      image_url: imageUrls[0] ?? null,
    }
    const { error } = await supabase.from('trucks').insert(truck)
    if (error) return { error: error.message }
    await insertImages(supabase, id, imageUrls)
    revalidatePath('/')
    revalidatePath('/admin')
    return { success: true }
  } catch (e) {
    return { error: (e as Error).message }
  }
}

export async function updateTruckAction(
  formData: FormData,
): Promise<{ error: string } | { success: true }> {
  const supabase = getAdminClient()
  const id = formData.get('_id') as string
  try {
    await requireAdmin()
    const imageUrls = getImageUrls(formData)
    const updates = {
      ...pickFields(formData),
      image_url: imageUrls[0] ?? null,
    }
    const { error } = await supabase.from('trucks').update(updates).eq('id', id)
    if (error) return { error: error.message }
    await replaceImages(supabase, id, imageUrls)
    revalidatePath('/')
    revalidatePath('/admin')
    revalidatePath(`/trucks/${id}`)
    return { success: true }
  } catch (e) {
    return { error: (e as Error).message }
  }
}

export async function updateStatusAction(
  id: string,
  status: string,
): Promise<{ error: string } | { success: true }> {
  try {
    await requireAdmin()
    const supabase = getAdminClient()
    const { error } = await supabase.from('trucks').update({ status }).eq('id', id)
    if (error) return { error: error.message }
    revalidatePath('/')
    revalidatePath('/admin')
    revalidatePath(`/trucks/${id}`)
    return { success: true }
  } catch (e) {
    return { error: (e as Error).message }
  }
}

// ── Marketplace listings ──────────────────────────────────────────────────────

export async function setListingHiddenAction(
  sourceId: string,
  hidden: boolean,
): Promise<{ error: string } | { success: true }> {
  try {
    await requireAdmin()
    const row = await setListingHidden(sourceId, hidden)
    if (!row) return { error: 'Listing not found' }
    revalidatePath('/')
    revalidatePath('/admin/marketplace')
    return { success: true }
  } catch (e) {
    return { error: (e as Error).message }
  }
}

export async function resolveRequestAction(
  id: string,
): Promise<{ error: string } | { success: true }> {
  try {
    await requireAdmin()
    const supabase = getAdminClient()
    const { error } = await supabase.from('listing_requests').update({ resolved: true }).eq('id', id)
    if (error) return { error: error.message }
    revalidatePath('/admin/marketplace')
    return { success: true }
  } catch (e) {
    return { error: (e as Error).message }
  }
}

export async function resolveLeadAction(
  id: string,
): Promise<{ error: string } | { success: true }> {
  try {
    await requireAdmin()
    const supabase = getAdminClient()
    const { error } = await supabase.from('seller_leads').update({ resolved: true }).eq('id', id)
    if (error) return { error: error.message }
    revalidatePath('/admin/marketplace')
    return { success: true }
  } catch (e) {
    return { error: (e as Error).message }
  }
}

// ── Community moderation ──────────────────────────────────────────────────────

const COMMUNITY_TABLES = {
  thread: 'threads',
  post: 'posts',
  listing_comment: 'listing_comments',
  member_truck: 'member_trucks',
} as const

type CommunityTarget = keyof typeof COMMUNITY_TABLES

export async function hideContentAction(
  type: CommunityTarget,
  id: string,
  hidden: boolean,
): Promise<{ error: string } | { success: true }> {
  try {
    await requireAdmin()
    const table = COMMUNITY_TABLES[type]
    if (!table) return { error: 'Unknown content type' }
    const { error } = await getAdminClient().from(table).update({ hidden }).eq('id', id)
    if (error) return { error: error.message }
    revalidatePath('/', 'layout')
    return { success: true }
  } catch (e) {
    return { error: (e as Error).message }
  }
}

export async function banUserAction(
  userId: string,
  banned: boolean,
): Promise<{ error: string } | { success: true }> {
  try {
    await requireAdmin()
    const { error } = await getAdminClient().from('profiles').update({ banned }).eq('id', userId)
    if (error) return { error: error.message }
    revalidatePath('/admin/community')
    return { success: true }
  } catch (e) {
    return { error: (e as Error).message }
  }
}

export async function resolveReportAction(id: string): Promise<{ error: string } | { success: true }> {
  try {
    await requireAdmin()
    const { error } = await getAdminClient().from('reports').update({ resolved: true }).eq('id', id)
    if (error) return { error: error.message }
    revalidatePath('/admin/community')
    return { success: true }
  } catch (e) {
    return { error: (e as Error).message }
  }
}

export async function pinThreadAction(id: string, pinned: boolean): Promise<{ error: string } | { success: true }> {
  try {
    await requireAdmin()
    const { error } = await getAdminClient().from('threads').update({ pinned }).eq('id', id)
    if (error) return { error: error.message }
    revalidatePath('/', 'layout')
    return { success: true }
  } catch (e) {
    return { error: (e as Error).message }
  }
}

export async function featureTruckAction(
  type: 'member_truck' | 'listing',
  id: string,
  blurb: string,
): Promise<{ error: string } | { success: true }> {
  try {
    await requireAdmin()
    const { error } = await getAdminClient()
      .from('featured_trucks')
      .insert({ target_type: type, target_id: id, blurb: blurb.trim().slice(0, 500) || null })
    if (error) return { error: error.message }
    revalidatePath('/')
    revalidatePath('/community')
    revalidatePath('/admin/community')
    return { success: true }
  } catch (e) {
    return { error: (e as Error).message }
  }
}
