'use client'

import { useState, useMemo, useEffect, useRef } from 'react'
import type { Truck } from '@/types/truck'
import type { ExternalListing } from '@/types/listing'
import { useSaved } from '@/context/SavedContext'
import { eraForYear, type Era } from '@/lib/listing-format'
import { TruckCard } from './TruckCard'
import { MarketplaceCard } from './MarketplaceCard'

const SOURCE_OPTIONS = [
  { id: 'all', label: 'All' },
  { id: 'own', label: 'Our trucks' },
  { id: 'ext', label: 'Found on Marketplace' },
]

const ERA_OPTIONS = [
  { id: 'all', label: 'All years' },
  { id: 'bull', label: "Bullnose '80–'86" },
  { id: 'brick', label: "Bricknose '87–'91" },
  { id: 'ninth', label: "'92–'97" },
]

const MODEL_OPTIONS = [
  { id: 'all', label: 'All models' },
  { id: 'F-150', label: 'F-150' },
  { id: 'F-250', label: 'F-250' },
  { id: 'F-350', label: 'F-350' },
]

const DRIVE_OPTIONS = [
  { id: 'all', label: 'All drives' },
  { id: '4x4', label: '4×4' },
  { id: '2wd', label: '4×2' },
]

const FUEL_OPTIONS = [
  { id: 'all', label: 'All fuel' },
  { id: 'diesel', label: 'Diesel' },
  { id: 'gas', label: 'Gas' },
]

const STATUS_OPTIONS = [
  { id: 'all', label: 'All status' },
  { id: 'coming_soon', label: 'Coming Soon' },
  { id: 'available', label: 'Available' },
  { id: 'pending', label: 'Pending' },
  { id: 'sold', label: 'Sold' },
]

const PRICE_OPTIONS = [0, 5000, 10000, 15000, 20000, 30000, 50000]
const YEARS = Array.from({ length: 18 }, (_, i) => 1980 + i)
const RADIUS_OPTIONS = [25, 50, 100, 250, 500, 0]   // miles; 0 = any distance
const NEAR_KEY = 'bb-near'

type Near = { label: string; lat: number; lng: number }

// Straight-line miles between two points
function milesBetween(a: { lat: number; lng: number }, b: { lat: number; lng: number }) {
  const rad = (d: number) => (d * Math.PI) / 180
  const dLat = rad(b.lat - a.lat)
  const dLng = rad(b.lng - a.lng)
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2
  return 3958.8 * 2 * Math.asin(Math.sqrt(h))
}

// One row in the combined grid, with the fields the filters need
type Item = {
  key: string
  year: number
  model: string
  price: number | null
  miles: number | null
  drive: '4x4' | '2wd' | 'unknown'
  fuel: 'diesel' | 'gas' | 'unknown'
  state: string | null
  lat: number | null
  lng: number | null
  era: Era
  status: string
  added: number
} & ({ kind: 'own'; truck: Truck } | { kind: 'ext'; listing: ExternalListing })

function fromTruck(t: Truck): Item {
  const state = t.location.split(',').pop()?.trim().toUpperCase() || null
  return {
    kind: 'own', truck: t, key: t.id,
    year: t.year, model: t.model, price: t.status === 'coming_soon' ? null : t.price, miles: t.miles,
    drive: t.drive === '4×4' ? '4x4' : t.drive === '4×2' ? '2wd' : 'unknown',
    fuel: /diesel/i.test(t.engine) ? 'diesel' : 'gas',
    state: state && /^[A-Z]{2}$/.test(state) ? state : null,
    lat: null, lng: null,
    era: t.era,
    status: t.status,
    added: Date.parse(t.created_at),
  }
}

function fromListing(l: ExternalListing): Item {
  return {
    kind: 'ext', listing: l, key: l.id,
    year: l.year, model: l.model, price: l.price, miles: null,
    drive: l.drive, fuel: l.fuel, state: l.state, lat: l.lat, lng: l.lng,
    era: eraForYear(l.year),
    status: 'available', // active and "may be sold" both count as on the market
    added: Date.parse(l.first_seen_at),
  }
}

// Small stable hash, so the "shuffle" is the same on the server and in the browser
function hash(str: string) {
  let h = 2166136261
  for (let i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 16777619)
  return h >>> 0
}

const DAY = 86_400_000

