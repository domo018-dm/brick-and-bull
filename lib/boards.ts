import type { BoardId } from '@/types/community'

export const BOARDS: { id: BoardId; name: string; blurb: string }[] = [
  { id: 'tech',    name: 'Tech & Questions',  blurb: 'Engines, transmissions, wiring, rust repair. Ask anything about keeping an OBS Ford alive.' },
  { id: 'buying',  name: 'Buying Advice',     blurb: 'Is it a fair price? What to check on a 7.3 IDI? Get a second opinion before you drive out.' },
  { id: 'show',    name: 'Show Your Truck',   blurb: 'Builds, barn finds, before-and-afters, and daily drivers. Post a photo.' },
  { id: 'parts',   name: 'Parts Wanted / For Sale', blurb: 'Hunting a grille, a ZF5, a bench seat? Post what you need or what you have.' },
  { id: 'general', name: 'General Talk',      blurb: 'Stories, road trips, shop talk, and everything else.' },
]

export function boardById(id: string) {
  return BOARDS.find(b => b.id === id) ?? null
}
