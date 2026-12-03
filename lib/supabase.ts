import { createClient } from '@supabase/supabase-js'
import type { Truck, TruckImage } from '@/types/truck'
import type { ExternalListing } from '@/types/listing'

export function getPublicClient() {
  return getClient()
}

function getClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  if (!url || !key) return null
  return createClient(url, key)
}

function withImages(row: Record<string, unknown>): Truck {
  const { truck_images, ...rest } = row
  return {
    ...rest,
    images: ((truck_images ?? []) as TruckImage[])
      .sort((a, b) => a.position - b.position),
  } as Truck
}

export async function getTruckById(id: string): Promise<Truck | null> {
  const supabase = getClient()
  if (!supabase) return null

  const { data, error } = await supabase
    .from('trucks')
    .select('*, truck_images(id, url, position)')
    .eq('id', id)
    .single()

  if (error) {
    console.error('Failed to fetch truck:', error.message)
    return null
  }
  return withImages(data as Record<string, unknown>)
}

export async function getLatestTruck(): Promise<Truck | null> {
  const supabase = getClient()
  if (!supabase) return null

  const { data, error } = await supabase
    .from('trucks')
    .select('*, truck_images(id, url, position)')
    .order('created_at', { ascending: false })
    .limit(1)
    .single()

  if (error) {
    console.error('Failed to fetch latest truck:', error.message)
    return null
  }
  return withImages(data as Record<string, unknown>)
}

export async function getTrucks(): Promise<Truck[]> {
  const supabase = getClient()
  if (!supabase) return []

  const { data, error } = await supabase
    .from('trucks')
    .select('*, truck_images(id, url, position)')
    .order('year', { ascending: false })

  if (error) {
    console.error('Failed to fetch trucks:', error.message)
    return []
  }
  return (data as Record<string, unknown>[]).map(withImages)
}

// ── External "Found on Marketplace" listings (RLS hides status = 'hidden') ───

export async function getExternalListings(): Promise<ExternalListing[]> {
  const supabase = getClient()
  if (!supabase) return []

  const { data, error } = await supabase
    .from('external_listings')
    .select('*')
    .neq('status', 'hidden')
    .order('last_seen_at', { ascending: false })

  if (error) {
    console.error('Failed to fetch external listings:', error.message)
    return []
  }
  return data as ExternalListing[]
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export async function getExternalListingById(id: string): Promise<ExternalListing | null> {
  const supabase = getClient()
  if (!supabase || !UUID.test(id)) return null

  const { data, error } = await supabase
    .from('external_listings')
    .select('*')
    .eq('id', id)
    .neq('status', 'hidden')
    .maybeSingle()

  if (error) {
    console.error('Failed to fetch external listing:', error.message)
    return null
  }
  return data as ExternalListing | null
}
