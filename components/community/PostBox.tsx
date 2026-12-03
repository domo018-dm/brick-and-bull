'use client'

import { useRef, useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'

type Result = { error: string } | { success: true }

// Reply / comment box. `action` is a bound server action.
export function PostBox({
  action,
  placeholder = 'Add to the conversation…',
  button = 'Post reply',
  maxLength = 5000,
}: {
  action: (formData: FormData) => Promise<Result>
  placeholder?: string
  button?: string
  maxLength?: number
}) {
  const router = useRouter()
  const formRef = useRef<HTMLFormElement>(null)
  const [isPending, startTransition] = useTransition()
  const [err, setErr] = useState<string | null>(null)

  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const fd = new FormData(e.currentTarget)
    setErr(null)
    startTransition(async () => {
      const r = await action(fd)
      if ('error' in r) setErr(r.error)
      else { formRef.current?.reset(); router.refresh() }
    })
  }

  return (
    <form ref={formRef} className="cm-postbox" onSubmit={submit}>
      <label className="field">
        <textarea name="body" rows={4} required minLength={2} maxLength={maxLength} placeholder={placeholder} />
      </label>
      {err && <p className="mono claim-err">{err}</p>}
      <div className="cm-postbox-foot">
        <span className="mono">Be decent. Links are fine.</span>
        <button className="btn btn-primary" type="submit" disabled={isPending}>
          {isPending ? 'Posting…' : button} <span className="arr">→</span>
        </button>
      </div>
    </form>
  )
}
