import { realmGallery } from './realmGallery'
import type { ExperienceId } from './reimaginerCampaign'

/**
 * World travel from Briar's header (Silas, 2026-12-08 PT, on phones: "as you
 * decide"). One Travel button opens a sheet of painted doors; only earned
 * destinations are shown, so the sheet never spoils the worlds ahead.
 * Each door's painting is an existing realm-gallery card of that world.
 */
export type TravelDoor = {
  world: number
  experience: ExperienceId
  title: string
  /** Gallery card whose painting fronts the door. */
  card: string
}

export const TRAVEL_DOORS: Record<string, TravelDoor> = {
  reflection: {
    world: 2,
    experience: 'e02',
    title: 'The reflection',
    card: 'Mirrored memory: The Camp That Knows You',
  },
  earth: {
    world: 3,
    experience: 'e03',
    title: "Morrow's Earth",
    card: 'The Door Beneath the Annex',
  },
  sea: {
    world: 5,
    experience: 'e05',
    title: 'Scylla’s past',
    card: 'Char Calls from Above',
  },
  hoshimori: {
    world: 7,
    experience: 'e07',
    title: 'Lantern Village',
    card: 'The Lantern Stall',
  },
  'hoshimori-night': {
    world: 8,
    experience: 'e08',
    title: 'The Shut Doors',
    card: 'Mask Vendor After Closing',
  },
  collision: {
    world: 9,
    experience: 'e09',
    title: 'Pip’s broken forest',
    card: 'The Patrol in the Oldest Carriage',
  },
  'earth-collision': {
    world: 10,
    experience: 'e10',
    title: "Morrow's broken city",
    card: 'The Atrium Wolf and the Hazard Hypothesis',
  },
  'sea-collision': {
    world: 11,
    experience: 'e11',
    title: "Char's sea crossing",
    card: 'Scylla Among the Records',
  },
  'last-road': {
    world: 12,
    experience: 'e12',
    title: "Vesper's last road",
    card: 'The Ledger at the Cedar Footbridge',
  },
}

export type TravelDoorId = keyof typeof TRAVEL_DOORS

/** The painting for a door, or null if its gallery card is missing. */
export function travelDoorArt(id: TravelDoorId): string | null {
  const door = TRAVEL_DOORS[id]
  if (!door) return null
  return (
    realmGallery(door.world).find((card) => card.title === door.card)
      ?.artPath ?? null
  )
}

const ROMAN = [
  '',
  'I',
  'II',
  'III',
  'IV',
  'V',
  'VI',
  'VII',
  'VIII',
  'IX',
  'X',
  'XI',
  'XII',
]

export function travelWorldLabel(world: number): string {
  return `World ${ROMAN[world] ?? world}`
}
