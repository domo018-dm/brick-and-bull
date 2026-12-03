import { redirect } from 'next/navigation'
import { getViewer } from '@/lib/auth'
import { boardById } from '@/lib/boards'
import { PageShell } from '@/components/community/PageShell'
import { NewThreadForm } from '@/components/community/NewThreadForm'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'New thread — Brick & Bull Community', robots: { index: false } }

export default async function NewThreadPage({ searchParams }: { searchParams: Promise<{ board?: string }> }) {
  const { board } = await searchParams
  const viewer = await getViewer()
  const target = `/community/new${board ? `?board=${board}` : ''}`
  if (!viewer?.profile?.display_name) redirect(`/account?next=${encodeURIComponent(target)}`)

  return (
    <PageShell>
      <div className="tdetail-back"><a href={board ? `/community/${board}` : '/community'}>← Back</a></div>
      <section className="section cm-narrow">
        <h1 className="section-h display cm-page-h">New thread</h1>
        <NewThreadForm board={boardById(board ?? '')?.id} />
      </section>
    </PageShell>
  )
}
