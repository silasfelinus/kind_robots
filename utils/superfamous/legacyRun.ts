import type { SignaturePowerId } from '../cometAcademy/specialPowers'
import { sfCityView, sfNewCityGame, type SfCityGame } from './cityGame'
import { sfApplyCityEvent, type SfCityEvent } from './citySave'
import { sfAdvanceRelationships } from './cityRelationships'
import { SF_NPC_DECK } from './deck'
import { SF_CONTENT_EDITION } from './draftContent'
import { sfPrepareVillainIncident } from './draftVillain'

export const SF_LEGACY_NODES = [
  {
    id: 'opening',
    title: 'The First Headline',
    chapter: 1,
    pressure: 0,
    target: 4,
    next: ['spotlight', 'underworld'],
  },
  {
    id: 'spotlight',
    title: 'A City Watching',
    chapter: 2,
    pressure: 1,
    target: 4,
    next: ['last-stand', 'reckoning'],
  },
  {
    id: 'underworld',
    title: 'The Underground Press',
    chapter: 2,
    pressure: 2,
    target: 4,
    next: ['last-stand', 'reckoning'],
  },
  {
    id: 'last-stand',
    title: 'The Last Stand',
    chapter: 3,
    pressure: 2,
    target: 6,
    next: [],
  },
  {
    id: 'reckoning',
    title: 'The Reckoning',
    chapter: 3,
    pressure: 3,
    target: 6,
    next: [],
  },
] as const

export type SfLegacyNodeId = (typeof SF_LEGACY_NODES)[number]['id']
type Node = (typeof SF_LEGACY_NODES)[number]
export type SfLegacyEnding =
  'city-lost' | 'hero-icon' | 'villain-icon' | 'wild-card'
export interface SfLegacyReceipt {
  node: SfLegacyNodeId
  boss: SignaturePowerId
  renown: number
  stopped: boolean
  morality: number
}
export interface SfLegacyRun {
  version: 1
  seed: number
  hero: SignaturePowerId
  node: SfLegacyNodeId
  chapters: SfLegacyReceipt[]
  game: SfCityGame
  ending: SfLegacyEnding | null
}

const nodeFor = (id: SfLegacyNodeId) =>
  SF_LEGACY_NODES.find((node) => node.id === id)!

function chapterGame(
  seed: number,
  hero: SignaturePowerId,
  node: Node,
  prior?: SfLegacyRun,
) {
  const old = prior?.game
  const roles = old ? Object.values(old.match.cast.roles[0]!) : []
  const unavailable = new Set([
    hero,
    ...roles.map((role) => role.npc),
    ...(prior?.chapters.map((chapter) => chapter.boss) ?? []),
    ...(old ? [old.villain.boss] : []),
  ])
  const pool = SF_NPC_DECK.map((npc) => npc.signature).filter(
    (npc) => !unavailable.has(npc),
  )
  const index = SF_LEGACY_NODES.indexOf(node)
  const base = (seed + index * 104729) >>> 0
  const rival = pool[base % pool.length]!
  // Deterministically find a new boss that is neither a returning personal
  // relationship nor a previous antagonist. No global unlocks are consulted.
  for (let offset = 0; offset < 512; offset++) {
    const game = sfNewCityGame(
      (base + offset) >>> 0,
      [hero, rival],
      undefined,
      { finaleTarget: node.target },
      SF_CONTENT_EDITION,
    )
    if (unavailable.has(game.villain.boss)) continue
    game.villain.pressure = node.pressure
    sfPrepareVillainIncident(game.villain, 1, game.match.threats)
    if (old) {
      const previous = old.match.seats[0]!
      const player = game.match.seats[0]!
      player.stats = { ...previous.stats }
      player.form = previous.form
      player.morality = previous.morality
      player.alignment = previous.alignment
      game.match.bidFaces[0] = old.match.bidFaces[0]!
      game.powers[0]!.face = old.powers[0]!.face
      game.match.signatureSlots.active[0] = {
        ...old.match.signatureSlots.active[0],
      }
      game.match.cast.roles[0] = structuredClone(old.match.cast.roles[0]!)
      const held = new Set(roles.map((role) => role.npc))
      game.match.cast.deck = game.match.cast.deck.filter(
        (npc) => !held.has(npc),
      )
      sfAdvanceRelationships(game.match, game.relationships)
    }
    return game
  }
  throw new Error('No eligible Legacy antagonist')
}

export function sfNewLegacyRun(
  seed: number,
  hero: SignaturePowerId,
): SfLegacyRun {
  if (
    !Number.isSafeInteger(seed) ||
    seed < 0 ||
    seed > 2147483647 ||
    !SF_NPC_DECK.some((npc) => npc.signature === hero)
  )
    throw new Error('Invalid Legacy setup')
  return {
    version: 1,
    seed,
    hero,
    node: 'opening',
    chapters: [],
    game: chapterGame(seed, hero, nodeFor('opening')),
    ending: null,
  }
}

function receipt(run: SfLegacyRun): SfLegacyReceipt {
  const player = run.game.match.seats[0]!
  return {
    node: run.node,
    boss: run.game.villain.boss,
    renown: player.renown,
    stopped: run.game.finale!.stopped,
    morality: player.morality,
  }
}

function endingFor(last: SfLegacyReceipt): SfLegacyEnding {
  if (!last.stopped) return 'city-lost'
  if (last.morality > 0) return 'hero-icon'
  if (last.morality < 0) return 'villain-icon'
  return 'wild-card'
}

export function sfLegacyEvent(run: SfLegacyRun, event: SfCityEvent): boolean {
  if (run.ending || run.game.match.phase === 'done') return false
  if (!sfApplyCityEvent(run.game, event)) return false
  if (run.game.finale && nodeFor(run.node).chapter === 3) {
    const last = receipt(run)
    run.chapters.push(last)
    run.ending = endingFor(last)
  }
  return true
}

export function sfLegacyChoose(
  run: SfLegacyRun,
  next: SfLegacyNodeId,
): boolean {
  const options: readonly SfLegacyNodeId[] = nodeFor(run.node).next
  if (
    run.ending ||
    !run.game.finale ||
    run.game.match.phase !== 'done' ||
    !options.includes(next)
  )
    return false
  const game = chapterGame(run.seed, run.hero, nodeFor(next), run)
  run.chapters.push(receipt(run))
  run.node = next
  run.game = game
  return true
}

export function sfLegacyView(run: SfLegacyRun) {
  const node = nodeFor(run.node)
  return {
    hero: run.hero,
    node: run.node,
    chapter: node.chapter,
    title: node.title,
    chapters: run.chapters.map((entry) => ({ ...entry })),
    ending: run.ending,
    choices:
      run.game.finale && !run.ending
        ? node.next.map((id) => {
            const next = nodeFor(id)
            return { id, title: next.title, pressure: next.pressure }
          })
        : [],
    game: sfCityView(run.game, 0),
  }
}
