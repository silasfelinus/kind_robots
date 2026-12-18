import { campaignStagesFor } from '../cometAcademy/identityCampaignStages'
import type { SignaturePowerId } from '../cometAcademy/specialPowers'
import type { Tile } from './combat'
import type { StageDraft } from './studio'

export type LairLayout = Pick<
  StageDraft,
  'map' | 'secrets' | 'props' | 'activeHazards' | 'victory' | 'civilians'
>
export const walls = (
  ...points: Array<[number, number]>
): Record<string, Tile> =>
  Object.fromEntries(
    points.map(([x, y]) => [x + ',' + y, { elevation: 0, wall: true }]),
  )
export const rise: Tile = { elevation: 1 }

/** The four lines each origin says in its own words. */
export type LairVoice = {
  decisionTitle: string
  exposeLabel: string
  safetyLine: string
  defeatTitle: string
}

/** One lair stage per signature power; the origin supplies its voice. */
export function lairStage(voice: LairVoice) {
  return (
    signature: SignaturePowerId,
    layout: LairLayout,
    objective: string,
    dilemma: string,
    evidence: string,
  ): StageDraft => {
    const { lair } = campaignStagesFor(signature)
    const id = 'lair-' + signature
    const flag = signature + '-evidence'
    return {
      version: 1,
      id,
      title: lair.title,
      venue: lair.venue,
      objective,
      spawns: [
        { id: 'backdraft', x: 0, y: 4 },
        { id: 'priya', x: 1, y: 5 },
        { id: 'hattie', x: 0, y: 2 },
        { id: 'pip', x: 7, y: 1 },
        { id: 'vee', x: 8, y: 3 },
        { id: 'remy', x: 7, y: 4 },
      ],
      hazards: [],
      turnLimit: 11,
      ...layout,
      script: {
        version: 1,
        scenes: [
          {
            id: id + '-opening',
            title: lair.title,
            trigger: { kind: 'opening' },
            start: 'o',
            nodes: [
              {
                id: 'o',
                speaker: 'narrator',
                emotion: 'neutral',
                camera: 'wide',
                text: lair.venue + '. ' + objective,
                next: null,
              },
            ],
          },
          {
            id: id + '-decision',
            title: voice.decisionTitle,
            trigger: { kind: 'turn', round: 2 },
            start: 'c',
            nodes: [
              {
                id: 'c',
                speaker: 'priya',
                emotion: 'determined',
                camera: 'close',
                text: dilemma,
                next: null,
                choices: [
                  {
                    label: 'Protect the people',
                    next: null,
                    effects: [{ kind: 'heal' }],
                  },
                  {
                    label: voice.exposeLabel,
                    next: null,
                    effects: [{ kind: 'flag', flag }, { kind: 'suppress' }],
                  },
                ],
              },
            ],
          },
          {
            id: id + '-secret',
            title: 'Hidden in plain sight',
            trigger: { kind: 'secret' },
            start: 's',
            nodes: [
              {
                id: 's',
                speaker: 'hattie',
                emotion: 'determined',
                camera: 'close',
                text: lair.secret,
                next: null,
              },
            ],
          },
          {
            id: id + '-victory',
            title: 'A different ending',
            trigger: { kind: 'closing', outcome: 'victory' },
            start: 'v',
            nodes: [
              {
                id: 'v',
                speaker: 'narrator',
                emotion: 'neutral',
                camera: 'wide',
                text: 'The operation has been interrupted.',
                next: null,
                branch: {
                  when: { kind: 'flag', flag },
                  then: 'proof',
                  else: 'safety',
                },
              },
              {
                id: 'proof',
                speaker: 'priya',
                emotion: 'determined',
                camera: 'close',
                text: evidence,
                next: null,
              },
              {
                id: 'safety',
                speaker: 'hattie',
                emotion: 'joyful',
                camera: 'close',
                text: voice.safetyLine,
                next: null,
              },
            ],
          },
          {
            id: id + '-defeat',
            title: voice.defeatTitle,
            trigger: { kind: 'closing', outcome: 'defeat' },
            start: 'd',
            nodes: [
              {
                id: 'd',
                speaker: 'narrator',
                emotion: 'neutral',
                camera: 'wide',
                text: 'The operation continues. ' + lair.objective,
                next: null,
              },
            ],
          },
        ],
      },
    }
  }
}
