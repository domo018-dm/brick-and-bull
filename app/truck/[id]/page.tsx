import { notFound } from 'next/navigation'
import type { Metadata } from 'next'
import { getExternalListingById } from '@/lib/supabase'
import {
  eraForYear, ERA_LABELS, fmtPrice, driveLabel, fuelLabel, titleLabel, runsLabel,
  placeLabel, seenLabel,
} from '@/lib/listing-format'
import { UtilityBar } from '@/components/UtilityBar'
import { Nav } from '@/components/Nav'
import { Hatched } from '@/components/Hatched'
import { TruckSilhouette } from '@/components/TruckSilhouette'
import { ListingClaim } from '@/components/ListingClaim'
import { Footer } from '@/components/Footer'
import { getListingComments, getFlair } from '@/lib/community'
import { getViewer } from '@/lib/auth'
import { commentOnListingAction } from '@/lib/community-actions'
import { AuthorLine } from '@/components/community/AuthorLine'
import { RichText } from '@/components/community/RichText'
import { PostBox } from '@/components/community/PostBox'
import { PostActions } from '@/components/community/PostActions'
import { JoinPrompt } from '@/components/community/JoinPrompt'
import { Gallery } from '@/components/listing/Gallery'
import { ContactSeller } from '@/components/listing/ContactSeller'
import { OwnerControls } from '@/components/listing/OwnerControls'

export const dynamic = 'force-dynamic'

interface Props {
  params: Promise<{ id: string }>
  searchParams?: Promise<{ new?: string }>
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params
  const l = await getExternalListingById(id)
  if (!l) return { title: 'Not Found — Brick & Bull' }
  return {
    title: `${l.year} Ford ${l.model} — Brick & Bull`,
    description: [l.engine, fuelLabel(l.fuel), driveLabel(l.drive), placeLabel(l)].filter(Boolean).join(' · '),
  }
}

