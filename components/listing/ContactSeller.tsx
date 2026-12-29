'use client'

import { useState, useTransition } from 'react'
import { getListingContactAction } from '@/lib/listing-actions'
import type { ListingContact } from '@/types/listing'

// "Message seller" for trucks listed by their owners: the contact details are
// fetched on tap, so they aren't in the page for scrapers to collect.
export function ContactSeller({ listingId, label }: { listingId: string; label: string }) {
  const [contact, setContact] = useState<ListingContact | null>(null)
  const [err, setErr] = useState<string | null>(null)
  const [isPending, startTransition] = useTransition()

  function reveal() {
    startTransition(async () => {
      const r = await getListingContactAction(listingId)
      if ('error' in r) setErr(r.error)
      else setContact(r)
    })
  }

  if (!contact) {
    return (
      <>
        <button type="button" className="btn btn-primary" onClick={reveal} disabled={isPending}>
          {isPending ? 'Loading…' : 'Message seller'} <span className="arr">→</span>
        </button>
        {err && <p className="mono claim-err">{err}</p>}
      </>
    )
  }

  const digits = contact.phone?.replace(/\D/g, '')
  const subject = encodeURIComponent(`Your ${label} on Brick & Bull`)
  return (
    <div className="contact-box">
      <div className="mono contact-h">CONTACT THE SELLER</div>
      {contact.phone && (
        <div className="contact-row">
          <a className="contact-big" href={`tel:+1${digits}`}>{contact.phone}</a>
          <span className="contact-actions">
            <a href={`tel:+1${digits}`}>Call</a>
            {contact.texts_ok && <a href={`sms:+1${digits}`}>Text</a>}
          </span>
        </div>
      )}
      {contact.email && (
        <div className="contact-row">
          <a className="contact-email" href={`mailto:${contact.email}?subject=${subject}`}>{contact.email}</a>
        </div>
      )}
      {contact.url && (
        <div className="contact-row">
          <a className="contact-link" href={contact.url} target="_blank" rel="noopener noreferrer nofollow">
            See the seller&apos;s other listing <span className="arr">↗</span>
          </a>
        </div>
      )}
      <p className="contact-note">Mention you found it on Brick &amp; Bull. Never pay before you&apos;ve seen the truck.</p>
    </div>
  )
}
