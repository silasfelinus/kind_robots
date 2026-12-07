import {
  chooseOverworldEvent,
  eventNeighbors,
  newOverworldEventProgress,
  revealOverworldEvent,
  worldEvent,
  type OverworldEventProgress,
  type OverworldChoice,
} from './overworldEventCatalog'
import { earthRealityReady, type EarthReality } from './earthAct'
import { earthPacketAt } from './earthPackets'
import type { SeaReality } from './seaAct'
import { EARTH_PHOTOS, type EarthChronicle } from './chronicle'

export type CollisionReality = 'e09' | 'e10' | 'e11' | 'e12'
type JourneyReality = EarthReality | SeaReality | CollisionReality

export type EarthJournalAction =
  | { type: 'travel'; key: string }
  | { type: 'choose'; key: string; choiceId: string }
  | { type: 'packet'; key: string; choiceId: string }
  | { type: 'inventory'; key: string; target: string }
  | { type: 'platform'; key: string }
  | { type: 'unclaimed-letter'; key: string }
  | { type: 'leave-light'; key: string }
  | { type: 'last-light'; key: string }
  | { type: 'borrowed-name'; key: string }

export interface EarthJournalState {
  progress: OverworldEventProgress
  position: string
  packetChoices?: Record<string, string>
  inventoryTarget?: string
  platformConsulted?: true
  lightLeft?: true
  borrowedNameAttempted?: true
}

// Categories of authored discoveries, never their contents or payout amounts.
const INVENTORY_CATEGORIES: Readonly<Record<string, string>> = {
  '5,3': 'Memento',
  '7,4': 'Consumable',
  '1,5': 'Tool',
  '8,7': 'Memento',
}

export function earthInventoryCategory(key: string): string | undefined {
  return INVENTORY_CATEGORIES[key]
}

export function earthInventoryTargets(state: EarthJournalState): string[] {
  if (state.progress.experience !== 'e04' || state.inventoryTarget) return []
  return eventNeighbors(state.position).filter(
    (key) =>
      Object.hasOwn(INVENTORY_CATEGORIES, key) &&
      worldEvent('e04', key)?.kind === 'treasure' &&
      !state.progress.choices[key],
  )
}

function canConsultPlatform(state: EarthJournalState): boolean {
  return (
    state.progress.experience === 'e04' &&
    state.position === '2,1' &&
    !state.platformConsulted &&
    !state.packetChoices?.e04Platform &&
    state.progress.revealed.includes('1,1')
  )
}

export const UNCLAIMED_LETTER_SITE = '5,6'
export const UNCLAIMED_LETTER_CHOICE_ID = 'unclaimed-letter'

/** This alternative uses the existing courier scene plate, not a new loot item. */
export function unclaimedLetterChoice(): OverworldChoice {
  const scene = worldEvent('e04', UNCLAIMED_LETTER_SITE)!
  return {
    id: UNCLAIMED_LETTER_CHOICE_ID,
    label: 'Help deliver the bag and leave a message, asking nothing in return',
    outcome:
      'Morrow carries the bag with Kofi to the laundrette, leaves the medicines with Mrs Ferreira and writes a note: the delivery rider tried every stair. Nobody owes him an answer or a favour. He leaves without taking anything from the shelter.',
    flag: 'e04:5,6:unclaimed-letter',
    effects: {},
    art: scene.sceneArt,
  }
}

function canLeaveUnclaimedLetter(state: EarthJournalState): boolean {
  return (
    state.progress.experience === 'e04' &&
    state.position === UNCLAIMED_LETTER_SITE &&
    state.progress.revealed.includes(UNCLAIMED_LETTER_SITE) &&
    !state.progress.choices[UNCLAIMED_LETTER_SITE]
  )
}

/** Source is the witnessed return of the sealed envelope to lost property.
 * Carrying or copying the envelope never earns the alternative.
 */
export function hasEarnedUnclaimedLetter(
  day: unknown,
  completed: readonly string[],
): boolean {
  return (
    completed.includes('e02') &&
    completed.includes('e03') &&
    replayEarthJournal('e03', day)?.packetChoices?.e03Letter ===
      'earth-letter-deliver'
  )
}

