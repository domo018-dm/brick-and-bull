'use client'

import { useRef, useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { addTruckAction } from '@/lib/community-actions'
import { shrinkImage } from '@/lib/shrink-image'

const YEARS = Array.from({ length: 18 }, (_, i) => 1997 - i)

export function TruckForm() {
  const router = useRouter()
  const formRef = useRef<HTMLFormElement>(null)
  const [isPending, startTransition] = useTransition()
  const [err, setErr] = useState<string | null>(null)

  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const fd = new FormData(e.currentTarget)
    setErr(null)
    startTransition(async () => {
      try {
        const photo = fd.get('photo')
        if (photo instanceof File && photo.size > 0) fd.set('photo', await shrinkImage(photo, 1800, 3 * 1024 * 1024), 'truck.jpg')
        else fd.delete('photo')
        const r = await addTruckAction(fd)
        if ('error' in r) return setErr(r.error)
        formRef.current?.reset()
        router.refresh()
      } catch (e) {
        setErr((e as Error).message)
      }
    })
  }

  return (
    <form ref={formRef} className="sell-form cm-card" onSubmit={submit}>
      <div className="sell-form-head">
        <span className="mono">ADD YOUR TRUCK</span>
        <span className="mono">SHOWS ON YOUR PROFILE</span>
      </div>
      <div className="field-row">
        <label className="field">
          <span className="field-label mono">Year</span>
          <select name="year" required className="cm-select" defaultValue="">
            <option value="" disabled>Year</option>
            {YEARS.map(y => <option key={y} value={y}>{y}</option>)}
          </select>
        </label>
        <label className="field">
          <span className="field-label mono">Model</span>
          <select name="model" required className="cm-select" defaultValue="">
            <option value="" disabled>Model</option>
            {['F-150', 'F-250', 'F-350', 'F-100', 'Bronco', 'Other'].map(m => <option key={m}>{m}</option>)}
          </select>
        </label>
      </div>
      <div className="field-row">
        <label className="field">
          <span className="field-label mono">Engine</span>
          <input name="engine" maxLength={60} placeholder="7.3 IDI" />
        </label>
        <label className="field">
          <span className="field-label mono">Nickname (optional)</span>
          <input name="nickname" maxLength={60} placeholder="Old Red" />
        </label>
      </div>
      <label className="field">
        <span className="field-label mono">Drive</span>
        <select name="drive" className="cm-select" defaultValue="">
          <option value="">—</option>
          <option value="4x4">4×4</option>
          <option value="2wd">4×2</option>
        </select>
      </label>
      <label className="field">
        <span className="field-label mono">The story (optional)</span>
        <textarea name="story" rows={3} maxLength={2000} placeholder="Bought it off a rancher in '09, swapped in a ZF5…" />
      </label>
      <label className="field">
        <span className="field-label mono">Photo (optional)</span>
        <input type="file" name="photo" accept="image/*" />
      </label>
      {err && <p className="mono claim-err">{err}</p>}
      <div className="sell-form-foot">
        <span className="mono">1980–1997 only</span>
        <button className="btn btn-primary" type="submit" disabled={isPending}>
          {isPending ? 'Saving…' : 'Add truck'} <span className="arr">→</span>
        </button>
      </div>
    </form>
  )
}
