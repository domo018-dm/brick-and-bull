'use client'

import { useEffect } from 'react'
import { shrinkImage } from '@/lib/shrink-image'

declare global {
  interface Window {
    bbUpload?: (sourceId: string, secret: string) => Promise<unknown>
  }
}

export function PhotoUploader() {
  useEffect(() => {
    window.bbUpload = async (sourceId: string, secret: string) => {
      try {
        const input = document.getElementById('photo') as HTMLInputElement | null
        const file = input?.files?.[0]
        if (!file) return { ok: false, status: 0, error: 'No file in #photo' }

        const photo = await shrinkImage(file)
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
