import { decodeChronicle, decodeSaves } from './chronicle'
import type { Chronicle, SaveFile } from './chronicle'
import { decodeKitSave, type KitSave } from '../playbookKit/settings'
import { readQuestState } from '../quests/engine'
import type { QuestState } from '../quests/types'
import {
  competitiveRulesFor,
  type DelveCommand,
  type DelveState,
} from './deckbuilding/competitiveDelve'
import { replayMatch, type MatchRecord } from '../multiplayer/match'
import { readMatchReceipts } from './matchRecords'

export interface DeepheartBackup {
  kind: 'deepheart'
  version: 1
  chronicle: Chronicle
  saves: SaveFile
  kit?: KitSave
  quests?: QuestState
  modes?: DeepheartModeSaves
}

export interface DeepheartModeSaves {
  cpu?: MatchRecord<DelveState, DelveCommand> | null
}

const object = (value: unknown): value is Record<string, unknown> =>
  !!value && typeof value === 'object' && !Array.isArray(value)
const strings = (value: unknown): boolean =>
  Array.isArray(value) && value.every((item) => typeof item === 'string')
const count = (value: unknown): boolean =>
  typeof value === 'number' && Number.isSafeInteger(value) && value >= 0

function safeTree(value: unknown, depth = 0): boolean {
  if (depth > 32) return false
  if (Array.isArray(value))
    return value.every((item) => safeTree(item, depth + 1))
  if (!object(value)) return true
  return Object.entries(value).every(
    ([key, item]) =>
      !['__proto__', 'constructor', 'prototype'].includes(key) &&
      safeTree(item, depth + 1),
  )
}

function validHero(value: unknown): boolean {
  return (
    object(value) &&
    typeof value.presetId === 'string' &&
    typeof value.name === 'string' &&
    ['w', 'm', 'n'].includes(String(value.gender)) &&
    strings(value.drawnTo) &&
    typeof value.boon === 'string'
  )
}

function validRun(value: unknown): boolean {
  return (
    object(value) &&
    value.version === 1 &&
    typeof value.seed === 'number' &&
    Number.isSafeInteger(value.seed) &&
    typeof value.rng === 'number' &&
    validHero(value.hero) &&
    strings(value.companions) &&
    Array.isArray(value.party) &&
    value.party.length >= 2 &&
    value.party.length <= 4 &&
    value.party.every(
      (member) =>
        object(member) &&
        typeof member.id === 'string' &&
        typeof member.hp === 'number' &&
        typeof member.down === 'boolean',
    ) &&
    ['affinity', 'bonds', 'boons', 'flags'].every((key) =>
      object(value[key]),
    ) &&
    [
      'partners',
      'oaths',
      'seenEvents',
      'log',
      'moments',
      'reveals',
      'choices',
      'riddlesUsed',
    ].every((key) => strings(value[key])) &&
    Array.isArray(value.rooms) &&
    value.rooms.length === 7 &&
    value.rooms.every((layer) => Array.isArray(layer) && layer.every(object)) &&
    Array.isArray(value.notices) &&
    count(value.layer) &&
    Number(value.layer) < 3 &&
    count(value.depth) &&
    typeof value.mercy === 'number' &&
    Number.isFinite(value.mercy) &&
    [
      'map',
      'fight',
      'puzzle',
      'treasure',
      'choice',
      'camp',
      'loot',
      'finale',
      'court',
      'ended',
    ].includes(String(value.phase)) &&
    [
      'gold',
      'potions',
      'turns',
      'fights',
      'puzzlesSolved',
      'puzzlesFailed',
      'chests',
      'mimics',
      'deepening',
      'cleanLayers',
      'peakGold',
    ].every((key) => count(value[key]))
  )
}

