import { campaignStagesFor } from '../cometAcademy/identityCampaignStages'
import type { SignaturePowerId } from '../cometAcademy/specialPowers'
import type { Tile } from './combat'
import type { StageDraft } from './studio'

type Layout = Pick<
  StageDraft,
  'map' | 'secrets' | 'props' | 'activeHazards' | 'victory' | 'civilians'
>
const walls = (...points: Array<[number, number]>): Record<string, Tile> =>
  Object.fromEntries(
    points.map(([x, y]) => [x + ',' + y, { elevation: 0, wall: true }]),
  )
const rise: Tile = { elevation: 1 }

function magicLair(
  signature: SignaturePowerId,
  layout: Layout,
  objective: string,
  dilemma: string,
  evidence: string,
): StageDraft {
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
          title: 'The price of magic',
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
                  label: 'Expose the bargain',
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
              text: 'The people here are no longer trapped by the bargain.',
              next: null,
            },
          ],
        },
        {
          id: id + '-defeat',
          title: 'The bargain holds',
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

/** Actual editor/playable stage layouts; original lair art and specialized
 * magic encounters are separate delivery work, not implicit in these maps. */
export const MAGIC_LAIR_PRESETS: StageDraft[] = [
  magicLair(
    'magic-fire',
    {
      map: {
        width: 9,
        height: 6,
        tiles: {
          ...walls([3, 0], [3, 1], [3, 4], [3, 5], [6, 0], [6, 5]),
          '4,2': rise,
          '4,3': rise,
        },
      },
      secrets: [{ x: 2, y: 0 }],
      props: [
        { id: 'cover-1', x: 2, y: 3, cover: 'half', hp: 2 },
        { id: 'cover-2', x: 6, y: 2, cover: 'full', hp: 3 },
      ],
      activeHazards: [
        { id: 'fire-1', kind: 'fire', x: 5, y: 2 },
        { id: 'collapse-2', kind: 'collapse', x: 4, y: 3, round: 5 },
      ],
      victory: {
        kind: 'hold-zone',
        rounds: 2,
        cells: [
          { x: 6, y: 2 },
          { x: 6, y: 3 },
        ],
      },
    },
    'Hold the reliquary controls for two rounds; the living flame spreads and the raised bridge collapses on round five.',
    'The court records are curling in the heat. Help the archivists escape or reveal the original bargain?',
    'The first contract promises warmth, not punishment.',
  ),
  magicLair(
    'magic-air',
    {
      map: {
        width: 9,
        height: 6,
        tiles: {
          ...walls([2, 0], [2, 2], [2, 5], [4, 0], [4, 2], [5, 4], [6, 5]),
          '3,1': rise,
          '5,1': rise,
          '6,1': rise,
          '6,2': rise,
        },
      },
      secrets: [{ x: 3, y: 5 }],
      props: [
        { id: 'cover-1', x: 3, y: 3, cover: 'half', hp: 2 },
        { id: 'cover-2', x: 6, y: 2, cover: 'full', hp: 3 },
      ],
      activeHazards: [
        { id: 'water-1', kind: 'water', x: 4, y: 1 },
        { id: 'collapse-2', kind: 'collapse', x: 5, y: 1, round: 4 },
      ],
      victory: {
        kind: 'hold-zone',
        rounds: 3,
        cells: [
          { x: 6, y: 2 },
          { x: 6, y: 3 },
        ],
      },
    },
    'Secure the storm controls for three rounds. The cloud bridge fails on round four; use the lower passage.',
    'The storm has trapped the library staff. Escort them away or copy the sealed-collection orders?',
    'The index card names the official who sealed the books.',
  ),
  magicLair(
    'magic-earth',
    {
      map: {
        width: 9,
        height: 6,
        tiles: {
          ...walls([2, 1], [2, 2], [3, 5], [4, 0], [5, 0], [5, 3], [5, 5]),
          '3,3': rise,
          '4,3': rise,
          '6,2': rise,
        },
      },
      secrets: [{ x: 2, y: 5 }],
      props: [
        { id: 'cover-1', x: 3, y: 2, cover: 'full', hp: 3 },
        { id: 'cover-2', x: 6, y: 3, cover: 'half', hp: 2 },
      ],
      activeHazards: [
        { id: 'collapse-1', kind: 'collapse', x: 4, y: 3, round: 3 },
        { id: 'collapse-2', kind: 'collapse', x: 5, y: 4, round: 6 },
      ],
      victory: {
        kind: 'hold-zone',
        rounds: 2,
        cells: [
          { x: 6, y: 2 },
          { x: 6, y: 3 },
        ],
      },
    },
    'Reach the seed throne and hold it for two rounds. Two root bridges constrict on rounds three and six.',
    'The grove is swallowing homes. Protect the residents or document which plantings were made freely?',
    'The ring of independent saplings proves the grove never needed a vow.',
  ),
  magicLair(
    'magic-water',
    {
      map: {
        width: 9,
        height: 6,
        tiles: {
          ...walls([2, 0], [2, 5], [3, 2], [4, 1], [4, 4], [6, 0], [6, 5]),
          '4,2': rise,
          '4,3': rise,
          '6,3': rise,
        },
      },
      secrets: [{ x: 3, y: 0 }],
      props: [
        { id: 'cover-1', x: 3, y: 3, cover: 'half', hp: 2 },
        { id: 'cover-2', x: 6, y: 2, cover: 'full', hp: 3 },
      ],
      activeHazards: [
        { id: 'water-1', kind: 'water', x: 5, y: 2 },
        { id: 'water-2', kind: 'water', x: 5, y: 3 },
        { id: 'collapse-3', kind: 'collapse', x: 4, y: 3, round: 5 },
      ],
      civilians: [
        { id: 'witness-1', name: 'Gala witness', x: 6, y: 1 },
        { id: 'witness-2', name: 'Blackmail courier', x: 7, y: 5 },
      ],
      victory: { kind: 'rescue', count: 2 },
    },
    'Evacuate both witnesses. Mirror pools conduct on even rounds and the southern bridge collapses on round five.',
    "A mirror holds the witnesses' secrets. Protect their privacy or expose the coercion apparatus?",
    'The silent reflection shows a secret left unexploited.',
  ),
  magicLair(
    'magic-discipline',
    {
      map: {
        width: 9,
        height: 6,
        tiles: {
          ...walls([2, 0], [2, 5], [3, 1], [3, 4], [5, 0], [5, 5], [6, 2]),
          '4,2': rise,
          '4,3': rise,
          '5,3': rise,
        },
      },
      secrets: [{ x: 3, y: 0 }],
      props: [
        { id: 'cover-1', x: 3, y: 2, cover: 'full', hp: 3 },
        { id: 'cover-2', x: 6, y: 4, cover: 'half', hp: 2 },
      ],
      activeHazards: [
        { id: 'collapse-1', kind: 'collapse', x: 4, y: 2, round: 4 },
        { id: 'collapse-2', kind: 'collapse', x: 5, y: 3, round: 7 },
      ],
      civilians: [
        { id: 'witness-1', name: 'Novice', x: 7, y: 0 },
        { id: 'witness-2', name: 'Bell keeper', x: 6, y: 5 },
      ],
      victory: { kind: 'rescue', count: 2 },
    },
    'Evacuate the novice and bell keeper before the final rite. Two passages close on rounds four and seven.',
    'The novices are afraid to disobey. Tend their wounds or read the original oath aloud?',
    'The first oath explicitly permits refusal of cruel orders.',
  ),
  magicLair(
    'magic-genius',
    {
      map: {
        width: 9,
        height: 6,
        tiles: {
          ...walls([2, 0], [2, 3], [3, 5], [4, 1], [4, 4], [5, 2], [6, 0]),
          '3,1': rise,
          '4,2': rise,
          '5,3': rise,
          '6,3': rise,
        },
      },
      secrets: [{ x: 3, y: 0 }],
      props: [
        { id: 'cover-1', x: 2, y: 2, cover: 'half', hp: 2 },
        { id: 'cover-2', x: 6, y: 3, cover: 'full', hp: 3 },
      ],
      activeHazards: [
        { id: 'collapse-1', kind: 'collapse', x: 4, y: 2, round: 3 },
        { id: 'collapse-2', kind: 'collapse', x: 5, y: 3, round: 6 },
        { id: 'water-3', kind: 'water', x: 4, y: 3 },
      ],
      victory: {
        kind: 'hold-zone',
        rounds: 2,
        cells: [
          { x: 6, y: 3 },
          { x: 7, y: 3 },
        ],
      },
    },
    'Hold the proof engine for two rounds. The central vertices disappear on rounds three and six.',
    "The court's proof treats citizens as variables. Protect the witnesses or retain the contradiction?",
    'The correction survives: the world is allowed to be incomplete.',
  ),
  magicLair(
    'magic-birthright',
    {
      map: {
        width: 9,
        height: 6,
        tiles: {
          ...walls([2, 2], [2, 3], [3, 0], [4, 5], [5, 1], [5, 4], [6, 0]),
          '4,1': rise,
          '4,2': rise,
          '4,3': rise,
        },
      },
      secrets: [{ x: 3, y: 5 }],
      props: [
        { id: 'cover-1', x: 3, y: 2, cover: 'half', hp: 2 },
        { id: 'cover-2', x: 6, y: 3, cover: 'full', hp: 3 },
      ],
      activeHazards: [
        { id: 'collapse-1', kind: 'collapse', x: 4, y: 3, round: 4 },
        { id: 'fire-2', kind: 'fire', x: 5, y: 2 },
      ],
      civilians: [
        { id: 'witness-1', name: 'Young descendant', x: 7, y: 0 },
        { id: 'witness-2', name: 'Reluctant ancestor', x: 6, y: 5 },
      ],
      victory: { kind: 'rescue', count: 2 },
    },
    'Evacuate the two reluctant family members before the rite. The central hall collapses on round four.',
    'The ancestral pact binds the family. Shield those who want to leave or copy the dissolution clause?',
    "The ancestor's protest supplies a legal way to dissolve the pact.",
  ),
  magicLair(
    'magic-social',
    {
      map: {
        width: 9,
        height: 6,
        tiles: {
          ...walls([2, 0], [2, 4], [3, 1], [4, 0], [4, 5], [5, 3], [6, 5]),
          '3,2': rise,
          '4,2': rise,
          '5,2': rise,
          '6,2': rise,
        },
      },
      secrets: [{ x: 3, y: 5 }],
      props: [
        { id: 'cover-1', x: 3, y: 3, cover: 'half', hp: 2 },
        { id: 'cover-2', x: 6, y: 2, cover: 'full', hp: 3 },
      ],
      activeHazards: [
        { id: 'collapse-1', kind: 'collapse', x: 4, y: 2, round: 5 },
        { id: 'fire-2', kind: 'fire', x: 5, y: 4 },
        { id: 'water-3', kind: 'water', x: 4, y: 3 },
      ],
      victory: {
        kind: 'hold-zone',
        rounds: 2,
        cells: [
          { x: 6, y: 2 },
          { x: 6, y: 3 },
        ],
      },
    },
    'Hold the curtain release for two rounds. The orchestra bridge fails on round five and the stage fire spreads.',
    "The crowd is held by stolen promises. Get the injured out or publish the spirit's release condition?",
    "The discarded ticket reveals the spirit's real name and the way out.",
  ),
]