export function earnedUnclaimedLetter(
  day: unknown,
  night: unknown,
  completed: readonly string[],
) {
  if (!hasEarnedUnclaimedLetter(day, completed)) return null
  const state = replayEarthJournal('e04', night)
  if (!state) return null
  return {
    available: canLeaveUnclaimedLetter(state),
    used:
      state.progress.choices[UNCLAIMED_LETTER_SITE] ===
      UNCLAIMED_LETTER_CHOICE_ID,
  }
}

export const LAST_LIGHT_SITE = '1,4'
export const BORROWED_NAME_SITE = '6,1'
export const LAST_LIGHT_CHOICE_ID = 'last-light'
export const BORROWED_NAME_CHOICE_ID = 'borrowed-name'

export function canLeaveLight(state: EarthJournalState): boolean {
  return (
    state.progress.experience === 'e03' &&
    state.position === '5,6' &&
    state.progress.choices['5,6'] === 'care' &&
    !state.lightLeft
  )
}

export function lastLightChoice(): OverworldChoice {
  return {
    id: LAST_LIGHT_CHOICE_ID,
    label: 'Last Light: take the lit service detour with Bea (no treasure)',
    outcome:
      'Bea remembers the emergency lantern left on Kofi’s landing. They borrow its light, walk the service passage and find the woman waiting beside the lift shaft. They bring her back without entering the hungry corridor, then leave the lantern for the next visitor. No payment changes hands.',
    flag: 'e04:1,4:last-light',
    effects: {},
    art: worldEvent('e04', LAST_LIGHT_SITE)!.sceneArt,
  }
}

export function borrowedNameChoice(): OverworldChoice {
  return {
    id: BORROWED_NAME_CHOICE_ID,
    label:
      'Borrowed Name: ask Gloria to test your account instead of taking a name (requires evidence)',
    outcome:
      'Gloria asks Morrow to describe something he witnessed, not to prove that he owns Rowan’s name. He gives her a detail from his notebook. She verifies it, lowers the emergency latch and lets him pass without surrendering a name. There is no prize for getting through.',
    flag: 'e04:6,1:borrowed-name',
    effects: {},
    art: worldEvent('e04', BORROWED_NAME_SITE)!.sceneArt,
  }
}

function unresolvedAt(state: EarthJournalState, key: string): boolean {
  return (
    state.progress.experience === 'e04' &&
    state.position === key &&
    state.progress.revealed.includes(key) &&
    !state.progress.choices[key]
  )
}

export function earnedLastLight(
  day: unknown,
  night: unknown,
  completed: readonly string[],
) {
  if (
    !completed.includes('e02') ||
    !completed.includes('e03') ||
    !replayEarthJournal('e03', day)?.lightLeft
  )
    return null
  const changed = replayEarthJournal('e04', night)
  if (!changed) return null
  return {
    available: unresolvedAt(changed, LAST_LIGHT_SITE),
    used: changed.progress.choices[LAST_LIGHT_SITE] === LAST_LIGHT_CHOICE_ID,
  }
}

export function earnedBorrowedName(
  day: unknown,
  night: unknown,
  completed: readonly string[],
) {
  if (
    !completed.includes('e02') ||
    !completed.includes('e03') ||
    replayEarthJournal('e03', day)?.progress.choices['6,1'] !== 'care'
  )
    return null
  const changed = replayEarthJournal('e04', night)
  if (!changed) return null
  return {
    available:
      !changed.borrowedNameAttempted &&
      unresolvedAt(changed, BORROWED_NAME_SITE),
    attempted: Boolean(changed.borrowedNameAttempted),
    used:
      changed.progress.choices[BORROWED_NAME_SITE] === BORROWED_NAME_CHOICE_ID,
  }
}

