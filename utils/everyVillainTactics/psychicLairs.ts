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

function psychicLair(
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
          title: 'Whose mind is it?',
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
              text: 'The people here can decide what to share and what to keep.',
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
 * psychic encounters are separate delivery work, not implicit in these maps. */
export const PSYCHIC_LAIR_PRESETS: StageDraft[] = [
  psychicLair(
    'psychic-fire',
    {
      map: {
        width: 9,
        height: 6,
        tiles: {
          ...walls([2, 1], [2, 4], [3, 0], [3, 5], [5, 1], [5, 4], [6, 0]),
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
        { id: 'fire-1', kind: 'fire', x: 4, y: 3 },
        { id: 'fire-2', kind: 'fire', x: 5, y: 3 },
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
    'Hold the nightmare feedback controls for two rounds. Fire spreads through the recorded dream rooms and the elevated passage collapses on round five.',
    'The research subjects warned the clinic about their nightmares. Help them recover or preserve the hidden consent forms?',
    'The signed warnings establish that the clinic ignored its subjects.',
  ),
  psychicLair(
    'psychic-air',
    {
      map: {
        width: 9,
        height: 6,
        tiles: {
          ...walls([2, 0], [2, 3], [2, 5], [4, 0], [4, 4], [5, 1], [6, 5]),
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
        { id: 'collapse-1', kind: 'collapse', x: 4, y: 2, round: 3 },
        { id: 'collapse-2', kind: 'collapse', x: 5, y: 2, round: 6 },
        { id: 'water-3', kind: 'water', x: 4, y: 3 },
      ],
      civilians: [
        { id: 'witness-1', name: 'Maintenance engineer', x: 6, y: 1 },
        { id: 'witness-2', name: 'Trapped tenant', x: 7, y: 5 },
      ],
      victory: { kind: 'rescue', count: 2 },
    },
    'Evacuate both witnesses before the auction closes. Two suspended bridges become impassable on rounds three and six.',
    'The engineer tried to keep emergency gravity running. Get the witnesses out or copy the maintenance ledger?',
    'The ledger identifies the people who protected the emergency gravity system.',
  ),
  psychicLair(
    'psychic-earth',
    {
      map: {
        width: 9,
        height: 6,
        tiles: {
          ...walls([2, 0], [2, 5], [3, 2], [3, 3], [5, 0], [5, 5], [6, 4]),
          '3,1': rise,
          '4,1': rise,
          '4,4': rise,
          '5,2': rise,
          '6,2': rise,
        },
      },
      secrets: [{ x: 3, y: 4 }],
      props: [
        { id: 'cover-1', x: 2, y: 2, cover: 'full', hp: 3 },
        { id: 'cover-2', x: 6, y: 3, cover: 'half', hp: 2 },
      ],
      activeHazards: [
        { id: 'collapse-1', kind: 'collapse', x: 4, y: 1, round: 3 },
        { id: 'collapse-2', kind: 'collapse', x: 4, y: 4, round: 6 },
        { id: 'water-3', kind: 'water', x: 5, y: 3 },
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
    "Hold the stone testimony platform for three rounds. The crypt's upper and lower witness slabs give way on rounds three and six.",
    'The testimony implicates the investigator as well as the city founders. Protect the witnesses or preserve the complete confession?',
    "The oldest confession establishes Groundtruth's own involvement.",
  ),
  psychicLair(
    'psychic-water',
    {
      map: {
        width: 9,
        height: 6,
        tiles: {
          ...walls([2, 0], [2, 5], [3, 1], [4, 0], [4, 5], [5, 2], [6, 5]),
          '3,2': rise,
          '4,2': rise,
          '5,3': rise,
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
        { id: 'water-2', kind: 'water', x: 5, y: 3 },
        { id: 'water-3', kind: 'water', x: 6, y: 2 },
        { id: 'collapse-4', kind: 'collapse', x: 4, y: 2, round: 5 },
      ],
      civilians: [
        { id: 'witness-1', name: 'Concert mourner', x: 6, y: 1 },
        { id: 'witness-2', name: 'Letter archivist', x: 7, y: 5 },
      ],
      victory: { kind: 'rescue', count: 2 },
    },
    'Evacuate the two mourners. Water becomes dangerous on even rounds and the raised letter bridge collapses on round five.',
    'The hall contains a private appeal for help. Protect the mourners or preserve the sealed message without publishing its contents?',
    'The sealed appeal establishes that help was offered before the storm.',
  ),
  psychicLair(
    'psychic-discipline',
    {
      map: {
        width: 9,
        height: 6,
        tiles: {
          ...walls(
            [2, 1],
            [2, 5],
            [3, 0],
            [4, 2],
            [4, 3],
            [5, 0],
            [5, 5],
            [6, 4],
          ),
          '3,1': rise,
          '4,1': rise,
          '5,1': rise,
          '3,4': rise,
          '4,4': rise,
          '5,4': rise,
        },
      },
      secrets: [{ x: 2, y: 0 }],
      props: [
        { id: 'cover-1', x: 2, y: 3, cover: 'full', hp: 3 },
        { id: 'cover-2', x: 6, y: 3, cover: 'half', hp: 2 },
      ],
      activeHazards: [
        { id: 'collapse-1', kind: 'collapse', x: 4, y: 1, round: 3 },
        { id: 'collapse-2', kind: 'collapse', x: 4, y: 4, round: 6 },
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
    'Hold the stolen-records archive for two rounds. Shelf bridges disappear on rounds three and six; retain an alternate route.',
    'The stolen ledger also records people the Librarian saved. Protect the archive staff or preserve the entire unedited record?',
    'The ledger distinguishes the rescues from the thefts.',
  ),
  psychicLair(
    'psychic-genius',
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
    'Survive seven rounds until the exchange loses its prediction feed. Three thought-projector platforms collapse on rounds three, five and seven.',
    'A forgotten thought fragment records the moment the mind reader honored a refusal. Protect the traders or preserve that fragment?',
    'The fragment proves Mindsight can choose not to read someone.',
  ),
  psychicLair(
    'psychic-birthright',
    {
      map: {
        width: 9,
        height: 6,
        tiles: {
          ...walls([2, 0], [2, 4], [3, 1], [4, 0], [4, 5], [5, 3], [6, 5]),
          '3,2': rise,
          '4,2': rise,
          '5,2': rise,
          '6,3': rise,
        },
      },
      secrets: [{ x: 3, y: 5 }],
      props: [
        { id: 'cover-1', x: 3, y: 3, cover: 'full', hp: 3 },
        { id: 'cover-2', x: 6, y: 2, cover: 'half', hp: 2 },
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
          { x: 6, y: 2 },
          { x: 6, y: 3 },
        ],
      },
    },
    'Hold the prophecy auction controls for two rounds. Forecast windows collapse their bridges on rounds four and seven.',
    "A telescope predicts the auctioneer's own downfall. Aid the observers or preserve the prediction as evidence?",
    'The smallest telescope shows the consequence of continuing to sell fear.',
  ),
  psychicLair(
    'psychic-social',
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
        { id: 'cover-1', x: 3, y: 3, cover: 'half', hp: 2 },
        { id: 'cover-2', x: 6, y: 3, cover: 'full', hp: 3 },
      ],
      activeHazards: [
        { id: 'collapse-1', kind: 'collapse', x: 4, y: 2, round: 4 },
        { id: 'water-2', kind: 'water', x: 5, y: 3 },
        { id: 'fire-3', kind: 'fire', x: 4, y: 3 },
      ],
      civilians: [
        { id: 'witness-1', name: 'Original testimony witness', x: 6, y: 1 },
        { id: 'witness-2', name: 'Newsroom archivist', x: 7, y: 5 },
      ],
      victory: { kind: 'rescue', count: 2 },
    },
    'Evacuate both witnesses with their original testimony. A recording corridor collapses on round four and overheated ducts spread fire.',
    'The private transcript proves a confession was once protected. Escort the witnesses or preserve the record with their consent?',
    'The original transcript records the moment Juniper refused to weaponize a confidence.',
  ),
]
