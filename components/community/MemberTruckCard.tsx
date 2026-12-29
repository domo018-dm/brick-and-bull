import { memberHref } from '@/lib/slug'
import Image from 'next/image'
import type { MemberTruck } from '@/types/community'
import { Hatched } from '../Hatched'
import { TruckSilhouette } from '../TruckSilhouette'

export function MemberTruckCard({ truck: t, showOwner = true }: { truck: MemberTruck; showOwner?: boolean }) {
  const drive = t.drive === '4x4' ? '4×4' : t.drive === '2wd' ? '4×2' : null
  return (
    <article className="tcard cm-truck">
      <div className="tcard-img">
        {t.photo_url ? (
          <Image src={t.photo_url} alt={`${t.year} Ford ${t.model}`} fill className="tcard-photo"
            sizes="(max-width: 720px) 100vw, (max-width: 1100px) 50vw, 33vw" />
        ) : (
          <Hatched density="dense">
            <div className="tcard-silhouette">
              <TruckSilhouette era={t.year <= 1986 ? 'bull' : 'brick'} style={{ width: '88%', color: 'var(--fg)' }} />
            </div>
          </Hatched>
        )}
        <div className="cm-badge">MEMBER TRUCK</div>
      </div>
      <div className="tcard-body">
        <h3 className="tcard-h display">{t.year} <span>{t.model}</span></h3>
        {t.nickname && <div className="cm-nick">&ldquo;{t.nickname}&rdquo;</div>}
        {(t.engine || drive) && <div className="tcard-trim">{[t.engine, drive].filter(Boolean).join(' · ')}</div>}
        {t.story && <p className="mkt-summary">{t.story}</p>}
        {showOwner && t.profiles && (
          <div className="tcard-foot">
            <span className="mono tcard-id">OWNED BY</span>
            <a className="tcard-view" href={memberHref(t.profiles.display_name)}>{t.profiles.display_name} <span className="arr">→</span></a>
          </div>
        )}
      </div>
    </article>
  )
}