export const EARTH_UNLOCK_NAMES = {
  'second-platform': 'Second Platform',
  'unclaimed-letter': 'Unclaimed Letter',
  'honest-inventory': 'Honest Inventory',
  'last-light': 'Last Light',
  'borrowed-name': 'Borrowed Name',
  'two-witnesses': 'Two Witnesses',
} as const
export type EarthUnlockId = keyof typeof EARTH_UNLOCK_NAMES
export const EARTH_UNLOCK_IDS = Object.keys(
  EARTH_UNLOCK_NAMES,
) as EarthUnlockId[]
export const EARTH_UNLOCK_ARCHIVE_KEY = 'memoryDungeonEarthUnlockArchiveV1'
type EarthUnlockProof = {
  day: EarthJournalAction[]
  night: EarthJournalAction[]
}
export type EarthUnlockArchive = Partial<
  Record<EarthUnlockId, EarthUnlockProof>
>

function witnessedUnlock(
  id: EarthUnlockId,
  day: unknown,
  night: unknown,
  completed: readonly string[],
): boolean {
  switch (id) {
    case 'second-platform':
      return Boolean(earnedSecondPlatform(day, night, completed))
    case 'unclaimed-letter':
      return Boolean(earnedUnclaimedLetter(day, night, completed))
    case 'honest-inventory':
      return Boolean(earnedEarthInventory(day, night, completed))
    case 'last-light':
      return Boolean(earnedLastLight(day, night, completed))
    case 'borrowed-name':
      return Boolean(earnedBorrowedName(day, night, completed))
    case 'two-witnesses':
      return Boolean(earnedEarthWitnessComparison(day, night, completed))
  }
}

/** Persist witnessed paths rather than loose achievement flags. Each discovery
 * keeps its first proof; use remains in the current expedition journal. */
export function restoreEarthUnlockArchive(value: unknown): EarthUnlockArchive {
  if (
    !value ||
    typeof value !== 'object' ||
    !('version' in value) ||
    value.version !== 1 ||
    !('proofs' in value) ||
    !value.proofs ||
    typeof value.proofs !== 'object' ||
    Array.isArray(value.proofs)
  )
    return {}
  const archive: EarthUnlockArchive = {}
  for (const id of EARTH_UNLOCK_IDS) {
    if (!Object.hasOwn(value.proofs, id)) continue
    const proof = (value.proofs as Record<string, unknown>)[id]
    if (
      !proof ||
      typeof proof !== 'object' ||
      !('day' in proof) ||
      !('night' in proof)
    )
      continue
    const day = compactEarthJournal('e03', proof.day)
    const night = compactEarthJournal('e04', proof.night)
    const original = day && replayEarthJournal('e03', day)
    if (
      !day ||
      !night ||
      !original ||
      !earthRealityReady('e03', original.progress) ||
      !witnessedUnlock(id, day, night, ['e02', 'e03'])
    )
      continue
    archive[id] = { day, night: id === 'two-witnesses' ? night : [] }
  }
  return archive
}

export function archiveEarthUnlocks(
  archive: EarthUnlockArchive,
  day: unknown,
  night: unknown,
  completed: readonly string[],
): EarthUnlockArchive {
  if (!completed.includes('e02') || !completed.includes('e03')) return archive
  const original = replayEarthJournal('e03', day)
  if (!original || !earthRealityReady('e03', original.progress)) return archive
  const missing = EARTH_UNLOCK_IDS.filter(
    (id) => !archive[id] && witnessedUnlock(id, day, night, completed),
  )
  if (!missing.length) return archive
  const compactDay = compactEarthJournal('e03', day)
  const compactNight = compactEarthJournal('e04', night)
  if (!compactDay || !compactNight) return archive
  const next = { ...archive }
  for (const id of missing) {
    const witness = id === 'two-witnesses' ? compactNight : []
    if (witnessedUnlock(id, compactDay, witness, completed))
      next[id] = { day: compactDay, night: witness }
  }
  return next
}

export function earthUnlockSource(
  id: EarthUnlockId,
  day: unknown,
  archive: EarthUnlockArchive,
): unknown {
  // Current choices remain authoritative when they already earn the reward.
  // A past witnessed discovery may supply the option in a later expedition.
  return witnessedUnlock(id, day, [], ['e02', 'e03'])
    ? day
    : (archive[id]?.day ?? day)
}

export function normalizeDisabledEarthUnlocks(value: unknown): EarthUnlockId[] {
  return Array.isArray(value)
    ? EARTH_UNLOCK_IDS.filter((id) => value.includes(id))
    : []
}

