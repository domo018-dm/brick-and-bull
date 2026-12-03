'use client'

import { useSaved } from '@/context/SavedContext'

export function Nav() {
  const { saved } = useSaved()

  return (
    <nav className="nav">
      <div className="nav-inner">
        <a className="logo" href="/">
          <span className="logo-mark">B&amp;B</span>
          <span className="logo-stack">
            <span className="logo-word">BRICK <span className="amp">&amp;</span> BULL</span>
            <span className="logo-sub">1980–1997 F-SERIES FINDER</span>
          </span>
        </a>
        <div className="nav-links">
          <a href="#inventory">Trucks</a>
          <a href="#eras">The Eras</a>
          <a href="#process">How It Works</a>
          <a href="#sell">List Yours Free</a>
          <a href="#contact">Contact</a>
        </div>
        <div className="nav-tools">
          <button className="ghost-btn" aria-label="Search">SEARCH</button>
          {saved.size > 0 && (
            <button className="ghost-btn">SAVED <em>{saved.size}</em></button>
          )}
        </div>
      </div>
    </nav>
  )
}
