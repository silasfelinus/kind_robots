import { promArt } from '../cometAcademy/artManifest'
import type { SignaturePowerId } from '../cometAcademy/specialPowers'
import { sfCityView, sfNewCityGame, type SfCityGame } from './cityGame'
import { sfApplyCityEvent, type SfCityEvent } from './citySave'
import { sfAdvanceRelationships } from './cityRelationships'
import { SF_NPC_DECK, sfNpc } from './deck'
import { sfPrepareVillainIncident } from './draftVillain'
import { sfExecutableSignatures } from './signatureDiscovery'
import { sfPowerLine, type SfPowerLevel } from './powers'
import {
  SF_DRAFT_ROLES,
  sfDraftInvestmentError,
  sfDraftRoleLabel,
  sfDraftRomanticPair,
} from './draftCast'
import {
  sfClaimLegacyTeamReward,
  sfLegacyTeamText,
  type SfLegacyTeamMember,
  type SfLegacyTeamUsage,
} from './legacyTeam'

export const SF_LEGACY_NODES = [
  {
    id: 'opening',
    title: 'The First Headline',
    teaser: 'Make a name before the city makes one for you.',
    chapter: 1,
    pressure: 0,
    target: 4,
    next: ['spotlight', 'underworld'],
  },
  {
    id: 'spotlight',
    title: 'A City Watching',
    teaser: 'Fight for the spotlight while a new antagonist takes aim.',
    chapter: 2,
    pressure: 1,
    target: 4,
    next: ['last-stand', 'reckoning'],
  },
  {
    id: 'underworld',
    title: 'The Underground Press',
    teaser: 'Trade the red carpet for backroom deals and greater Doom.',
    chapter: 2,
    pressure: 2,
    target: 4,
    next: ['last-stand', 'reckoning'],
  },
  {
    id: 'last-stand',
    title: 'The Last Stand',
    teaser: 'Put your reputation on the line in a citywide showdown.',
    chapter: 3,
    pressure: 2,
    target: 6,
    next: [],
  },
  {
    id: 'reckoning',
    title: 'The Reckoning',
    teaser: 'Face the most dangerous antagonist of your career.',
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
export const SF_LEGACY_ENDING_ART: Record<SfLegacyEnding, string | null> = {
  'city-lost': promArt('endings/the-broken-grid'),
  'hero-icon': promArt('endings/the-rescue-that-counted'),
  'villain-icon': promArt('endings/the-price-of-a-single-switch'),
  'wild-card': promArt('endings/an-unexpected-reboot'),
}

export const SF_LEGACY_ENDING_TEXT: Record<SfLegacyEnding, string> = {
  'city-lost': 'The villain owns the city. Your headline is a warning.',
  'hero-icon': 'The city remembers the lives you saved, not just your name.',
  'villain-icon': 'The city survived. Now every camera answers to you.',
  'wild-card': 'Neither halo nor horns fit. The city will remember you anyway.',
}

export interface SfLegacyReceipt {
  node: SfLegacyNodeId
  boss: SignaturePowerId
  renown: number
  stopped: boolean
  morality: number
  headline: string
  relationships: string[]
  castIds: SignaturePowerId[]
}
export interface SfLegacyRun {
  version: 1
  seed: number
  hero: SignaturePowerId
  node: SfLegacyNodeId
  chapters: SfLegacyReceipt[]
  game: SfCityGame
  ending: SfLegacyEnding | null
  discoveryNode?: SfLegacyNodeId
  team?: SfLegacyTeamMember
  teamUsed?: SfLegacyTeamUsage
  teamReceipt?: {
    round: number
    resource: 'armor' | 'credits' | 'renown'
    amount: number
  }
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
    ...(prior?.team ? [prior.team.npc] : []),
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
      8, // Legacy v1 must replay against its original content edition.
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
      if (prior?.team) reserveTeam(game, prior.team.npc)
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

export function sfLegacyPowerCandidates(run: SfLegacyRun) {
  const { match } = run.game
  if (
    run.ending ||
    match.phase !== 'done' ||
    !nodeFor(run.node).next.length ||
    run.discoveryNode === run.node
  )
    return []
  const player = match.seats[0]!
  const tier = ([3, 2] as const).find(
    (level) => level <= player.form && !match.signatureSlots.active[0]?.[level],
  )
  if (!tier) return []
  const executable = sfExecutableSignatures()
  return match.cast.deck
    .filter(
      (identity) =>
        executable.some(
          (entry) => entry.identity === identity && entry.tier === tier,
        ) && !match.signatureSlots.active.some((row) => row[tier] === identity),
    )
    .slice(0, 3)
    .map((identity) => {
      const power = sfPowerLine(identity)[tier - 1]!
      return {
        identity,
        tier,
        title: power.name,
        text: power[match.bidFaces[0] ?? 'hero'],
      }
    })
}

export function sfLegacyDiscoverPower(
  run: SfLegacyRun,
  identity: SignaturePowerId,
  tier: SfPowerLevel,
): boolean {
  if (
    !sfLegacyPowerCandidates(run).some(
      (choice) => choice.identity === identity && choice.tier === tier,
    )
  )
    return false
  run.game.match.signatureSlots.active[0]![tier] = identity
  run.discoveryNode = run.node
  return true
}

function reserveTeam(game: SfCityGame, npc: SignaturePowerId) {
  game.legacyReserve = [npc]
  game.match.cast.reserved.push(npc)
  game.match.cast.deck = game.match.cast.deck.filter((id) => id !== npc)
}

export function sfLegacyTeamCandidates(run: SfLegacyRun): SignaturePowerId[] {
  if (
    run.team ||
    run.ending ||
    run.game.match.phase !== 'done' ||
    !nodeFor(run.node).next.length
  )
    return []
  const bosses = new Set(run.chapters.map((entry) => entry.boss))
  // The exhausted chapter's remaining deck is already shuffled and excludes its cast.
  return run.game.match.cast.deck.filter((npc) => !bosses.has(npc)).slice(0, 3)
}

export function sfLegacyRecruitTeam(
  run: SfLegacyRun,
  npc: SignaturePowerId,
): boolean {
  if (!sfLegacyTeamCandidates(run).includes(npc)) return false
  run.team = { npc, points: 0 }
  reserveTeam(run.game, npc)
  return true
}

export function sfLegacyTeamBudget(run: SfLegacyRun): number {
  return Math.max(
    0,
    run.game.match.seats[0]!.stats.rizz -
      Object.values(run.game.match.cast.roles[0]!).reduce(
        (sum, role) => sum + role.points,
        0,
      ) -
      (run.team?.points ?? 0),
  )
}

export function sfLegacyInvestTeam(run: SfLegacyRun): boolean {
  if (
    !run.team ||
    run.ending ||
    run.game.match.phase !== 'bid' ||
    run.game.match.bids[0] !== null ||
    run.team.points >= 6 ||
    sfLegacyTeamBudget(run) < 1
  )
    return false
  run.team.points++
  return true
}

export function sfLegacyChapterStory(run: SfLegacyRun) {
  const { match, villain, finale } = run.game
  const player = match.seats[0]!
  const name = sfNpc(run.hero).alias
  const boss = sfNpc(villain.boss).alias
  const relationships = SF_DRAFT_ROLES.flatMap((role) => {
    const member = match.cast.roles[0]?.[role]
    if (!member) return []
    const label = sfDraftRoleLabel(role, player.alignment === 'villain')
    const tier = member.points >= 6 ? 3 : member.points >= 3 ? 2 : 1
    const alias = sfNpc(member.npc).alias
    const pair =
      role === 'love'
        ? sfDraftRomanticPair(match.cast, 0, member.npc)
        : undefined
    return [
      `${label}: ${alias} · Level ${tier}${pair?.title ? ' · ' + pair.title : ''}`,
    ]
  })
  if (run.team) {
    const label = player.alignment === 'villain' ? 'Syndicate' : 'Super Team'
    const tier = run.team.points >= 6 ? 3 : run.team.points >= 3 ? 2 : 1
    relationships.push(`${label}: ${sfNpc(run.team.npc).alias} · Level ${tier}`)
  }
  const headline = finale?.stopped
    ? `${name} makes headlines as ${boss} falls.`
    : `${boss} takes the city; ${name}'s reputation is on the line.`
  return { headline, relationships }
}

function receipt(run: SfLegacyRun): SfLegacyReceipt {
  const player = run.game.match.seats[0]!
  return {
    node: run.node,
    boss: run.game.villain.boss,
    renown: player.renown,
    stopped: run.game.finale!.stopped,
    morality: player.morality,
    ...sfLegacyChapterStory(run),
    castIds: [
      ...Object.values(run.game.match.cast.roles[0] ?? {}).flatMap(
        (role) => (role ? [role.npc] : []),
      ),
      ...(run.team ? [run.team.npc] : []),
    ],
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
  if (
    run.team &&
    event.type === 'command' &&
    event.seat === 0 &&
    event.command.type === 'seal' &&
    sfDraftInvestmentError(
      run.game.match.cast,
      0,
      run.game.match.seats[0]!.stats.rizz - run.team.points,
      event.command.investment ?? {},
    )
  )
    return false
  if (!sfApplyCityEvent(run.game, event)) return false
  if (
    run.team &&
    event.type === 'resolve' &&
    run.game.match.phase === 'reward'
  ) {
    const used = (run.teamUsed ??= {})
    const reward = sfClaimLegacyTeamReward(
      [run.team],
      used,
      run.team.npc,
      run.game.match.round,
      0,
      run.game.match.outcomes,
    )
    if (reward) {
      run.game.match.seats[0]![reward.resource] += reward.amount
      run.teamReceipt = { round: run.game.match.round, ...reward }
    }
  }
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
  if (run.team) run.teamUsed = {}
  delete run.teamReceipt
  return true
}

export function sfLegacyView(run: SfLegacyRun) {
  const node = nodeFor(run.node)
  return {
    hero: run.hero,
    node: run.node,
    chapter: node.chapter,
    title: node.title,
    chapters: run.chapters.map((entry) => ({
      ...entry,
      relationships: [...entry.relationships],
      castIds: [...entry.castIds],
    })),
    interlude: run.game.finale ? sfLegacyChapterStory(run) : null,
    ending: run.ending,
    team: run.team
      ? {
          ...run.team,
          label:
            run.game.match.seats[0]!.alignment === 'villain'
              ? 'Syndicate'
              : 'Super Team',
          text: sfLegacyTeamText(
            run.team.npc,
            run.team.points >= 6 ? 3 : run.team.points >= 3 ? 2 : 1,
          ),
        }
      : null,
    powerCandidates: sfLegacyPowerCandidates(run),
    teamBudget: sfLegacyTeamBudget(run),
    teamCandidates: sfLegacyTeamCandidates(run).map((npc) => ({
      npc,
      text: sfLegacyTeamText(npc, 1),
    })),
    teamReceipt: run.teamReceipt ? { ...run.teamReceipt } : null,
    choices:
      run.game.finale && !run.ending
        ? node.next.map((id) => {
            const next = nodeFor(id)
            return {
              id,
              title: next.title,
              pressure: next.pressure,
              teaser: next.teaser,
            }
          })
        : [],
    game: sfCityView(run.game, 0),
  }
}
