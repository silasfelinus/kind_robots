import { randomInt } from 'node:crypto'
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

export type CollectionCommand =
  | { kind: 'open' }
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
  return { ...value, claimedAwards: claimed }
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

export function collectionView(account: AccountCollection) {
  return {
    state: account.state,
    decks: account.decks,
    claimedAwards: account.claimedAwards,
  }
}

export async function executeCollectionCommand(
  table: AccountSaveTable,
  userId: number,
  input: ReturnType<typeof parseCollectionRequest>,
  roll: Roll = randomInt,
) {
  const account = await loadCollection(table, userId)
  const fingerprint = JSON.stringify(input.command)
  const previous = account.receipts.find((r) => r.requestId === input.requestId)
  if (previous) {
    if (previous.fingerprint !== fingerprint) return conflict()
    return { ...collectionView(account), receipt: previous }
  }
  if (account.state.revision !== input.expectedRevision) return conflict()
  const cmd = input.command
  let state = account.state
  let claimedAwards = account.claimedAwards
  let decks = { ...account.decks }
  const receipt: Receipt = { requestId: input.requestId, fingerprint }
  try {
    if (cmd.kind === 'open') {
      const result = openBooster(state, roll)
      state = result.state
      receipt.cards = result.cards
      receipt.newCards = result.newCards
    } else if (cmd.kind === 'claim-award') {
      const result = claimCollectionAward(
        state,
        claimedAwards,
        cmd.awardId,
        decks,
      )
      state = result.state
      claimedAwards = result.claimed
      receipt.coins = result.coins
    } else if (cmd.kind === 'sell') {
      const result = sellCopies(
        state,
        cmd.cardId,
        cmd.count,
        Object.values(decks).map((cards) => ({ cards })),
      )
      state = result.state
      receipt.coins = result.coins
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
      return { ...collectionView(latest), receipt: replay }
    }
    return conflict()
  }
  return { ...collectionView(next), receipt }
}
