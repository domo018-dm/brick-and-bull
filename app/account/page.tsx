import type { Metadata } from 'next'
import { getViewer } from '@/lib/auth'
import { getMemberTrucks } from '@/lib/community'
import { signOutAction } from '@/lib/community-actions'
import { PageShell } from '@/components/community/PageShell'
import { SignInForm } from '@/components/community/SignInForm'
import { ProfileForm } from '@/components/community/ProfileForm'
import { TruckForm } from '@/components/community/TruckForm'
import { MemberTruckCard } from '@/components/community/MemberTruckCard'
import { PostActions } from '@/components/community/PostActions'
import { getOwnListings } from '@/lib/listings'
import { fmtPrice } from '@/lib/listing-format'
import { memberHref } from '@/lib/slug'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'Your account — Brick & Bull', robots: { index: false } }

interface Props { searchParams: Promise<{ next?: string; error?: string; welcome?: string; closed?: string }> }

export default async function AccountPage({ searchParams }: Props) {
  const sp = await searchParams
  const next = sp.next?.startsWith('/') && !sp.next.startsWith('//') ? sp.next : '/community'
  const viewer = await getViewer()

  if (!viewer) {
    return (
      <PageShell>
        <section className="section cm-narrow">
          <div className="kicker"><span className="kicker-rule" />THE GARAGE · COMMUNITY</div>
          <h1 className="section-h display cm-page-h">Join the garage.</h1>
          <p className="section-lede cm-lede">
            Ask questions, post your truck, and get a second opinion on a truck you found.
            Enter your email and we&apos;ll send a one-time sign-in link.
          </p>
          {sp.error && (
            <p className="mkt-note mkt-note--warn">That sign-in link didn&apos;t work — it may have expired or been
              opened in a different browser. Request a new one below.</p>
          )}
          <SignInForm next={next} />
        </section>
      </PageShell>
    )
  }

  const named = !!viewer.profile?.display_name
  const [trucks, listings] = named
    ? await Promise.all([getMemberTrucks({ userId: viewer.id }), getOwnListings(viewer.id)])
    : [[], []]

  return (
    <PageShell>
      <section className="section cm-narrow">
        <div className="kicker"><span className="kicker-rule" />YOUR ACCOUNT · {viewer.email}</div>
        <h1 className="section-h display cm-page-h">
          {named ? `Hey, ${viewer.profile!.display_name}.` : 'Welcome in.'}
        </h1>
        {!named && <p className="section-lede cm-lede">Pick a display name — it&apos;s how you&apos;ll show up on your posts.</p>}
        {viewer.profile?.banned && <p className="mkt-note mkt-note--warn">Your account can no longer post.</p>}

        <ProfileForm profile={viewer.profile} next={sp.welcome ? next : undefined} />

        {named && (
          <>
            <div className="cm-block">
              <div className="kicker"><span className="kicker-rule" />TRUCKS YOU&apos;RE SELLING</div>
              {sp.closed && <p className="mkt-note">Done — that listing is off the site.</p>}
              {listings.length > 0 && (
                <ul className="my-listings">
                  {listings.map(l => (
                    <li key={l.id} className={l.status === 'hidden' ? 'is-closed' : ''}>
                      <span className="my-listing-name">{l.year} {l.model} · {fmtPrice(l.price)}</span>
                      {l.status === 'hidden' ? (
                        <span className="mono my-listing-state">{l.sold_at ? 'SOLD' : 'REMOVED'}</span>
                      ) : (
                        <span className="my-listing-links">
                          <a href={`/truck/${l.id}`}>View</a>
                          <a href={`/truck/${l.id}/edit`}>Edit</a>
                        </span>
                      )}
                    </li>
                  ))}
                </ul>
              )}
              <a className="btn btn-primary" href="/sell">List a truck for sale <span className="arr">→</span></a>
            </div>

            <div className="cm-block">
              <div className="kicker"><span className="kicker-rule" />YOUR TRUCKS</div>
              {trucks.length > 0 && (
                <div className="cm-my-trucks">
                  {trucks.map(t => (
                    <div key={t.id}>
                      <MemberTruckCard truck={t} showOwner={false} />
                      <PostActions type="member_truck" id={t.id} isOwner canReport={false} />
                    </div>
                  ))}
                </div>
              )}
              <TruckForm />
            </div>
            <p className="mono cm-time">
              Your public page: <a className="cm-inline-link" href={memberHref(viewer.profile!.display_name!)}>{memberHref(viewer.profile!.display_name!)}</a>
            </p>
          </>
        )}

        <form action={signOutAction} className="cm-signout">
          <button type="submit" className="btn btn-ghost">Sign out</button>
        </form>
      </section>
    </PageShell>
  )
}
