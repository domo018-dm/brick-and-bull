'use client'

import { useState } from 'react'

const EMPTY = { year: '', model: '', state: '', price: '', name: '', contact: '', notes: '', website: '' }
type FormState = typeof EMPTY

export function SellCTA() {
  const [form, setForm] = useState<FormState>(EMPTY)
  const [state, setState] = useState<'idle' | 'sending' | 'sent'>('idle')
  const [err, setErr] = useState<string | null>(null)

  const update = (k: keyof FormState) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setForm(prev => ({ ...prev, [k]: e.target.value }))

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setErr(null)
    setState('sending')
    try {
      const res = await fetch('/api/seller-leads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(data.error ?? 'Something went wrong.')
      setState('sent')
    } catch (e) {
      setErr((e as Error).message)
      setState('idle')
    }
  }

  return (
    <section id="sell" className="section sell">
      <div className="sell-inner">
        <div className="sell-l">
          <div className="kicker light"><span className="kicker-rule" />06 · LIST YOURS FREE</div>
          <h2 className="section-h display light">
            Selling an<br /> old F-Series?
          </h2>
          <p className="sell-lede">
            If it&apos;s a 1980–1997 F-150, F-250 or F-350, we&apos;ll put it in front of people who are
            looking for exactly that. Free. Already listed somewhere? We may have found it already.
          </p>
          <ul className="sell-bullets">
            <li><span className="mono">01</span> Tell us about the truck</li>
            <li><span className="mono">02</span> We get in touch for photos and details</li>
            <li><span className="mono">03</span> It goes up with the daily finds</li>
            <li><span className="mono">04</span> Buyers contact you directly · no fees</li>
          </ul>
        </div>
        <form className="sell-form" onSubmit={submit}>
          <div className="sell-form-head">
            <span className="mono">LIST YOUR TRUCK</span>
            <span className="mono">FREE · NO FEES</span>
          </div>
          {state !== 'sent' ? (
            <>
              <div className="field-row">
                <Field label="Year" placeholder="1987" value={form.year} onChange={update('year')} />
                <Field label="Model" placeholder="F-250" value={form.model} onChange={update('model')} />
              </div>
              <div className="field-row">
                <Field label="State" placeholder="AZ" value={form.state} onChange={update('state')} />
                <Field label="Asking price" placeholder="$9,500" value={form.price} onChange={update('price')} />
              </div>
              <div className="field-row">
                <Field label="Your name" placeholder="John Smith" value={form.name} onChange={update('name')} required />
                <Field label="Phone or email" placeholder="(505) 555-0100" value={form.contact} onChange={update('contact')} required />
              </div>
              <Field
                label="About the truck — engine, drive, title, condition"
                placeholder="7.3 IDI diesel, 4×4, clean title, runs and drives, some rust on cab corners…"
                value={form.notes}
                onChange={update('notes')}
                textarea
              />
              <input
                className="claim-hp" tabIndex={-1} autoComplete="off" aria-hidden="true"
                name="website" value={form.website} onChange={update('website')}
              />
              {err && <p className="mono claim-err">{err}</p>}
              <div className="sell-form-foot">
                <span className="mono">No obligation · no fees</span>
                <button className="btn btn-primary" type="submit" disabled={state === 'sending'}>
                  {state === 'sending' ? 'Sending…' : 'Send it in'} <span className="arr">→</span>
                </button>
              </div>
            </>
          ) : (
            <div className="sell-thanks">
              <div className="mono">RECEIVED</div>
              <h3 className="display">Thanks — we&apos;ll be in touch.</h3>
              <p>We&apos;ll reach out for photos and get your truck listed.</p>
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => { setState('idle'); setForm(EMPTY) }}
              >
                Submit another
              </button>
            </div>
          )}
        </form>
      </div>
    </section>
  )
}

function Field({
  label,
  placeholder,
  value,
  onChange,
  textarea,
  required,
}: {
  label: string
  placeholder: string
  value: string
  onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => void
  textarea?: boolean
  required?: boolean
}) {
  return (
    <label className="field">
      <span className="field-label mono">{label}</span>
      {textarea ? (
        <textarea placeholder={placeholder} value={value} onChange={onChange} rows={4} maxLength={2000} />
      ) : (
        <input type="text" placeholder={placeholder} value={value} onChange={onChange} required={required} maxLength={200} />
      )}
    </label>
  )
}
