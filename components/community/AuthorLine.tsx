import type { Author } from '@/types/community'
import { timeAgo } from '@/lib/community'

export function Avatar({ name, size = 36 }: { name: string; size?: number }) {
  return (
    <span className="cm-avatar" style={{ width: size, height: size, fontSize: size * 0.4 }} aria-hidden="true">
      {name.slice(0, 2).toUpperCase()}
    </span>
  )
}

export function AuthorLine({ author, flair, at }: { author: Author | null | undefined; flair?: string; at: string }) {
  const name = author?.display_name ?? 'member'
  return (
    <div className="cm-author">
      <Avatar name={name} />
      <div>
        <a className="cm-author-name" href={`/members/${name}`}>{name}</a>
        {flair && <span className="cm-flair mono">{flair}</span>}
        <div className="cm-time mono">{timeAgo(at)}</div>
      </div>
    </div>
  )
}
