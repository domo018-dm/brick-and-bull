export type ListingFuel = 'diesel' | 'gas' | 'unknown'
export type ListingDrive = '4x4' | '2wd' | 'unknown'
export type ListingTitleStatus = 'clean' | 'rebuilt' | 'none' | 'unknown'
export type ListingRuns = 'yes' | 'no' | 'unknown'
export type ListingStatus = 'active' | 'hidden'

export interface ExternalListing {
  id: string
  source: 'facebook' | 'owner'   // owner = listed by the seller on our site
  source_id: string
  source_url: string | null
  year: number
  model: 'F-150' | 'F-250' | 'F-350'
  cab: string | null
  bed: string | null
  engine: string | null
  fuel: ListingFuel
  drive: ListingDrive
  transmission: string | null
  price: number | null
  city: string | null
  state: string | null
  lat: number | null
  lng: number | null
  title_status: ListingTitleStatus
  runs: ListingRuns
  summary: string | null
  photo_url: string | null
  first_seen_at: string
  last_seen_at: string
  status: ListingStatus
  hidden_by_admin: boolean
  // Owner listings only
  user_id: string | null
  photos: string[]
  videos: string[]          // YouTube video ids
  miles: number | null
  description: string | null
  sold_at: string | null
  updated_at: string | null
}

export interface ListingContact {
  phone: string | null
  texts_ok: boolean
  email: string | null
  url: string | null
}

// What list pages send to the browser: the seller's link stays on the details page
export type ListingSummary = Omit<ExternalListing, 'source_url' | 'source_id' | 'description' | 'photos' | 'videos'>

export interface ListingRequest {
  id: string
  listing_id: string
  kind: 'remove' | 'claim'
  name: string
  contact: string
  message: string | null
  resolved: boolean
  created_at: string
}

export interface SellerLead {
  id: string
  year: string | null
  model: string | null
  state: string | null
  price: string | null
  name: string
  contact: string
  notes: string | null
  resolved: boolean
  created_at: string
}
