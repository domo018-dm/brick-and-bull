import type { Thread } from '@/types/community'
import type { Featured } from '@/lib/community'
import { ThreadList } from './ThreadList'
import { TruckOfTheWeek } from './TruckOfTheWeek'

export function CommunityStrip({ threads, featured }: { threads: Thread[]; featured: Featured | null }) {
  return (
    <section id="community" className="section cm-strip">
      <header className="section-head">
        <div className="section-head-l">
          <div className="kicker"><span className="kicker-rule" />03 · THE GARAGE</div>
          <h2 className="section-h display">Talk trucks.</h2>
        </div>
        <div className="section-head-r">
          <p className="section-lede">
            Ask about a hard-starting 7.3, get a second opinion on a Marketplace find, hunt down a
            grille, or show off yours. Free to join.
          </p>
          <div className="cm-head-ctas">
            <a className="btn btn-primary" href="/community">Visit the community <span className="arr">→</span></a>
            <a className="btn btn-ghost" href="/account">Sign in / join</a>
          </div>
        </div>
      </header>
      {featured && <TruckOfTheWeek featured={featured} />}
      <ThreadList threads={threads} showBoard empty="The garage just opened. Be the first to ask a question." />
    </section>
  )
}
