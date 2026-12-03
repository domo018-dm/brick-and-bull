'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { createThreadAction } from '@/lib/community-actions'
import { shrinkImage } from '@/lib/shrink-image'
import { BOARDS } from '@/lib/boards'

export function NewThreadForm({ board }: { board?: string }) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [err, setErr] = useState<string | null>(null)

  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const fd = new FormData(e.currentTarget)
    setErr(null)
    startTransition(async () => {
      try {
        const photo = fd.get('photo')
        if (photo instanceof File && photo.size > 0) fd.set('photo', await shrinkImage(photo, 2000, 3 * 1024 * 1024), 'photo.jpg')
        else fd.delete('photo')
        const r = await createThreadAction(fd)
        if ('error' in r) return setErr(r.error)
        router.push(`/community/t/${r.id}`)
      } catch (e) {
        setErr((e as Error).message)
      }
    })
  }

  return (
    <form className="sell-form cm-card" onSubmit={submit}>
      <div className="sell-form-head">
        <span className="mono">START A THREAD</span>
        <span className="mono">PHOTO OPTIONAL</span>
      </div>
      <label className="field">
        <span className="field-label mono">Board</span>
        <select name="board" required className="cm-select" defaultValue={board ?? ''}>
          <option value="" disabled>Pick a board</option>
          {BOARDS.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
        </select>
      </label>
      <label className="field">
        <span className="field-label mono">Title</span>
        <input name="title" required minLength={4} maxLength={120} placeholder="'89 F-250 7.3 IDI hard start when cold" />
      </label>
      <label className="field">
        <span className="field-label mono">Post</span>
        <textarea name="body" required rows={6} maxLength={5000} placeholder="What's going on, what have you tried…" />
      </label>
      <label className="field">
        <span className="field-label mono">Photo (optional)</span>
        <input type="file" name="photo" accept="image/*" />
      </label>
      {err && <p className="mono claim-err">{err}</p>}
      <div className="sell-form-foot">
        <span className="mono">Be decent. Links are fine.</span>
        <button className="btn btn-primary" type="submit" disabled={isPending}>
          {isPending ? 'Posting…' : 'Post thread'} <span className="arr">→</span>
        </button>
      </div>
    </form>
  )
}
