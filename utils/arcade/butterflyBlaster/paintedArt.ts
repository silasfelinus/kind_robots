// /utils/arcade/butterflyBlaster/paintedArt.ts
//
// Butterfly Blaster's painted gameplay art (conductor kr-arcade t-192, ledger
// CABINET-PAINTED-A.yaml): a night-sky plate for the first three regions, the rainbow butterfly,
// the mosquito, the malaria cloud, AMI and her bed net. Each draw keeps the code-drawn art as its
// fallback (see paintedScene.ts and art.ts).
import { arcadeArt } from '../paintedArt'
import type { BackdropId } from './season'

export const PAINTED_ART = {
  skies: {
    savanna: arcadeArt('butterfly-blaster', 'night-savanna'),
    terraces: arcadeArt('butterfly-blaster', 'night-terraces'),
    delta: arcadeArt('butterfly-blaster', 'night-delta'),
  } satisfies Partial<Record<BackdropId, string>>,
  butterfly: arcadeArt('butterfly-blaster', 'butterfly'),
  mosquito: arcadeArt('butterfly-blaster', 'mosquito'),
  cloud: arcadeArt('butterfly-blaster', 'malaria-cloud'),
  net: arcadeArt('butterfly-blaster', 'bed-net'),
  ami: arcadeArt('butterfly-blaster', 'ami'),
} as const
