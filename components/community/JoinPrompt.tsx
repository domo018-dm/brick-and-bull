// Shown instead of a post box when the visitor can't post yet
export function JoinPrompt({ next, signedIn, what = 'join the conversation' }: { next: string; signedIn: boolean; what?: string }) {
  return (
    <div className="cm-join">
      <span>{signedIn ? `Pick a display name to ${what}.` : `Sign in with your email to ${what}.`}</span>
      <a className="btn btn-primary" href={`/account?next=${encodeURIComponent(next)}`}>
        {signedIn ? 'Set up your profile' : 'Sign in'} <span className="arr">→</span>
      </a>
    </div>
  )
}
