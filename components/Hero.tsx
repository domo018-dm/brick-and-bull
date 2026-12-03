import type { ExternalListing } from '@/types/listing'
import { MarketplaceCard } from './MarketplaceCard'
import { Hatched } from './Hatched'
import { TruckSilhouette } from './TruckSilhouette'

interface Props {
  listing: ExternalListing | null
}

export function Hero({ listing }: Props) {
  return (
    <section className="hero hero-split">
      <div className="hero-l">
        <div className="eyebrow">
          <span>1980</span><span className="dash" /><span>1997</span>
          <span className="pipe">·</span>
          <span>F-150</span>
          <span className="pipe">·</span>
          <span>F-250</span>
          <span className="pipe">·</span>
          <span>F-350</span>
        </div>
        <h1 className="hero-h display">
          OLD FORDS<span className="hero-comma">,</span>
          <br /> FOUND <span className="hero-em">DAILY</span>.
        </h1>
        <p className="hero-p">
          Every day we comb Facebook Marketplace for 1980–1997 Ford F-Series trucks — Bullnose,
          Bricknose, and the &apos;92–&apos;97s — and put them in one place you can actually filter:
          diesel or gas, 4×4 or 2WD, price, year, state. Find one you like, then deal with the
          seller directly.
        </p>
        <div className="hero-ctas">
          <a className="btn btn-primary" href="#inventory">Browse trucks <span className="arr">→</span></a>
          <a className="btn btn-ghost" href="#sell">List yours free</a>
        </div>
      </div>
      <div className="hero-r">
        {listing ? (
          <MarketplaceCard listing={listing} />
        ) : (
          <div className="tcard hero-empty">
            <div className="tcard-img">
              <Hatched density="dense">
                <div className="tcard-silhouette">
                  <TruckSilhouette era="brick" style={{ width: '88%', color: 'var(--fg)' }} />
                </div>
              </Hatched>
            </div>
            <div className="tcard-body">
              <h3 className="tcard-h display">First finds <span>land soon</span></h3>
              <p className="tcard-trim">The daily search is running. Check back tomorrow.</p>
            </div>
          </div>
        )}
      </div>
    </section>
  )
}
