import type { Thread } from '@/types/community'
import { boardById } from '@/lib/boards'
import { timeAgo } from '@/lib/community'

export function ThreadList({ threads, showBoard = false, empty }: { threads: Thread[]; showBoard?: boolean; empty?: string }) {
  if (threads.length === 0) return <div className="empty">{empty ?? 'No threads yet. Start the first one.'}</div>
  return (
    <ul className="cm-threads">
      {threads.map(t => (
        <li key={t.id} className="cm-thread-row">
          <a href={`/community/t/${t.id}`} className="cm-thread-link">
            <div className="cm-thread-main">
              <div className="cm-thread-title">
                {t.pinned && <span className="cm-pin mono">PINNED</span>}
                {t.photo_url && <span className="cm-has-photo mono" title="Has a photo">PHOTO</span>}
                {t.title}
              </div>
              <div className="cm-thread-meta mono">
                {showBoard && <>{boardById(t.board)?.name} · </>}
                by {t.profiles?.display_name ?? 'member'} · {timeAgo(t.created_at)}
              </div>
            </div>
            <div className="cm-thread-stats mono">
              <b>{t.reply_count}</b> {t.reply_count === 1 ? 'reply' : 'replies'}
              <span>active {timeAgo(t.last_reply_at)}</span>
            </div>
          </a>
        </li>
      ))}
    </ul>
  )
}
