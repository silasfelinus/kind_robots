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

function mutantLair(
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
          title: 'Who gets to belong?',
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
                  label: 'Preserve the evidence',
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
              text: 'The people here can leave without accepting the villain’s terms.',
              next: null,
            },
          ],
        },
        {
          id: id + '-defeat',
          title: 'The operation holds',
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
 * mutant encounters are separate delivery work, not implicit in these maps. */
export const MUTANT_LAIR_PRESETS: StageDraft[] = [
  mutantLair(
    'mutant-fire',
    {
      map: {
        width: 9,
        height: 6,
        tiles: {
          ...walls([2, 0], [2, 5], [3, 1], [3, 3], [4, 5], [5, 0], [6, 4]),
          '3,2': rise,
          '4,2': rise,
          '5,2': rise,
          '6,2': rise,
        },
      },
      secrets: [{ x: 3, y: 5 }],
      props: [
        { id: 'cover-1', x: 2, y: 3, cover: 'full', hp: 3 },
        { id: 'cover-2', x: 6, y: 3, cover: 'half', hp: 2 },
      ],
      activeHazards: [
        { id: 'fire-1', kind: 'fire', x: 4, y: 3 },
        { id: 'fire-2', kind: 'fire', x: 5, y: 4 },
        { id: 'collapse-3', kind: 'collapse', x: 4, y: 2, round: 5 },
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
    'Secure the memory index terminal for two rounds. Burning shelves spread fire below the raised archive aisle, which collapses on round five.',
    'The archivists want to protect names, but families need the missing index. Help the witnesses leave or copy the reunion list?',
    'The reunion list survives without exposing the entire confidential registry.',
  ),
  mutantLair(
    'mutant-air',
    {
      map: {
        width: 9,
        height: 6,
        tiles: {
          ...walls([2, 0], [2, 2], [2, 5], [4, 1], [4, 4], [5, 0], [6, 5]),
          '3,1': rise,
          '3,2': rise,
          '4,2': rise,
          '5,2': rise,
          '6,1': rise,
        },
      },
      secrets: [{ x: 3, y: 5 }],
      props: [
        { id: 'cover-1', x: 3, y: 3, cover: 'half', hp: 2 },
        { id: 'cover-2', x: 6, y: 2, cover: 'full', hp: 3 },
      ],
      activeHazards: [
        { id: 'collapse-1', kind: 'collapse', x: 4, y: 2, round: 4 },
        { id: 'collapse-2', kind: 'collapse', x: 5, y: 2, round: 7 },
        { id: 'water-3', kind: 'water', x: 4, y: 3 },
      ],
      victory: {
        kind: 'hold-zone',
        rounds: 2,
        cells: [
          { x: 6, y: 1 },
          { x: 6, y: 2 },
        ],
      },
    },
    'Capture the high-perch relay for two rounds. The bird bridges fail on rounds four and seven; retain access through the lower stairs.',
    'The witness has a blackmail letter and a young courier to protect. Secure the courier or copy the letter?',
    'The unsigned letter establishes which witnesses Kestrel secretly protected.',
  ),
  mutantLair(
    'mutant-earth',
    {
      map: {
        width: 9,
        height: 6,
        tiles: {
          ...walls([2, 1], [2, 4], [3, 0], [3, 5], [5, 1], [5, 4], [6, 0]),
          '3,2': rise,
          '4,2': rise,
          '4,3': rise,
          '5,3': rise,
          '6,3': rise,
        },
      },
      secrets: [{ x: 2, y: 5 }],
      props: [
        { id: 'cover-1', x: 3, y: 3, cover: 'full', hp: 3 },
        { id: 'cover-2', x: 6, y: 2, cover: 'half', hp: 2 },
      ],
      activeHazards: [
        { id: 'collapse-1', kind: 'collapse', x: 4, y: 2, round: 3 },
        { id: 'collapse-2', kind: 'collapse', x: 4, y: 3, round: 6 },
        { id: 'water-3', kind: 'water', x: 5, y: 2 },
      ],
      civilians: [
        { id: 'witness-1', name: 'Tenant organizer', x: 6, y: 1 },
        { id: 'witness-2', name: 'Building superintendent', x: 7, y: 5 },
      ],
      victory: { kind: 'rescue', count: 2 },
    },
    'Evacuate both tenants before the foundation gives way. Seismic cracks become impassable on rounds three and six.',
    "The parcel map separates tenants from the landlord's scheme. Stabilize the trapped people or copy the original deeds?",
    'The parcel record proves the tenants were not complicit in the eviction.',
  ),
  mutantLair(
    'mutant-water',
    {
      map: {
        width: 9,
        height: 6,
        tiles: {
          ...walls([2, 0], [2, 5], [3, 1], [4, 0], [4, 5], [5, 3], [6, 5]),
          '3,2': rise,
          '4,2': rise,
          '5,2': rise,
          '6,2': rise,
        },
      },
      secrets: [{ x: 3, y: 5 }],
      props: [
        { id: 'cover-1', x: 3, y: 3, cover: 'half', hp: 2 },
        { id: 'cover-2', x: 6, y: 3, cover: 'full', hp: 3 },
      ],
      activeHazards: [
        { id: 'water-1', kind: 'water', x: 4, y: 3 },
        { id: 'water-2', kind: 'water', x: 5, y: 2 },
        { id: 'water-3', kind: 'water', x: 6, y: 2 },
        { id: 'collapse-4', kind: 'collapse', x: 4, y: 2, round: 5 },
      ],
      civilians: [
        { id: 'witness-1', name: 'Impounded ship captain', x: 6, y: 1 },
        { id: 'witness-2', name: 'Harbor dispatcher', x: 7, y: 5 },
      ],
      victory: { kind: 'rescue', count: 2 },
    },
    'Evacuate the captain and dispatcher. Flood channels conduct on even rounds and the container bridge drops on round five.',
    'The ships can be released without the ransom ledger, but the berth exclusions may be lost. Assist the crew or copy the log?',
    "The dockmaster's log reveals the neighborhood that was never offered a berth.",
  ),
  mutantLair(
    'mutant-discipline',
    {
      map: {
        width: 9,
        height: 6,
        tiles: {
          ...walls(
            [2, 0],
            [2, 5],
            [3, 2],
            [3, 3],
            [5, 2],
            [5, 3],
            [6, 0],
            [6, 5],
          ),
          '3,1': rise,
          '4,1': rise,
          '5,1': rise,
          '3,4': rise,
          '4,4': rise,
          '5,4': rise,
        },
      },
      secrets: [{ x: 3, y: 5 }],
      props: [
        { id: 'cover-1', x: 2, y: 3, cover: 'half', hp: 2 },
        { id: 'cover-2', x: 6, y: 3, cover: 'full', hp: 3 },
      ],
      activeHazards: [
        { id: 'collapse-1', kind: 'collapse', x: 4, y: 1, round: 3 },
        { id: 'collapse-2', kind: 'collapse', x: 4, y: 4, round: 6 },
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
    'Hold the shipment controls for three rounds. The paired sparring platforms collapse on rounds three and six, leaving the middle crossing.',
    'The dancers have been pressed into weapons training. Protect them or preserve the names of trainees who refused?',
    'The practice ledger records the trainees who never agreed to become soldiers.',
  ),
  mutantLair(
    'mutant-genius',
    {
      map: {
        width: 9,
        height: 6,
        tiles: {
          ...walls([2, 0], [2, 2], [3, 5], [4, 1], [4, 4], [5, 0], [6, 4]),
          '3,1': rise,
          '4,2': rise,
          '5,2': rise,
          '6,2': rise,
        },
      },
      secrets: [{ x: 3, y: 0 }],
      props: [
        { id: 'cover-1', x: 3, y: 3, cover: 'half', hp: 2 },
        { id: 'cover-2', x: 6, y: 3, cover: 'full', hp: 3 },
      ],
      activeHazards: [
        { id: 'collapse-1', kind: 'collapse', x: 4, y: 2, round: 3 },
        { id: 'collapse-2', kind: 'collapse', x: 5, y: 2, round: 5 },
        { id: 'collapse-3', kind: 'collapse', x: 5, y: 4, round: 7 },
        { id: 'fire-4', kind: 'fire', x: 4, y: 3 },
      ],
      victory: { kind: 'survive', rounds: 7 },
    },
    'Survive seven rounds while the disaster simulator runs its cascade. Three linked floors collapse on rounds three, five and seven.',
    'One prediction keeps ending with a betrayal. Help its intended victims or preserve the contradictory prediction?',
    'The contradiction breaks the claim that every betrayal is inevitable.',
  ),
  mutantLair(
    'mutant-birthright',
    {
      map: {
        width: 9,
        height: 6,
        tiles: {
          ...walls([2, 1], [2, 5], [3, 0], [4, 1], [4, 4], [5, 5], [6, 0]),
          '3,2': rise,
          '4,2': rise,
          '5,2': rise,
          '6,2': rise,
        },
      },
      secrets: [{ x: 2, y: 0 }],
      props: [
        { id: 'cover-1', x: 3, y: 3, cover: 'full', hp: 3 },
        { id: 'cover-2', x: 6, y: 3, cover: 'half', hp: 2 },
      ],
      activeHazards: [
        { id: 'collapse-1', kind: 'collapse', x: 4, y: 2, round: 4 },
        { id: 'water-2', kind: 'water', x: 5, y: 3 },
      ],
      civilians: [
        { id: 'witness-1', name: 'Shelter resident', x: 6, y: 1 },
        { id: 'witness-2', name: 'Dormitory trustee', x: 7, y: 5 },
      ],
      victory: { kind: 'rescue', count: 2 },
    },
    'Evacuate both residents before the loyalty audit. The central shelter door collapses on round four.',
    'The residents are being told the shelter belongs to its patron. Escort them out or recover their trustee bylaws?',
    'The bylaws establish the residents as joint trustees, not tenants.',
  ),
  mutantLair(
    'mutant-social',
    {
      map: {
        width: 9,
        height: 6,
        tiles: {
          ...walls([2, 0], [2, 4], [3, 1], [4, 0], [4, 5], [5, 2], [6, 5]),
          '3,2': rise,
          '4,2': rise,
          '5,3': rise,
          '6,3': rise,
        },
      },
      secrets: [{ x: 3, y: 5 }],
      props: [
        { id: 'cover-1', x: 3, y: 3, cover: 'half', hp: 2 },
        { id: 'cover-2', x: 6, y: 2, cover: 'full', hp: 3 },
      ],
      activeHazards: [
        { id: 'collapse-1', kind: 'collapse', x: 4, y: 2, round: 4 },
        { id: 'water-2', kind: 'water', x: 5, y: 3 },
        { id: 'fire-3', kind: 'fire', x: 4, y: 3 },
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
    'Hold the trust transmitter for two rounds. The reception corridor fails on round four and its overheated cables spread fire.',
    'Visitors are being recorded as willing friends. Protect those trying to leave or preserve the refusals on the sign-in sheet?',
    'The sign-in sheet shows the people who explicitly refused manufactured friendship.',
  ),
]
