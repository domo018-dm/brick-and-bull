// Server-side reads for owner listings (not server actions: never callable from the browser)
import { getAdminClient } from './admin-supabase'
import type { ExternalListing, ListingContact } from '@/types/listing'

/** The seller's own contact details, for their edit form */
export async function getOwnListingContact(id: string, userId: string): Promise<ListingContact | null> {
  const supabase = getAdminClient()
  const { data: listing } = await supabase.from('external_listings').select('user_id').eq('id', id).maybeSingle()
  if (!listing || listing.user_id !== userId) return null
  const { data } = await supabase.from('listing_contacts').select('phone, texts_ok, email, url').eq('listing_id', id).maybeSingle()
  return (data as ListingContact) ?? null
}

/** A seller's listings, live first, for their account page */
export async function getOwnListings(userId: string): Promise<ExternalListing[]> {
  const { data } = await getAdminClient().from('external_listings').select('*')
    .eq('user_id', userId).eq('source', 'owner')
    .order('status').order('first_seen_at', { ascending: false }).limit(30)
  return (data as ExternalListing[]) ?? []
}

/** Any listing by id, hidden ones included (for the seller's edit page) */
export async function getListingForEdit(id: string, userId: string): Promise<ExternalListing | null> {
  const { data } = await getAdminClient().from('external_listings').select('*')
    .eq('id', id).eq('user_id', userId).eq('source', 'owner').maybeSingle()
  return (data as ExternalListing) ?? null
}
