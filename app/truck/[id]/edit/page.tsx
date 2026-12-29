import { notFound, redirect } from 'next/navigation'
import type { Metadata } from 'next'
import { getViewer } from '@/lib/auth'
import { isUuid } from '@/lib/community'
import { getListingForEdit, getOwnListingContact } from '@/lib/listings'
import { PageShell } from '@/components/community/PageShell'
import { ListingForm } from '@/components/ListingForm'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'Edit your listing — Brick & Bull', robots: { index: false } }

interface Props { params: Promise<{ id: string }> }

export default async function EditListingPage({ params }: Props) {
  const { id } = await params
  if (!isUuid(id)) notFound()
  const viewer = await getViewer()
  if (!viewer) redirect(`/account?next=/truck/${id}/edit`)
  const listing = await getListingForEdit(id, viewer.id)
  if (!listing) notFound()
  if (listing.status === 'hidden') redirect('/account')
  const contact = await getOwnListingContact(id, viewer.id)

  return (
    <PageShell>
      <section className="section cm-narrow sell-page">
        <div className="tdetail-back"><a href={`/truck/${id}`}>← Back to the listing</a></div>
        <h1 className="section-h display cm-page-h">Edit your {listing.year} {listing.model}</h1>
        <ListingForm listing={listing} contact={contact} />
      </section>
    </PageShell>
  )
}
