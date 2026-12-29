// Display names → page addresses (/members/<slug>). Must match the generated
// profiles.slug column in supabase/display_names.sql.
export function nameSlug(name: string) {
  return name.toLowerCase().replace(/'/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')
}

export function memberHref(name: string) {
  return `/members/${nameSlug(name)}`
}

// 3–24 characters: letters, numbers, spaces and . ' - _ ; starts with a letter
// or number, single spaces only (call normalizeName first)
export const NAME_RULE = /^[A-Za-z0-9][A-Za-z0-9 ._'-]*[A-Za-z0-9.]$/
export const NAME_HELP = "3–24 characters: letters, numbers, spaces and . ' - _"

export function normalizeName(raw: string) {
  return raw.replace(/[’‘]/g, "'").replace(/\s+/g, ' ').trim()
}

export function isValidName(name: string) {
  return name.length >= 3 && name.length <= 24 && NAME_RULE.test(name) && nameSlug(name).length >= 2
}
