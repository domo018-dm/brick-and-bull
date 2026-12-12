// Builds the place and ZIP lookups in lib/geo/ from the US Census Gazetteer
// files (public domain). Download and unzip them first:
//   https://www2.census.gov/geo/docs/maps-data/data/gazetteer/2024_Gazetteer/2024_Gaz_place_national.zip
//   https://www2.census.gov/geo/docs/maps-data/data/gazetteer/2024_Gazetteer/2024_Gaz_zcta_national.zip
// then: node scripts/build-geo.mjs <place .txt> <zcta .txt>

import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { placeKey } from '../lib/place-key.mjs'

const [placeFile, zctaFile] = process.argv.slice(2)
if (!placeFile || !zctaFile) {
  console.error('usage: node scripts/build-geo.mjs <2024_Gaz_place_national.txt> <2024_Gaz_zcta_national.txt>')
  process.exit(1)
}

const rows = file => readFileSync(file, 'utf8').trim().split(/\r?\n/).slice(1).map(l => l.split('\t').map(c => c.trim()))
const round = n => Math.round(Number(n) * 100) / 100   // ~1 km, plenty for a radius search

// Places: "TX|el paso" → [lat, lng]. When two places share a name in a state,
// keep the one with the most land (usually the town people mean).
const places = {}
const area = {}
const aliases = []
for (const [usps, , , name, , , aland, , , , lat, lng] of rows(placeFile)) {
  const key = placeKey(name, usps, true)
  const point = [round(lat), round(lng)]
  const a = Number(aland)
  // Other names people use, added below only where no real place has them:
  // "San Buenaventura (Ventura) city" → ventura, "Boise City city" → boise,
  // "Carson City" → carson city
  const paren = name.match(/\((.+?)\)/)
  if (paren && paren[1] !== 'balance') aliases.push([placeKey(paren[1], usps), point, a])
  if (key.endsWith(' city')) aliases.push([key.slice(0, -5), point, a])
  const whole = placeKey(name, usps)
  if (whole.endsWith(' city') && !key.endsWith(' city')) aliases.push([whole, point, a])
  if (key.includes('|urban ')) aliases.push([key.replace('|urban ', '|'), point, a])
  if (key in places && area[key] >= a) continue
  places[key] = point
  area[key] = a
}
for (const [key, point, a] of aliases) {
  if (key in places && !(key in area && area[key] < 0 && -area[key] < a)) continue
  places[key] = point
  area[key] = -a   // negative = alias, so a real place always wins
}

const zips = {}
for (const [zip, , , , , lat, lng] of rows(zctaFile)) zips[zip] = [round(lat), round(lng)]

mkdirSync('lib/geo', { recursive: true })
writeFileSync('lib/geo/places.json', JSON.stringify(places))
writeFileSync('lib/geo/zips.json', JSON.stringify(zips))
console.log(`places: ${Object.keys(places).length}, zips: ${Object.keys(zips).length}`)
