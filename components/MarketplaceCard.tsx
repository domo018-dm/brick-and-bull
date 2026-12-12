import Image from 'next/image'
import type { ExternalListing } from '@/types/listing'
import { Hatched } from './Hatched'
import { TruckSilhouette } from './TruckSilhouette'
import {
  eraForYear, ERA_LABELS, fmtPrice, driveLabel, fuelLabel, titleLabel, placeLabel, bodyLabel,
} from '@/lib/listing-format'

// miles: distance from the visitor's chosen ZIP / location, when they've set one
export function MarketplaceCard({ listing: l, miles }: { listing: ExternalListing; miles?: number }) {
  const era = eraForYear(l.year)
  const oneLiner = [l.engine, l.fuel !== 'unknown' && fuelLabel(l.fuel), l.drive !== 'unknown' && driveLabel(l.drive)]
    .filter(Boolean).join(' · ')

  return (
    <article className={`tcard tcard-mkt${l.status === 'may_be_sold' ? ' tcard-maybe-sold' : ''}`}>
      <div className="tcard-img">
        {l.photo_url ? (
          <Image
            src={l.photo_url}
            alt={`${l.year} Ford ${l.model}`}
            fill
            className="tcard-photo"
            sizes="(max-width: 720px) 100vw, (max-width: 1100px) 50vw, 33vw"
          />
        ) : (
          <Hatched density="dense">
            <div className="tcard-silhouette">
              <TruckSilhouette era={era === 'bull' ? 'bull' : 'brick'} style={{ width: '88%', color: 'var(--fg)' }} />
            </div>
          </Hatched>
        )}
        <div className="tcard-era">{ERA_LABELS[era]}</div>
        <div className="mkt-badge">FOUND ON MARKETPLACE</div>
        {l.status === 'may_be_sold' && <div className="mkt-maybe-sold">MAY BE SOLD</div>}
      </div>
      <div className="tcard-body">
        <div className="tcard-headrow">
          <h3 className="tcard-h display">{l.year} <span>{l.model}</span></h3>
          <div className="tcard-price">{fmtPrice(l.price)}</div>
        </div>
        {oneLiner && <div className="tcard-trim">{oneLiner}</div>}
        {l.summary && <p className="mkt-summary">{l.summary}</p>}
        <dl className="tcard-specs">
          <div><dt>Body</dt><dd>{bodyLabel(l)}</dd></div>
          <div><dt>Title</dt><dd>{titleLabel(l.title_status)}</dd></div>
          <div><dt>Trans</dt><dd>{l.transmission ?? '—'}</dd></div>
          <div>
            <dt>Location</dt>
            <dd>
              {placeLabel(l)}
              {miles !== undefined && <span className="tcard-dist"> · {miles < 1 ? '<1' : Math.round(miles)} mi</span>}
            </dd>
          </div>
        </dl>
        <a className="btn btn-primary mkt-cta" href={l.source_url} target="_blank" rel="noopener noreferrer nofollow">
          View on Marketplace <span className="arr">↗</span>
        </a>
        <a className="mkt-claim" href={`/marketplace/${l.id}#claim`}>Is this your truck? Remove it / list it here free</a>
        <div className="tcard-foot">
          <span className="mono tcard-id">PRIVATE SELLER · FACEBOOK</span>
          <a className="tcard-view" href={`/marketplace/${l.id}`}>Details <span className="arr">→</span></a>
        </div>
      </div>
    </article>
  )
}