/** The night journal alone proves location and exclusivity, not the earlier
 * award. Check both journals before restoring the actual campaign.
 */
export function validateEarthPairUnlocks(
  day: unknown,
  night: unknown,
  completed: readonly string[],
  archive: EarthUnlockArchive = {},
  disabled: readonly EarthUnlockId[] = [],
): boolean {
  const state = replayEarthJournal('e04', night)
  if (!state) return false
  const available = (id: EarthUnlockId) =>
    !disabled.includes(id) &&
    witnessedUnlock(id, earthUnlockSource(id, day, archive), night, completed)
  if (
    state.progress.choices[UNCLAIMED_LETTER_SITE] ===
      UNCLAIMED_LETTER_CHOICE_ID &&
    !available('unclaimed-letter')
  )
    return false
  if (state.platformConsulted && !available('second-platform')) return false
  if (state.inventoryTarget && !available('honest-inventory')) return false
  if (
    state.progress.choices[LAST_LIGHT_SITE] === LAST_LIGHT_CHOICE_ID &&
    !available('last-light')
  )
    return false
  if (state.borrowedNameAttempted && !available('borrowed-name')) return false
  return true
}

const MAX_EARTH_ACTIONS = 2048
export const EARTH_JOURNAL_COMPACT_AT = 1536

/**
 * Player journey saves replay actual adjacent travel and one-time decisions.
 * Serialized totals, revealed cells, and choices cannot grant rewards.
 */
export function replayEarthJournal(
  reality: JourneyReality,
  value: unknown,
): EarthJournalState | null {
  if (!Array.isArray(value) || value.length > MAX_EARTH_ACTIONS) return null
  let progress = newOverworldEventProgress(reality)
  let position = '1,1'
  const packetChoices: Record<string, string> = {}
  let inventoryTarget: string | undefined
  let platformConsulted: true | undefined
  let lightLeft: true | undefined
  let borrowedNameAttempted: true | undefined
  for (const entry of value) {
    if (!entry || typeof entry !== 'object') return null
    const action = entry as Partial<EarthJournalAction>
    if (action.type === 'travel') {
      if (
        typeof action.key !== 'string' ||
        !eventNeighbors(position).includes(action.key) ||
        !worldEvent(reality, action.key)
      )
        return null
      progress = revealOverworldEvent(progress, action.key)
      position = action.key
    } else if (action.type === 'choose') {
      if (action.key !== position || typeof action.choiceId !== 'string')
        return null
      const next = chooseOverworldEvent(progress, position, action.choiceId)
      if (next === progress) return null
      progress = next
    } else if (action.type === 'packet') {
      const packet = earthPacketAt(reality, position)
      if (
        action.key !== position ||
        !packet ||
        packetChoices[packet.scene] ||
        !packet.choices.some((choice) => choice.id === action.choiceId)
      )
        return null
      packetChoices[packet.scene] = action.choiceId!
    } else if (action.type === 'inventory') {
      if (
        action.key !== position ||
        typeof action.target !== 'string' ||
        !earthInventoryTargets({
          progress,
          position,
          inventoryTarget,
        }).includes(action.target)
      )
        return null
      inventoryTarget = action.target
    } else if (action.type === 'platform') {
      if (
        action.key !== position ||
        !canConsultPlatform({
          progress,
          position,
          packetChoices,
          platformConsulted,
        })
      )
        return null
      platformConsulted = true
    } else if (action.type === 'unclaimed-letter') {
      if (
        action.key !== position ||
        !canLeaveUnclaimedLetter({ progress, position })
      )
        return null
      const choice = unclaimedLetterChoice()
      progress = {
        ...progress,
        choices: { ...progress.choices, [position]: choice.id },
        flags: [...progress.flags, choice.flag],
      }
    } else if (action.type === 'leave-light') {
      if (
        action.key !== position ||
        !canLeaveLight({ progress, position, lightLeft })
      )
        return null
      lightLeft = true
    } else if (
      action.type === 'last-light' ||
      action.type === 'borrowed-name'
    ) {
      const borrowed = action.type === 'borrowed-name'
      const site = borrowed ? BORROWED_NAME_SITE : LAST_LIGHT_SITE
      if (
        action.key !== position ||
        !unresolvedAt({ progress, position }, site) ||
        (borrowed && borrowedNameAttempted)
      )
        return null
      if (borrowed) {
        borrowedNameAttempted = true
        if (progress.evidence < 1) continue
      }
      const choice = borrowed ? borrowedNameChoice() : lastLightChoice()
      progress = {
        ...progress,
        choices: { ...progress.choices, [position]: choice.id },
        flags: [...progress.flags, choice.flag],
      }
    } else {
      return null
    }
  }
  return {
    progress,
    position,
    ...(Object.keys(packetChoices).length ? { packetChoices } : {}),
    ...(inventoryTarget ? { inventoryTarget } : {}),
    ...(platformConsulted ? { platformConsulted } : {}),
    ...(lightLeft ? { lightLeft } : {}),
    ...(borrowedNameAttempted ? { borrowedNameAttempted } : {}),
  }
}

