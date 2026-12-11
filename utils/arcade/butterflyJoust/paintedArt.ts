// /utils/arcade/butterflyJoust/paintedArt.ts
//
// Butterfly Joust's painted gameplay art (conductor kr-arcade t-192, ledger
// CABINET-PAINTED-A.yaml): sky plates for Sunset Pond, Spring Meadow and Autumn Orchard, the
// player's butterfly knight, the common moth rider, the cocoon and the pond frog. Each draw keeps
// the code-drawn art as its fallback; ledges, the pond and the other rider kinds stay code-drawn.
import { arcadeArt } from '../paintedArt'

export const PAINTED_ART = {
  skies: {
    sunset: arcadeArt('butterfly-joust', 'sky-sunset'),
    meadow: arcadeArt('butterfly-joust', 'sky-meadow'),
    orchard: arcadeArt('butterfly-joust', 'sky-orchard'),
  },
  rider: arcadeArt('butterfly-joust', 'rider'),
  mothRider: arcadeArt('butterfly-joust', 'moth-rider'),
  cocoon: arcadeArt('butterfly-joust', 'cocoon'),
  frog: arcadeArt('butterfly-joust', 'frog'),
} as const
