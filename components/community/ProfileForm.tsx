'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { NAME_HELP } from '@/lib/slug'
import { saveProfileAction } from '@/lib/community-actions'
import type { Profile } from '@/types/community'

export function ProfileForm({ profile, next }: { profile: Profile | null; next?: string }) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null)

  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const fd = new FormData(e.currentTarget)
    const isNew = !profile?.display_name
    startTransition(async () => {
      const r = await saveProfileAction(fd)
      if ('error' in r) return setMsg({ ok: false, text: r.error })
      if (isNew && next) router.push(next)
      else { setMsg({ ok: true, text: 'Saved.' }); router.refresh() }
    })
  }

  return (
    <form className="sell-form cm-card" onSubmit={submit}>
      <div className="sell-form-head">
        <span className="mono">YOUR PROFILE</span>
        <span className="mono">SHOWN ON YOUR POSTS</span>
      </div>
      <div className="field-row">
        <label className="field">
          <span className="field-label mono">Display name</span>
          <input name="display_name" required minLength={3} maxLength={24} title={NAME_HELP}
            defaultValue={profile?.display_name ?? ''} placeholder="Dave Miller" autoComplete="nickname" />
        </label>
        <label className="field">
          <span className="field-label mono">State (optional)</span>
          <input name="state" maxLength={2} defaultValue={profile?.state ?? ''} placeholder="AZ" />
        </label>
      </div>
      <label className="field">
        <span className="field-label mono">About you (optional)</span>
        <textarea name="bio" rows={3} maxLength={500} defaultValue={profile?.bio ?? ''}
          placeholder="Wrenching on a '91 F-250 since high school…" />
      </label>
      {msg && <p className={`mono ${msg.ok ? 'cm-ok' : 'claim-err'}`}>{msg.text}</p>}
      <div className="sell-form-foot">
        <span className="mono">Letters, numbers, - and _</span>
        <button className="btn btn-primary" type="submit" disabled={isPending}>
          {isPending ? 'Saving…' : 'Save profile'} <span className="arr">→</span>
        </button>
      </div>
    </form>
  )
}