/** Returning the timetable unread preserves the passenger's privacy.
 * The annotated route slip is earned by staying to help the conductor.
 */
export function earnedSecondPlatform(
  day: unknown,
  night: unknown,
  completed: readonly string[],
) {
  if (!completed.includes('e02') || !completed.includes('e03')) return null
  const earlier = replayEarthJournal('e03', day)
  if (
    earlier?.packetChoices?.e03Door !== 'md.train.e03.wait' ||
    earlier.packetChoices.e03Timetable !== 'md.train.e03.return'
  )
    return null
  const changed = replayEarthJournal('e04', night)
  if (!changed) return null
  return {
    available: canConsultPlatform(changed),
    used: Boolean(changed.platformConsulted),
  }
}

/** Earn the consultation from the actual honest laboratory record.
 * The changed-city journal owns its one-time use, not an editable award flag.
 */
export function earnedEarthInventory(
  day: unknown,
  night: unknown,
  completed: readonly string[],
) {
  if (!completed.includes('e02') || !completed.includes('e03')) return null
  const earlier = replayEarthJournal('e03', day)
  if (earlier?.progress.choices['5,2'] !== 'care') return null
  const changed = replayEarthJournal('e04', night)
  if (!changed) return null
  const target = changed.inventoryTarget
  return {
    targets: earthInventoryTargets(changed),
    used: target
      ? { key: target, category: earthInventoryCategory(target)! }
      : null,
  }
}

/** Compare only two independently witnessed, replay-verified accounts.
 * Merely reaching either library, or restoring a loose choice flag, earns nothing.
 */
export function earnedEarthWitnessComparison(
  day: unknown,
  night: unknown,
  completed: readonly string[],
) {
  if (!completed.includes('e02') || !completed.includes('e03')) return null
  const earlier = replayEarthJournal('e03', day)
  const changed = replayEarthJournal('e04', night)
  if (
    earlier?.packetChoices?.e03Witness !== 'earth-witness-ask' ||
    changed?.packetChoices?.e04Return !== 'earth-return-witness'
  )
    return null

  const accounts = [
    {
      reality: 'Earlier city',
      packet: earthPacketAt('e03', '2,3'),
      choiceId: 'earth-witness-ask',
    },
    {
      reality: 'Changed city',
      packet: earthPacketAt('e04', '2,3'),
      choiceId: 'earth-return-witness',
    },
  ] as const
  return accounts.map(({ reality, packet, choiceId }) => {
    const choice = packet!.choices.find((item) => item.id === choiceId)!
    return {
      reality,
      title: packet!.title,
      account: packet!.opening,
      response: choice.outcome,
      artPath: choice.image,
    }
  })
}

/**
 * Recover the two fixed photos from a legal collision journal. The caller
 * must first validate the campaign entry gate using the collision reducer.
 * A revealed coordinate, forged decision or unrelated world earns nothing.
 */
