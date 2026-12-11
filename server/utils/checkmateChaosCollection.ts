import { randomInt } from 'node:crypto'
import { CHECKMATE_CHAOS_QUESTS } from '../../utils/quests/books/checkmateChaos'
import {
  claimQuest,
  questDayKey,
  readQuestState,
  recordQuestMetric,
  recordEvergreenReceipt,
} from '../../utils/quests/engine'
import type { QuestState } from '../../utils/quests/types'
import {
  verifyPlayJournal,
  type PlaySource,
  type VerifiedPlay,
} from '../../utils/checkmateChaos/playVerification'
import {
  collectionQuestBoard,
  collectionQuestId,
  collectionQuestPeriod,
} from '../../utils/checkmateChaos/collectionQuests'
import {
  claimCollectionAward,
  collectionAward,
  type CollectionAwardId,
} from '../../utils/checkmateChaos/collectionAwards'
import { createError } from 'h3'
import {
  COLLECTION_CARDS,
  createCollection,
  openBooster,
  ownsLegalDeck,
  sellCopies,
  type CollectionState,
  type Roll,
} from '../../utils/checkmateChaos/collection'
import {
  readAccountSave,
  writeAccountSave,
  type AccountSaveTable,
} from './gameSaves'

export const COLLECTION_SLUG = 'checkmate-chaos-economy-v1'
const MAX_DECKS = 24
const MAX_RECEIPTS = 128
const MAX_MILESTONES = 256
const MAX_PLAY_WINS = 512

export type CollectionCommand =
  | { kind: 'open' }
  | { kind: 'claim-quest'; questId: string; period: string }
  | { kind: 'claim-award'; awardId: CollectionAwardId }
  | { kind: 'sell'; cardId: string; count: number }
  | { kind: 'save-deck'; deckId: string; cards: string[] }
  | { kind: 'remove-deck'; deckId: string }

export type Receipt = {
  requestId: string
  fingerprint: string
  cards?: string[]
  newCards?: boolean[]
  coins?: number
}

type AccountCollection = {
  state: CollectionState
  decks: Record<string, string[]>
  receipts: Receipt[]
  claimedAwards: CollectionAwardId[]
  quests?: QuestState
  /** Verified gameplay facts (chapters, stories, puzzles, runs). */
  milestones?: string[]
  /** Recently credited solo wins, so one game never credits quests twice. */
  playWins?: string[]
}

function invalid(message: string): never {
  throw createError({ statusCode: 400, message })
}

function conflict(): never {
  throw createError({
    statusCode: 409,
    message: 'Collection changed. Refresh and retry.',
  })
}

function validId(value: unknown): value is string {
  return (
    typeof value === 'string' &&
    /^[a-zA-Z0-9_-]{1,80}$/.test(value) &&
    !['__proto__', 'constructor', 'prototype'].includes(value)
  )
}

export function parseCollectionRequest(body: unknown): {
  expectedRevision: number
  requestId: string
  command: CollectionCommand
} {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return invalid('Invalid collection request')
  }
  const input = body as Record<string, unknown>
  const expectedRevision = input.expectedRevision
  const requestId = input.requestId
  if (
    typeof expectedRevision !== 'number' ||
    !Number.isSafeInteger(expectedRevision) ||
    expectedRevision < 0 ||
    !validId(requestId)
  )
    return invalid('Missing revision or request ID')
  const raw = input.command
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return invalid('Invalid collection command')
  }
  const cmd = raw as Record<string, unknown>
  let command: CollectionCommand
  switch (cmd.kind) {
    case 'open':
      command = { kind: 'open' }
      break
    case 'claim-quest':
      if (!collectionQuestId(cmd.questId) || !collectionQuestPeriod(cmd.period))
        return invalid('Unknown quest or period')
      command = {
        kind: 'claim-quest',
        questId: cmd.questId,
        period: cmd.period,
      }
      break
    case 'claim-award': {
      const award = collectionAward(cmd.awardId)
      if (!award) return invalid('Unknown collection award')
      command = { kind: 'claim-award', awardId: award.id }
      break
    }
    case 'sell':
      if (
        !validId(cmd.cardId) ||
        typeof cmd.count !== 'number' ||
        !Number.isSafeInteger(cmd.count) ||
        cmd.count < 1
      ) {
        return invalid('Invalid sale')
      }
      command = { kind: 'sell', cardId: cmd.cardId, count: cmd.count }
      break
    case 'save-deck':
      if (
        !validId(cmd.deckId) ||
        !Array.isArray(cmd.cards) ||
        cmd.cards.length !== 15 ||
        !cmd.cards.every(validId)
      ) {
        return invalid('Invalid deck')
      }
      command = { kind: 'save-deck', deckId: cmd.deckId, cards: [...cmd.cards] }
      break
    case 'remove-deck':
      if (!validId(cmd.deckId)) return invalid('Invalid deck ID')
      command = { kind: 'remove-deck', deckId: cmd.deckId }
      break
    default:
      return invalid('Unknown collection command')
  }
  return { expectedRevision, requestId, command }
}

