// Road to Graduation (Silas, 2026-12-02 PT): "a slay the spire series of
// adventures in a university with a mad science lab, mysteries and monsters
// abounding, and the ability to power-up your deck. Different gadgets should
// allow shrinking deck size, as well as card auto upgrades, power up."
// Pure, seeded run state in the Slime City Tower pattern: the floor's choices
// are derived from the seed, every resolution is persisted, and nothing can
// be rerolled by reloading.
import type { SignaturePowerId } from '../cometAcademy/specialPowers'
import { PERSONAL_CASTS } from '../everyVillainTactics/personalCasts'
import { identityFor } from '../cometAcademy/identityArcs'
import { vtCampusCards, vtStarterDeck, vtTeamCards } from './cards'
import { vtGenericCards } from './pools'
import {
  vtGadget,
  VT_GADGETS,
  VT_MYSTERIES,
  VT_NODE_ART,
  type VtGadgetId,
  type VtRunEffect,
  type VtRunOption,
} from './graduationContent'
import { vtOpposite } from './matchups'
import {
  vtCrewName,
  vtFighter,
  vtPartnerCandidates,
  vtPortrait,
  VT_SIGNATURES,
} from './roster'
import type {
  VtAllegiance,
  VtBattle,
  VtBattleOptions,
  VtCard,
  VtLevel,
  VtMods,
  VtTeam,
} from './types'

export const VT_ACTS = [
  { id: 'midterms', name: 'Midterms' },
  { id: 'finals', name: 'Finals Week' },
  { id: 'prom', name: 'Prom Night' },
] as const
export const VT_FLOORS_PER_ACT = 5
export const VT_RUN_MIN_DECK = 12
export const VT_RUN_MAX_DECK = 30
export const VT_BOND_TO_EARN = 2
export const VT_BASE_GRIT = 18
/** Share of the damage taken in a won fight that stays as a lasting wound. */
/** Share of maximum life lost when a fight is lost; the run ends at zero. */
export const VT_KNOCKOUT_SHARE = 0.5
export const VT_WOUND_SHARE = 1

export type VtNodeKind =
  | 'bout'
  | 'monster'
  | 'mystery'
  | 'lab'
  | 'store'
  | 'infirmary'
  | 'club'
  | 'detention'
  | 'date'
  | 'boss'

export const VT_FIGHT_KINDS: readonly VtNodeKind[] = ['bout', 'monster', 'boss']

export interface VtNode {
  id: string
  kind: VtNodeKind
  title: string
  text: string
  art: string | null
  foe?: VtTeam
  mysteryId?: string
}

export type VtRunPhase =
  'map' | 'battle' | 'event' | 'reward' | 'choose' | 'failed' | 'graduated'

export interface VtRunChoice {
  mode: 'remove' | 'upgrade'
  count: number
}

export interface VtRunReward {
  cards: string[]
  title: string
}

export interface VtRunVisit {
  act: number
  floor: number
  kind: VtNodeKind
  title: string
  result: string
}

export interface VtRunBond {
  points: number
  path: 'friendship' | 'romance' | null
  earned: boolean
}

export interface VtRun {
  version: 1
  seed: number
  team: VtTeam
  act: number
  floor: number
  phase: VtRunPhase
  /** Grit: the run's staying power. Fights start at full leader life;
   * wounds from fights and mysteries come off grit, and the run ends at 0. */
  life: number
  maxLife: number
  credits: number
  deck: string[]
  cards: Record<string, VtCard>
  levels: Record<string, VtLevel>
  gadgets: VtGadgetId[]
  bond: VtRunBond
  node: VtNode | null
  options: VtRunOption[]
  reward: VtRunReward | null
  choice: VtRunChoice | null
  seenMysteries: string[]
  visits: VtRunVisit[]
  fightsWon: number
  message: string
}

function hash(...parts: (number | string)[]): number {
  let h = 2166136261
  for (const part of parts) {
    const text = String(part)
    for (let i = 0; i < text.length; i++) {
      h ^= text.charCodeAt(i)
      h = Math.imul(h, 16777619)
    }
    h ^= 0x9e3779b9
  }
  return h >>> 0
}

function pick<T>(items: readonly T[], ...salt: (number | string)[]): T {
  return items[hash(...salt) % items.length]!
}

function pickMany<T>(
  items: readonly T[],
  count: number,
  ...salt: (number | string)[]
): T[] {
  const pool = [...items]
  const out: T[] = []
  let i = 0
  while (out.length < count && pool.length) {
    out.push(pool.splice(hash(...salt, i++) % pool.length, 1)[0]!)
  }
  return out
}