// Sort helper that always puts missing values last
function by(get: (i: Item) => number | null, dir: 1 | -1) {
  return (a: Item, b: Item) => {
    const x = get(a), y = get(b)
    if (x === null && y === null) return 0
    if (x === null) return 1
    if (y === null) return -1
    return (x - y) * dir
  }
}

interface Props {
  initialTrucks: Truck[]
  externalListings?: ExternalListing[]
}

export function Inventory({ initialTrucks, externalListings = [] }: Props) {
  const { saved, toggle } = useSaved()
  const [source, setSource] = useState('all')
  const [era, setEra] = useState('all')
  const [model, setModel] = useState('all')
  const [drive, setDrive] = useState('all')
  const [fuel, setFuel] = useState('all')
  const [status, setStatus] = useState('all')
  const [state, setState] = useState('all')
  const [yearMin, setYearMin] = useState(1980)
  const [yearMax, setYearMax] = useState(1997)
  const [maxPrice, setMaxPrice] = useState(0)
  const [sort, setSort] = useState('recent')

  // Location: a ZIP code (or the browser's location) and a radius, remembered on this device
  const [near, setNear] = useState<Near | null>(null)
  const [radius, setRadius] = useState(250)
  const [zip, setZip] = useState('')
  const [locError, setLocError] = useState('')
  const [locating, setLocating] = useState(false)
  const [canLocate, setCanLocate] = useState(false)

  const [panelOpen, setPanelOpen] = useState(false)
  const finderRef = useRef<HTMLDivElement>(null)
  const gridRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    setCanLocate('geolocation' in navigator)
    try {
      const stored = JSON.parse(localStorage.getItem(NEAR_KEY) ?? 'null')
      if (stored?.near && typeof stored.near.lat === 'number') {
        setNear(stored.near)
        setSort('nearest')
      }
      if (RADIUS_OPTIONS.includes(stored?.radius)) setRadius(stored.radius)
    } catch { /* nothing saved */ }
  }, [])

  function remember(n: Near | null, r: number) {
    try { localStorage.setItem(NEAR_KEY, JSON.stringify({ near: n, radius: r })) } catch { /* private mode */ }
  }

  function chooseNear(n: Near) {
    setNear(n)
    setLocError('')
    if (sort === 'recent') setSort('nearest')
    remember(n, radius)
  }

  function clearNear() {
    setNear(null)
    setZip('')
    if (sort === 'nearest') setSort('recent')
    remember(null, radius)
  }

  function changeRadius(r: number) {
    setRadius(r)
    remember(near, r)
  }

  async function lookupZip(e: React.FormEvent) {
    e.preventDefault()
    const z = zip.trim()
    if (!/^\d{5}$/.test(z)) { setLocError('Enter a 5-digit ZIP code.'); return }
    setLocating(true)
    try {
      const res = await fetch(`/api/geo/zip?zip=${z}`)
      const data = await res.json()
      if (!res.ok) { setLocError(data.error ?? 'Could not find that ZIP code.'); return }
      chooseNear({ label: `ZIP ${z}`, lat: data.lat, lng: data.lng })
    } catch {
      setLocError('Could not look up that ZIP code. Try again.')
    } finally {
      setLocating(false)
    }
  }

  function locateMe() {
    setLocating(true)
    setLocError('')
    navigator.geolocation.getCurrentPosition(
      pos => {
        setLocating(false)
        chooseNear({ label: 'Your location', lat: pos.coords.latitude, lng: pos.coords.longitude })
      },
      () => {
        setLocating(false)
        setLocError('Location is blocked in your browser. Enter a ZIP code instead.')
      },
      { timeout: 10_000, maximumAge: 600_000 },
    )
  }

  // Our own trucks first, then marketplace finds (stable sort keeps that order within ties)
  const items = useMemo(
    () => [...initialTrucks.map(fromTruck), ...externalListings.map(fromListing)],
    [initialTrucks, externalListings],
  )

  const states = useMemo(
    () => [...new Set(items.map(i => i.state).filter((s): s is string => !!s))].sort(),
    [items],
  )

  // Miles from the chosen spot, for every item with a known location
  const miles = useMemo(() => {
    const m = new Map<string, number>()
    if (!near) return m
    for (const i of items) {
      if (i.lat !== null && i.lng !== null) m.set(i.key, milesBetween(near, { lat: i.lat, lng: i.lng }))
    }
    return m
  }, [items, near])

  const radiusOn = !!near && radius > 0

  const { filtered, noLocation } = useMemo(() => {
    let noLocation = 0
    let r = items.filter(i => {
      const pass =
        (source === 'all' || i.kind === source) &&
        (era === 'all' || i.era === era) &&
        (model === 'all' || i.model === model) &&
        (drive === 'all' || i.drive === drive) &&
        (fuel === 'all' || i.fuel === fuel) &&
        (status === 'all' || i.status === status) &&
        (state === 'all' || i.state === state) &&
        ((yearMin === 1980 && yearMax === 1997) || (i.year >= yearMin && i.year <= yearMax)) &&
        (maxPrice === 0 || (i.price !== null && i.price <= maxPrice))
      if (!pass || !radiusOn) return pass
      const d = miles.get(i.key)
      if (d === undefined) { noLocation++; return false }
      return d <= radius
    })
    if (sort === 'nearest' && near) r = [...r].sort(by(i => miles.get(i.key) ?? null, 1))
    if (sort === 'recent') {
      // Newest day first, mixed within each day: the daily search runs state by state,
      // so plain time order shows the trucks in blocks by state. The mix is seeded by
      // the newest find, so it changes each day but holds still while someone browses.
      const seed = String(Math.max(0, ...items.map(i => i.added)))
      r = [...r].sort((a, b) =>
        Math.floor(b.added / DAY) - Math.floor(a.added / DAY) ||
        hash(a.key + seed) - hash(b.key + seed))
    }
    if (sort === 'newest') r = [...r].sort(by(i => i.year, -1))
    if (sort === 'oldest') r = [...r].sort(by(i => i.year, 1))
    if (sort === 'price-lo') r = [...r].sort(by(i => i.price, 1))
    if (sort === 'price-hi') r = [...r].sort(by(i => i.price, -1))
    if (sort === 'miles') r = [...r].sort(by(i => i.miles, 1))
    return { filtered: r, noLocation }
  }, [items, source, era, model, drive, fuel, status, state, yearMin, yearMax, maxPrice, sort, near, radius, radiusOn, miles])

  function clearFilters() {
    setSource('all'); setEra('all'); setModel('all'); setDrive('all'); setFuel('all')
    setStatus('all'); setState('all'); setYearMin(1980); setYearMax(1997); setMaxPrice(0)
  }

  // What's switched on, shown as removable tags in the sticky bar
  const label = (opts: { id: string; label: string }[], v: string) => opts.find(o => o.id === v)?.label ?? v
  const active: { key: string; text: string; clear: () => void }[] = []
  if (source !== 'all') active.push({ key: 'source', text: label(SOURCE_OPTIONS, source), clear: () => setSource('all') })
  if (era !== 'all') active.push({ key: 'era', text: label(ERA_OPTIONS, era), clear: () => setEra('all') })
  if (model !== 'all') active.push({ key: 'model', text: model, clear: () => setModel('all') })
  if (drive !== 'all') active.push({ key: 'drive', text: label(DRIVE_OPTIONS, drive), clear: () => setDrive('all') })
  if (fuel !== 'all') active.push({ key: 'fuel', text: label(FUEL_OPTIONS, fuel), clear: () => setFuel('all') })
  if (status !== 'all') active.push({ key: 'status', text: label(STATUS_OPTIONS, status), clear: () => setStatus('all') })
  if (yearMin !== 1980 || yearMax !== 1997) {
    active.push({ key: 'years', text: `${yearMin}–${yearMax}`, clear: () => { setYearMin(1980); setYearMax(1997) } })
  }
  if (maxPrice) active.push({ key: 'price', text: `Under $${maxPrice.toLocaleString('en-US')}`, clear: () => setMaxPrice(0) })
  if (state !== 'all') active.push({ key: 'state', text: `In ${state}`, clear: () => setState('all') })

  // When the list changes while scrolled down, bring the top of the results back into view
  const firstRun = useRef(true)
  useEffect(() => {
    if (firstRun.current) { firstRun.current = false; return }
    const grid = gridRef.current
    const bar = finderRef.current
    if (!grid || !bar) return
    const barBottom = bar.getBoundingClientRect().bottom
    const gridTop = grid.getBoundingClientRect().top
    if (gridTop < barBottom) window.scrollBy({ top: gridTop - barBottom - 16, behavior: 'smooth' })
  }, [source, era, model, drive, fuel, status, state, yearMin, yearMax, maxPrice, sort, near, radius])

  // Close the filter panel on Escape or a click outside it
  useEffect(() => {
    if (!panelOpen) return
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setPanelOpen(false) }
    const onClick = (e: MouseEvent) => {
      if (finderRef.current && !finderRef.current.contains(e.target as Node)) setPanelOpen(false)
    }
    document.addEventListener('keydown', onKey)
    document.addEventListener('mousedown', onClick)
    return () => {
      document.removeEventListener('keydown', onKey)
      document.removeEventListener('mousedown', onClick)
    }
  }, [panelOpen])

  const extCount = filtered.filter(i => i.kind === 'ext').length
  const hasOwn = initialTrucks.length > 0
  const trucks = (n: number) => `${n} ${n === 1 ? 'truck' : 'trucks'}`
  const wider = RADIUS_OPTIONS[RADIUS_OPTIONS.indexOf(radius) + 1]

  const now = new Date().toLocaleDateString('en-US', {
    day: '2-digit', month: 'short', year: 'numeric',
  }).toUpperCase()

  return (
    <section id="inventory" className="section inventory">
      <header className="section-head">
        <div className="section-head-l">
          <div className="kicker"><span className="kicker-rule" />02 · THE DAILY FINDS</div>
          <h2 className="section-h display">For sale, right now.</h2>
        </div>
        <div className="section-head-r">
          <p className="section-lede">
            Every truck here is listed by its owner on Facebook Marketplace. We find them and sort
            them; we don&apos;t inspect or sell them. Click through to see the full listing and
            message the seller directly.
          </p>
        </div>
      </header>

      <div className="finder" ref={finderRef}>
        <div className="finder-bar">
          <form className="finder-loc" onSubmit={lookupZip}>
            <span className="filter-label">Near</span>
            {near ? (
              <button type="button" className="finder-near" onClick={clearNear} title="Change location">
                {near.label} <span aria-hidden>×</span>
              </button>
            ) : (
              <span className="finder-zipwrap">
                <input
                  className="finder-zip"
                  inputMode="numeric"
                  autoComplete="postal-code"
                  maxLength={5}
                  placeholder="ZIP code"
                  aria-label="ZIP code"
                  value={zip}
                  onChange={e => { setZip(e.target.value.replace(/\D/g, '')); setLocError('') }}
                />
                <button type="submit" className="finder-go" disabled={locating}>
                  {locating ? '…' : 'Go'}
                </button>
              </span>
            )}
            <label className="sort-select">
              <select value={radius} onChange={e => changeRadius(Number(e.target.value))} aria-label="Distance">
                {RADIUS_OPTIONS.map(r => (
                  <option key={r} value={r}>{r ? `Within ${r} mi` : 'Any distance'}</option>
                ))}
              </select>
            </label>
            {!near && canLocate && (
              <button type="button" className="finder-gps" onClick={locateMe} disabled={locating}>
                Use my location
              </button>
            )}
          </form>

          <button
            type="button"
            className={`finder-toggle${panelOpen ? ' is-open' : ''}`}
            aria-expanded={panelOpen}
            aria-controls="finder-panel"
            onClick={() => setPanelOpen(o => !o)}
          >
            Filters
            {active.length > 0 && <span className="finder-badge">{active.length}</span>}
            <span className="finder-caret" aria-hidden>▾</span>
          </button>

          <div className="finder-spacer" />
          <span className="finder-count"><b>{filtered.length}</b> {filtered.length === 1 ? 'truck' : 'trucks'}</span>
          <label className="sort-select finder-sort">
            <span>Sort</span>
            <select value={sort} onChange={e => setSort(e.target.value)}>
              {near && <option value="nearest">Nearest first</option>}
              <option value="recent">Recently found</option>
              <option value="newest">Newest year</option>
              <option value="oldest">Oldest year</option>
              <option value="price-lo">Price · low to high</option>
              <option value="price-hi">Price · high to low</option>
              {hasOwn && <option value="miles">Lowest mileage</option>}
            </select>
          </label>
        </div>

        {locError && <div className="finder-err">{locError}</div>}

        {active.length > 0 && (
          <div className="finder-active">
            {active.map(a => (
              <button key={a.key} type="button" className="finder-tag" onClick={a.clear} aria-label={`Remove ${a.text}`}>
                {a.text} <span aria-hidden>×</span>
              </button>
            ))}
            <button type="button" className="finder-clear" onClick={clearFilters}>Clear all</button>
          </div>
        )}

        {panelOpen && (
          <div className="finder-panel" id="finder-panel">
            <div className="filter-bar">
              {hasOwn && (
                <FilterGroup label="Source" value={source} onChange={setSource} options={SOURCE_OPTIONS} />
              )}
              <FilterGroup label="Era" value={era} onChange={setEra} options={ERA_OPTIONS} />
              <FilterGroup label="Model" value={model} onChange={setModel} options={MODEL_OPTIONS} />
              <FilterGroup label="Drive" value={drive} onChange={setDrive} options={DRIVE_OPTIONS} />
              <FilterGroup label="Fuel" value={fuel} onChange={setFuel} options={FUEL_OPTIONS} />
              {hasOwn && (
                <FilterGroup label="Status" value={status} onChange={setStatus} options={STATUS_OPTIONS} />
              )}
            </div>
            <div className="filter-bar filter-bar--selects">
              <label className="sort-select">
                <span>Year</span>
                <select value={yearMin} onChange={e => setYearMin(Number(e.target.value))} aria-label="Year from">
                  {YEARS.filter(y => y <= yearMax).map(y => <option key={y} value={y}>{y}</option>)}
                </select>
                <span>to</span>
                <select value={yearMax} onChange={e => setYearMax(Number(e.target.value))} aria-label="Year to">
                  {YEARS.filter(y => y >= yearMin).map(y => <option key={y} value={y}>{y}</option>)}
                </select>
              </label>
              <label className="sort-select">
                <span>Max price</span>
                <select value={maxPrice} onChange={e => setMaxPrice(Number(e.target.value))}>
                  {PRICE_OPTIONS.map(p => (
                    <option key={p} value={p}>{p === 0 ? 'Any' : '$' + p.toLocaleString('en-US')}</option>
                  ))}
                </select>
              </label>
              {states.length > 0 && (
                <label className="sort-select">
                  <span>State</span>
                  <select value={state} onChange={e => setState(e.target.value)}>
                    <option value="all">All</option>
                    {states.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </label>
              )}
            </div>
            <div className="finder-panel-foot">
              {active.length > 0 && (
                <button type="button" className="finder-clear" onClick={clearFilters}>Clear all</button>
              )}
              <button type="button" className="btn btn-primary" onClick={() => setPanelOpen(false)}>
                Show {trucks(filtered.length)}
              </button>
            </div>
          </div>
        )}
      </div>

      <div className="results-meta">
        <span>
          <b>{trucks(filtered.length)}</b>
          {radiusOn ? <> within {radius} miles of {near!.label.replace(/^Your/, 'your')}</> : <> of {items.length} listed</>}
          {hasOwn && extCount > 0 && <> · {extCount} found on Marketplace</>}
          {radiusOn && noLocation > 0 && <> · {noLocation} with no known location not shown</>}
        </span>
        <span className="mono">UPDATED {now}</span>
      </div>

      <div className="tcard-grid" ref={gridRef}>
        {filtered.map(i => i.kind === 'own' ? (
          <TruckCard
            key={i.key}
            truck={i.truck}
            saved={saved.has(i.truck.id)}
            onToggle={toggle}
          />
        ) : (
          <MarketplaceCard key={i.key} listing={i.listing} miles={miles.get(i.key)} />
        ))}
        {items.length === 0 && (
          <div className="empty">
            The first finds land soon — the daily Marketplace search is running. Check back tomorrow.
          </div>
        )}
        {items.length > 0 && filtered.length === 0 && (
          <div className="empty">
            No trucks match.{' '}
            {radiusOn && wider !== undefined && (
              <button onClick={() => changeRadius(wider)}>
                {wider ? `Search within ${wider} mi` : 'Search any distance'}
              </button>
            )}
            {radiusOn && wider !== undefined && active.length > 0 && ' · '}
            {active.length > 0 && <button onClick={clearFilters}>Clear filters</button>}
          </div>
        )}
      </div>

    </section>
  )
}

function FilterGroup({
  label,
  value,
  onChange,
  options,
}: {
  label: string
  value: string
  onChange: (v: string) => void
  options: { id: string; label: string }[]
}) {
  return (
    <div className="filter-group">
      <span className="filter-label">{label}</span>
      <div className="filter-chips">
        {options.map(o => (
          <button
            key={o.id}
            className={`chip ${value === o.id ? 'is-on' : ''}`}
            onClick={() => onChange(o.id)}
          >
            {o.label}
          </button>
        ))}
      </div>
    </div>
  )
}
