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

function alienLair(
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
          title: 'The terms of sanctuary',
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
              text: 'The people here have a choice about their future.',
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
 * alien encounters are separate delivery work, not implicit in these maps. */
export const ALIEN_LAIR_PRESETS: StageDraft[] = [
  alienLair(
    'alien-fire',
    {
      map: {
        width: 9,
        height: 6,
        tiles: {
          ...walls([2, 0], [2, 5], [3, 1], [3, 4], [5, 0], [5, 5], [6, 4]),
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
    'Secure the solar-sail targeting console for two rounds. Fire spreads along the lower hull; the raised sail bridge collapses on round five.',
    'The passenger manifest can prove the exiles were invited here, but the foundry crew is trapped. Help the crew or preserve the manifest?',
    'The manifest identifies the officials who promised the exiles sanctuary.',
  ),
  alienLair(
    'alien-air',
    {
      map: {
        width: 9,
        height: 6,
        tiles: {
          ...walls([2, 1], [2, 4], [3, 0], [4, 0], [4, 5], [5, 2], [6, 5]),
          '3,2': rise,
          '4,2': rise,
          '5,3': rise,
          '6,3': rise,
        },
      },
      secrets: [{ x: 2, y: 5 }],
      props: [
        { id: 'cover-1', x: 3, y: 3, cover: 'half', hp: 2 },
        { id: 'cover-2', x: 6, y: 2, cover: 'full', hp: 3 },
      ],
      activeHazards: [
        { id: 'collapse-1', kind: 'collapse', x: 4, y: 2, round: 4 },
        { id: 'collapse-2', kind: 'collapse', x: 5, y: 3, round: 7 },
        { id: 'water-3', kind: 'water', x: 4, y: 3 },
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
    'Hold the treaty dais for three rounds. Diplomatic platforms become impassable on rounds four and seven.',
    "The embassy's translators are under pressure to sign. Protect them or copy the missing treaty translation?",
    "The recovered translation establishes the city's right to refuse representation.",
  ),
  alienLair(
    'alien-earth',
    {
      map: {
        width: 9,
        height: 6,
        tiles: {
          ...walls([2, 0], [2, 5], [3, 2], [3, 3], [5, 0], [5, 4], [6, 0]),
          '3,1': rise,
          '4,1': rise,
          '4,4': rise,
          '5,2': rise,
          '6,3': rise,
        },
      },
      secrets: [{ x: 3, y: 5 }],
      props: [
        { id: 'cover-1', x: 3, y: 4, cover: 'full', hp: 3 },
        { id: 'cover-2', x: 6, y: 2, cover: 'half', hp: 2 },
      ],
      activeHazards: [
        { id: 'collapse-1', kind: 'collapse', x: 4, y: 1, round: 3 },
        { id: 'collapse-2', kind: 'collapse', x: 5, y: 2, round: 6 },
      ],
      civilians: [
        { id: 'witness-1', name: 'Captive exhibit conservator', x: 6, y: 1 },
        { id: 'witness-2', name: 'Alien prisoner', x: 7, y: 5 },
      ],
      victory: { kind: 'rescue', count: 2 },
    },
    'Evacuate both captives without breaking the exhibits. Two crystal walkways collapse on rounds three and six.',
    'The captives can leave now, but their original shipping record may disappear. Escort them or preserve the record?',
    'The shipping manifest names the colonizer who classified a person as an artifact.',
  ),
  alienLair(
    'alien-water',
    {
      map: {
        width: 9,
        height: 6,
        tiles: {
          ...walls([2, 0], [2, 5], [3, 1], [4, 0], [4, 5], [5, 4], [6, 5]),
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
        { id: 'water-2', kind: 'water', x: 5, y: 3 },
        { id: 'water-3', kind: 'water', x: 6, y: 2 },
        { id: 'collapse-4', kind: 'collapse', x: 4, y: 2, round: 5 },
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
    'Hold the navigation chorus controls for two rounds. Reef currents are hazardous on even rounds and the shell bridge fails on round five.',
    'The sea people are sheltering inside the reef. Help them reach safety or record the ancient shipping verse?',
    'The verse remembers captains who aided the sea people during earlier disasters.',
  ),
  alienLair(
    'alien-discipline',
    {
      map: {
        width: 9,
        height: 6,
        tiles: {
          ...walls(
            [2, 0],
            [2, 5],
            [3, 0],
            [3, 5],
            [4, 2],
            [4, 3],
            [5, 0],
            [5, 5],
          ),
          '3,1': rise,
          '4,1': rise,
          '5,1': rise,
          '3,4': rise,
          '4,4': rise,
          '5,4': rise,
        },
      },
      secrets: [{ x: 2, y: 4 }],
      props: [
        { id: 'cover-1', x: 2, y: 2, cover: 'full', hp: 3 },
        { id: 'cover-2', x: 6, y: 3, cover: 'half', hp: 2 },
      ],
      activeHazards: [
        { id: 'collapse-1', kind: 'collapse', x: 4, y: 1, round: 3 },
        { id: 'collapse-2', kind: 'collapse', x: 4, y: 4, round: 6 },
      ],
      civilians: [
        { id: 'witness-1', name: 'Reluctant conscript', x: 6, y: 1 },
        { id: 'witness-2', name: 'Former drill instructor', x: 7, y: 5 },
      ],
      victory: { kind: 'rescue', count: 2 },
    },
    'Evacuate the conscript and instructor before the flagship drill ends. Two marching platforms collapse on rounds three and six.',
    'The conscripts are bound by a falsified oath. Get them away from the drill or record the forgotten service clause?',
    "The original oath affirms a soldier's right to refuse an unlawful command.",
  ),
  alienLair(
    'alien-genius',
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
    'Survive seven rounds until the local grid can isolate the management core. Three experimental platforms collapse on rounds three, five and seven.',
    "The machine's original consent protocol is being overwritten. Protect the technicians or copy the design notebook?",
    'The notebook records Uplift asking permission before each experiment.',
  ),
  alienLair(
    'alien-birthright',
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
      victory: {
        kind: 'hold-zone',
        rounds: 2,
        cells: [
          { x: 6, y: 2 },
          { x: 6, y: 3 },
        ],
      },
    },
    'Hold the sovereignty archive for two rounds. The mirrored crown walkway fails on round four.',
    'The palace custodians fear punishment for revealing the succession record. Protect them or copy the portrait inscription?',
    'The ancestral portrait records a ruler who surrendered the throne voluntarily.',
  ),
  alienLair(
    'alien-social',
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
      civilians: [
        { id: 'witness-1', name: 'Departing hive resident', x: 6, y: 1 },
        { id: 'witness-2', name: 'Metro refuge caretaker', x: 7, y: 5 },
      ],
      victory: { kind: 'rescue', count: 2 },
    },
    'Evacuate both residents who wish to leave. The common corridor collapses on round four and an overheated relay spreads fire.',
    'The hive insists nobody wants to leave. Escort the residents or preserve the embroidered names?',
    "The embroidered names prove the hive never erased its residents' individual identities.",
  ),
]
