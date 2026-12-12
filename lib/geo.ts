// Server-only lookups built from the US Census Gazetteer (scripts/build-geo.mjs).
// No outside geocoding service: the tables ship with the site.
import places from './geo/places.json'
import zips from './geo/zips.json'
import { placeKey } from './place-key.mjs'

export type Point = { lat: number; lng: number }

const PLACES = places as Record<string, number[]>
const ZIPS = zips as Record<string, number[]>

/** Centre of a US city/town, or null if the Census doesn't list it */
export function lookupPlace(city: string | null, state: string | null): Point | null {
  if (!city || !state || !/^[A-Za-z]{2}$/.test(state)) return null
  const p = PLACES[placeKey(city, state)]
  return p ? { lat: p[0], lng: p[1] } : null
}

/** Centre of a 5-digit ZIP code area */
export function lookupZip(zip: string): Point | null {
  const p = /^\d{5}$/.test(zip) ? ZIPS[zip] : undefined
  return p ? { lat: p[0], lng: p[1] } : null
}
