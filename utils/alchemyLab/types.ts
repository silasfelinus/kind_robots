// Alchemy Lab: the shapes shared by the browser laboratory, the server and the
// Holodeck room. Nothing under utils/alchemyLab may import Vue, a store, a
// renderer or anything outside this folder.

/** Two ingredient ids in alphabetical order, joined with a plus sign. */
export type PairKey = string

export type ElementTag = 'animal' | 'feline' | 'music'

/** How an element is written down in catalog/*.ts. */
export interface ElementSeed {
  /** Permanent. Saves, artwork and achievements all point at it. */
  id: string
  name: string
  /** Every pair that makes it. The riddle describes the first one. */
  from: [string, string][]
  /** Engraved on the empty shelf place. Empty for the four starters. */
  riddle: string
  /** What the grimoire says once it has been found. */
  note: string
  /** What is inside the glass. */
  globe: string
  tags?: ElementTag[]
}

export interface CollectionSeed {
  id: string
  name: string
  /** A few words for a hint: "something from ...". */
  hint: string
  elements: ElementSeed[]
}

export interface Collection {
  id: string
  name: string
  hint: string
  /** Position of the alcove around the room, 0 to 9. */
  alcove: number
  elementIds: string[]
}

export interface Element extends Required<Omit<ElementSeed, 'from'>> {
  recipes: [string, string][]
  starter: boolean
  collection: string
  /** Permanent shelf place, 0 to 299. */
  slot: number
  alcove: number
  /** Shelf from the top, 0 to 4. */
  row: number
  /** Place on that shelf from the left, 0 to 5. */
  column: number
}
