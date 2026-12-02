// Original authenticated media receipts: MAGIC-CREW-TELEGRAPHS-ROUND-1.yaml.
// All 32 source images verified in Conductor run 46827751975.
import { henchmanForVillain } from '../cometAcademy/villainHenchmen'
import { magicCrewKind, type Unit } from './training'
import type { CrewTellBeat, CrewTellReceipt } from './crewTelegraphArt'

export type MagicCrewArtKind = NonNullable<ReturnType<typeof magicCrewKind>>
export const MAGIC_CREW_ART: Readonly<Record<MagicCrewArtKind, Record<CrewTellBeat, CrewTellReceipt>>> = {
  "magic-fire": {
    "warning": {
      "artKey": "every-villain-tactics/henchmen/magic-fire/tells/warning",
      "title": "Wicklings | warning",
      "jobId": 80319,
      "imageId": 283535
    },
    "action": {
      "artKey": "every-villain-tactics/henchmen/magic-fire/tells/action",
      "title": "Wicklings | action",
      "jobId": 80320,
      "imageId": 283536
    },
    "counter": {
      "artKey": "every-villain-tactics/henchmen/magic-fire/tells/counter",
      "title": "Wicklings | counter",
      "jobId": 80321,
      "imageId": 283537
    },
    "captain": {
      "artKey": "every-villain-tactics/henchmen/magic-fire/tells/captain",
      "title": "Wicklings | Mother Ember",
      "jobId": 80322,
      "imageId": 283538
    }
  },
  "magic-air": {
    "warning": {
      "artKey": "every-villain-tactics/henchmen/magic-air/tells/warning",
      "title": "Marginalia Nimbus | warning",
      "jobId": 80323,
      "imageId": 283539
    },
    "action": {
      "artKey": "every-villain-tactics/henchmen/magic-air/tells/action",
      "title": "Marginalia Nimbus | action",
      "jobId": 80324,
      "imageId": 283540
    },
    "counter": {
      "artKey": "every-villain-tactics/henchmen/magic-air/tells/counter",
      "title": "Marginalia Nimbus | counter",
      "jobId": 80325,
      "imageId": 283541
    },
    "captain": {
      "artKey": "every-villain-tactics/henchmen/magic-air/tells/captain",
      "title": "Marginalia Nimbus | Dewey Storm",
      "jobId": 80326,
      "imageId": 283542
    }
  },
  "magic-earth": {
    "warning": {
      "artKey": "every-villain-tactics/henchmen/magic-earth/tells/warning",
      "title": "Quilted Doorstep Goblins | warning",
      "jobId": 80327,
      "imageId": 283543
    },
    "action": {
      "artKey": "every-villain-tactics/henchmen/magic-earth/tells/action",
      "title": "Quilted Doorstep Goblins | action",
      "jobId": 80328,
      "imageId": 283544
    },
    "counter": {
      "artKey": "every-villain-tactics/henchmen/magic-earth/tells/counter",
      "title": "Quilted Doorstep Goblins | counter",
      "jobId": 80329,
      "imageId": 283545
    },
    "captain": {
      "artKey": "every-villain-tactics/henchmen/magic-earth/tells/captain",
      "title": "Quilted Doorstep Goblins | Miss Hemlock Stitch",
      "jobId": 80330,
      "imageId": 283546
    }
  },
  "magic-water": {
    "warning": {
      "artKey": "every-villain-tactics/henchmen/magic-water/tells/warning",
      "title": "Glass Doubles | warning",
      "jobId": 80331,
      "imageId": 283547
    },
    "action": {
      "artKey": "every-villain-tactics/henchmen/magic-water/tells/action",
      "title": "Glass Doubles | action",
      "jobId": 80332,
      "imageId": 283548
    },
    "counter": {
      "artKey": "every-villain-tactics/henchmen/magic-water/tells/counter",
      "title": "Glass Doubles | counter",
      "jobId": 80333,
      "imageId": 283549
    },
    "captain": {
      "artKey": "every-villain-tactics/henchmen/magic-water/tells/captain",
      "title": "Glass Doubles | Silver Sip",
      "jobId": 80334,
      "imageId": 283550
    }
  },
  "magic-discipline": {
    "warning": {
      "artKey": "every-villain-tactics/henchmen/magic-discipline/tells/warning",
      "title": "Bellbound Novices | warning",
      "jobId": 80335,
      "imageId": 283551
    },
    "action": {
      "artKey": "every-villain-tactics/henchmen/magic-discipline/tells/action",
      "title": "Bellbound Novices | action",
      "jobId": 80336,
      "imageId": 283552
    },
    "counter": {
      "artKey": "every-villain-tactics/henchmen/magic-discipline/tells/counter",
      "title": "Bellbound Novices | counter",
      "jobId": 80337,
      "imageId": 283553
    },
    "captain": {
      "artKey": "every-villain-tactics/henchmen/magic-discipline/tells/captain",
      "title": "Bellbound Novices | Sister Ding",
      "jobId": 80338,
      "imageId": 283554
    }
  },
  "magic-genius": {
    "warning": {
      "artKey": "every-villain-tactics/henchmen/magic-genius/tells/warning",
      "title": "The Primelets | warning",
      "jobId": 80339,
      "imageId": 283555
    },
    "action": {
      "artKey": "every-villain-tactics/henchmen/magic-genius/tells/action",
      "title": "The Primelets | action",
      "jobId": 80340,
      "imageId": 283556
    },
    "counter": {
      "artKey": "every-villain-tactics/henchmen/magic-genius/tells/counter",
      "title": "The Primelets | counter",
      "jobId": 80341,
      "imageId": 283557
    },
    "captain": {
      "artKey": "every-villain-tactics/henchmen/magic-genius/tells/captain",
      "title": "The Primelets | Eleven",
      "jobId": 80342,
      "imageId": 283558
    }
  },
  "magic-birthright": {
    "warning": {
      "artKey": "every-villain-tactics/henchmen/magic-birthright/tells/warning",
      "title": "Heirloom Hexes | warning",
      "jobId": 80343,
      "imageId": 283559
    },
    "action": {
      "artKey": "every-villain-tactics/henchmen/magic-birthright/tells/action",
      "title": "Heirloom Hexes | action",
      "jobId": 80344,
      "imageId": 283560
    },
    "counter": {
      "artKey": "every-villain-tactics/henchmen/magic-birthright/tells/counter",
      "title": "Heirloom Hexes | counter",
      "jobId": 80345,
      "imageId": 283561
    },
    "captain": {
      "artKey": "every-villain-tactics/henchmen/magic-birthright/tells/captain",
      "title": "Heirloom Hexes | Auntie Hem",
      "jobId": 80346,
      "imageId": 283562
    }
  },
  "magic-social": {
    "warning": {
      "artKey": "every-villain-tactics/henchmen/magic-social/tells/warning",
      "title": "Encore Hands | warning",
      "jobId": 80347,
      "imageId": 283563
    },
    "action": {
      "artKey": "every-villain-tactics/henchmen/magic-social/tells/action",
      "title": "Encore Hands | action",
      "jobId": 80348,
      "imageId": 283564
    },
    "counter": {
      "artKey": "every-villain-tactics/henchmen/magic-social/tells/counter",
      "title": "Encore Hands | counter",
      "jobId": 80349,
      "imageId": 283565
    },
    "captain": {
      "artKey": "every-villain-tactics/henchmen/magic-social/tells/captain",
      "title": "Encore Hands | Velvet Glove",
      "jobId": 80350,
      "imageId": 283566
    }
  }
}

export function magicCrewName(kind: MagicCrewArtKind) {
  return henchmanForVillain(kind).name
}

export function magicCrewReceipt(kind: MagicCrewArtKind | null, beat: CrewTellBeat) {
  return kind ? (MAGIC_CREW_ART[kind]?.[beat] ?? null) : null
}

export function magicCrewPortrait(unit: Unit) {
  const kind = magicCrewKind(unit)
  if (!kind) return null
  return magicCrewReceipt(kind, unit.henchmanName === henchmanForVillain(kind).captain ? 'captain' : 'action')
}

export function magicWarningKind(warning: string | null): MagicCrewArtKind | null {
  switch (warning) {
    case 'CANDLE': return 'magic-fire'
    case 'INK': return 'magic-air'
    case 'SEAM': return 'magic-earth'
    case 'MIRROR': return 'magic-water'
    case 'CHIME': return 'magic-discipline'
    case 'VERTEX':
    case 'PROOF': return 'magic-genius'
    case 'CLAP': return 'magic-social'
    default: return warning?.startsWith('NO ') || warning === 'RULE' ? 'magic-birthright' : null
  }
}
