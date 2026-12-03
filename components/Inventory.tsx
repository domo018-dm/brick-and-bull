'use client'

import { useState, useMemo } from 'react'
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
    era: t.era,
    status: t.status,
    added: Date.parse(t.created_at),
  }
}

function fromListing(l: ExternalListing): Item {
  return {
    kind: 'ext', listing: l, key: l.id,
    year: l.year, model: l.model, price: l.price, miles: null,
    drive: l.drive, fuel: l.fuel, state: l.state,
    era: eraForYear(l.year),
    status: 'available', // active and "may be sold" both count as on the market
    added: Date.parse(l.first_seen_at),
  }
}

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

  // Our own trucks first, then marketplace finds (stable sort keeps that order within ties)
  const items = useMemo(
    () => [...initialTrucks.map(fromTruck), ...externalListings.map(fromListing)],
    [initialTrucks, externalListings],
  )

  const states = useMemo(
    () => [...new Set(items.map(i => i.state).filter((s): s is string => !!s))].sort(),
    [items],
  )

  const filtered = useMemo(() => {
    let r = items.filter(i =>
      (source === 'all' || i.kind === source) &&
      (era === 'all' || i.era === era) &&
      (model === 'all' || i.model === model) &&
      (drive === 'all' || i.drive === drive) &&
      (fuel === 'all' || i.fuel === fuel) &&
      (status === 'all' || i.status === status) &&
      (state === 'all' || i.state === state) &&
      ((yearMin === 1980 && yearMax === 1997) || (i.year >= yearMin && i.year <= yearMax)) &&
      (maxPrice === 0 || (i.price !== null && i.price <= maxPrice))
    )
    if (sort === 'recent') r = [...r].sort(by(i => i.added, -1))
    if (sort === 'newest') r = [...r].sort(by(i => i.year, -1))
    if (sort === 'oldest') r = [...r].sort(by(i => i.year, 1))
    if (sort === 'price-lo') r = [...r].sort(by(i => i.price, 1))
    if (sort === 'price-hi') r = [...r].sort(by(i => i.price, -1))
    if (sort === 'miles') r = [...r].sort(by(i => i.miles, 1))
    return r
  }, [items, source, era, model, drive, fuel, status, state, yearMin, yearMax, maxPrice, sort])

  function clearFilters() {
    setSource('all'); setEra('all'); setModel('all'); setDrive('all'); setFuel('all')
    setStatus('all'); setState('all'); setYearMin(1980); setYearMax(1997); setMaxPrice(0)
  }

  const extCount = filtered.filter(i => i.kind === 'ext').length
  const hasOwn = initialTrucks.length > 0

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
        <div className="filter-spacer" />
        <label className="sort-select">
          <span>Sort</span>
          <select value={sort} onChange={e => setSort(e.target.value)}>
            <option value="recent">Recently found</option>
            <option value="newest">Newest year</option>
            <option value="oldest">Oldest year</option>
            <option value="price-lo">Price · low to high</option>
            <option value="price-hi">Price · high to low</option>
            {hasOwn && <option value="miles">Lowest mileage</option>}
          </select>
        </label>
      </div>

      <div className="results-meta">
        <span>
          <b>{filtered.length}</b> of {items.length} trucks
          {hasOwn && extCount > 0 && <> · {extCount} found on Marketplace</>}
        </span>
        <span className="mono">UPDATED {now}</span>
      </div>

      <div className="tcard-grid">
        {filtered.map(i => i.kind === 'own' ? (
          <TruckCard
            key={i.key}
            truck={i.truck}
            saved={saved.has(i.truck.id)}
            onToggle={toggle}
          />
        ) : (
          <MarketplaceCard key={i.key} listing={i.listing} />
        ))}
        {items.length === 0 && (
          <div className="empty">
            The first finds land soon — the daily Marketplace search is running. Check back tomorrow.
          </div>
        )}
        {items.length > 0 && filtered.length === 0 && (
          <div className="empty">
            No trucks match those filters.{' '}
            <button onClick={clearFilters}>Clear filters</button>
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
