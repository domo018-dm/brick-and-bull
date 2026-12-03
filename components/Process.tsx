const STEPS = [
  {
    n: '01',
    t: 'SEARCH',
    body: 'Every day we go through Facebook Marketplace for 1980–1997 Ford F-150, F-250 and F-350 trucks — the listings buried under late-model junk and mislabeled ads.',
    proof: 'New finds added every morning.',
  },
  {
    n: '02',
    t: 'SORT',
    body: 'We pull out what matters — year, engine, diesel or gas, 4×4 or 2WD, cab and bed, title, whether it runs — so you can filter instead of scrolling.',
    proof: 'One photo and a short summary per truck.',
  },
  {
    n: '03',
    t: 'DEAL DIRECT',
    body: 'Like one? Hit "View on Marketplace" and message the seller on Facebook. We don\'t inspect the trucks and we\'re not part of the sale.',
    proof: 'No fees, no middleman.',
  },
  {
    n: '04',
    t: 'KEEP IT FRESH',
    body: 'If a listing hasn\'t shown up on Marketplace for two weeks it gets a "May be sold" tag. After a month it drops off the site.',
    proof: 'Sellers can ask us to remove theirs anytime.',
  },
]

export function Process() {
  return (
    <section id="process" className="section process">
      <header className="section-head">
        <div className="section-head-l">
          <div className="kicker"><span className="kicker-rule" />05 · HOW IT WORKS</div>
          <h2 className="section-h display">Marketplace,<br />minus the scrolling.</h2>
        </div>
        <div className="section-head-r">
          <p className="section-lede">
            Searching Marketplace for an old F-Series means wading through new trucks, parts,
            and &quot;Ford&quot; ads that aren&apos;t. We do the wading once a day so you don&apos;t have to.
          </p>
        </div>
      </header>
      <ol className="step-grid">
        {STEPS.map(s => (
          <li key={s.n} className="step">
            <div className="step-n mono">{s.n}</div>
            <h3 className="step-t display">{s.t}</h3>
            <p className="step-b">{s.body}</p>
            <div className="step-proof">
              <span className="step-proof-rule" />
              <span>{s.proof}</span>
            </div>
          </li>
        ))}
      </ol>
    </section>
  )
}