function decode(payload: string, revision: number): AccountCollection {
  const value = JSON.parse(payload) as AccountCollection
  if (
    value.state.version !== 1 ||
    value.state.revision !== revision ||
    !Number.isSafeInteger(value.state.coins) ||
    value.state.coins < 0 ||
    !value.state.owned ||
    !value.decks ||
    !Array.isArray(value.receipts)
  ) {
    throw new Error('Invalid stored collection')
  }
  for (const card of COLLECTION_CARDS) {
    const count = value.state.owned[card.id] ?? 0
    if (!Number.isSafeInteger(count) || count < card.starterCopies) {
      throw new Error('Invalid stored card ownership')
    }
  }
  const claimed = value.claimedAwards ?? []
  if (
    !Array.isArray(claimed) ||
    claimed.some((id) => !collectionAward(id)) ||
    new Set(claimed).size !== claimed.length
  ) {
    throw new Error('Invalid stored award ledger')
  }
  const milestones = value.milestones ?? []
  const playWins = value.playWins ?? []
  if (
    !Array.isArray(milestones) ||
    !Array.isArray(playWins) ||
    milestones.length > MAX_MILESTONES ||
    playWins.length > MAX_PLAY_WINS ||
    [...milestones, ...playWins].some((entry) => typeof entry !== 'string')
  ) {
    throw new Error('Invalid stored play ledger')
  }
  return { ...value, claimedAwards: claimed, milestones, playWins }
}

export async function loadCollection(table: AccountSaveTable, userId: number) {
  if (!Number.isSafeInteger(userId) || userId <= 0 || userId === 10) {
    throw createError({ statusCode: 401, message: 'Sign in first' })
  }
  let row = await readAccountSave(table, userId, COLLECTION_SLUG)
  if (!row) {
    const initial: AccountCollection = {
      state: createCollection(),
      decks: {},
      receipts: [],
      claimedAwards: [],
    }
    await writeAccountSave(
      table,
      userId,
      COLLECTION_SLUG,
      JSON.stringify(initial),
      null,
    )
    row = await readAccountSave(table, userId, COLLECTION_SLUG)
  }
  if (!row) throw new Error('Collection initialization failed')
  return decode(row.payload, row.revision)
}

// Read-only: global achievement checks must never initialize a wallet.
export async function readClaimedCollectionAwards(
  table: AccountSaveTable,
  userId: number,
): Promise<CollectionAwardId[]> {
  if (!Number.isSafeInteger(userId) || userId <= 0 || userId === 10) return []
  const row = await readAccountSave(table, userId, COLLECTION_SLUG)
  return row ? decode(row.payload, row.revision).claimedAwards : []
}

export function collectionView(account: AccountCollection, now = new Date()) {
  return {
    state: account.state,
    decks: account.decks,
    claimedAwards: account.claimedAwards,
    milestones: account.milestones ?? [],
    quests: collectionQuestBoard(readQuestState(account.quests, now), now),
  }
}

// Persist match credit in the same revisioned wallet as quest rewards.
export async function creditOnlineChaosQuests(
  table: AccountSaveTable,
  userId: number,
  credit: { receipt: string; metrics: string[] },
  now = new Date(),
) {
  for (let attempt = 0; attempt < 4; attempt++) {
    const account = await loadCollection(table, userId)
    const current = readQuestState(account.quests, now)
    const quests = recordEvergreenReceipt(
      current,
      credit.receipt,
      credit.metrics,
      now,
    )
    if (quests === current) return false
    const next = {
      ...account,
      quests,
      state: { ...account.state, revision: account.state.revision + 1 },
    }
    const saved = await writeAccountSave(
      table,
      userId,
      COLLECTION_SLUG,
      JSON.stringify(next),
      account.state.revision,
    )
    if (saved.ok) return true
  }
  return false
}

// Solo play credit. The journal is replayed with every CPU reply checked, so
// only real wins reach the wallet. Credits are set unions: replaying the same
// request, or the same game, changes nothing.
export async function creditChaosPlay(
  table: AccountSaveTable,
  userId: number,
  source: PlaySource,
  journal: unknown,
  now = new Date(),
) {
  let account = await loadCollection(table, userId)
  let verified: VerifiedPlay
  try {
    const known = new Set(account.playWins ?? [])
    verified = verifyPlayJournal(source, journal, (id) => known.has(id))
  } catch {
    return invalid('That game could not be verified')
  }
  // Puzzles can be enjoyed again on another day; battles count once per game.
  const day = questDayKey(now)
  const wins = verified.wins.map((win) =>
    win.metric === 'puzzle-solved' ? { ...win, id: win.id + ':' + day } : win,
  )
  for (let attempt = 0; attempt < 4; attempt++) {
    const recorded = new Set(account.playWins ?? [])
    const fresh = wins.filter((win) => !recorded.has(win.id))
    const held = new Set(account.milestones ?? [])
    const gained = verified.milestones.filter((entry) => !held.has(entry))
    if (!fresh.length && !gained.length) return collectionView(account, now)
    if (held.size + gained.length > MAX_MILESTONES)
      return invalid('Play ledger is full')
    let quests = readQuestState(account.quests, now)
    for (const win of fresh)
      quests = recordQuestMetric(quests, win.metric, 1, now)
    const next: AccountCollection = {
      ...account,
      quests,
      milestones: [...held, ...gained],
      playWins: [...recorded, ...fresh.map((win) => win.id)].slice(
        -MAX_PLAY_WINS,
      ),
      state: { ...account.state, revision: account.state.revision + 1 },
    }
    const saved = await writeAccountSave(
      table,
      userId,
      COLLECTION_SLUG,
      JSON.stringify(next),
      account.state.revision,
    )
    if (saved.ok) return collectionView(next, now)
    account = await loadCollection(table, userId)
  }
  return conflict()
}