export function reconcileCollisionEarthChronicle(
  original: EarthChronicle,
  reality: CollisionReality,
  journal: unknown,
): EarthChronicle {
  const replayed = replayEarthJournal(reality, journal)
  if (!replayed) return original
  const found = new Set(original.found)
  for (const photo of EARTH_PHOTOS) {
    if (photo.experience !== reality) continue
    const event = worldEvent(reality, photo.site)
    if (
      event?.photographId === photo.id &&
      event.choices.some(
        (choice) => choice.id === replayed.progress.choices[photo.site],
      )
    )
      found.add(photo.id)
  }
  if (found.size === original.found.length) return original
  return { ...original, found: [...found].sort() }
}

/**
 * Legacy snapshots predate action journals. Normalization must not silently
 * discard a saved choice, location, flag or resource before migration checks it.
 * A damaged chapter is safer to reset than to rewrite as a different story.
 */
export function validateLegacyEarthSnapshot(
  value: unknown,
  normalized: OverworldEventProgress,
): boolean {
  if (!value || typeof value !== 'object') return false
  const source = value as Partial<OverworldEventProgress>
  if (
    source.version !== 1 ||
    source.experience !== normalized.experience ||
    !Array.isArray(source.revealed) ||
    source.revealed.length !== normalized.revealed.length ||
    source.revealed.some(
      (key) => typeof key !== 'string' || !normalized.revealed.includes(key),
    ) ||
    !source.choices ||
    typeof source.choices !== 'object' ||
    Array.isArray(source.choices)
  )
    return false

  const choices = Object.entries(source.choices)
  if (
    choices.length !== Object.keys(normalized.choices).length ||
    choices.some(([key, choice]) => normalized.choices[key] !== choice) ||
    !Array.isArray(source.flags) ||
    source.flags.length !== normalized.flags.length ||
    source.flags.some((flag, index) => flag !== normalized.flags[index])
  )
    return false

  return (['supplies', 'trust', 'evidence', 'danger'] as const).every(
    (resource) =>
      typeof source[resource] === 'number' &&
      Number.isFinite(source[resource]) &&
      source[resource] === normalized[resource],
  )
}

/**
 * Reconstruct a legal walking route from an already-normalized v1 save.
 * This is a one-time compatibility import, not proof of historical actions.
 * All subsequent v2 actions are replay-validated.
 */
export function migrateLegacyEarthJournal(
  reality: JourneyReality,
  progress: OverworldEventProgress,
  destination: string,
): EarthJournalAction[] | null {
  if (
    progress.experience !== reality ||
    !progress.revealed.includes(destination)
  )
    return null

  const revealed = new Set(progress.revealed)
  const visited = new Set(['1,1'])
  const journal: EarthJournalAction[] = []
  let position = '1,1'

  function travelTo(target: string): boolean {
    if (target === position) return true
    const paths = new Map<string, string[]>([[position, []]])
    const queue = [position]
    for (let index = 0; index < queue.length; index++) {
      const current = queue[index]!
      if (current === target) break
      for (const neighbor of eventNeighbors(current)) {
        if (!revealed.has(neighbor) || paths.has(neighbor)) continue
        paths.set(neighbor, [...paths.get(current)!, neighbor])
        queue.push(neighbor)
      }
    }
    const path = paths.get(target)
    if (!path) return false
    for (const key of path) {
      journal.push({ type: 'travel', key })
      visited.add(key)
      position = key
    }
    return true
  }

  // The legacy choices object retains decision order. Reordering danger
  // gains and relief can change its zero-floor resource total.
  for (const [key, choiceId] of Object.entries(progress.choices)) {
    if (!revealed.has(key) || !travelTo(key)) return null
    journal.push({ type: 'choose', key, choiceId })
  }

  function visitRemaining(key: string, traversed: Set<string>): void {
    traversed.add(key)
    for (const neighbor of eventNeighbors(key)) {
      if (!revealed.has(neighbor) || traversed.has(neighbor)) continue
      visited.add(neighbor)
      journal.push({ type: 'travel', key: neighbor })
      position = neighbor
      visitRemaining(neighbor, traversed)
      journal.push({ type: 'travel', key })
      position = key
    }
  }
  if (visited.size < revealed.size) visitRemaining(position, new Set())
  if (visited.size !== revealed.size || !travelTo(destination)) return null

  const replayed = replayEarthJournal(reality, journal)
  if (
    !replayed ||
    replayed.position !== destination ||
    replayed.progress.revealed.length !== revealed.size ||
    progress.revealed.some(
      (key) => !replayed.progress.revealed.includes(key),
    ) ||
    JSON.stringify(replayed.progress.choices) !==
      JSON.stringify(progress.choices) ||
    JSON.stringify(replayed.progress.flags) !==
      JSON.stringify(progress.flags) ||
    replayed.progress.supplies !== progress.supplies ||
    replayed.progress.trust !== progress.trust ||
    replayed.progress.evidence !== progress.evidence ||
    replayed.progress.danger !== progress.danger
  )
    return null
  return journal
}

