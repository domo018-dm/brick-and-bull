import { memberHref } from '@/lib/slug'
import Image from 'next/image'
import type { Featured } from '@/lib/community'
import { fmtPrice, placeLabel } from '@/lib/listing-format'
import { Hatched } from '../Hatched'
import { TruckSilhouette } from '../TruckSilhouette'

export function TruckOfTheWeek({ featured }: { featured: Featured }) {
  const isMember = featured.kind === 'member_truck'
  const year = isMember ? featured.truck.year : featured.listing.year
  const model = isMember ? featured.truck.model : featured.listing.model
  const photo = isMember ? featured.truck.photo_url : featured.listing.photo_url
  const href = isMember
    ? memberHref(featured.truck.profiles?.display_name ?? '')
    : `/truck/${featured.listing.id}`
  const sub = isMember
    ? [featured.truck.nickname && `“${featured.truck.nickname}”`, featured.truck.engine, featured.truck.profiles && `owned by ${featured.truck.profiles.display_name}`].filter(Boolean).join(' · ')
    : [fmtPrice(featured.listing.price), placeLabel(featured.listing), 'for sale'].join(' · ')
  const text = featured.blurb ?? (isMember ? featured.truck.story : featured.listing.summary)

  return (
    <a className="totw" href={href}>
      <div className="totw-img">
        {photo ? (
          <Image src={photo} alt={`${year} Ford ${model}`} fill className="tcard-photo" sizes="(max-width: 720px) 100vw, 50vw" />
        ) : (
          <Hatched>
            <div className="tcard-silhouette">
              <TruckSilhouette era={year <= 1986 ? 'bull' : 'brick'} style={{ width: '80%', color: 'var(--fg)' }} />
            </div>
          </Hatched>
        )}
      </div>
      <div className="totw-body">
        <div className="kicker"><span className="kicker-rule" />TRUCK OF THE WEEK</div>
        <h3 className="display totw-h">{year} <span>{model}</span></h3>
        <div className="mono totw-sub">{sub}</div>
        {text && <p className="totw-text">{text}</p>}
        <span className="tcard-view">{isMember ? 'See the truck' : 'See the listing'} <span className="arr">→</span></span>
      </div>
    </a>
  )
}
