'use client'

import { useEffect } from 'react'

const MAX_BYTES = 4 * 1024 * 1024   // stay under Vercel's 4.5 MB body limit
const MAX_SIDE = 2000

declare global {
  interface Window {
    bbUpload?: (sourceId: string, secret: string) => Promise<unknown>
  }
}

// Re-encode as JPEG if the file is too big or too large in pixels
async function shrink(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file)
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height))
  if (scale === 1 && file.size <= MAX_BYTES && file.type !== 'image/gif') {
    bitmap.close()
    return file
  }
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(bitmap.width * scale)
  canvas.height = Math.round(bitmap.height * scale)
  canvas.getContext('2d')!.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  bitmap.close()
  for (const quality of [0.85, 0.7, 0.55]) {
    const blob = await new Promise<Blob | null>(res => canvas.toBlob(res, 'image/jpeg', quality))
    if (blob && blob.size <= MAX_BYTES) return blob
  }
  throw new Error('Could not shrink image under 4 MB')
}

export function PhotoUploader() {
  useEffect(() => {
    window.bbUpload = async (sourceId: string, secret: string) => {
      try {
        const input = document.getElementById('photo') as HTMLInputElement | null
        const file = input?.files?.[0]
        if (!file) return { ok: false, status: 0, error: 'No file in #photo' }

        const photo = await shrink(file)
        const fd = new FormData()
        fd.append('source_id', sourceId)
        fd.append('photo', photo, photo === file ? file.name : 'photo.jpg')

        const res = await fetch('/api/ingest/photo', {
          method: 'POST',
          headers: { Authorization: `Bearer ${secret}` },
          body: fd,
        })
        const data = await res.json().catch(() => ({ error: `HTTP ${res.status}` }))
        if (input) input.value = ''
        return { ok: res.ok, status: res.status, ...data }
      } catch (e) {
        return { ok: false, status: 0, error: (e as Error).message }
      }
    }
    return () => { delete window.bbUpload }
  }, [])

  return (
    <main style={{ padding: 24, fontFamily: 'system-ui, sans-serif' }}>
      <input type="file" id="photo" accept="image/*" />
    </main>
  )
}
