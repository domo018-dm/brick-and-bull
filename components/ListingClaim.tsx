'use client'

import { useEffect, useState } from 'react'

type Kind = 'remove' | 'claim'

// report: trucks listed by their owners get a plain "report this listing" form instead
export function ListingClaim({ listingId, label, report = false }: { listingId: string; label: string; report?: boolean }) {
  const [open, setOpen] = useState(false)
  const [kind, setKind] = useState<Kind>('remove')
  const [form, setForm] = useState({ name: '', contact: '', message: '', website: '' })
  const [state, setState] = useState<'idle' | 'sending' | 'sent'>('idle')
  const [err, setErr] = useState<string | null>(null)

  // Links to /truck/<id>#claim to open the form directly
  useEffect(() => {
    if (window.location.hash === '#claim') setOpen(true)
  }, [])

  const update = (k: keyof typeof form) =>
    (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      setForm(prev => ({ ...prev, [k]: e.target.value }))

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setErr(null)
    setState('sending')
    try {
      const res = await fetch('/api/listing-requests', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ listing_id: listingId, kind, ...form }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(data.error ?? 'Something went wrong.')
      setState('sent')
    } catch (e) {
      setErr((e as Error).message)
      setState('idle')
    }
  }

  if (!open) {
    return (
      <div className="claim-link-row" id="claim">
        <button className="claim-link" onClick={() => setOpen(true)}>
          {report ? 'Something wrong with this listing? Report it →' : 'Is this your truck? Remove it, or list it here free →'}
        </button>
      </div>
    )
  }

  return (
    <section className="claim" id="claim">
      {state === 'sent' ? (
        <div className="sell-thanks">
          <span className="mono">RECEIVED</span>
          <h3 className="display">Thanks — we&apos;ve got it.</h3>
          <p>
            {report
              ? "We'll take a look, usually within one business day."
              : kind === 'remove'
              ? "We'll take this listing down, usually within one business day."
              : "We'll reach out about listing your truck with us — free."}
          </p>
        </div>
      ) : (
        <form className="sell-form claim-form" onSubmit={submit}>
          <div className="sell-form-head">
            <span className="mono">{report ? 'REPORT THIS LISTING' : 'IS THIS YOUR TRUCK?'}</span>
            <span className="mono">{label}</span>
          </div>
          {!report && <div className="filter-chips">
            <button type="button" className={`chip ${kind === 'remove' ? 'is-on' : ''}`} onClick={() => setKind('remove')}>
              Remove this listing
            </button>
            <button type="button" className={`chip ${kind === 'claim' ? 'is-on' : ''}`} onClick={() => setKind('claim')}>
              List it here free
            </button>
          </div>}
          <div className="field-row">
            <label className="field">
              <span className="field-label mono">Your name</span>
              <input required maxLength={100} value={form.name} onChange={update('name')} />
            </label>
            <label className="field">
              <span className="field-label mono">Phone or email</span>
              <input required maxLength={200} value={form.contact} onChange={update('contact')} />
            </label>
          </div>
          <label className="field">
            <span className="field-label mono">{report ? 'What’s wrong? (scam, already sold, wrong info…)' : 'Anything else? (optional)'}</span>
            <textarea rows={3} maxLength={1000} value={form.message} onChange={update('message')} />
          </label>
          {/* Honeypot — hidden from people */}
          <input
            className="claim-hp" tabIndex={-1} autoComplete="off" aria-hidden="true"
            value={form.website} onChange={update('website')} name="website"
          />
          {err && <p className="mono claim-err">{err}</p>}
          <div className="sell-form-foot">
            <span className="mono">We review every request by hand</span>
            <button type="submit" className="btn btn-primary" disabled={state === 'sending'}>
              {state === 'sending' ? 'Sending…' : 'Send request'} <span className="arr">→</span>
            </button>
          </div>
        </form>
      )}
    </section>
  )
}
