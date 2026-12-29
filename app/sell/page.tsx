import type { Metadata } from 'next'
import { getViewer } from '@/lib/auth'
import { PageShell } from '@/components/community/PageShell'
import { SignInForm } from '@/components/community/SignInForm'
import { ListingForm } from '@/components/ListingForm'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = {
  title: 'List your truck free — Brick & Bull',
  description: 'Selling a 1980–1997 Ford F-150, F-250 or F-350? List it free with photos and videos. Buyers contact you directly.',
}

export default async function SellPage() {
  const viewer = await getViewer()
  const named = !!viewer?.profile?.display_name

  return (
    <PageShell>
      <section className="section cm-narrow sell-page">
        <div className="kicker"><span className="kicker-rule" />LIST YOURS FREE</div>
        <h1 className="section-h display cm-page-h">Selling an old F-Series?</h1>
        <p className="section-lede cm-lede">
          If it&apos;s a 1980–1997 F-150, F-250 or F-350, list it here free — photos, videos, the whole
          story. It goes live right away, buyers contact you directly, and you can edit it or mark
          it sold any time.
        </p>

        {!viewer && (
          <>
            <p className="sell-step mono">STEP 1 · SIGN IN WITH YOUR EMAIL</p>
            <p className="mkt-note">
              We&apos;ll email you a one-time link — no password. It keeps your listing yours, so only
              you can change it.
            </p>
            <SignInForm next="/sell" />
          </>
        )}

        {viewer && !named && (
          <div className="cm-card sell-need-name">
            <p>One quick thing first: pick a display name on your account page, then come back here.</p>
            <a className="btn btn-primary" href="/account?next=/sell&welcome=1">Pick a display name <span className="arr">→</span></a>
          </div>
        )}

        {viewer && named && viewer.profile?.banned && (
          <p className="mkt-note mkt-note--warn">Your account can no longer post listings.</p>
        )}

        {viewer && named && !viewer.profile?.banned && <ListingForm defaultEmail={viewer.email} />}
      </section>
    </PageShell>
  )
}
