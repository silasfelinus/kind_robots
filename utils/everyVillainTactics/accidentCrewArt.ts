// Private DONE ArtJob receipts from ACCIDENT-CREW-TELEGRAPHS-ROUND-2.yaml.
// All 24 original warning/action/counter/captain receipts are now DONE.
// The existing authenticated art store checks runtime bytes on load.
import { henchmanForVillain } from '../cometAcademy/villainHenchmen'
import type { SignaturePowerId } from '../cometAcademy/specialPowers'
import type { CrewTellBeat, CrewTellReceipt } from './crewTelegraphArt'

export const ACCIDENT_CREW_SIGNATURES = {
  cinder: 'accident-fire',
  hush: 'accident-air',
  drytap: 'accident-water',
  countdown: 'accident-discipline',
  mistake: 'accident-genius',
  jingle: 'accident-social',
} as const satisfies Record<string, SignaturePowerId>
export type AccidentCrewKind = keyof typeof ACCIDENT_CREW_SIGNATURES
export const ACCIDENT_CREW_ART: Readonly<
  Record<AccidentCrewKind, Record<CrewTellBeat, CrewTellReceipt>>
> = {
  cinder: {
    warning: {
      artKey: 'every-villain-tactics/henchmen/accident-fire/tells/warning',
      title: 'Claim Cinders | warning',
      jobId: 79990,
      imageId: 283397,
    },
    action: {
      artKey: 'every-villain-tactics/henchmen/accident-fire/tells/action',
      title: 'Claim Cinders | action',
      jobId: 79991,
      imageId: 283398,
    },
    counter: {
      artKey: 'every-villain-tactics/henchmen/accident-fire/tells/counter',
      title: 'Claim Cinders | counter',
      jobId: 79992,
      imageId: 283399,
    },
    captain: {
      artKey: 'every-villain-tactics/henchmen/accident-fire/tells/captain',
      title: 'Claim Cinders | Ash Invoice',
      jobId: 79993,
      imageId: 283400,
    },
  },
  hush: {
    warning: {
      artKey: 'every-villain-tactics/henchmen/accident-air/tells/warning',
      title: 'Hushwings | warning',
      jobId: 79994,
      imageId: 283401,
    },
    action: {
      artKey: 'every-villain-tactics/henchmen/accident-air/tells/action',
      title: 'Hushwings | action',
      jobId: 79995,
      imageId: 283402,
    },
    counter: {
      artKey: 'every-villain-tactics/henchmen/accident-air/tells/counter',
      title: 'Hushwings | counter',
      jobId: 79996,
      imageId: 283403,
    },
    captain: {
      artKey: 'every-villain-tactics/henchmen/accident-air/tells/captain',
      title: 'Hushwings | Nell No-Air',
      jobId: 79997,
      imageId: 283404,
    },
  },
  drytap: {
    warning: {
      artKey: 'every-villain-tactics/henchmen/accident-water/tells/warning',
      title: 'Drytap Octopi | warning',
      jobId: 79998,
      imageId: 283408,
    },
    action: {
      artKey: 'every-villain-tactics/henchmen/accident-water/tells/action',
      title: 'Drytap Octopi | action',
      jobId: 79999,
      imageId: 283413,
    },
    counter: {
      artKey: 'every-villain-tactics/henchmen/accident-water/tells/counter',
      title: 'Drytap Octopi | counter',
      jobId: 80000,
      imageId: 283414,
    },
    captain: {
      artKey: 'every-villain-tactics/henchmen/accident-water/tells/captain',
      title: 'Drytap Octopi | Deputy Plink',
      jobId: 80001,
      imageId: 283415,
    },
  },
  countdown: {
    warning: {
      artKey:
        'every-villain-tactics/henchmen/accident-discipline/tells/warning',
      title: 'Ninety-Seconders | warning',
      jobId: 80002,
      imageId: 283416,
    },
    action: {
      artKey: 'every-villain-tactics/henchmen/accident-discipline/tells/action',
      title: 'Ninety-Seconders | action',
      jobId: 80003,
      imageId: 283417,
    },
    counter: {
      artKey:
        'every-villain-tactics/henchmen/accident-discipline/tells/counter',
      title: 'Ninety-Seconders | counter',
      jobId: 80004,
      imageId: 283418,
    },
    captain: {
      artKey:
        'every-villain-tactics/henchmen/accident-discipline/tells/captain',
      title: 'Ninety-Seconders | Ticky Tuesday',
      jobId: 80005,
      imageId: 283419,
    },
  },
  mistake: {
    warning: {
      artKey: 'every-villain-tactics/henchmen/accident-genius/tells/warning',
      title: 'Mistake Makers | warning',
      jobId: 80006,
      imageId: 283420,
    },
    action: {
      artKey: 'every-villain-tactics/henchmen/accident-genius/tells/action',
      title: 'Mistake Makers | action',
      jobId: 80007,
      imageId: 283421,
    },
    counter: {
      artKey: 'every-villain-tactics/henchmen/accident-genius/tells/counter',
      title: 'Mistake Makers | counter',
      jobId: 80008,
      imageId: 283422,
    },
    captain: {
      artKey: 'every-villain-tactics/henchmen/accident-genius/tells/captain',
      title: 'Mistake Makers | Dot Matrix',
      jobId: 80009,
      imageId: 283423,
    },
  },
  jingle: {
    warning: {
      artKey: 'every-villain-tactics/henchmen/accident-social/tells/warning',
      title: 'Jinglejacks | warning',
      jobId: 80010,
      imageId: 283424,
    },
    action: {
      artKey: 'every-villain-tactics/henchmen/accident-social/tells/action',
      title: 'Jinglejacks | action',
      jobId: 80011,
      imageId: 283425,
    },
    counter: {
      artKey: 'every-villain-tactics/henchmen/accident-social/tells/counter',
      title: 'Jinglejacks | counter',
      jobId: 80012,
      imageId: 283426,
    },
    captain: {
      artKey: 'every-villain-tactics/henchmen/accident-social/tells/captain',
      title: 'Jinglejacks | Sponsor Moth',
      jobId: 80013,
      imageId: 283427,
    },
  },
}

