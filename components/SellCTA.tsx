export function SellCTA() {
  return (
    <section id="sell" className="section sell">
      <div className="sell-inner">
        <div className="sell-l">
          <div className="kicker light"><span className="kicker-rule" />06 · LIST YOURS FREE</div>
          <h2 className="section-h display light">
            Selling an<br /> old F-Series?
          </h2>
          <p className="sell-lede">
            If it&apos;s a 1980–1997 F-150, F-250 or F-350, put it in front of people who are looking
            for exactly that. Free, and it goes live the minute you post it.
          </p>
          <ul className="sell-bullets">
            <li><span className="mono">01</span> Sign in with your email · no password</li>
            <li><span className="mono">02</span> Add photos, YouTube videos and the story</li>
            <li><span className="mono">03</span> It shows up with the daily finds, right away</li>
            <li><span className="mono">04</span> Buyers contact you directly · no fees</li>
          </ul>
        </div>
        <div className="sell-form sell-go">
          <div className="sell-form-head">
            <span className="mono">LIST YOUR TRUCK</span>
            <span className="mono">FREE · NO FEES</span>
          </div>
          <h3 className="display sell-go-h">Takes about five minutes.</h3>
          <p>
            Up to 12 photos and 3 videos. Edit the price any time, and mark it sold when it&apos;s gone.
            Your phone number only shows when a buyer taps &ldquo;Message seller.&rdquo;
          </p>
          <a className="btn btn-primary" href="/sell">List your truck <span className="arr">→</span></a>
        </div>
      </div>
    </section>
  )
}