function clone(run: VtRun): VtRun {
  return JSON.parse(JSON.stringify(run)) as VtRun
}

/** Starting grit: the run's staying power, from the lead's student grit. */
export function vtRunGrit(team: VtTeam): number {
  return VT_BASE_GRIT + 2 * identityFor(team.lead).student.stats.grit
}

export function vtStartRun(input: {
  lead: SignaturePowerId
  partner: SignaturePowerId
  allegiance: VtAllegiance
  seed: number
  gadget?: VtGadgetId | null
}): VtRun {
  const team: VtTeam = {
    lead: input.lead,
    partner: input.partner,
    allegiance: input.allegiance,
    bond: false,
  }
  const starter = vtStarterDeck(team)
  const cards: Record<string, VtCard> = {}
  for (const found of [...starter.cards, ...vtCampusCards()])
    cards[found.id] = found
  const life = vtRunGrit(team)
  let run: VtRun = {
    version: 1,
    seed: input.seed >>> 0,
    team,
    act: 0,
    floor: 0,
    phase: 'map',
    life,
    maxLife: life,
    credits: 0,
    deck: starter.deck,
    cards,
    levels: {},
    gadgets: [],
    bond: { points: 0, path: null, earned: false },
    node: null,
    options: [],
    reward: null,
    choice: null,
    seenMysteries: [],
    visits: [],
    fightsWon: 0,
    message: `${vtFighter(input.lead, input.allegiance).alias} arrives for the last semester before graduation.`,
  }
  if (input.gadget && vtGadget(input.gadget)) {
    gainGadget(run, input.gadget)
    run = settle(run, false)
  }
  return run
}

function excludedPeople(run: VtRun): Set<SignaturePowerId> {
  const cast = PERSONAL_CASTS[run.team.lead]
  return new Set<SignaturePowerId>([
    run.team.lead,
    run.team.partner,
    ...(cast ? [cast.foil, ...cast.rivals, ...cast.allies] : []),
  ])
}

function randomFoe(
  run: VtRun,
  allegiance: VtAllegiance,
  ...salt: (number | string)[]
): VtTeam {
  const pool = VT_SIGNATURES.filter((sig) => !excludedPeople(run).has(sig))
  const [lead, partner] = pickMany(pool, 2, run.seed, ...salt)
  return { lead: lead!, partner: partner!, allegiance, bond: false }
}

export function vtBossFor(run: VtRun, act = run.act): VtTeam {
  const cast = PERSONAL_CASTS[run.team.lead]
  const opposite = vtOpposite(run.team.allegiance)
  if (!cast) return randomFoe(run, opposite, 'boss', act)
  if (act >= 2) {
    const [first, second] = vtPartnerCandidates(run.team.lead)
    const other = run.team.partner === first ? second : first
    const partner =
      other !== cast.foil && other !== run.team.partner
        ? other
        : randomFoe(run, opposite, 'boss-partner', act).partner
    return { lead: cast.foil, partner, allegiance: opposite, bond: true }
  }
  const lead = cast.rivals[act === 0 ? 0 : 1]
  const taken = new Set([run.team.lead, run.team.partner, lead])
  const candidates = VT_SIGNATURES.filter(
    (sig) => !taken.has(sig) && !excludedPeople(run).has(sig),
  )
  return {
    lead,
    partner: pick(candidates, run.seed, 'boss-partner', act),
    allegiance: opposite,
    bond: false,
  }
}

const FLOOR_PLANS: readonly (readonly VtNodeKind[] | 'mixed')[] = [
  ['bout', 'bout', 'mystery'],
  'mixed',
  ['monster', 'bout', 'mystery'],
  'mixed',
  ['boss'],
]
const MIXED_POOLS: Record<number, readonly VtNodeKind[]> = {
  1: ['lab', 'store', 'club', 'mystery', 'date'],
  3: ['infirmary', 'date', 'detention', 'store', 'mystery', 'lab'],
}

const NODE_COPY: Record<
  Exclude<VtNodeKind, 'bout' | 'monster' | 'boss' | 'mystery'>,
  [string, string]