export async function executeCollectionCommand(
  table: AccountSaveTable,
  userId: number,
  input: ReturnType<typeof parseCollectionRequest>,
  roll: Roll = randomInt,
  now = new Date(),
) {
  const account = await loadCollection(table, userId)
  const fingerprint = JSON.stringify(input.command)
  const previous = account.receipts.find((r) => r.requestId === input.requestId)
  if (previous) {
    if (previous.fingerprint !== fingerprint) return conflict()
    return { ...collectionView(account, now), receipt: previous }
  }
  if (account.state.revision !== input.expectedRevision) return conflict()
  const cmd = input.command
  let state = account.state
  let quests = readQuestState(account.quests, now)
  let claimedAwards = account.claimedAwards
  let decks = { ...account.decks }
  const receipt: Receipt = { requestId: input.requestId, fingerprint }
  try {
    if (cmd.kind === 'open') {
      const result = openBooster(state, roll)
      state = result.state
      receipt.cards = result.cards
      receipt.newCards = result.newCards
      quests = recordQuestMetric(quests, 'booster-opened', 1, now)
      quests = recordQuestMetric(
        quests,
        'card-discovered',
        result.newCards.filter(Boolean).length,
        now,
      )
    } else if (cmd.kind === 'claim-award') {
      const result = claimCollectionAward(
        state,
        claimedAwards,
        cmd.awardId,
        decks,
        account.milestones ?? [],
      )
      state = result.state
      claimedAwards = result.claimed
      receipt.coins = result.coins
      quests = recordQuestMetric(quests, 'award-claimed', 1, now)
    } else if (cmd.kind === 'claim-quest') {
      const row = collectionQuestBoard(quests, now).find(
        (entry) =>
          entry.quest.id === cmd.questId && entry.period === cmd.period,
      )
      if (!row || !row.complete || row.claimed)
        return invalid('Quest unavailable')
      const result = claimQuest(
        CHECKMATE_CHAOS_QUESTS,
        quests,
        cmd.questId,
        now,
      )
      if (!result.stars) return invalid('Quest unavailable')
      const coins = state.coins + row.coins
      const revision = state.revision + 1
      if (!Number.isSafeInteger(coins) || !Number.isSafeInteger(revision))
        return invalid('Invalid quest balance')
      quests = result.state
      state = { ...state, coins, revision }
      receipt.coins = row.coins
    } else if (cmd.kind === 'sell') {
      const result = sellCopies(
        state,
        cmd.cardId,
        cmd.count,
        Object.values(decks).map((cards) => ({ cards })),
      )
      state = result.state
      receipt.coins = result.coins
      quests = recordQuestMetric(quests, 'duplicate-sold', cmd.count, now)
    } else if (cmd.kind === 'save-deck') {
      if (
        !ownsLegalDeck(state, cmd.cards) ||
        (!Object.hasOwn(decks, cmd.deckId) &&
          Object.keys(decks).length >= MAX_DECKS)
      ) {
        return invalid('Illegal deck or deck limit reached')
      }
      decks[cmd.deckId] = [...cmd.cards]
      state = { ...state, revision: state.revision + 1 }
    } else {
      if (!Object.hasOwn(decks, cmd.deckId)) return invalid('Unknown deck')
      const removedId = cmd.deckId
      decks = Object.fromEntries(
        Object.entries(decks).filter(([deckId]) => deckId !== removedId),
      )
      state = { ...state, revision: state.revision + 1 }
    }
  } catch {
    return invalid('Collection command is not legal')
  }
  const next: AccountCollection = {
    state,
    decks,
    claimedAwards,
    quests,
    milestones: account.milestones ?? [],
    playWins: account.playWins ?? [],
    receipts: [...account.receipts, receipt].slice(-MAX_RECEIPTS),
  }
  const written = await writeAccountSave(
    table,
    userId,
    COLLECTION_SLUG,
    JSON.stringify(next),
    input.expectedRevision,
  )
  if (!written.ok) {
    const latest = await loadCollection(table, userId)
    const replay = latest.receipts.find((r) => r.requestId === input.requestId)
    if (replay?.fingerprint === fingerprint) {
      return { ...collectionView(latest, now), receipt: replay }
    }
    return conflict()
  }
  return { ...collectionView(next, now), receipt }
}
