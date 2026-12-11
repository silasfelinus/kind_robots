// /utils/arcade/pipePals/painted.ts
//
// Pipe Pals' painted gameplay art (conductor kr-arcade t-192, ledger
// projects/kr-arcade/art/CABINET-PAINTED-C.yaml). Every entry keeps its code-drawn version as the
// fallback until the render is delivered to /images/arcade/pipe-pals/<name>.webp.

import { arcadeArt } from '../paintedArt'

const art = (name: string) => arcadeArt('pipe-pals', name)

/** Backdrops by district scene; the other scenes keep their code-drawn rooms. */
export const PAINTED_BACKDROPS: Readonly<Record<string, string>> = {
  city: art('backdrop-rooftop'),
  greenhouse: art('backdrop-greenhouse'),
  laundry: art('backdrop-suds-works'),
}

/** The two pals by kind. */
export const PAINTED_PALS: Readonly<Record<'teal' | 'pink', string>> = {
  teal: art('pal-teal'),
  pink: art('pal-pink'),
}

/** Critters by kind (the knight only while armoured). */
export const PAINTED_CRITTERS: Readonly<Record<string, string>> = {
  crawler: art('critter-crawler'),
  crab: art('critter-crab'),
  knight: art('critter-knight'),
  flea: art('critter-flea'),
}

export const PAINTED_COIN = art('coin')

/** Every painted path this cabinet draws (the manifest test checks it against the ledger). */
export const PIPE_PALS_PAINTED: readonly string[] = [
  ...Object.values(PAINTED_BACKDROPS),
  ...Object.values(PAINTED_PALS),
  ...Object.values(PAINTED_CRITTERS),
  PAINTED_COIN,
]