> = {
  lab: [
    'Mad Science Lab',
    'Bunsen burners, a cyclotron someone built for extra credit, and a sign that says NO UNSUPERVISED EVOLUTION.',
  ],
  store: [
    'Night Bazaar',
    'The student store stays open after dark, and the inventory gets stranger.',
  ],
  infirmary: ['Infirmary', 'The school nurse has seen worse, and says so.'],
  club: [
    'Club Fair',
    'Every club on campus wants a superhero. Some of them have recruits to spare.',
  ],
  detention: [
    'Detention',
    'An hour of silence in the ethics hall, and a chance to lose some dead weight.',
  ],
  date: [
    'Date Night',
    'A quiet evening off with your partner, if they want one.',
  ],
}

function mysteryFor(run: VtRun, slot: number): string {
  const unseen = VT_MYSTERIES.filter(
    (mystery) => !run.seenMysteries.includes(mystery.id),
  )
  const pool = unseen.length ? unseen : VT_MYSTERIES
  const order = pickMany(
    pool.map((mystery) => mystery.id),
    pool.length,
    run.seed,
    'mystery',
    run.act,
    run.floor,
  )
  return order[slot % order.length]!
}

function buildNode(run: VtRun, kind: VtNodeKind, slot: number): VtNode {
  const id = `${run.act}-${run.floor}-${slot}-${kind}`
  const opposite = vtOpposite(run.team.allegiance)
  if (kind === 'bout') {
    const foe = randomFoe(run, opposite, 'bout', run.act, run.floor, slot)
    const lead = vtFighter(foe.lead, foe.allegiance)
    return {
      id,
      kind,
      title: `${lead.alias} picks a fight`,
      text: `${lead.alias} and ${vtFighter(foe.partner, foe.allegiance, true).alias} are waiting behind the gym.`,
      art: vtPortrait(foe.lead, foe.allegiance),
      foe,
    }
  }
  if (kind === 'monster') {
    const foe = randomFoe(run, 'villain', 'monster', run.act, run.floor, slot)
    const crew = vtCrewName(foe.lead, 'villain')
    return {
      id,
      kind,
      title: `${crew.name} on the loose`,
      text: `${crew.captain} has let the ${crew.name} loose in the steam tunnels, and ${vtFighter(foe.lead, 'villain').alias} is watching from the catwalk. Win to claim a gadget.`,
      art: VT_NODE_ART.monster,
      foe,
    }
  }
  if (kind === 'boss') {
    const foe = vtBossFor(run)
    const lead = vtFighter(foe.lead, foe.allegiance)
    const act = VT_ACTS[run.act]!.name
    return {
      id,
      kind,
      title: `${act}: ${lead.alias}`,
      text:
        run.act >= 2
          ? `Prom night. ${lead.alias} has been your foil all year, and tonight ${vtFighter(foe.partner, foe.allegiance, true).alias} stands beside them.`
          : `${lead.alias} has been waiting all semester for this.`,
      art: vtPortrait(foe.lead, foe.allegiance),
      foe,
    }
  }
  if (kind === 'mystery') {
    const mysteryId = mysteryFor(run, slot)
    const mystery = VT_MYSTERIES.find((entry) => entry.id === mysteryId)!
    return {
      id,
      kind,
      title: mystery.title,
      text: mystery.text,
      art: mystery.art,
      mysteryId,
    }
  }
  const [title, text] = NODE_COPY[kind]
  return {
    id,
    kind,
    title,
    text,
    art:
      kind === 'date'
        ? vtPortrait(run.team.partner, 'partner')
        : VT_NODE_ART[kind],
  }
}

/** The choices on the current floor, derived only from persisted state. */
export function vtRunFloor(run: VtRun): VtNode[] {
  if (run.phase !== 'map') return []
  const plan = FLOOR_PLANS[run.floor] ?? ['boss']
  const kinds =
    plan === 'mixed'
      ? pickMany(
          MIXED_POOLS[run.floor]!,
          3,
          run.seed,
          'floor',
          run.act,
          run.floor,
        )
      : plan
  let mysteries = 0
  return kinds.map((kind, slot) =>
    buildNode(run, kind, kind === 'mystery' ? mysteries++ : slot),
  )
}

function deckOffer(run: VtRun, salt: string, count: number): string[] {
  const out: string[] = []
  const own = vtGenericCards(run.team).cards
  const pooled = pick(own, run.seed, salt, 'own-pool', run.act, run.floor)
  run.cards[pooled.id] = pooled
  out.push(pooled.id)
  for (let i = 0; out.length < count && i < 12; i++) {
    const foe = randomFoe(run, run.team.allegiance, salt, run.act, run.floor, i)
    const pool = vtTeamCards({ ...foe, bond: false }).filter(
      (found) => found.tier !== 'bond' && !found.id.startsWith('finisher-'),
    )
    const found = pick(pool, run.seed, salt, run.act, run.floor, i)
    if (out.includes(found.id)) continue
    run.cards[found.id] = found
    out.push(found.id)
  }
  return out
}