export function accidentCrewKind(unit: {
  identity?: string
  henchmanType?: string | null
  henchmanName?: string
  lieutenantName?: string
  maxHp: number
}): AccidentCrewKind | null {
  if (
    unit.maxHp !== 1 ||
    unit.lieutenantName ||
    !unit.henchmanName ||
    !unit.henchmanType ||
    !Object.prototype.hasOwnProperty.call(
      ACCIDENT_CREW_SIGNATURES,
      unit.henchmanType,
    )
  )
    return null
  const kind = unit.henchmanType as AccidentCrewKind
  return unit.identity === ACCIDENT_CREW_SIGNATURES[kind] ? kind : null
}

export function accidentCrewName(kind: AccidentCrewKind) {
  return henchmanForVillain(ACCIDENT_CREW_SIGNATURES[kind]).name
}

export function accidentCrewReceipt(
  kind: AccidentCrewKind | null,
  beat: CrewTellBeat,
) {
  return kind ? (ACCIDENT_CREW_ART[kind]?.[beat] ?? null) : null
}

export function accidentCrewPortrait(
  unit: Parameters<typeof accidentCrewKind>[0],
) {
  const kind = accidentCrewKind(unit)
  if (!kind) return null
  const captain = henchmanForVillain(ACCIDENT_CREW_SIGNATURES[kind]).captain
  return (
    (unit.henchmanName === captain
      ? accidentCrewReceipt(kind, 'captain')
      : null) ?? accidentCrewReceipt(kind, 'action')
  )
}

export const ACCIDENT_CREW_MEDIA_DIMENSIONS: Readonly<
  Record<number, readonly [number, number]>
> = Object.fromEntries(
  Object.values(ACCIDENT_CREW_ART).flatMap((beats) =>
    Object.entries(beats).map(([beat, receipt]) => [
      receipt.imageId,
      beat === 'warning'
        ? ([768, 768] as const)
        : beat === 'captain'
          ? ([768, 1024] as const)
          : ([1344, 768] as const),
    ]),
  ),
)
