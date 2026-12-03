import type { ExternalListing } from '@/types/listing'

export type Era = 'bull' | 'brick' | 'ninth'

export function eraForYear(year: number): Era {
  if (year <= 1986) return 'bull'
  if (year <= 1991) return 'brick'
  return 'ninth'
}

export const ERA_LABELS: Record<Era, string> = {
  bull: 'BULLNOSE',
  brick: 'BRICKNOSE',
  ninth: "'92–'97",
}

export function fmtPrice(n: number | null) {
  return n === null ? 'Ask' : '$' + n.toLocaleString('en-US')
}

export function driveLabel(d: ExternalListing['drive']) {
  return d === '4x4' ? '4×4' : d === '2wd' ? '4×2' : 'Drive unknown'
}

export function fuelLabel(f: ExternalListing['fuel']) {
  return f === 'diesel' ? 'Diesel' : f === 'gas' ? 'Gas' : 'Fuel unknown'
}

export function titleLabel(t: ExternalListing['title_status']) {
  return { clean: 'Clean', rebuilt: 'Rebuilt', none: 'No title', unknown: 'Unknown' }[t]
}

export function runsLabel(r: ExternalListing['runs']) {
  return { yes: 'Runs', no: 'Does not run', unknown: 'Unknown' }[r]
}

export function placeLabel(l: Pick<ExternalListing, 'city' | 'state'>) {
  return [l.city, l.state].filter(Boolean).join(', ') || '—'
}

export function bodyLabel(l: Pick<ExternalListing, 'cab' | 'bed'>) {
  return [l.cab, l.bed].filter(Boolean).join(' · ') || '—'
}

export function seenLabel(iso: string) {
  return new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
}