function foeOffer(run: VtRun, foe: VtTeam): string[] {
  const pool = vtTeamCards({ ...foe, bond: false }).filter(
    (found) => found.tier !== 'bond',
  )
  const chosen = pickMany(pool, 3, run.seed, 'spoils', run.act, run.floor)
  for (const found of chosen) run.cards[found.id] = found
  return chosen.map((found) => found.id)
}

function nodeOptions(run: VtRun, node: VtNode): VtRunOption[] {
  switch (node.kind) {
    case 'mystery':
      return (
        VT_MYSTERIES.find((entry) => entry.id === node.mysteryId)?.options ?? []
      )
    case 'lab':
      return [
        {
          id: 'calibrate',
          label: 'Calibrate',
          text: 'Permanently evolve one card of your choice for this run.',
          effects: [{ do: 'choose', mode: 'upgrade', count: 1 }],
        },
        {
          id: 'unstable',
          label: 'Unstable experiment',
          text: 'Evolve three random cards. Lose 4 maximum life.',
          effects: [
            { do: 'upgradeRandom', n: 3 },
            { do: 'maxLife', n: -4 },
          ],
        },
        {
          id: 'build',
          label: 'Build a gadget',
          text: 'Spend 14 credits on parts and see what you make.',
          cost: 14,
          effects: [{ do: 'gadget' }],
        },
        { id: 'leave', label: 'Leave', text: 'Touch nothing.', effects: [] },
      ]
    case 'store': {
      const stock = deckOffer(run, 'store', 3)
      return [
        ...stock.map((id, index) => ({
          id: `buy-${index}`,
          label: `Buy ${run.cards[id]!.name}`,
          text: 'Add it to your deck for 7 credits.',
          cost: 7,
          effects: [{ do: 'card', id } as VtRunEffect],
          art: run.cards[id]!.art,
        })),
        {
          id: 'remove',
          label: 'Shredding service',
          text: 'Remove a card for 6 credits.',
          cost: 6,
          effects: [{ do: 'choose', mode: 'remove', count: 1 }],
        },
        {
          id: 'gadget',
          label: 'Mystery gadget',
          text: 'A sealed box from the lab surplus bin, 16 credits.',
          cost: 16,
          effects: [{ do: 'gadget' }],
        },
        { id: 'leave', label: 'Leave', text: 'Window shopping.', effects: [] },
      ]
    }
    case 'infirmary':
      return [
        {
          id: 'rest',
          label: 'Rest',
          text: 'Recover a third of your maximum grit.',
          effects: [{ do: 'life', n: Math.ceil(run.maxLife / 3) }],
        },
        {
          id: 'treatment',
          label: 'Experimental treatment',
          text: 'Gain 4 maximum life and heal 4, for 8 credits.',
          cost: 8,
          effects: [
            { do: 'maxLife', n: 4 },
            { do: 'life', n: 4 },
          ],
        },
        { id: 'leave', label: 'Leave', text: 'Walk it off.', effects: [] },
      ]
    case 'detention':
      return [
        {
          id: 'serve',
          label: 'Serve detention',
          text: 'Remove one card from your deck.',
          effects: [{ do: 'choose', mode: 'remove', count: 1 }],
        },
        {
          id: 'lines',
          label: 'Write lines',
          text: 'Evolve one card of your choice.',
          effects: [{ do: 'choose', mode: 'upgrade', count: 1 }],
        },
        {
          id: 'skip',
          label: 'Skip it',
          text: 'You were never here. Here is some paperwork.',
          effects: [
            { do: 'credits', n: 6 },
            { do: 'card', id: 'campus-paperwork' },
          ],
        },
      ]
    case 'date': {
      const partner = vtFighter(run.team.partner, run.team.allegiance, true)
      return [
        {
          id: 'study',
          label: 'Study together',
          text: `Friendship with ${partner.alias} grows.`,
          effects: [{ do: 'bond', n: 1 }],
        },
        {
          id: 'ask',
          label: `Ask ${partner.alias} out`,
          text: 'Only if they want to. Their answer is theirs.',
          effects: [],
        },
        {
          id: 'spar',
          label: 'Spar',
          text: 'Evolve one card of your choice.',
          effects: [{ do: 'choose', mode: 'upgrade', count: 1 }],
        },
      ]
    }
    default:
      return []
  }
}

