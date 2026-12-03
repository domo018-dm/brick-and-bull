import Image from 'next/image'
import { getAdminClient } from '@/lib/admin-supabase'
import { timeAgo } from '@/lib/community'
import { boardById } from '@/lib/boards'
import { ModerateButtons, FeatureButton } from '@/components/admin/CommunityAdminButtons'

export const dynamic = 'force-dynamic'

type Row = Record<string, unknown> & { id: string; user_id: string; hidden: boolean; created_at: string }
const TABLE = { thread: 'threads', post: 'posts', listing_comment: 'listing_comments', member_truck: 'member_trucks' } as const
type Target = keyof typeof TABLE

function preview(type: Target, r: Row) {
  if (type === 'thread') return { title: String(r.title), body: String(r.body), href: `/community/t/${r.id}` }
  if (type === 'post') return { title: 'Reply', body: String(r.body), href: `/community/t/${r.thread_id}` }
  if (type === 'listing_comment') return { title: 'Listing comment', body: String(r.body), href: `/marketplace/${r.listing_id}` }
  return { title: `${r.year} ${r.model}${r.nickname ? ` “${r.nickname}”` : ''}`, body: String(r.story ?? ''), href: null }
}

export default async function AdminCommunity() {
  const db = getAdminClient()
  const [reportsRes, threadsRes, trucksRes, featuredRes, membersRes] = await Promise.all([
    db.from('reports').select('*').eq('resolved', false).order('created_at', { ascending: false }),
    db.from('threads').select('*').order('created_at', { ascending: false }).limit(50),
    db.from('member_trucks').select('*').order('created_at', { ascending: false }).limit(50),
    db.from('featured_trucks').select('*').order('created_at', { ascending: false }).limit(1),
    db.from('profiles').select('id, display_name, banned, created_at').order('created_at', { ascending: false }),
  ])
  const reports = reportsRes.data ?? []
  const threads = (threadsRes.data ?? []) as Row[]
  const trucks = (trucksRes.data ?? []) as Row[]
  const members = membersRes.data ?? []
  const memberById = new Map(members.map(m => [m.id, m]))
  const name = (id: string) => memberById.get(id)?.display_name ?? '(no name)'

  // Load every reported item
  const targets = new Map<string, Row>()
  for (const type of Object.keys(TABLE) as Target[]) {
    const ids = reports.filter(r => r.target_type === type).map(r => r.target_id)
    if (ids.length === 0) continue
    const { data } = await db.from(TABLE[type]).select('*').in('id', ids)
    for (const row of (data ?? []) as Row[]) targets.set(`${type}:${row.id}`, row)
  }

  const current = featuredRes.data?.[0]

  return (
    <div className="admin-page">
      <div className="admin-page-head">
        <div>
          <h1 className="display admin-page-h1">Community</h1>
          <p className="admin-page-sub mono">
            {members.filter(m => m.display_name).length} members &nbsp;·&nbsp;
            {threads.length} recent threads &nbsp;·&nbsp;
            {reports.length} open reports
          </p>
        </div>
        <a href="/community" target="_blank" rel="noopener" className="btn btn-ghost">View community ↗</a>
      </div>

      <h2 className="mono admin-form-section-title">Reports ({reports.length} open)</h2>
      <div className="admin-table-wrap" style={{ marginBottom: 48 }}>
        <table className="admin-table">
          <thead><tr><th>Reported</th><th>Content</th><th>Author</th><th>Reason</th><th>Actions</th></tr></thead>
          <tbody>
            {reports.map(r => {
              const row = targets.get(`${r.target_type}:${r.target_id}`)
              if (!row) return null
              const p = preview(r.target_type as Target, row)
              const author = memberById.get(row.user_id)
              return (
                <tr key={r.id}>
                  <td className="mono">{timeAgo(r.created_at)}<div className="admin-listing-sub">by {name(r.reporter_id)}</div></td>
                  <td style={{ maxWidth: 420 }}>
                    <div className="admin-listing-title display">
                      {p.href ? <a href={p.href} target="_blank" rel="noopener">{p.title} ↗</a> : p.title}
                    </div>
                    <div className="admin-listing-sub">{p.body.slice(0, 240)}</div>
                  </td>
                  <td>{name(row.user_id)}</td>
                  <td>{r.reason ?? '—'}</td>
                  <td>
                    <ModerateButtons type={r.target_type as Target} id={row.id} hidden={row.hidden}
                      userId={row.user_id} banned={author?.banned} reportId={r.id} />
                  </td>
                </tr>
              )
            })}
            {reports.length === 0 && <tr><td colSpan={5} className="mono" style={{ color: 'var(--muted)' }}>No open reports</td></tr>}
          </tbody>
        </table>
      </div>

      <h2 className="mono admin-form-section-title">Truck of the Week</h2>
      <p className="admin-page-sub mono" style={{ marginBottom: 16 }}>
        {current ? `Current pick set ${timeAgo(current.created_at)}${current.blurb ? ` — “${current.blurb}”` : ''}` : 'None picked yet'}.
        Pick from member trucks below, or from a listing on the Marketplace admin page.
      </p>
      <div className="admin-table-wrap" style={{ marginBottom: 48 }}>
        <table className="admin-table">
          <thead><tr><th>Photo</th><th>Member truck</th><th>Owner</th><th>Added</th><th>Actions</th></tr></thead>
          <tbody>
            {trucks.map(t => {
              const author = memberById.get(t.user_id)
              return (
                <tr key={t.id}>
                  <td className="admin-table-photo-cell">
                    <div className="admin-thumb">
                      {t.photo_url ? <Image src={String(t.photo_url)} alt="" fill className="tcard-photo" sizes="80px" />
                        : <div className="admin-thumb-empty mono">NO IMG</div>}
                    </div>
                  </td>
                  <td><div className="admin-listing-title display">{preview('member_truck', t).title}</div></td>
                  <td>{name(t.user_id)}</td>
                  <td className="mono">{timeAgo(t.created_at)}</td>
                  <td style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                    {!t.hidden && <FeatureButton type="member_truck" id={t.id} />}
                    <ModerateButtons type="member_truck" id={t.id} hidden={t.hidden} userId={t.user_id} banned={author?.banned} />
                  </td>
                </tr>
              )
            })}
            {trucks.length === 0 && <tr><td colSpan={5} className="mono" style={{ color: 'var(--muted)' }}>No member trucks yet</td></tr>}
          </tbody>
        </table>
      </div>

      <h2 className="mono admin-form-section-title">Recent threads</h2>
      <div className="admin-table-wrap">
        <table className="admin-table">
          <thead><tr><th>Thread</th><th>Board</th><th>Author</th><th>Replies</th><th>Actions</th></tr></thead>
          <tbody>
            {threads.map(t => {
              const author = memberById.get(t.user_id)
              return (
                <tr key={t.id}>
                  <td style={{ maxWidth: 420 }}>
                    <a className="admin-listing-title display" href={`/community/t/${t.id}`} target="_blank" rel="noopener">{String(t.title)} ↗</a>
                    <div className="admin-listing-sub mono">{timeAgo(t.created_at)}</div>
                  </td>
                  <td>{boardById(String(t.board))?.name}</td>
                  <td>{name(t.user_id)}</td>
                  <td className="mono">{String(t.reply_count)}</td>
                  <td>
                    <ModerateButtons type="thread" id={t.id} hidden={t.hidden} pinned={Boolean(t.pinned)}
                      userId={t.user_id} banned={author?.banned} />
                  </td>
                </tr>
              )
            })}
            {threads.length === 0 && <tr><td colSpan={5} className="mono" style={{ color: 'var(--muted)' }}>No threads yet</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  )
}
