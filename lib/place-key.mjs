// Shared by scripts/build-geo.mjs (building the lookup) and lib/geo.ts (using it),
// so a Census place name and a Marketplace city normalise to the same key.
//   placeKey('El Paso', 'tx')        → 'TX|el paso'
//   placeKey('St. Louis city', 'MO') → 'MO|saint louis'

const SUFFIX = / (city and borough|unified government|metro government|metropolitan government|consolidated government|urban county|city|town|township|village|borough|municipality|cdp|comunidad|zona urbana)( \(balance\))?$/
const ABBREV = [
  [/^st /, 'saint '], [/^ste /, 'sainte '], [/^ft /, 'fort '], [/^mt /, 'mount '], [/^pt /, 'port '],
]

/**
 * @param {string} name
 * @param {boolean} [census] strip Census type words ("city", "CDP") from the end
 */
export function normalizePlace(name, census = false) {
  let s = name
    .toLowerCase()
    .normalize('NFD').replace(/[̀-ͯ]/g, '')   // ñ → n, é → e
    .replace(/\(.*?\)/g, ' ')
    .replace(/['’.]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
  if (census) s = s.replace(SUFFIX, '').trim()
  for (const [re, to] of ABBREV) s = s.replace(re, to)
  return s
}

/**
 * @param {string} city
 * @param {string} state two-letter code
 * @param {boolean} [census]
 */
export function placeKey(city, state, census = false) {
  return `${state.toUpperCase()}|${normalizePlace(city, census)}`
}
