export const dynamic = 'force-dynamic'

import { getExternalListings } from '@/lib/supabase'
import { getThreads, getFeatured } from '@/lib/community'
import { UtilityBar } from '@/components/UtilityBar'
import { Nav } from '@/components/Nav'
import { Hero } from '@/components/Hero'
import { StatsStrip } from '@/components/StatsStrip'
import { Inventory } from '@/components/Inventory'
import { Eras } from '@/components/Eras'
import { Process } from '@/components/Process'
import { CommunityStrip } from '@/components/community/CommunityStrip'
import { SellCTA } from '@/components/SellCTA'
import { Footer } from '@/components/Footer'

export default async function Page() {
  const [rows, threads, truckOfWeek] = await Promise.all([
    getExternalListings(),
    getThreads({ limit: 5 }),
    getFeatured(),
  ])
  // The list pages don't need (or expose) each seller's original link
  const listings = rows.map(({ source_url: _u, source_id: _s, description: _d, photos: _p, videos: _v, ...rest }) => rest)
  // Hero shows the newest active find, preferring one with a photo
  const active = listings.filter(l => l.status === 'active')
  const featured = active.find(l => l.photo_url) ?? active[0] ?? null

  return (
    <div className="app font-shoulders">
      <UtilityBar />
      <Nav />
      <Hero listing={featured} />
      <StatsStrip count={listings.length} />
      <Inventory initialTrucks={[]} externalListings={listings} />
      <CommunityStrip threads={threads} featured={truckOfWeek} />
      <Eras listings={listings} />
      <Process />
      <SellCTA />
      <Footer />
    </div>
  )
}
