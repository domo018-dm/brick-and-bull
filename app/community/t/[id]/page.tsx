import { notFound } from 'next/navigation'
import type { Metadata } from 'next'
import Image from 'next/image'
import { getThread, getFlair, boardById } from '@/lib/community'
import { getViewer } from '@/lib/auth'
import { replyAction } from '@/lib/community-actions'
import { PageShell } from '@/components/community/PageShell'
import { AuthorLine } from '@/components/community/AuthorLine'
import { RichText } from '@/components/community/RichText'
import { PostBox } from '@/components/community/PostBox'
import { PostActions } from '@/components/community/PostActions'
import { JoinPrompt } from '@/components/community/JoinPrompt'

export const dynamic = 'force-dynamic'

interface Props { params: Promise<{ id: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const data = await getThread((await params).id)
  if (!data) return { title: 'Not Found' }
  return {
    title: `${data.thread.title} — Brick & Bull Community`,
    description: data.thread.body.slice(0, 160),
  }
}

export default async function ThreadPage({ params }: Props) {
  const { id } = await params
  const [data, viewer] = await Promise.all([getThread(id), getViewer()])
  if (!data) notFound()
  const { thread, posts } = data
  const board = boardById(thread.board)
  const flair = await getFlair([thread.user_id, ...posts.map(p => p.user_id)])
  const named = !!viewer?.profile?.display_name
  const canPost = named && !viewer?.profile?.banned

  return (
    <PageShell>
      <div className="tdetail-back"><a href={`/community/${thread.board}`}>← {board?.name ?? 'Community'}</a></div>
      <section className="section cm-narrow">
        <div className="kicker"><span className="kicker-rule" />{board?.name.toUpperCase()}</div>
        <h1 className="display cm-thread-h">{thread.title}</h1>

        <article className="cm-post cm-post--op">
          <AuthorLine author={thread.profiles} flair={flair[thread.user_id]} at={thread.created_at} />
          <RichText text={thread.body} className="cm-post-body" />
          {thread.photo_url && (
            <a className="cm-post-photo" href={thread.photo_url} target="_blank" rel="noopener noreferrer">
              <Image src={thread.photo_url} alt="" fill className="tcard-photo" sizes="(max-width: 720px) 100vw, 780px" />
            </a>
          )}
          <PostActions type="thread" id={thread.id} isOwner={viewer?.id === thread.user_id}
            canReport={named} afterDelete={`/community/${thread.board}`} />
        </article>

        <div className="cm-replies-h mono">{posts.length} {posts.length === 1 ? 'REPLY' : 'REPLIES'}</div>
        {posts.map(p => (
          <article key={p.id} className="cm-post">
            <AuthorLine author={p.profiles} flair={flair[p.user_id]} at={p.created_at} />
            <RichText text={p.body} className="cm-post-body" />
            <PostActions type="post" id={p.id} isOwner={viewer?.id === p.user_id} canReport={named} />
          </article>
        ))}

        {canPost
          ? <PostBox action={replyAction.bind(null, thread.id)} />
          : <JoinPrompt next={`/community/t/${thread.id}`} signedIn={!!viewer} what="reply" />}
      </section>
    </PageShell>
  )
}
