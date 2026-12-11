// /utils/arcade/sinkSuds/paintedArt.ts
//
// Sink Suds' painted gameplay art (conductor kr-arcade t-192, ledger CABINET-PAINTED-A.yaml): the
// floor or counter round the kitchen, bath and laundry basins, four pests, the soap bar and the
// rubber duck. Each draw keeps the code-drawn art as its fallback.
import { arcadeArt } from '../paintedArt'

export const PAINTED_ART = {
  rooms: {
    kitchen: arcadeArt('sink-suds', 'counter-kitchen'),
    bath: arcadeArt('sink-suds', 'counter-bath'),
    laundry: arcadeArt('sink-suds', 'counter-laundry'),
  },
  pests: {
    mite: arcadeArt('sink-suds', 'pest-mite'),
    brush: arcadeArt('sink-suds', 'pest-brush'),
    sponge: arcadeArt('sink-suds', 'pest-sponge'),
    gremlin: arcadeArt('sink-suds', 'pest-gremlin'),
  },
  soap: arcadeArt('sink-suds', 'soap-bar'),
  duck: arcadeArt('sink-suds', 'rubber-duck'),
} as const
