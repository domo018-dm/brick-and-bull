import Image from 'next/image'
import { getAdminClient } from '@/lib/admin-supabase'
import { placeLabel, fmtPrice, seenLabel } from '@/lib/listing-format'
import { HideListingButton, ResolveRequestButton, ResolveLeadButton } from '@/components/admin/ListingAdminButtons'
import { FeatureButton } from '@/components/admin/CommunityAdminButtons'
import type { ExternalListing, ListingRequest, SellerLead } from '@/types/listing'

export const dynamic = 'force-dynamic'

type RequestRow = ListingRequest & {
  external_listings: Pick<ExternalListing, 'source_id' | 'source_url' | 'year' | 'model' | 'status'> | null
}

export default async function AdminMarketplace() {
  const supabase = getAdminClient()
  const [listingsRes, requestsRes, leadsRes] = await Promise.all([
    supabase.from('external_listings').select('*').order('last_seen_at', { ascending: false }).limit(500),
    supabase
      .from('listing_requests')
      .select('*, external_listings(source_id, source_url, year, model, status)')
      .eq('resolved', false)
      .order('created_at', { ascending: false }),
    supabase.from('seller_leads').select('*').eq('resolved', false).order('created_at', { ascending: false }),
  ])
  const leads = (leadsRes.data ?? []) as SellerLead[]
  const listings = (listingsRes.data ?? []) as ExternalListing[]
  const requests = (requestsRes.data ?? []) as RequestRow[]

  const counts = {
    active:      listings.filter(l => l.status === 'active').length,
    owner: listings.filter(l => l.source === 'owner' && l.status !== 'hidden').length,
    hidden:      listings.filter(l => l.status === 'hidden').length,
  }

  return (
    <div className="admin-page">
      <div className="admin-page-head">
        <div>
          <h1 className="display admin-page-h1">Daily finds</h1>
          <p className="admin-page-sub mono">
            {listings.length} listings &nbsp;·&nbsp;
            {counts.active} active &nbsp;·&nbsp;
            {counts.owner} listed by owners &nbsp;·&nbsp;
            {counts.hidden} hidden
          </p>
        </div>
      </div>

      <h2 className="mono admin-form-section-title">Seller requests ({requests.length} open)</h2>
      <div className="admin-table-wrap" style={{ marginBottom: 48 }}>
        <table className="admin-table">
          <thead>
            <tr><th>Received</th><th>Request</th><th>From</th><th>Listing</th><th>Actions</th></tr>
          </thead>
          <tbody>
            {requests.map(r => (
              <tr key={r.id}>
                <td className="mono">{seenLabel(r.created_at)}</td>
                <td>
                  <div className="admin-listing-title display">{r.kind === 'remove' ? 'Remove listing' : 'List it here'}</div>
                  {r.message && <div className="admin-listing-sub">{r.message}</div>}
                </td>
                <td>
                  <div>{r.name}</div>
                  <div className="admin-listing-sub mono">{r.contact}</div>
                </td>
                <td>
                  {r.external_listings ? (
                    <a href={r.external_listings.source_url ?? `/truck/${r.listing_id}`} target="_blank" rel="noopener noreferrer">
                      {r.external_listings.year} {r.external_listings.model} ↗
                    </a>
                  ) : '—'}
                </td>
                <td style={{ display: 'flex', gap: 6 }}>
                  {r.external_listings && (
                    <HideListingButton
                      sourceId={r.external_listings.source_id}
                      hidden={r.external_listings.status === 'hidden'}
                    />
                  )}
                  <ResolveRequestButton id={r.id} />
                </td>
              </tr>
            ))}
            {requests.length === 0 && (
              <tr><td colSpan={5} className="mono" style={{ color: 'var(--muted)' }}>No open requests</td></tr>
            )}
          </tbody>
        </table>
      </div>

      <h2 className="mono admin-form-section-title">&ldquo;List yours free&rdquo; submissions ({leads.length} open)</h2>
      <div className="admin-table-wrap" style={{ marginBottom: 48 }}>
        <table className="admin-table">
          <thead>
            <tr><th>Received</th><th>Truck</th><th>From</th><th>Notes</th><th>Actions</th></tr>
          </thead>
          <tbody>
            {leads.map(l => (
              <tr key={l.id}>
                <td className="mono">{seenLabel(l.created_at)}</td>
                <td>
                  <div className="admin-listing-title display">{[l.year, l.model].filter(Boolean).join(' ') || '—'}</div>
                  <div className="admin-listing-sub mono">{[l.state, l.price].filter(Boolean).join(' · ')}</div>
                </td>
                <td>
                  <div>{l.name}</div>
                  <div className="admin-listing-sub mono">{l.contact}</div>
                </td>
                <td style={{ maxWidth: 360 }}>{l.notes ?? '—'}</td>
                <td><ResolveLeadButton id={l.id} /></td>
              </tr>
            ))}
            {leads.length === 0 && (
              <tr><td colSpan={5} className="mono" style={{ color: 'var(--muted)' }}>No open submissions</td></tr>
            )}
          </tbody>
        </table>
      </div>

      <h2 className="mono admin-form-section-title">Listings</h2>
      <div className="admin-table-wrap">
        <table className="admin-table">
          <thead>
            <tr><th>Photo</th><th>Listing</th><th>Price</th><th>Location</th><th>Last seen</th><th>Status</th><th>Actions</th></tr>
          </thead>
          <tbody>
            {listings.map(l => (
              <tr key={l.id}>
                <td className="admin-table-photo-cell">
                  <div className="admin-thumb">
                    {l.photo_url ? (
                      <Image src={l.photo_url} alt={`${l.year} ${l.model}`} fill className="tcard-photo" sizes="80px" />
                    ) : (
                      <div className="admin-thumb-empty mono">NO IMG</div>
                    )}
                  </div>
                </td>
                <td>
                  <a href={l.source_url ?? `/truck/${l.id}`} target="_blank" rel="noopener noreferrer" className="admin-listing-title display">
                    {l.year} {l.model} ↗
                  </a>
                  <div className="admin-listing-sub mono">{[l.engine, l.fuel, l.drive].filter(Boolean).join(' · ')}</div>
                  <div className="admin-listing-id mono">{l.source_id}</div>
                </td>
                <td><span className="admin-price display">{fmtPrice(l.price)}</span></td>
                <td>{placeLabel(l)}</td>
                <td className="mono">{seenLabel(l.last_seen_at)}</td>
                <td className="mono">{l.status.replace(/_/g, ' ')}{l.hidden_by_admin ? ' (by you)' : ''}</td>
                <td style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                  <HideListingButton sourceId={l.source_id} hidden={l.status === 'hidden'} />
                  {l.status !== 'hidden' && <FeatureButton type="listing" id={l.id} />}
                </td>
              </tr>
            ))}
            {listings.length === 0 && (
              <tr><td colSpan={7} className="mono" style={{ color: 'var(--muted)' }}>No listings yet — the daily job will add them</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}
