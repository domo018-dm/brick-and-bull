'use client'

import { useEffect, useState } from 'react'
import { getBrowserSupabase } from '@/lib/supabase-browser'

export function Nav() {
  // null = not signed in; '' = signed in without a display name yet
  const [member, setMember] = useState<string | null>(null)

  useEffect(() => {
    const supabase = getBrowserSupabase()
    supabase.auth.getUser().then(async ({ data }) => {
      if (!data.user) return
      const { data: p } = await supabase.from('profiles').select('display_name').eq('id', data.user.id).maybeSingle()
      setMember(p?.display_name ?? '')
    })
  }, [])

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
          <a href="/#inventory">Trucks</a>
          <a href="/community">Community</a>
          <a href="/#eras">The Eras</a>
          <a href="/sell">List Yours Free</a>
          <a href="/#contact">Contact</a>
        </div>
        <div className="nav-tools">
          <a className="ghost-btn nav-community" href="/community">COMMUNITY</a>
          <a className="ghost-btn nav-member" href="/account">{member ? member.toUpperCase() : member === '' ? 'ACCOUNT' : 'SIGN IN'}</a>
        </div>
      </div>
    </nav>
  )
}
