import { ACTS } from './campaign'
import type { Act, FoeKind } from './world'

export type BellShrine = { source: string; relic: string; act: Act }

const NAMES = [
  'TIN STAR SHRINE',
  'CANYON SHRINE',
  'DROWNED SHRINE',
  'WIND SHRINE',
  'SILENT BELL SHRINE',
  'ABBESS SHRINE',
] as const
const FOES: FoeKind[] = ['spirit', 'hyena', 'drowned', 'harpy', 'imp', 'shade']

/** Optional exploration rooms, not inserted into the main campaign or relic count.
 * Each is entered via a secret exit near an existing off-path relic. */
export const BELL_SHRINES: BellShrine[] = NAMES.flatMap((name, i) => {
  const source = ACTS.find(
    (act) => act.stage === i + 1 && !act.boss && act.secrets.length,
  )
  if (!source) return []
  const foe = FOES[i]!
  const middle = 480 + i * 32
  const length = 1080 + i * 80
  const act: Act = {
    id: 'shrine-' + source.stage,
    stage: source.stage,
    act: 0,
    stageName: source.stageName,
    actName: name,
    theme: source.theme,
    length,
    ground: [
      [0, middle],
      [middle + 44, length + 80],
    ],
    ledges: [
      { x: middle - 100, y: 170, w: 64 },
      { x: middle - 12, y: 140, w: 70 },
      { x: middle + 90, y: 170, w: 90 },
    ],
    blocks: [
      { x: 200, w: 25, h: 18, look: 'stone' },
      { x: length - 200, w: 30, h: 25, look: 'pillar' },
    ],
    crates: [
      { x: 100, holds: 'poncho' },
      { x: length - 150, holds: 'heart' },
    ],
    encounters: [
      { id: 'guardian', at: 150, squad: [{ kind: foe, x: 280 }] },
      {
        id: 'shrine-watch',
        at: middle + 65,
        squad: [
          { kind: foe, x: middle + 180 },
          { kind: 'spirit', x: middle + 240, delay: 40 },
        ],
      },
    ],
    checkpoints: [40, middle + 100],
    secrets: [],
    ambient: [],
    seconds: 120,
    intro: [
      'THE RELIC ANSWERS THE HIDDEN BELL.',
      'CROSS THE SHRINE AND RETURN.',
      'YOUR MAIN TRAIL WILL BE WAITING.',
    ],
  }
  return [{ source: source.id, relic: source.secrets[0]!.id, act }]
})

export const shrineForSource = (id: string) =>
  BELL_SHRINES.find((shrine) => shrine.source === id)
export const shrineForNode = (id: string) =>
  BELL_SHRINES.find((shrine) => shrine.act.id === id)