export function vtChooseNode(input: VtRun, index: number): VtRun {
  const nodes = vtRunFloor(input)
  const node = nodes[index]
  if (!node) throw new Error('No such route.')
  const run = clone(input)
  run.node = node
  run.message = node.text
  if (VT_FIGHT_KINDS.includes(node.kind)) {
    run.phase = 'battle'
    return run
  }
  if (node.kind === 'club') {
    run.reward = {
      cards: deckOffer(run, 'club', 3),
      title: 'Club Fair recruits',
    }
    run.phase = 'reward'
    return run
  }
  run.options = nodeOptions(run, node)
  run.phase = 'event'
  return run
}

function gainGadget(run: VtRun, id: VtGadgetId): string {
  if (run.gadgets.includes(id)) return ''
  const gadget = vtGadget(id)!
  run.gadgets.push(id)
  for (const effect of gadget.onGain ?? []) applyEffect(run, effect, id)
  return `Gadget: ${gadget.name}. ${gadget.text}`
}

function earnBond(run: VtRun): string {
  if (run.bond.earned || run.bond.points < VT_BOND_TO_EARN) return ''
  run.bond.earned = true
  run.team = {
    ...run.team,
    bond: true,
    bondPath: run.bond.path === 'romance' ? 'romance' : 'friendship',
  }
  const found = vtTeamCards(run.team).find((entry) => entry.tier === 'bond')
  if (!found) return ''
  run.cards[found.id] = found
  run.deck.push(found.id)
  return `Bond earned: ${found.name} joins your deck.`
}

function applyEffect(
  run: VtRun,
  effect: VtRunEffect,
  salt: string | number,
): string {
  switch (effect.do) {
    case 'life':
      run.life = Math.max(1, Math.min(run.maxLife, run.life + effect.n))
      return effect.n >= 0
        ? `Recover ${effect.n} grit.`
        : `Lose ${-effect.n} grit.`
    case 'maxLife':
      run.maxLife = Math.max(10, run.maxLife + effect.n)
      run.life = Math.min(run.life, run.maxLife)
      return effect.n >= 0
        ? `Maximum life +${effect.n}.`
        : `Maximum life ${effect.n}.`
    case 'credits':
      run.credits = Math.max(0, run.credits + effect.n)
      return `${effect.n >= 0 ? '+' : ''}${effect.n} credits.`
    case 'card': {
      if (!run.cards[effect.id]) {
        const campus = vtCampusCards().find((entry) => entry.id === effect.id)
        if (campus) run.cards[campus.id] = campus
      }
      if (!run.cards[effect.id] || run.deck.length >= VT_RUN_MAX_DECK) return ''
      run.deck.push(effect.id)
      return `${run.cards[effect.id]!.name} joins your deck.`
    }
    case 'gift':
      run.reward = {
        cards: deckOffer(run, `gift-${salt}`, 3),
        title: 'A new recruit',
      }
      return 'Someone wants to join you.'
    case 'upgradeRandom': {
      const ids = [...new Set(run.deck)].filter(
        (id) => (run.levels[id] ?? 1) < 3,
      )
      const chosen = pickMany(
        ids,
        effect.n,
        run.seed,
        'evolve',
        salt,
        run.act,
        run.floor,
      )
      for (const id of chosen)
        run.levels[id] = ((run.levels[id] ?? 1) + 1) as VtLevel
      return chosen.length
        ? `Evolved: ${chosen.map((id) => run.cards[id]?.name ?? id).join(', ')}.`
        : ''
    }
    case 'choose':
      run.choice = { mode: effect.mode, count: effect.count }
      return effect.mode === 'remove'
        ? `Choose up to ${effect.count} card${effect.count === 1 ? '' : 's'} to remove.`
        : `Choose ${effect.count} card${effect.count === 1 ? '' : 's'} to evolve.`
    case 'gadget': {
      const unowned = VT_GADGETS.filter(
        (gadget) => !run.gadgets.includes(gadget.id),
      )
      if (!unowned.length)
        return applyEffect(run, { do: 'credits', n: 10 }, salt)
      const chosen = pick(unowned, run.seed, 'gadget', salt, run.act, run.floor)
      return gainGadget(run, chosen.id)
    }
    case 'bond':
      run.bond.points = Math.max(0, run.bond.points + effect.n)
      return [
        effect.n > 0
          ? 'Your partner noticed.'
          : 'Your partner noticed that too.',
        earnBond(run),
      ]
        .filter(Boolean)
        .join(' ')
    case 'gamble': {
      const won =
        hash(run.seed, 'gamble', salt, run.act, run.floor) % 1000 <
        effect.odds * 1000
      const parts = (won ? effect.win : effect.lose).map((entry) =>
        applyEffect(run, entry, `${salt}-g`),
      )
      return [won ? effect.winText : effect.loseText, ...parts]
        .filter(Boolean)
        .join(' ')
    }
  }
}

