import { notFound, permanentRedirect } from 'next/navigation'
import { nameSlug } from '@/lib/slug'
import type { Metadata } from 'next'
import { getProfileByName, getMemberTrucks, getMemberActivity, timeAgo } from '@/lib/community'
import { PageShell } from '@/components/community/PageShell'
import { Avatar } from '@/components/community/AuthorLine'
import { MemberTruckCard } from '@/components/community/MemberTruckCard'
import { ThreadList } from '@/components/community/ThreadList'

export const dynamic = 'force-dynamic'

interface Props { params: Promise<{ name: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = await getProfileByName((await params).name)
  return p?.display_name ? { title: `${p.display_name} — Brick & Bull Community` } : { title: 'Not Found' }
}

export default async function MemberPage({ params }: Props) {
  const { name } = await params
  const profile = await getProfileByName(name)
  if (!profile?.display_name) notFound()
  // One address per member: old-style links forward to /members/<slug>
  if (name !== nameSlug(profile.display_name)) permanentRedirect(`/members/${nameSlug(profile.display_name)}`)
  const [trucks, activity] = await Promise.all([
    getMemberTrucks({ userId: profile.id }),
    getMemberActivity(profile.id),
  ])
  const since = new Date(profile.created_at).toLocaleDateString('en-US', { month: 'short', year: 'numeric' })

  return (
    <PageShell>
      <div className="tdetail-back"><a href="/community">← Community</a></div>
      <section className="section cm-section">
        <div className="cm-member-head">
          <Avatar name={profile.display_name} size={72} />
          <div>
            <h1 className="display cm-member-name">{profile.display_name}</h1>
            <div className="mono cm-time">
              {[profile.state, `Member since ${since}`].filter(Boolean).join(' · ')}
            </div>
          </div>
        </div>
        {profile.bio && <p className="section-lede cm-member-bio">{profile.bio}</p>}

        <div className="cm-block">
          <div className="kicker"><span className="kicker-rule" />TRUCKS</div>
          {trucks.length > 0 ? (
            <div className="tcard-grid">
              {trucks.map(t => <MemberTruckCard key={t.id} truck={t} showOwner={false} />)}
            </div>
          ) : <div className="empty">No trucks added yet.</div>}
        </div>

        <div className="cm-block">
          <div className="kicker"><span className="kicker-rule" />THREADS STARTED</div>
          <ThreadList threads={activity.threads.map(t => ({ ...t, profiles: { id: profile.id, display_name: profile.display_name! } }))}
            showBoard empty="No threads yet." />
        </div>

        {activity.posts.length > 0 && (
          <div className="cm-block">
            <div className="kicker"><span className="kicker-rule" />RECENT REPLIES</div>
            <ul className="cm-threads">
              {activity.posts.map(p => (
                <li key={p.id} className="cm-thread-row">
                  <a className="cm-thread-link" href={`/community/t/${p.thread_id}`}>
                    <div className="cm-thread-main">
                      <div className="cm-thread-title">{p.threads?.title}</div>
                      <div className="cm-thread-meta">{p.body.slice(0, 140)}{p.body.length > 140 ? '…' : ''}</div>
                    </div>
                    <div className="cm-thread-stats mono"><span>{timeAgo(p.created_at)}</span></div>
                  </a>
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>
    </PageShell>
  )
}
