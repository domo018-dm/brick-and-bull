import type { Metadata } from 'next'
import { PhotoUploader } from './PhotoUploader'

export const metadata: Metadata = {
  title: 'Photo upload',
  robots: { index: false, follow: false },
}

// Bare page for the daily Marketplace job: it puts a screenshot into #photo and
// calls window.bbUpload(sourceId, secret). Does nothing on its own.
export default function IngestPhotoPage() {
  return <PhotoUploader />
}