function finishNode(run: VtRun, result: string): VtRun {
  const node = run.node
  if (!node) {
    run.phase = 'map'
    return run
  }
  if (node)
    run.visits.push({
      act: run.act,
      floor: run.floor,
      kind: node.kind,
      title: node.title,
      result,
    })
  if (node?.kind === 'mystery' && node.mysteryId)
    run.seenMysteries.push(node.mysteryId)
  run.node = null
  run.options = []
  if (node?.kind === 'boss') {
    if (run.act >= VT_ACTS.length - 1) {
      run.phase = 'graduated'
      run.message = 'You graduate. The city will never be the same.'
      return run
    }
    run.act += 1
    run.floor = 0
    const heal = Math.ceil(run.maxLife * 0.3)
    run.life = Math.min(run.maxLife, run.life + heal)
    run.phase = 'map'
    run.message = `${VT_ACTS[run.act]!.name} begins. A short break restores ${heal} life.`
    return run
  }
  run.floor += 1
  run.phase = 'map'
  return run
}

function settle(run: VtRun, finish = true): VtRun {
  if (run.choice) run.phase = 'choose'
  else if (run.reward) run.phase = 'reward'
  else if (finish) return finishNode(run, run.message)
  else run.phase = run.node ? run.phase : 'map'
  return run
}

export function vtOptionAffordable(run: VtRun, option: VtRunOption): boolean {
  return (option.cost ?? 0) <= run.credits
}

export function vtChooseOption(input: VtRun, optionId: string): VtRun {
  if (input.phase !== 'event') throw new Error('Nothing to choose here.')
  const option = input.options.find((entry) => entry.id === optionId)
  if (!option) throw new Error('No such choice.')
  if (!vtOptionAffordable(input, option)) throw new Error('Not enough credits.')
  const run = clone(input)
  run.credits -= option.cost ?? 0
  const parts: string[] = []
  if (run.node?.kind === 'date' && option.id === 'ask') {
    parts.push(askOut(run))
  }
  for (const effect of option.effects)
    parts.push(applyEffect(run, effect, option.id))
  run.message = [option.label + '.', ...parts].filter(Boolean).join(' ')
  run.options = []
  return settle(run)
}

function askOut(run: VtRun): string {
  const partner = vtFighter(run.team.partner, run.team.allegiance, true)
  if (run.bond.points >= 1 && run.bond.path !== 'friendship') {
    run.bond.path = 'romance'
    run.bond.points += 1
    return [`${partner.alias} says yes.`, earnBond(run)]
      .filter(Boolean)
      .join(' ')
  }
  run.bond.path = 'friendship'
  run.bond.points += 1
  return [
    `${partner.alias} would rather stay friends for now. That is an answer, and you respect it. The friendship grows anyway.`,
    earnBond(run),
  ]
    .filter(Boolean)
    .join(' ')
}

export function vtTakeReward(input: VtRun, cardId: string | null): VtRun {
  if (input.phase !== 'reward' || !input.reward)
    throw new Error('No reward waiting.')
  if (cardId !== null && !input.reward.cards.includes(cardId))
    throw new Error('That card is not on offer.')
  const run = clone(input)
  const note =
    cardId && run.deck.length < VT_RUN_MAX_DECK
      ? `${run.cards[cardId]?.name ?? cardId} joins your deck.`
      : 'You pass on the offer.'
  if (cardId && run.deck.length < VT_RUN_MAX_DECK) run.deck.push(cardId)
  run.reward = null
  run.message = [run.message, note].filter(Boolean).join(' ')
  return settle(run)
}

