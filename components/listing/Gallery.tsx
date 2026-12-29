'use client'

import { useState } from 'react'
import Image from 'next/image'

// Main photo with thumbnails underneath (owner listings can have several photos)
export function Gallery({ photos, alt, children }: { photos: string[]; alt: string; children?: React.ReactNode }) {
  const [i, setI] = useState(0)
  return (
    <div className="gallery">
      <div className="tdetail-media">
        <Image src={photos[i]} alt={`${alt}, photo ${i + 1}`} fill className="tcard-photo gallery-main"
          sizes="(max-width: 720px) 100vw, 62vw" priority={i === 0} />
        {children}
        {photos.length > 1 && (
          <>
            <button type="button" className="gallery-arrow gallery-prev" aria-label="Previous photo"
              onClick={() => setI((i - 1 + photos.length) % photos.length)}>‹</button>
            <button type="button" className="gallery-arrow gallery-next" aria-label="Next photo"
              onClick={() => setI((i + 1) % photos.length)}>›</button>
            <span className="gallery-count mono">{i + 1} / {photos.length}</span>
          </>
        )}
      </div>
      {photos.length > 1 && (
        <div className="gallery-thumbs">
          {photos.map((p, j) => (
            <button key={p} type="button" className={j === i ? 'is-on' : ''} onClick={() => setI(j)} aria-label={`Photo ${j + 1}`}>
              <Image src={p} alt="" fill sizes="96px" className="tcard-photo" />
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
