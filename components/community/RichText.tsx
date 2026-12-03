// Plain text with line breaks; bare URLs become links. Never renders HTML.
const URL_RE = /(https?:\/\/[^\s<>"']+[^\s<>"'.,;:!?)\]])/g

export function RichText({ text, className }: { text: string; className?: string }) {
  const parts = text.split(URL_RE)
  return (
    <div className={`rich ${className ?? ''}`}>
      {parts.map((p, i) =>
        i % 2 === 1 ? (
          <a key={i} href={p} target="_blank" rel="nofollow ugc noopener noreferrer">{p}</a>
        ) : (
          <span key={i}>{p}</span>
        ),
      )}
    </div>
  )
}