export function vtApplyChoice(input: VtRun, picks: number[]): VtRun {
  if (input.phase !== 'choose' || !input.choice)
    throw new Error('Nothing to choose.')
  const run = clone(input)
  const { mode, count } = run.choice!
  const unique = [...new Set(picks)].filter(
    (index) => index >= 0 && index < run.deck.length,
  )
  if (unique.length > count) throw new Error(`Choose at most ${count}.`)
  if (mode === 'remove') {
    const removable = Math.max(0, run.deck.length - VT_RUN_MIN_DECK)
    if (unique.length > removable)
      throw new Error(`Your deck cannot go below ${VT_RUN_MIN_DECK} cards.`)
    const names = unique.map((index) => run.cards[run.deck[index]!]?.name)
    run.deck = run.deck.filter((_, index) => !unique.includes(index))
    run.message = names.length
      ? `Removed: ${names.join(', ')}.`
      : 'Nothing removed.'
  } else {
    if (unique.length !== Math.min(count, upgradeable(run).length))
      throw new Error(
        `Choose ${count} card${count === 1 ? '' : 's'} to evolve.`,
      )
    const ids = unique.map((index) => run.deck[index]!)
    if (new Set(ids).size !== ids.length)
      throw new Error('Choose different cards.')
    for (const id of ids) {
      if ((run.levels[id] ?? 1) >= 3) throw new Error('That card is maxed.')
      run.levels[id] = ((run.levels[id] ?? 1) + 1) as VtLevel
    }
    run.message = `Evolved: ${ids.map((id) => run.cards[id]?.name ?? id).join(', ')}.`
  }
  run.choice = null
  return settle(run)
}

function upgradeable(run: VtRun): string[] {
  return [...new Set(run.deck)].filter((id) => (run.levels[id] ?? 1) < 3)
}

/** Renown head start by fight kind and act: positive favors the player,
 * negative hands the rival the head start. */
const PLAYER_EDGE: Record<
  'bout' | 'monster' | 'boss',
  [number, number, number]
> = {
  bout: [1, 0, -1],
  monster: [-1, -2, -3],
  boss: [-2, -3, -4],
}
function edgeRenown(edge: number): Partial<Record<'player' | 'rival', number>> {
  return edge >= 0 ? { player: edge } : { rival: -edge }
}

const FIGHT_CREDITS: Record<'bout' | 'monster' | 'boss', number> = {
  bout: 10,
  monster: 15,
  boss: 20,
}

/** Ordinary bouts are students still learning their powers: only the
 * signature and partner fighter stay special. Monsters flood the board with
 * their crew. Bosses bring everything. */
function foeDeck(
  kind: 'bout' | 'monster' | 'boss',
  foe: VtTeam,
): string[] | undefined {
  const deck = vtStarterDeck(foe).deck
  if (kind === 'monster')
    return deck.map((id, index) =>
      (id.startsWith('pool-') || id.startsWith('kin-')) && index % 3 === 0
        ? `crew-${foe.lead}-villain`
        : id,
    )
  if (kind === 'bout') {
    const keep = new Set([`sig-${foe.lead}`, `partner-${foe.partner}`])
    const generic = deck.filter(
      (id) => id.startsWith('pool-') || id.startsWith('kin-'),
    )
    const tricks = generic.filter((id) => id.endsWith('-trick'))
    const filler = tricks.length ? tricks : generic
    return deck.map((id, index) =>
      generic.includes(id) || keep.has(id)
        ? id
        : filler[index % filler.length]!,
    )
  }
  return undefined
}

export function vtRunMods(run: VtRun): Partial<VtMods> {
  const mods: VtMods = {
    raidPower: 0,
    guardPower: 0,
    schemePower: 0,
    openingActions: 0,
    handSize: 0,
  }
  for (const id of run.gadgets) {
    const gadget = vtGadget(id)
    for (const [key, value] of Object.entries(gadget?.mods ?? {}))
      mods[key as keyof VtMods] += value ?? 0
  }
  return mods
}

