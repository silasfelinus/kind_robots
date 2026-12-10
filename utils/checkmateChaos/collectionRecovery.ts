import { cardById, isLegalDeck } from './cards'
import { collectionQuestId, collectionQuestPeriod } from './collectionQuests'
import { deckIdValid } from './deckBuilder'
import { collectionAward, type CollectionAwardId } from './collectionAwards'

export type CollectionMutation =
  | { kind: 'open' }
  | { kind: 'claim-quest'; questId: string; period: string }
  | { kind: 'sell'; cardId: string; count: number }
  | { kind: 'claim-award'; awardId: CollectionAwardId }
  | { kind: 'save-deck'; deckId: string; cards: string[] }
  | { kind: 'remove-deck'; deckId: string }

export type PendingCollectionMutation = {
  requestId: string
  expectedRevision: number
  command: CollectionMutation
}

type StorageAccess = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>

function accountKey(account: number): string {
  if (!Number.isSafeInteger(account) || account <= 0 || account === 10) {
    throw new Error('Authenticated collection account required')
  }
  return 'kindrobots:checkmate-chaos:pending-collection:v1:' + account
}

function parsePending(raw: string): PendingCollectionMutation {
  const value = JSON.parse(raw)
  if (
    !value ||
    typeof value !== 'object' ||
    typeof value.requestId !== 'string' ||
    !/^[a-zA-Z0-9_-]{1,80}$/.test(value.requestId) ||
    !Number.isSafeInteger(value.expectedRevision) ||
    value.expectedRevision < 0
  )
    throw new Error('Invalid saved transaction')
  const command = value.command
  if (!command || typeof command !== 'object') {
    throw new Error('Invalid saved command')
  }
  const common = {
    requestId: value.requestId as string,
    expectedRevision: value.expectedRevision as number,
  }
  if (
    command.kind === 'save-deck' &&
    deckIdValid(command.deckId) &&
    Array.isArray(command.cards) &&
    command.cards.every((id: unknown) => typeof id === 'string') &&
    isLegalDeck(command.cards)
  ) {
    return {
      ...common,
      command: {
        kind: 'save-deck',
        deckId: command.deckId,
        cards: [...command.cards],
      },
    }
  }
  if (command.kind === 'remove-deck' && deckIdValid(command.deckId)) {
    return {
      ...common,
      command: { kind: 'remove-deck', deckId: command.deckId },
    }
  }
  if (command.kind === 'open') return { ...common, command: { kind: 'open' } }
  if (
    command.kind === 'claim-quest' &&
    collectionQuestId(command.questId) &&
    collectionQuestPeriod(command.period)
  ) {
    return {
      ...common,
      command: {
        kind: 'claim-quest',
        questId: command.questId,
        period: command.period,
      },
    }
  }
  if (command.kind === 'claim-award') {
    const award = collectionAward(command.awardId)
    if (award)
      return { ...common, command: { kind: 'claim-award', awardId: award.id } }
  }
  if (
    command.kind === 'sell' &&
    typeof command.cardId === 'string' &&
    cardById(command.cardId) &&
    Number.isSafeInteger(command.count) &&
    command.count > 0
  )
    return {
      ...common,
      command: { kind: 'sell', cardId: command.cardId, count: command.count },
    }
  throw new Error('Invalid saved command')
}

export function readPendingMutation(
  storage: StorageAccess,
  account: number,
): PendingCollectionMutation | null {
  const raw = storage.getItem(accountKey(account))
  return raw === null ? null : parsePending(raw)
}

export function persistPendingMutation(
  storage: StorageAccess,
  account: number,
  request: PendingCollectionMutation,
): PendingCollectionMutation {
  const normalized = parsePending(JSON.stringify(request))
  const existing = readPendingMutation(storage, account)
  if (existing) return existing
  storage.setItem(accountKey(account), JSON.stringify(normalized))
  const saved = readPendingMutation(storage, account)
  if (!saved) throw new Error('Transaction could not be saved')
  return saved
}

export function clearPendingMutation(
  storage: StorageAccess,
  account: number,
  requestId: string,
): void {
  if (readPendingMutation(storage, account)?.requestId === requestId) {
    storage.removeItem(accountKey(account))
  }
}