/** Rebuild CPU snapshots from their event history; never archive server-owned online matches. */
export function parseDeepheartModes(
  raw: unknown,
  owner?: number,
): DeepheartModeSaves {
  if (!object(raw) || !safeTree(raw))
    throw new Error('Invalid deckbuilding saves.')
  const modes: DeepheartModeSaves = {}
  // A retired Solo Delve save in an older backup is dropped (deepheart/t-035).
  if (raw.cpu !== undefined) {
    if (raw.cpu === null) modes.cpu = null
    else {
      const record = raw.cpu as MatchRecord<DelveState, DelveCommand>
      const seats = record?.config?.seats
      if (
        !Array.isArray(seats) ||
        seats.length < 2 ||
        seats.length > 4 ||
        seats[0]?.kind !== 'human' ||
        seats[0].id !== 'human' ||
        (owner !== undefined && seats[0].userId !== owner) ||
        !seats
          .slice(1)
          .every(
            (seat, index) =>
              seat.kind === 'cpu' && seat.id === 'cpu-' + (index + 1),
          ) ||
        !record.config.id.startsWith('local-delve-') ||
        !Array.isArray(record.events) ||
        record.events.length > 1500 ||
        record.revision !== record.events.length
      )
        throw new Error('Invalid or foreign local CPU save.')
      modes.cpu = replayMatch(
        record.config,
        competitiveRulesFor(record.config),
        record.events,
      )
    }
  }
  return modes
}

export function parseDeepheartBackup(
  source: string,
  owner?: number,
): DeepheartBackup {
  if (
    typeof source !== 'string' ||
    new TextEncoder().encode(source).byteLength > 2 * 1024 * 1024
  )
    throw new Error('Invalid or oversized Deepheart archive.')
  const raw: unknown = JSON.parse(source)
  if (
    !object(raw) ||
    !safeTree(raw) ||
    raw.kind !== 'deepheart' ||
    raw.version !== 1 ||
    !object(raw.chronicle) ||
    !object(raw.saves) ||
    !Array.isArray(raw.saves.slots) ||
    raw.saves.slots.length > 4 ||
    !raw.saves.slots.every(
      (slot) =>
        object(slot) &&
        ['auto', 1, 2, 3].includes(slot.slot as string | number) &&
        typeof slot.savedAt === 'string' &&
        Number.isFinite(Date.parse(slot.savedAt)) &&
        typeof slot.label === 'string' &&
        validRun(slot.run),
    ) ||
    new Set(raw.saves.slots.map((slot) => slot.slot)).size !==
      raw.saves.slots.length
  )
    throw new Error('Invalid or incompatible Deepheart archive.')
  const c = raw.chronicle
  if (
    !Array.isArray(c.runs) ||
    c.runs.length > 60 ||
    !c.runs.every(
      (page) =>
        object(page) &&
        typeof page.id === 'string' &&
        validHero(page.hero) &&
        strings(page.companions) &&
        strings(page.partners) &&
        strings(page.oaths) &&
        strings(page.choices),
    ) ||
    !['met', 'supports', 'romances', 'endings', 'awarded'].every((key) =>
      strings(c[key]),
    ) ||
    !object(c.values) ||
    !Object.values(c.values).every(strings) ||
    !count(c.delves) ||
    !count(c.puzzles) ||
    (c.lastHero !== null && !validHero(c.lastHero))
  )
    throw new Error('Invalid Deepheart chronicle.')
  const chronicle = decodeChronicle(JSON.stringify(c))
  const saves = decodeSaves(JSON.stringify(raw.saves))
  if (!chronicle || !saves)
    throw new Error('Unsupported Deepheart save version.')
  if (chronicle.matchReceipts !== undefined)
    chronicle.matchReceipts = readMatchReceipts(chronicle.matchReceipts).filter(
      (receipt) => owner === undefined || receipt.owner === owner,
    )
  const quests =
    object(raw.quests) && raw.quests.version === 1
      ? readQuestState(raw.quests, new Date())
      : undefined
  const backup: DeepheartBackup = {
    kind: 'deepheart',
    version: 1,
    chronicle,
    saves,
  }
  if (quests) backup.quests = quests
  if (raw.modes !== undefined)
    backup.modes = parseDeepheartModes(raw.modes, owner)
  if (raw.kit === undefined) return backup

  const kit = raw.kit
  if (
    !object(kit) ||
    kit.version !== 1 ||
    !object(kit.settings) ||
    !object(kit.progress) ||
    typeof kit.progress.trailerSeen !== 'boolean' ||
    !['moments', 'reveals', 'endings'].every((key) => {
      const entries = (kit.progress as Record<string, unknown>)[key]
      return (
        object(entries) &&
        Object.values(entries).every((entry) => typeof entry === 'string')
      )
    })
  )
    throw new Error('Invalid Deepheart scrapbook or settings.')
  const decoded = decodeKitSave(JSON.stringify(kit))
  if (!decoded) throw new Error('Unsupported Deepheart kit save.')
  return { ...backup, kit: decoded }
}