export function vtRunBattle(run: VtRun): {
  player: VtTeam
  rival: VtTeam
  seed: number
  options: VtBattleOptions
} {
  const node = run.node
  if (run.phase !== 'battle' || !node?.foe) throw new Error('No fight here.')
  const kind = node.kind as 'bout' | 'monster' | 'boss'
  const seed = hash(run.seed, 'fight', run.act, run.floor, node.id, run.life)
  const levels: Record<string, VtLevel> = { ...run.levels }
  if (run.gadgets.includes('auto-evolver')) {
    const ids = [...new Set(run.deck)].filter((id) => (levels[id] ?? 1) < 3)
    for (const id of pickMany(ids, 2, seed, 'auto-evolver'))
      levels[id] = ((levels[id] ?? 1) + 1) as VtLevel
  }
  const foeLevels: Record<string, VtLevel> = {}
  if (kind === 'boss' && run.act >= 1) foeLevels[`sig-${node.foe.lead}`] = 2
  if (kind === 'monster') foeLevels[`crew-${node.foe.lead}-villain`] = 2
  const rivalDeck = foeDeck(kind, node.foe)
  return {
    player: run.team,
    rival: node.foe,
    seed,
    options: {
      deckOverride: {
        player: [...run.deck],
        ...(rivalDeck ? { rival: rivalDeck } : {}),
      },
      extraCards: Object.values(run.cards),
      startLevels: { player: levels, rival: foeLevels },
      startRenown: edgeRenown(PLAYER_EDGE[kind][Math.min(2, run.act)]!),
      mods: { player: vtRunMods(run) },
    },
  }
}

export function vtResolveRunBattle(input: VtRun, battle: VtBattle): VtRun {
  if (input.phase !== 'battle' || !input.node?.foe)
    throw new Error('No fight to resolve.')
  if (!battle.winner) throw new Error('The fight is not over.')
  const run = clone(input)
  const node = run.node!
  const kind = node.kind as 'bout' | 'monster' | 'boss'
  if (battle.winner !== 'player') {
    const foeName = vtFighter(node.foe!.lead, node.foe!.allegiance).alias
    const knockout = Math.ceil(run.maxLife * VT_KNOCKOUT_SHARE)
    run.life = Math.max(0, run.life - knockout)
    if (run.life <= 0) {
      run.phase = 'failed'
      run.message = `${foeName} ends your run.`
      run.visits.push({
        act: run.act,
        floor: run.floor,
        kind,
        title: node.title,
        result: 'Defeated.',
      })
      return run
    }
    if (kind === 'boss') {
      run.message = `${foeName} wins this time. You lose ${knockout} grit and retake the exam.`
      return run
    }
    run.message = `${foeName} knocks you out. You wake up in the infirmary, ${knockout} grit down, with nothing to show for it.`
    return finishNode(run, 'Knocked out.')
  }
  const taken = battle.sides.rival.renown
  const wound = Math.ceil(taken * VT_WOUND_SHARE)
  run.life = Math.max(1, Math.min(run.maxLife, run.life - wound))
  run.fightsWon += 1
  const parts = [
    `Victory over ${vtFighter(node.foe!.lead, node.foe!.allegiance).alias}.`,
    wound
      ? `Grit -${wound}: your rival's ${taken} renown is a bruise.`
      : 'Not a scratch.',
  ]
  parts.push(
    applyEffect(run, { do: 'credits', n: FIGHT_CREDITS[kind] }, 'fight'),
  )
  if (run.gadgets.includes('hall-pass'))
    parts.push(applyEffect(run, { do: 'credits', n: 5 }, 'hall-pass'))
  const graduating = kind === 'boss' && run.act >= VT_ACTS.length - 1
  if ((kind === 'monster' || kind === 'boss') && !graduating)
    parts.push(applyEffect(run, { do: 'gadget' }, `${kind}-${run.act}`))
  if (!graduating)
    run.reward = { cards: foeOffer(run, node.foe!), title: 'Spoils' }
  run.message = parts.filter(Boolean).join(' ')
  return settle(run)
}

export interface VtRunMeta {
  version: 1
  runs: number
  graduations: number
  bestAct: number
  gadgets: VtGadgetId[]
  graduates: string[]
}

export function vtFreshRunMeta(): VtRunMeta {
  return {
    version: 1,
    runs: 0,
    graduations: 0,
    bestAct: 0,
    gadgets: [],
    graduates: [],
  }
}

/** A finished graduation unlocks one permanent gadget for future runs. */
export function vtRecordRun(meta: VtRunMeta, run: VtRun): VtRunMeta {
  const next: VtRunMeta = {
    ...meta,
    gadgets: [...meta.gadgets],
    graduates: [...meta.graduates],
  }
  next.runs += 1
  next.bestAct = Math.max(next.bestAct, run.act)
  if (run.phase === 'graduated') {
    next.graduations += 1
    if (!next.graduates.includes(run.team.lead))
      next.graduates.push(run.team.lead)
    const locked = VT_GADGETS.filter(
      (gadget) => !next.gadgets.includes(gadget.id),
    )
    if (locked.length) next.gadgets.push(pick(locked, run.seed, 'permanent').id)
  }
  return next
}
