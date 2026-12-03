'use client'

import { useState } from 'react'
import { getBrowserSupabase } from '@/lib/supabase-browser'

export function SignInForm({ next }: { next: string }) {
  const [email, setEmail] = useState('')
  const [state, setState] = useState<'idle' | 'sending' | 'sent'>('idle')
  const [err, setErr] = useState<string | null>(null)

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setErr(null)
    setState('sending')
    const { error } = await getBrowserSupabase().auth.signInWithOtp({
      email: email.trim(),
      options: {
        emailRedirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(next)}`,
        shouldCreateUser: true,
      },
    })
    if (error) {
      setErr(/rate limit/i.test(error.message)
        ? 'Too many sign-in emails right now. Please try again in a little while.'
        : error.message)
      setState('idle')
    } else {
      setState('sent')
    }
  }

  if (state === 'sent') {
    return (
      <div className="sell-thanks">
        <span className="mono">CHECK YOUR EMAIL</span>
        <h3 className="display">Sign-in link sent to {email}.</h3>
        <p>Open it in this same browser to finish signing in. No password needed.</p>
      </div>
    )
  }

  return (
    <form className="sell-form cm-card" onSubmit={submit}>
      <div className="sell-form-head">
        <span className="mono">SIGN IN OR JOIN</span>
        <span className="mono">FREE · NO PASSWORD</span>
      </div>
      <label className="field">
        <span className="field-label mono">Email</span>
        <input type="email" required value={email} onChange={e => setEmail(e.target.value)} placeholder="you@example.com" />
      </label>
      {err && <p className="mono claim-err">{err}</p>}
      <div className="sell-form-foot">
        <span className="mono">We email you a one-time link</span>
        <button className="btn btn-primary" type="submit" disabled={state === 'sending'}>
          {state === 'sending' ? 'Sending…' : 'Email me a link'} <span className="arr">→</span>
        </button>
      </div>
    </form>
  )
}
