import type { Metadata } from 'next'
import { BOARDS, getBoardStats, getThreads, getMemberTrucks, getFeatured, timeAgo } from '@/lib/community'
import { getViewer } from '@/lib/auth'
import { PageShell } from '@/components/community/PageShell'
import { ThreadList } from '@/components/community/ThreadList'
import { TruckOfTheWeek } from '@/components/community/TruckOfTheWeek'
import { MemberTruckCard } from '@/components/community/MemberTruckCard'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Community — Brick & Bull',
  description: 'Talk 1980–1997 Ford F-Series: tech questions, buying advice, parts, and show off your truck.',
}

export default async function CommunityPage() {
  const [stats, recent, trucks, featured, viewer] = await Promise.all([
    getBoardStats(), getThreads({ limit: 8 }), getMemberTrucks({ limit: 6 }), getFeatured(), getViewer(),
  ])
  const named = !!viewer?.profile?.display_name

  return (
    <PageShell>
      <section className="section cm-section">
        <header className="section-head">
          <div className="section-head-l">
            <div className="kicker"><span className="kicker-rule" />THE GARAGE · COMMUNITY</div>
            <h1 className="section-h display">Pull up<br />a creeper.</h1>
          </div>
          <div className="section-head-r">
            <p className="section-lede">
              Questions, build threads, buying advice and parts hunting for 1980–1997 F-Series owners
              and the people who want to be one. Free to read. Sign in with your email to post.
            </p>
            <div className="cm-head-ctas">
              <a className="btn btn-primary" href={named ? '/community/new' : '/account?next=/community/new'}>
                Start a thread <span className="arr">→</span>
              </a>
              <a className="btn btn-ghost" href="/account">{viewer ? 'Your account' : 'Sign in / join'}</a>
            </div>
          </div>
        </header>

        {featured && <TruckOfTheWeek featured={featured} />}

        <div className="cm-boards">
          {BOARDS.map(b => {
            const s = stats[b.id]
            return (
              <a key={b.id} className="cm-board" href={`/community/${b.id}`}>
                <div className="cm-board-name display">{b.name}</div>
                <p className="cm-board-blurb">{b.blurb}</p>
                <div className="cm-board-foot mono">
                  <span>{s.threads} {s.threads === 1 ? 'thread' : 'threads'}</span>
                  {s.latest && <span>Latest {timeAgo(s.latest.last_reply_at)}</span>}
                </div>
              </a>
            )
          })}
        </div>

        <div className="cm-split">
          <div>
            <div className="kicker"><span className="kicker-rule" />LATEST CONVERSATIONS</div>
            <ThreadList threads={recent} showBoard empty="Quiet in here so far. Ask the first question." />
          </div>
        </div>

        <div className="cm-block">
          <div className="kicker"><span className="kicker-rule" />MEMBER TRUCKS</div>
          {trucks.length > 0 ? (
            <div className="tcard-grid">
              {trucks.map(t => <MemberTruckCard key={t.id} truck={t} />)}
            </div>
          ) : (
            <div className="empty">
              No member trucks yet. <a href="/account" className="cm-inline-link">Add yours</a> and it might be the next Truck of the Week.
            </div>
          )}
        </div>
      </section>
    </PageShell>
  )
}
