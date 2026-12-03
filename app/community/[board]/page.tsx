import { notFound } from 'next/navigation'
import type { Metadata } from 'next'
import { boardById, getThreads } from '@/lib/community'
import { getViewer } from '@/lib/auth'
import { PageShell } from '@/components/community/PageShell'
import { ThreadList } from '@/components/community/ThreadList'

export const dynamic = 'force-dynamic'

interface Props { params: Promise<{ board: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const b = boardById((await params).board)
  return b ? { title: `${b.name} — Brick & Bull Community`, description: b.blurb } : { title: 'Not Found' }
}

export default async function BoardPage({ params }: Props) {
  const b = boardById((await params).board)
  if (!b) notFound()
  const [threads, viewer] = await Promise.all([getThreads({ board: b.id, limit: 100 }), getViewer()])
  const newHref = `/community/new?board=${b.id}`

  return (
    <PageShell>
      <div className="tdetail-back"><a href="/community">← All boards</a></div>
      <section className="section cm-section">
        <header className="section-head">
          <div className="section-head-l">
            <div className="kicker"><span className="kicker-rule" />COMMUNITY · BOARD</div>
            <h1 className="section-h display">{b.name}</h1>
          </div>
          <div className="section-head-r">
            <p className="section-lede">{b.blurb}</p>
            <div className="cm-head-ctas">
              <a className="btn btn-primary"
                href={viewer?.profile?.display_name ? newHref : `/account?next=${encodeURIComponent(newHref)}`}>
                Start a thread <span className="arr">→</span>
              </a>
            </div>
          </div>
        </header>
        <ThreadList threads={threads} />
      </section>
    </PageShell>
  )
}
