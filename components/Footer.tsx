export function Footer() {
  return (
    <footer className="footer" id="contact">
      <div className="footer-top">
        <div className="footer-brand">
          <a className="logo logo-foot" href="/">
            <span className="logo-stack">
              <span className="logo-word">BRICK <span className="amp">&amp;</span> BULL</span>
              <span className="logo-sub">1980–1997 F-SERIES FINDER</span>
            </span>
          </a>
          <p className="footer-blurb">
            A daily roundup of 1980–1997 Ford F-Series trucks for sale on Facebook Marketplace. We don&apos;t sell trucks — their owners do.
          </p>
        </div>
        <div className="footer-cols">
          <div className="footer-col">
            <h4>Browse</h4>
            <a href="/#inventory">All trucks</a>
            <a href="/#inventory">Bullnose &apos;80–&apos;86</a>
            <a href="/#inventory">Bricknose &apos;87–&apos;91</a>
            <a href="/#inventory">&apos;92–&apos;97</a>
          </div>
          <div className="footer-col">
            <h4>Company</h4>
            <a href="/#process">How it works</a>
            <a href="/#sell">List yours free</a>
          </div>
          <div className="footer-col">
            <h4>Resources</h4>
            <a href="/#eras">Era guide</a>
          </div>
          <div className="footer-col">
            <h4>Contact</h4>
            <a href="tel:5052049009">(505) 204-9009</a>
            <a href="mailto:trucks@brickandbull.com">trucks@brickandbull.com</a>
                      </div>
        </div>
      </div>
      <div className="footer-bot">
        <span className="mono">© 2023–2026 BRICK &amp; BULL TRUCK CO., LLC</span>
        <span className="mono">PRIVACY · TERMS · CALIFORNIA NOTICE</span>
        <span className="mono">LISTINGS BY PRIVATE SELLERS · NOT AFFILIATED WITH FACEBOOK OR FORD</span>
      </div>
    </footer>
  )
}
