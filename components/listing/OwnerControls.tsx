'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { closeListingAction } from '@/lib/listing-actions'

// Shown to the seller on their own listing
export function OwnerControls({ listingId }: { listingId: string }) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [err, setErr] = useState<string | null>(null)

  function close(reason: 'sold' | 'removed') {
    const q = reason === 'sold'
      ? 'Mark this truck as sold? It comes off the site.'
      : 'Take this listing down? It comes off the site.'
    if (!window.confirm(q)) return
    startTransition(async () => {
      const r = await closeListingAction(listingId, reason)
      if ('error' in r) return setErr(r.error)
      router.push('/account?closed=1')
      router.refresh()
    })
  }

  return (
    <div className="owner-box">
      <div className="mono contact-h">YOUR LISTING</div>
      <div className="owner-actions">
        <a className="btn btn-ghost" href={`/truck/${listingId}/edit`}>Edit</a>
        <button type="button" className="btn btn-ghost" disabled={isPending} onClick={() => close('sold')}>Mark sold</button>
        <button type="button" className="claim-link" disabled={isPending} onClick={() => close('removed')}>Remove</button>
      </div>
      {err && <p className="mono claim-err">{err}</p>}
    </div>
  )
}
