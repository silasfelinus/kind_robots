import type { StageDraft } from './studio'
import { lairStage, rise, walls } from './lairStage'

const techLair = lairStage({
  decisionTitle: 'Terms of the system',
  exposeLabel: 'Expose the operation',
  safetyLine: 'The people here are no longer trapped by the system.',
  defeatTitle: 'The system holds',
})

/** Actual editor/playable stage layouts; original lair art and specialized
 * technology encounters are separate delivery work, not implicit in these maps. */
export const TECH_LAIR_PRESETS: StageDraft[] = [
  techLair(
    'tech-fire',
    {
      map: {
        width: 9,
        height: 6,
        tiles: {
          ...walls([3, 0], [3, 1], [3, 5], [5, 0], [5, 4], [6, 5]),
          '3,2': rise,
          '4,2': rise,
          '5,2': rise,
          '6,2': rise,
        },
      },
      secrets: [{ x: 2, y: 0 }],
      props: [
        { id: 'cover-1', x: 2, y: 3, cover: 'half', hp: 2 },
        { id: 'cover-2', x: 6, y: 2, cover: 'full', hp: 3 },
      ],
      activeHazards: [
        { id: 'fire-1', kind: 'fire', x: 4, y: 3 },
        { id: 'fire-2', kind: 'fire', x: 5, y: 3 },
        { id: 'collapse-3', kind: 'collapse', x: 3, y: 2, round: 5 },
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
    'Hold the exosuit press controls for two rounds. Molten channels spread across the lower aisle, and the upper catwalk fails on round five.',
    'The workers are being fitted with compulsory armor. Help them pull free or copy the original inspection tag?',
    'The inspection tag names the landlord who ordered unsafe fire doors.',
  ),
  techLair(
    'tech-air',
    {
      map: {
        width: 9,
        height: 6,
        tiles: {
          ...walls([2, 0], [2, 5], [4, 1], [4, 4], [6, 0], [6, 5]),
          '3,1': rise,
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
        { id: 'water-1', kind: 'water', x: 4, y: 3 },
        { id: 'collapse-2', kind: 'collapse', x: 5, y: 2, round: 4 },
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
    'Hold the radar uplink for two rounds to return control of the fleet. The central launch platform drops on round four.',
    "Medical drones are trapped in the flight queue. Release them or preserve the controller's command history?",
    'The flight log proves the emergency drones were deliberately exempted.',
  ),
  techLair(
    'tech-earth',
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
      secrets: [{ x: 3, y: 5 }],
      props: [
        { id: 'cover-1', x: 3, y: 3, cover: 'full', hp: 3 },
        { id: 'cover-2', x: 6, y: 2, cover: 'half', hp: 2 },
      ],
      activeHazards: [
        { id: 'collapse-1', kind: 'collapse', x: 4, y: 2, round: 3 },
        { id: 'collapse-2', kind: 'collapse', x: 5, y: 3, round: 6 },
      ],
      civilians: [
        { id: 'witness-1', name: 'Displaced tenant', x: 6, y: 1 },
        { id: 'witness-2', name: 'Lift operator', x: 7, y: 5 },
      ],
      victory: { kind: 'rescue', count: 2 },
    },
    'Evacuate both witnesses before the foundation pour. The two crane walkways collapse on rounds three and six.',
    'The builders have been locked into the tower. Clear the lift or copy the original housing plans?',
    'The original affordable housing plans contradict every fraudulent permit.',
  ),
  techLair(
    'tech-water',
    {
      map: {
        width: 9,
        height: 6,
        tiles: {
          ...walls(
            [2, 0],
            [2, 5],
            [3, 2],
            [4, 0],
            [4, 5],
            [5, 1],
            [6, 0],
            [6, 5],
          ),
          '3,3': rise,
          '4,3': rise,
          '5,3': rise,
          '6,2': rise,
        },
      },
      secrets: [{ x: 3, y: 5 }],
      props: [
        { id: 'cover-1', x: 3, y: 1, cover: 'half', hp: 2 },
        { id: 'cover-2', x: 6, y: 3, cover: 'full', hp: 3 },
      ],
      activeHazards: [
        { id: 'water-1', kind: 'water', x: 4, y: 2 },
        { id: 'water-2', kind: 'water', x: 5, y: 2 },
        { id: 'water-3', kind: 'water', x: 5, y: 4 },
        { id: 'collapse-4', kind: 'collapse', x: 4, y: 3, round: 5 },
      ],
      civilians: [
        { id: 'witness-1', name: 'Subway patient', x: 6, y: 1 },
        { id: 'witness-2', name: 'Dock medic', x: 7, y: 5 },
      ],
      victory: { kind: 'rescue', count: 2 },
    },
    'Evacuate the patient and medic. Sluice channels conduct on even rounds, and the emergency bridge fails on round five.',
    'The rescue lock is charging for oxygen. Send supplies to the patients or preserve the deleted hospital budget?',
    'The original budget shows precisely who cut the rescue service.',
  ),
  techLair(
    'tech-discipline',
    {
      map: {
        width: 9,
        height: 6,
        tiles: {
          ...walls([3, 0], [3, 5], [4, 2], [4, 3], [5, 0], [5, 5], [6, 1]),
          '3,1': rise,
          '4,1': rise,
          '5,1': rise,
          '3,4': rise,
          '4,4': rise,
          '5,4': rise,
        },
      },
      secrets: [{ x: 2, y: 5 }],
      props: [
        { id: 'cover-1', x: 2, y: 2, cover: 'full', hp: 3 },
        { id: 'cover-2', x: 6, y: 3, cover: 'half', hp: 2 },
      ],
      activeHazards: [
        { id: 'collapse-1', kind: 'collapse', x: 4, y: 1, round: 3 },
        { id: 'collapse-2', kind: 'collapse', x: 4, y: 4, round: 6 },
      ],
      victory: { kind: 'survive', rounds: 6 },
    },
    'Keep the squad alive through six muster rounds. The marching platforms collapse in sequence; use the surviving lane.',
    'The recruits signed up for medical care, not compulsory upgrades. Stabilize them or broadcast their discharge papers?',
    'The discharge papers establish the promise of treatment without obedience.',
  ),
  techLair(
    'tech-genius',
    {
      map: {
        width: 9,
        height: 6,
        tiles: {
          ...walls([2, 0], [2, 2], [2, 5], [4, 1], [4, 4], [6, 0], [6, 5]),
          '3,1': rise,
          '4,2': rise,
          '5,3': rise,
          '6,2': rise,
        },
      },
      secrets: [{ x: 3, y: 5 }],
      props: [
        { id: 'cover-1', x: 3, y: 3, cover: 'half', hp: 2 },
        { id: 'cover-2', x: 6, y: 2, cover: 'full', hp: 3 },
      ],
      activeHazards: [
        { id: 'fire-1', kind: 'fire', x: 5, y: 2 },
        { id: 'collapse-2', kind: 'collapse', x: 4, y: 2, round: 4 },
        { id: 'water-3', kind: 'water', x: 5, y: 4 },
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
    'Hold the recipe server controls for two rounds. The oven aisle spreads fire and the maintenance hatch seals on round four.',
    "The factory's delivery robots are trapped in a bad recipe. Help their operators or recover the original emergency override?",
    "Grandmother's real recipe contains the override Firewall removed.",
  ),
  techLair(
    'tech-birthright',
    {
      map: {
        width: 9,
        height: 6,
        tiles: {
          ...walls([2, 0], [2, 5], [3, 1], [3, 4], [5, 0], [5, 5], [6, 4]),
          '4,2': rise,
          '4,3': rise,
          '5,2': rise,
          '6,2': rise,
        },
      },
      secrets: [{ x: 3, y: 5 }],
      props: [
        { id: 'cover-1', x: 3, y: 2, cover: 'full', hp: 3 },
        { id: 'cover-2', x: 6, y: 3, cover: 'full', hp: 3 },
      ],
      activeHazards: [
        { id: 'collapse-1', kind: 'collapse', x: 4, y: 3, round: 4 },
        { id: 'water-2', kind: 'water', x: 5, y: 3 },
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
    'Hold the contract archive for three rounds. The armored shutter drops on round four, leaving the elevated northern aisle.',
    'The sales team wants to cancel both deliveries. Protect them or seize the original protective-design signature?',
    "The signature proves Sterling stole the company's first protective design.",
  ),
  techLair(
    'tech-social',
    {
      map: {
        width: 9,
        height: 6,
        tiles: {
          ...walls([2, 1], [2, 5], [3, 0], [4, 4], [5, 1], [5, 5], [6, 0]),
          '3,2': rise,
          '4,2': rise,
          '5,2': rise,
          '6,3': rise,
        },
      },
      secrets: [{ x: 2, y: 0 }],
      props: [
        { id: 'cover-1', x: 3, y: 3, cover: 'half', hp: 2 },
        { id: 'cover-2', x: 6, y: 2, cover: 'full', hp: 3 },
      ],
      activeHazards: [
        { id: 'collapse-1', kind: 'collapse', x: 4, y: 2, round: 3 },
        { id: 'collapse-2', kind: 'collapse', x: 5, y: 3, round: 6 },
        { id: 'fire-3', kind: 'fire', x: 4, y: 3 },
      ],
      civilians: [
        { id: 'witness-1', name: 'Original footage editor', x: 6, y: 1 },
        { id: 'witness-2', name: 'Eyewitness', x: 7, y: 5 },
      ],
      victory: { kind: 'rescue', count: 2 },
    },
    'Evacuate the editor and eyewitness before the broadcast. The projector walls collapse on rounds three and six.',
    'The studio has counterfeit footage ready to air. Get the witnesses out or preserve the unedited reels?',
    'The original reels show the supposed monsters saving ordinary people.',
  ),
]
