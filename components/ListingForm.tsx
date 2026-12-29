'use client'

import { useRef, useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { saveListingAction, uploadListingPhotoAction } from '@/lib/listing-actions'
import { shrinkImage } from '@/lib/shrink-image'
import type { ExternalListing, ListingContact } from '@/types/listing'

const YEARS = Array.from({ length: 18 }, (_, i) => 1997 - i)
const MAX_PHOTOS = 12
const STATES = 'AL AK AZ AR CA CO CT DE DC FL GA HI ID IL IN IA KS KY LA ME MD MA MI MN MS MO MT NE NV NH NJ NM NY NC ND OH OK OR PA RI SC SD TN TX UT VT VA WA WV WI WY'.split(' ')

interface Props {
  listing?: ExternalListing          // editing; omitted for a new listing
  contact?: ListingContact | null
  defaultEmail?: string | null
}

export function ListingForm({ listing: l, contact: c, defaultEmail }: Props) {
  const router = useRouter()
  const fileRef = useRef<HTMLInputElement>(null)
  const [photos, setPhotos] = useState<string[]>(l?.photos.length ? l.photos : l?.photo_url ? [l.photo_url] : [])
  const [uploading, setUploading] = useState(0)
  const [photoErr, setPhotoErr] = useState<string | null>(null)
  const [err, setErr] = useState<string | null>(null)
  const [isPending, startTransition] = useTransition()

  async function addPhotos(files: FileList | null) {
    if (!files?.length) return
    setPhotoErr(null)
    const room = MAX_PHOTOS - photos.length
    const list = [...files].slice(0, room)
    if (files.length > room) setPhotoErr(`Up to ${MAX_PHOTOS} photos — added the first ${room}.`)
    setUploading(n => n + list.length)
    for (const file of list) {
      try {
        const fd = new FormData()
        fd.set('photo', await shrinkImage(file, 1800, 3 * 1024 * 1024), 'truck.jpg')
        const r = await uploadListingPhotoAction(fd)
        if ('error' in r) setPhotoErr(r.error)
        else setPhotos(p => (p.length < MAX_PHOTOS ? [...p, r.url] : p))
      } catch {
        setPhotoErr(`Couldn't read ${file.name}. Try a JPEG or PNG.`)
      } finally {
        setUploading(n => n - 1)
      }
    }
    if (fileRef.current) fileRef.current.value = ''
  }

  const makeMain = (i: number) => setPhotos(p => [p[i], ...p.filter((_, j) => j !== i)])
  const removePhoto = (i: number) => setPhotos(p => p.filter((_, j) => j !== i))

  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setErr(null)
    if (uploading) return setErr('Wait for the photos to finish uploading.')
    if (!photos.length) return setErr('Add at least one photo.')
    const fd = new FormData(e.currentTarget)
    fd.set('photos', JSON.stringify(photos))
    startTransition(async () => {
      const r = await saveListingAction(l?.id ?? null, fd)
      if ('error' in r) {
        setErr(r.error)
        return
      }
      router.push(`/truck/${r.id}${l ? '' : '?new=1'}`)
      router.refresh()
    })
  }

  const videoUrls = [...(l?.videos ?? []).map(id => `https://youtu.be/${id}`), '', '', ''].slice(0, 3)

  return (
    <form className="sell-form lf" onSubmit={submit}>
      <div className="sell-form-head">
        <span className="mono">{l ? 'EDIT YOUR LISTING' : 'LIST YOUR TRUCK'}</span>
        <span className="mono">FREE · NO FEES</span>
      </div>

      <fieldset className="lf-group">
        <legend className="mono">The truck</legend>
        <div className="field-row">
          <label className="field">
            <span className="field-label mono">Year *</span>
            <select name="year" required className="cm-select" defaultValue={l?.year ?? ''}>
              <option value="" disabled>Year</option>
              {YEARS.map(y => <option key={y} value={y}>{y}</option>)}
            </select>
          </label>
          <label className="field">
            <span className="field-label mono">Model *</span>
            <select name="model" required className="cm-select" defaultValue={l?.model ?? ''}>
              <option value="" disabled>Model</option>
              {['F-150', 'F-250', 'F-350'].map(m => <option key={m}>{m}</option>)}
            </select>
          </label>
        </div>
        <div className="field-row">
          <label className="field">
            <span className="field-label mono">Asking price *</span>
            <input name="price" required inputMode="numeric" placeholder="$9,500" maxLength={12}
              defaultValue={l?.price ?? ''} />
          </label>
          <label className="field">
            <span className="field-label mono">Miles</span>
            <input name="miles" inputMode="numeric" placeholder="221,000" maxLength={12} defaultValue={l?.miles ?? ''} />
          </label>
        </div>
        <div className="field-row">
          <label className="field">
            <span className="field-label mono">Engine</span>
            <input name="engine" maxLength={80} placeholder="7.3L Power Stroke" defaultValue={l?.engine ?? ''} />
          </label>
          <label className="field">
            <span className="field-label mono">Fuel</span>
            <select name="fuel" className="cm-select" defaultValue={l?.fuel === 'unknown' ? '' : l?.fuel ?? ''}>
              <option value="">—</option>
              <option value="gas">Gas</option>
              <option value="diesel">Diesel</option>
            </select>
          </label>
        </div>
        <div className="field-row">
          <label className="field">
            <span className="field-label mono">Drive</span>
            <select name="drive" className="cm-select" defaultValue={l?.drive === 'unknown' ? '' : l?.drive ?? ''}>
              <option value="">—</option>
              <option value="4x4">4×4</option>
              <option value="2wd">4×2 / 2WD</option>
            </select>
          </label>
          <label className="field">
            <span className="field-label mono">Transmission</span>
            <select name="transmission" className="cm-select" defaultValue={l?.transmission ?? ''}>
              <option value="">—</option>
              <option value="automatic">Automatic</option>
              <option value="manual">Manual</option>
            </select>
          </label>
        </div>
        <div className="field-row">
          <label className="field">
            <span className="field-label mono">Cab</span>
            <select name="cab" className="cm-select" defaultValue={l?.cab ?? ''}>
              <option value="">—</option>
              <option value="regular">Regular cab</option>
              <option value="extended">SuperCab / extended</option>
              <option value="crew">Crew cab</option>
            </select>
          </label>
          <label className="field">
            <span className="field-label mono">Bed</span>
            <select name="bed" className="cm-select" defaultValue={l?.bed ?? ''}>
              <option value="">—</option>
              <option value="short">Short bed</option>
              <option value="long">Long bed</option>
              <option value="flatbed">Flatbed</option>
            </select>
          </label>
        </div>
        <div className="field-row">
          <label className="field">
            <span className="field-label mono">Title</span>
            <select name="title_status" className="cm-select" defaultValue={l?.title_status === 'unknown' ? '' : l?.title_status ?? ''}>
              <option value="">—</option>
              <option value="clean">Clean</option>
              <option value="rebuilt">Rebuilt / salvage</option>
              <option value="none">No title</option>
            </select>
          </label>
          <label className="field">
            <span className="field-label mono">Runs and drives?</span>
            <select name="runs" className="cm-select" defaultValue={l?.runs === 'unknown' ? '' : l?.runs ?? ''}>
              <option value="">—</option>
              <option value="yes">Yes</option>
              <option value="no">No</option>
            </select>
          </label>
        </div>
        <label className="field">
          <span className="field-label mono">Tell buyers about it *</span>
          <textarea name="description" required rows={7} minLength={20} maxLength={5000} defaultValue={l?.description ?? ''}
            placeholder="History, work done, what's original, what needs attention…" />
        </label>
      </fieldset>

      <fieldset className="lf-group">
        <legend className="mono">Photos * <span>(up to {MAX_PHOTOS} — the first one is the main photo)</span></legend>
        {photos.length > 0 && (
          <ul className="lf-photos">
            {photos.map((url, i) => (
              <li key={url} className={i === 0 ? 'is-main' : ''}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={url.replace('/image/upload/', '/image/upload/c_fill,w_240,h_180/')} alt={`Photo ${i + 1}`} />
                {i === 0 ? <span className="lf-main mono">MAIN</span> : (
                  <button type="button" className="lf-make-main mono" onClick={() => makeMain(i)}>Make main</button>
                )}
                <button type="button" className="lf-remove" onClick={() => removePhoto(i)} aria-label={`Remove photo ${i + 1}`}>×</button>
              </li>
            ))}
          </ul>
        )}
        {photos.length < MAX_PHOTOS && (
          <label className="lf-drop">
            <input ref={fileRef} type="file" accept="image/*" multiple onChange={e => addPhotos(e.target.files)} />
            <span>{uploading ? `Uploading ${uploading} photo${uploading > 1 ? 's' : ''}…` : photos.length ? 'Add more photos' : 'Choose photos'}</span>
          </label>
        )}
        {photoErr && <p className="mono claim-err">{photoErr}</p>}
      </fieldset>

      <fieldset className="lf-group">
        <legend className="mono">Videos <span>(YouTube links, optional)</span></legend>
        {videoUrls.map((v, i) => (
          <input key={i} name="video" className="lf-input" defaultValue={v} maxLength={300}
            placeholder={i === 0 ? 'https://youtube.com/watch?v=… or a Shorts link' : 'Another video (optional)'} />
        ))}
      </fieldset>

      <fieldset className="lf-group">
        <legend className="mono">Where it is</legend>
        <div className="field-row lf-where">
          <label className="field">
            <span className="field-label mono">City *</span>
            <input name="city" required maxLength={80} placeholder="Miami" defaultValue={l?.city ?? ''} />
          </label>
          <label className="field">
            <span className="field-label mono">State *</span>
            <select name="state" required className="cm-select" defaultValue={l?.state ?? ''}>
              <option value="" disabled>—</option>
              {STATES.map(s => <option key={s}>{s}</option>)}
            </select>
          </label>
          <label className="field">
            <span className="field-label mono">ZIP {l ? '' : '*'}</span>
            <input name="zip" required={!l} inputMode="numeric" pattern="\d{5}" maxLength={5}
              placeholder={l ? 'Unchanged' : '33175'} />
          </label>
        </div>
        <p className="lf-hint">The ZIP is only used to work out distances for buyers. It isn&apos;t shown.</p>
      </fieldset>

      <fieldset className="lf-group">
        <legend className="mono">How buyers reach you <span>(at least one)</span></legend>
        <div className="field-row">
          <label className="field">
            <span className="field-label mono">Phone</span>
            <input name="phone" type="tel" maxLength={30} placeholder="(786) 555-0100" defaultValue={c?.phone ?? ''} />
          </label>
          <label className="field">
            <span className="field-label mono">Email</span>
            <input name="email" type="email" maxLength={200} defaultValue={c?.email ?? defaultEmail ?? ''} />
          </label>
        </div>
        <label className="lf-check">
          <input type="checkbox" name="texts_ok" defaultChecked={c?.texts_ok ?? true} /> Texts are OK
        </label>
        <label className="field">
          <span className="field-label mono">Link to the listing elsewhere (optional)</span>
          <input name="url" type="url" maxLength={500} placeholder="https://…" defaultValue={c?.url ?? ''} />
        </label>
        <p className="lf-hint">Contact details only show when a buyer taps &ldquo;Message seller.&rdquo;</p>
      </fieldset>

      {err && <p className="mono claim-err">{err}</p>}
      <div className="sell-form-foot">
        <span className="mono">{l ? 'Changes show right away' : 'Goes live right away'}</span>
        <button className="btn btn-primary" type="submit" disabled={isPending || uploading > 0}>
          {isPending ? 'Saving…' : l ? 'Save changes' : 'Publish listing'} <span className="arr">→</span>
        </button>
      </div>
    </form>
  )
}