/**
 * Replace long wandering histories with a shorter, fully replayable route.
 * Keep decisions in their original order: danger has a zero floor, so
 * reordering a rescue and a hazard would silently change the outcome.
 * Only visit sites already revealed by the validated original journal.
 */
export function compactEarthJournal(
  reality: JourneyReality,
  value: unknown,
): EarthJournalAction[] | null {
  const original = replayEarthJournal(reality, value)
  if (!original || !Array.isArray(value)) return null
  const allowed = new Set(original.progress.revealed)
  const compacted: EarthJournalAction[] = []
  const seen = new Set(['1,1'])
  let position = '1,1'

  function travelTo(destination: string): boolean {
    if (destination === position) return true
    const paths = new Map<string, string[]>([[position, []]])
    const queue = [position]
    for (let index = 0; index < queue.length; index++) {
      const current = queue[index]!
      for (const neighbor of eventNeighbors(current)) {
        if (!allowed.has(neighbor) || paths.has(neighbor)) continue
        paths.set(neighbor, [...paths.get(current)!, neighbor])
        queue.push(neighbor)
      }
    }
    const path = paths.get(destination)
    if (!path) return false
    for (const key of path) {
      compacted.push({ type: 'travel', key })
      seen.add(key)
      position = key
    }
    return true
  }

  for (const action of value as EarthJournalAction[]) {
    if (
      action.type === 'inventory' ||
      action.type === 'platform' ||
      action.type === 'unclaimed-letter' ||
      action.type === 'leave-light' ||
      action.type === 'last-light' ||
      action.type === 'borrowed-name'
    ) {
      if (!travelTo(action.key)) return null
      compacted.push({ ...action })
      continue
    }
    if (action.type !== 'choose' && action.type !== 'packet') continue
    if (!travelTo(action.key)) return null
    compacted.push({
      type: action.type,
      key: action.key,
      choiceId: action.choiceId,
    })
  }

  function visitRemaining(key: string, traversed: Set<string>): void {
    traversed.add(key)
    for (const neighbor of eventNeighbors(key)) {
      if (!allowed.has(neighbor) || traversed.has(neighbor)) continue
      seen.add(neighbor)
      compacted.push({ type: 'travel', key: neighbor })
      position = neighbor
      visitRemaining(neighbor, traversed)
      compacted.push({ type: 'travel', key })
      position = key
    }
  }
  if (seen.size < allowed.size) visitRemaining(position, new Set())
  if (!travelTo(original.position)) return null

  const verified = replayEarthJournal(reality, compacted)
  const a = original.progress
  const b = verified?.progress
  if (
    !b ||
    verified?.position !== original.position ||
    verified?.inventoryTarget !== original.inventoryTarget ||
    verified?.platformConsulted !== original.platformConsulted ||
    verified?.lightLeft !== original.lightLeft ||
    verified?.borrowedNameAttempted !== original.borrowedNameAttempted ||
    JSON.stringify(verified.packetChoices) !==
      JSON.stringify(original.packetChoices) ||
    a.revealed.length !== b.revealed.length ||
    a.revealed.some((key) => !b.revealed.includes(key)) ||
    JSON.stringify(a.choices) !== JSON.stringify(b.choices) ||
    JSON.stringify(a.flags) !== JSON.stringify(b.flags) ||
    a.supplies !== b.supplies ||
    a.trust !== b.trust ||
    a.evidence !== b.evidence ||
    a.danger !== b.danger
  )
    return null
  return compacted
}