export default async function ListingPage({ params, searchParams }: Props) {
  const { id } = await params
  const justListed = (await searchParams)?.new === '1'
  const l = await getExternalListingById(id)
  if (!l) notFound()

  const [comments, viewer] = await Promise.all([getListingComments(l.id), getViewer()])
  const flair = await getFlair(comments.map(c => c.user_id))
  const named = !!viewer?.profile?.display_name
  const era = eraForYear(l.year)
  const byOwner = l.source === 'owner'
  const isOwner = byOwner && !!viewer && viewer.id === l.user_id
  const photos = l.photos.length ? l.photos : l.photo_url ? [l.photo_url] : []
  const alt = `${l.year} Ford ${l.model}`
  const specs = [
    { label: 'Year',         value: String(l.year) },
    { label: 'Model',        value: l.model },
    { label: 'Cab',          value: l.cab ?? '—' },
    { label: 'Bed',          value: l.bed ?? '—' },
    { label: 'Engine',       value: l.engine ?? '—' },
    { label: 'Fuel',         value: fuelLabel(l.fuel) },
    { label: 'Drive',        value: driveLabel(l.drive) },
    { label: 'Transmission', value: l.transmission ?? '—' },
    ...(l.miles !== null ? [{ label: 'Miles', value: l.miles.toLocaleString('en-US') }] : []),
    { label: 'Title',        value: titleLabel(l.title_status) },
    { label: 'Runs',         value: runsLabel(l.runs) },
    { label: 'Location',     value: placeLabel(l) },
    byOwner
      ? { label: 'Listed',     value: seenLabel(l.first_seen_at) }
      : { label: 'Last seen',  value: seenLabel(l.last_seen_at) },
  ]

  return (
    <div className="app font-shoulders">
      <UtilityBar />
      <Nav />

      <div className="tdetail-back">
        <a href="/#inventory">← Back to trucks</a>
      </div>

      <div className="tdetail-hero">
        {photos.length > 0 ? (
          <Gallery photos={photos} alt={alt}>
            <div className="tcard-era">{ERA_LABELS[era]}</div>
            {byOwner && <div className="owner-badge">LISTED BY OWNER</div>}
          </Gallery>
        ) : (
          <div className="tdetail-media">
            <Hatched>
              <div className="tdetail-silhouette">
                <TruckSilhouette era={era === 'bull' ? 'bull' : 'brick'} style={{ width: '70%', color: 'var(--fg)' }} />
              </div>
            </Hatched>
            <div className="tcard-era">{ERA_LABELS[era]}</div>
          </div>
        )}

        <div className="tdetail-panel">
          <div>
            <div className="kicker"><span className="kicker-rule" />{byOwner ? 'LISTED' : 'FOUND'} {seenLabel(l.first_seen_at).toUpperCase()}</div>
            <h1 className="display tdetail-h1">
              {l.year} <span className="tdetail-h1-model">{l.model}</span>
            </h1>
            <div className="tdetail-price">{fmtPrice(l.price)}</div>
            <p className="tdetail-oneliner">
              {[l.engine, fuelLabel(l.fuel), driveLabel(l.drive)].filter(Boolean).join(' · ')}
            </p>
          </div>

          <dl className="tdetail-quickspecs">
            <div><dt>Cab</dt><dd>{l.cab ?? '—'}</dd></div>
            <div><dt>Bed</dt><dd>{l.bed ?? '—'}</dd></div>
            <div><dt>{byOwner && l.miles !== null ? 'Miles' : 'Title'}</dt><dd>{byOwner && l.miles !== null ? l.miles.toLocaleString('en-US') : titleLabel(l.title_status)}</dd></div>
            <div><dt>Location</dt><dd>{placeLabel(l)}</dd></div>
          </dl>

          {justListed && isOwner && (
            <p className="mkt-note listed-note">Your truck is live. Share this page, or edit it any time from your account.</p>
          )}

          <div className="tdetail-actions">
            {byOwner ? (
              <ContactSeller listingId={l.id} label={`${l.year} ${l.model}`} />
            ) : l.source_url && (
              <a href={l.source_url} target="_blank" rel="noopener noreferrer nofollow" className="btn btn-primary">
                Message seller <span className="arr">↗</span>
              </a>
            )}
            <a href="/#inventory" className="btn btn-ghost">← Browse trucks</a>
          </div>

          <p className="mkt-note">
            Private sale{byOwner ? ', listed by the owner' : ''}. Brick &amp; Bull hasn&apos;t inspected this
            truck and isn&apos;t part of the sale — you deal with the seller directly.
          </p>
          {isOwner && <OwnerControls listingId={l.id} />}
        </div>
      </div>

      {(l.description || l.summary) && (
        <div className="tdetail-desc">
          <div className="kicker"><span className="kicker-rule" />{byOwner ? 'From the seller' : 'From the listing'}</div>
          <p className="tdetail-desc-text listing-desc">{l.description ?? l.summary}</p>
        </div>
      )}

      {l.videos.length > 0 && (
        <div className="tdetail-desc">
          <div className="kicker"><span className="kicker-rule" />Videos</div>
          <div className="listing-videos">
            {l.videos.map(v => (
              <div key={v} className="listing-video">
                <iframe
                  src={`https://www.youtube-nocookie.com/embed/${v}`}
                  title={`${alt} video`}
                  loading="lazy"
                  allow="accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen"
                  allowFullScreen
                />
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="tdetail-specs">
        <div className="kicker"><span className="kicker-rule" />Listing Details</div>
        <dl className="tdetail-specs-grid">
          {specs.map(({ label, value }) => (
            <div key={label} className="tdetail-spec">
              <dt>{label}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
      </div>

      <section className="cm-listing-talk">
        <div className="kicker"><span className="kicker-rule" />TALK ABOUT THIS TRUCK</div>
        <h2 className="display cm-talk-h">Fair price? Red flags? Weigh in.</h2>
        <p className="mkt-note">
          Comments are from Brick &amp; Bull members, not the seller. To reach the seller, use
          &ldquo;Message seller.&rdquo;
        </p>
        {comments.map(c => (
          <article key={c.id} className="cm-post">
            <AuthorLine author={c.profiles} flair={flair[c.user_id]} at={c.created_at} />
            <RichText text={c.body} className="cm-post-body" />
            <PostActions type="listing_comment" id={c.id} isOwner={viewer?.id === c.user_id} canReport={named} />
          </article>
        ))}
        {named && !viewer?.profile?.banned
          ? <PostBox action={commentOnListingAction.bind(null, l.id)} button="Post comment" maxLength={2000}
              placeholder={`What do you think of this ${l.year} ${l.model}?`} />
          : <JoinPrompt next={`/truck/${l.id}`} signedIn={!!viewer} what="comment" />}
      </section>

      <div className="claim-wrap">
        <ListingClaim listingId={l.id} label={`${l.year} ${l.model.toUpperCase()}`} report={byOwner} />
      </div>

      <Footer />
    </div>
  )
}
