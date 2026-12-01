// Versioned save slots for Every Villain Tactics. A save captures the exact
// seeded battle (RNG state, units, statuses, cooldowns, warnings), the First
// Bell story run and the trigger history, so a reload continues the same
// fight instead of rerolling it. Prom of Doom keeps its own save key.
//
// Integrity has two layers. A checksum over the canonical payload catches
// corruption and casual edits. Because anyone can recompute a client-side
// checksum, every load is also rebuilt against a fresh reference roster and
// rejected when an immutable field (identity, max HP, role stats, power) or a
// rule invariant (bounds, walls, overlaps, cooldown range) does not hold.
import { alienCrewKind } from './alienCrews'
import { psychicCrewKind } from './psychicCrews'
import { mutantCrewKind } from './mutantCrews'
import { personalCastFor, personalPartnerCast } from './personalCasts'
import { environmentalOrigin } from './environmentalOrigins'
import { IDENTITY_ARCS } from '../cometAcademy/identityArcs'
import type { SignaturePowerId } from '../cometAcademy/specialPowers'
import {
  FIRST_BELL_MAP,
  MAX_ACTION_POINTS,
  inside,
  tileAt,
  type Point,
} from './combat'
import type {
  Beat,
  ChoiceEffect,
  Perspective,
  StoryRun,
} from './firstBellStory'
import { PICNIC_KNOWN_TRIGGERS } from './picnicPanic'
import { scriptTriggerIds, settableFlags } from './sceneGraph'
import { tacticFor } from './powers'
import { stageProblems, type StageDraft } from './studio'
import {
  FIRE_CAP,
  dueWaveIds,
  fieldMap,
  rulesFor,
  type StageRules,
} from './stageRules'
import {
  KNOWN_TRIGGERS,
  magicCrewKind,
  techCrewKind,
  isCrossfireFoilStage,
  isValidFoil,
  trainingState,
  waveUnit,
  type TrainingState,
  type Unit,
} from './training'

export const EVT_SAVE_VERSION = 2
export const EVT_SAVE_KIND = 'every-villain-tactics'
export const EVT_SAVE_SLOTS = ['auto', 'slot-1', 'slot-2', 'slot-3'] as const
export type EvtSaveSlot = (typeof EVT_SAVE_SLOTS)[number]
/** Story saves are the First Bell campaign; one-shots are studio battles.
 * A one-shot can never be loaded as, or overwrite the meaning of, a story. */
export type EvtSaveMode = 'story' | 'oneshot'
export const evtSaveKey = (slot: EvtSaveSlot) =>
  'kr-every-villain-tactics:save:' + slot

export type EvtSave = {
  kind: typeof EVT_SAVE_KIND
  version: typeof EVT_SAVE_VERSION
  slot: EvtSaveSlot
  mode: EvtSaveMode
  savedAt: string
  perspective: Perspective
  leadSignature: SignaturePowerId
  /** Canonical rival in First Bell or a linked Crossfire chapter.
   * Optional to preserve the checksum and opponent of older saves. */
  foilSignature?: SignaturePowerId
  /** The one-shot's stage draft; null for story saves. */
  stage: StageDraft | null
  state: TrainingState
  story: StoryRun
  checksum: string
}
export type EvtSaveSummary = {
  slot: EvtSaveSlot
  mode: EvtSaveMode
  savedAt: string
  lead: string
  turn: number
  phase: TrainingState['phase']
  title: string
}
export type LoadResult =
  { ok: true; save: EvtSave; migrated: boolean } | { ok: false; reason: string }

const PERSPECTIVES: readonly Perspective[] = [
  'hero',
  'villain',
  'henchman',
  'sidekick',
]
const BEATS: readonly Beat[] = [
  'arrival',
  'alarm',
  'reckoning',
  'victory',
  'defeat',
]
const EFFECTS: readonly ChoiceEffect[] = [
  'catwalk',
  'service',
  'rescue',
  'contain',
  'spare',
  'press',
  'finish',
]
const STATUSES = ['guarded', 'suppressed', 'marked', 'sealed']

/** Stable JSON: object keys sorted, undefined dropped. */
export function canonicalJson(value: unknown): string {
  if (value === null || typeof value !== 'object') return JSON.stringify(value)
  if (Array.isArray(value))
    return (
      '[' + value.map((item) => canonicalJson(item ?? null)).join(',') + ']'
    )
  const entries = Object.entries(value as Record<string, unknown>)
    .filter(([, v]) => v !== undefined)
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
  return (
    '{' +
    entries
      .map(([k, v]) => JSON.stringify(k) + ':' + canonicalJson(v))
      .join(',') +
    '}'
  )
}
function hash32(text: string, seed: number): string {
  let h = seed >>> 0
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i)
    h = Math.imul(h, 16777619) >>> 0
  }
  return h.toString(16).padStart(8, '0')
}
/** Version 1 used a single FNV-1a word over the same canonical payload. */
export const checksumV1 = (payload: unknown) =>
  hash32(canonicalJson(payload), 2166136261)
export function saveChecksum(payload: Omit<EvtSave, 'checksum'>): string {
  const text = canonicalJson(payload)
  return hash32(text, 2166136261) + hash32(text, 0x9e3779b9)
}

/** Plain deep copy. The store passes Vue reactive proxies, which
 * structuredClone refuses, so saves copy through JSON (the save format). */
const plainCopy = <T>(value: T): T => JSON.parse(JSON.stringify(value)) as T

export function createSave(input: {
  slot: EvtSaveSlot
  perspective: Perspective
  leadSignature: string
  foilSignature?: string | null
  stage: StageDraft | null
  state: TrainingState
  story: StoryRun
  savedAt?: string
}): EvtSave {
  const payload: Omit<EvtSave, 'checksum'> = {
    kind: EVT_SAVE_KIND,
    version: EVT_SAVE_VERSION,
    slot: input.slot,
    mode: input.stage ? 'oneshot' : 'story',
    savedAt: input.savedAt ?? new Date().toISOString(),
    perspective: input.perspective,
    leadSignature: input.leadSignature as SignaturePowerId,
    ...(input.foilSignature &&
    (!input.stage || isCrossfireFoilStage(input.stage))
      ? { foilSignature: input.foilSignature as SignaturePowerId }
      : {}),
    stage: input.stage ? plainCopy(input.stage) : null,
    state: plainCopy(input.state),
    story: plainCopy(input.story),
  }
  return { ...payload, checksum: saveChecksum(payload) }
}
export const serializeSave = (save: EvtSave) => JSON.stringify(save)

/** v1 was the pre-power battle shape: no mode, no trigger history, and
 * units without tactical roles. Migration keeps those units on the original
 * default profile rather than inventing HP or powers mid-battle. */
function migrateV1(raw: Record<string, unknown>): LoadResult {
  const { checksum, ...rest } = raw
  if (typeof checksum !== 'string' || checksumV1(rest) !== checksum)
    return {
      ok: false,
      reason: 'Version 1 checksum mismatch: save was edited.',
    }
  const state = rest.state as TrainingState | undefined
  const story = rest.story as StoryRun | undefined
  if (
    !state ||
    typeof state !== 'object' ||
    !story ||
    typeof story !== 'object'
  )
    return { ok: false, reason: 'Version 1 save is missing its battle.' }
  const fired = [
    ...(Array.isArray(story.seen) ? story.seen : []).map(
      (beat) => 'story:' + beat,
    ),
    ...(Number.isInteger(state.turn) && state.turn >= 3 ? ['fire-alarm'] : []),
  ]
  const payload = {
    ...rest,
    version: EVT_SAVE_VERSION,
    mode: rest.stage ? 'oneshot' : 'story',
    stage: rest.stage ?? null,
    state: { ...state, fired },
  } as Omit<EvtSave, 'checksum'>
  return validateSave({ ...payload, checksum: saveChecksum(payload) }, true)
}

/** Parse, migrate and verify a stored save. Never throws. */
export function loadSave(raw: unknown): LoadResult {
  let data: unknown = raw
  if (typeof raw === 'string') {
    try {
      data = JSON.parse(raw)
    } catch {
      return { ok: false, reason: 'Save data is not readable JSON.' }
    }
  }
  if (!data || typeof data !== 'object' || Array.isArray(data))
    return { ok: false, reason: 'Save data is empty or malformed.' }
  const record = data as Record<string, unknown>
  if (record.kind !== EVT_SAVE_KIND)
    return { ok: false, reason: 'This is not an Every Villain Tactics save.' }
  if (record.version === 1) return migrateV1(record)
  if (typeof record.version !== 'number' || record.version > EVT_SAVE_VERSION)
    return { ok: false, reason: 'Save comes from a newer or unknown version.' }
  if (record.version !== EVT_SAVE_VERSION)
    return { ok: false, reason: 'Unsupported save version.' }
  const { checksum, ...payload } = record
  if (checksum !== saveChecksum(payload as Omit<EvtSave, 'checksum'>))
    return {
      ok: false,
      reason: 'Checksum mismatch: save was edited or corrupted.',
    }
  return validateSave(record as unknown as EvtSave, false)
}

const isInt = (value: unknown, min: number, max: number) =>
  Number.isInteger(value) &&
  (value as number) >= min &&
  (value as number) <= max
const isBool = (value: unknown) => typeof value === 'boolean'
function isCell(value: unknown, state: TrainingState): boolean {
  const p = value as Point
  return (
    !!p &&
    typeof p === 'object' &&
    isInt(p.x, 0, 99) &&
    isInt(p.y, 0, 99) &&
    inside(state.map, p) &&
    !tileAt(state.map, p).wall
  )
}
const optionalCell = (value: unknown, state: TrainingState) =>
  value === undefined || value === null || isCell(value, state)

/** Fields fixed when the battle starts. A save may not change them. */
const IMMUTABLE: readonly (keyof Unit)[] = [
  'identity',
  'team',
  'maxHp',
  'henchmanName',
  'lairMastermind',
  'henchmanType',
  'lieutenantName',
  'signatureBoss',
  'role',
  'weapon',
  'aim',
  'reach',
  'mobility',
  'defense',
  'power',
]
const MUTABLE = new Set<string>([
  'id',
  'x',
  'y',
  'hp',
  'ap',
  'moved',
  'fired',
  'overwatch',
  'statuses',
  'burrowTarget',
  'cinderTarget',
  'magicCrewTarget',
  'magicCrewRule',
  'techCrewTarget',
  'techCrewActive',
  'alienCrewTarget',
  'alienCrewCounter',
  'alienCrewActive',
  'alienCrewLink',
  'psychicCrewTarget',
  'psychicCrewCounter',
  'psychicCrewActive',
  'hushTarget',
  'mutantCrewTarget',
  'mutantCrewActive',
  'jingleMutedUntil',
  'errorTarget',
  'countdownMid',
  'countdownFinish',
  'drytapTarget',
  'drytapSlick',
  'phaseTarget',
  'phaseVictim',
  'windupRewinding',
  'crewDefected',
  'seismicTarget',
  'seismicChargeHp',
  'signatureTarget',
  'signatureCounter',
  'signatureChargeHp',
  'signatureCooldown',
  'signatureSupportUsed',
  'powerCooldown',
  'powerSpent',
])

/** Field state must be reachable from the rules: prop HP within range,
 * fire only on open ground and never extinguished at its origins, weak floors
 * fallen exactly when their round passed, waves resolved exactly when due. */
function checkField(
  state: TrainingState,
  rules: StageRules,
  stage: StageDraft,
): string | null {
  const field = state.field
  if (!field || typeof field !== 'object')
    return 'Stage field state is missing.'
  if (
    Object.keys(field).sort().join() !==
    'collapsed,fire,fireNext,held,props,reinforced,sealed'
  )
    return 'Stage field state has unexpected fields.'
  if (
    !Array.isArray(field.props) ||
    field.props.length !== rules.props.length ||
    !field.props.every(
      (p, i) =>
        p &&
        Object.keys(p).sort().join() === 'hp,id' &&
        p.id === rules.props[i]!.id &&
        isInt(p.hp, 0, rules.props[i]!.hp),
    )
  )
    return 'Prop damage is invalid.'
  const open = (p: unknown) => {
    const q = p as Point
    return (
      !!q &&
      typeof q === 'object' &&
      Object.keys(q).sort().join() === 'x,y' &&
      isInt(q.x, 0, 99) &&
      isInt(q.y, 0, 99) &&
      inside(stage.map, q) &&
      !tileAt(stage.map, q).wall
    )
  }
  const origins = rules.hazards.filter((h) => h.kind === 'fire')
  if (
    !Array.isArray(field.fire) ||
    !field.fire.every(open) ||
    new Set(field.fire.map((p) => p.x + ',' + p.y)).size !==
      field.fire.length ||
    field.fire.length > Math.max(FIRE_CAP, origins.length) ||
    !origins.every((o) => field.fire.some((p) => p.x === o.x && p.y === o.y))
  )
    return 'Fire spread is invalid.'
  if (field.fireNext !== null && !open(field.fireNext))
    return 'Fire warning is invalid.'
  const active = state.phase === 'active'
  const floors = rules.hazards.filter((h) => h.kind === 'collapse')
  if (
    !Array.isArray(field.collapsed) ||
    new Set(field.collapsed).size !== field.collapsed.length ||
    !floors.every(
      (h) =>
        field.collapsed.includes(h.id) === h.round! < state.turn ||
        (!active && h.round === state.turn),
    ) ||
    !field.collapsed.every((id) => floors.some((h) => h.id === id))
  )
    return 'Collapsed floors do not match the round.'
  const resolved = [
    ...(Array.isArray(field.reinforced) ? field.reinforced : [null]),
    ...(Array.isArray(field.sealed) ? field.sealed : [null]),
  ]
  const due = dueWaveIds(rules, state.turn)
  const surely = dueWaveIds(rules, state.turn - 1)
  if (
    resolved.some((id) => typeof id !== 'string') ||
    new Set(resolved).size !== resolved.length ||
    !resolved.every((id) => due.includes(id as string)) ||
    !(active ? due : surely).every((id) => resolved.includes(id))
  )
    return 'Reinforcement waves do not match the round.'
  const holdRounds =
    rules.victory.kind === 'hold-zone' ? rules.victory.rounds : 0
  if (!isInt(field.held, 0, holdRounds)) return 'Hold-zone progress is invalid.'
  return null
}

function reject(reason: string): LoadResult {
  return { ok: false, reason }
}
function validateSave(save: EvtSave, migrated: boolean): LoadResult {
  if (!EVT_SAVE_SLOTS.includes(save.slot)) return reject('Unknown save slot.')
  if (!PERSPECTIVES.includes(save.perspective))
    return reject('Unknown story perspective.')
  if (
    typeof save.savedAt !== 'string' ||
    Number.isNaN(Date.parse(save.savedAt))
  )
    return reject('Save timestamp is invalid.')
  if (!IDENTITY_ARCS.some((arc) => arc.signature === save.leadSignature))
    return reject('Squad lead is not one of the canonical 48.')
  if (save.mode !== (save.stage ? 'oneshot' : 'story'))
    return reject('Save mode does not match its stage.')
  if (save.stage && stageProblems(save.stage).length)
    return reject('One-shot stage fails studio validation.')

  const state = save.state
  if (!state || typeof state !== 'object' || !Array.isArray(state.units))
    return reject('Battle state is missing.')
  const rules = rulesFor(save.stage)
  if (canonicalJson(state.rules ?? null) !== canonicalJson(rules))
    return reject('Stage rules do not match the mission.')
  const fieldProblem = rules ? checkField(state, rules, save.stage!) : null
  if (fieldProblem) return reject(fieldProblem)
  if (!rules && state.field !== undefined)
    return reject('Stage field state without stage rules.')
  const expectedMap = save.stage
    ? fieldMap(save.stage.map, rules, state.field)
    : FIRST_BELL_MAP
  if (canonicalJson(state.map) !== canonicalJson(expectedMap))
    return reject('Battlefield terrain does not match the mission.')
  if (state.stageId !== (save.stage?.id ?? null))
    return reject('Stage id does not match.')
  if (state.turnLimit !== (save.stage?.turnLimit ?? null))
    return reject('Turn limit does not match the mission.')
  if (!isInt(state.seed, 1, 0xffffffff)) return reject('RNG state is invalid.')
  if (!isInt(state.turn, 1, (state.turnLimit ?? 300) + 1))
    return reject('Turn counter is out of range.')
  if (state.damageTaken !== undefined && !isInt(state.damageTaken, 0, 1000000))
    return reject('Squad damage history is invalid.')
  if (!['active', 'victory', 'defeat'].includes(state.phase))
    return reject('Battle phase is invalid.')
  if (!['move', 'fire', 'power'].includes(state.mode))
    return reject('Command mode is invalid.')
  if (state.hover !== null && !isInt(state.hover?.x, 0, 99))
    return reject('Hover cell is invalid.')
  if (
    typeof state.log !== 'string' ||
    state.log.length > 600 ||
    !Array.isArray(state.events) ||
    state.events.length > 6 ||
    !state.events.every((e) => typeof e === 'string' && e.length <= 600)
  )
    return reject('Battle log is malformed.')
  const scriptIds = scriptTriggerIds(save.stage?.script)
  if (
    !Array.isArray(state.fired) ||
    new Set(state.fired).size !== state.fired.length ||
    !state.fired.every(
      (id) =>
        KNOWN_TRIGGERS.includes(id) ||
        PICNIC_KNOWN_TRIGGERS.includes(id) ||
        scriptIds.includes(id),
    )
  )
    return reject('Trigger history is malformed.')
  // A scene is only ever marked seen after it fired.
  if (
    state.fired.some(
      (id) =>
        id.startsWith('seen:scene:') &&
        !state.fired!.includes(id.slice('seen:'.length)),
    )
  )
    return reject('A scene was marked seen before it fired.')
  const flagsAllowed = save.stage?.script
    ? settableFlags(save.stage.script)
    : new Set<string>()
  if (save.stage?.id === 'last-order' && save.leadSignature === 'accident-fire')
    flagsAllowed.add('diner-hood-vented')
  if (
    save.stage?.id === 'ferris-wheel' &&
    save.leadSignature === 'accident-air'
  )
    flagsAllowed.add('wheel-air-bridge')
  if (
    save.stage?.id === 'sunken-street' &&
    save.leadSignature === 'accident-earth'
  )
    flagsAllowed.add('sinkhole-ramp-secured')
  if (
    save.stage?.id === 'unlicensed-rescue' &&
    save.leadSignature === 'accident-birthright'
  )
    flagsAllowed.add('valcourt-cape-pass')
  if (
    save.stage?.id === 'song-that-stopped' &&
    save.leadSignature === 'accident-social'
  )
    flagsAllowed.add('radio-counter-melody')
  const mission = environmentalOrigin(save.stage?.id)
  if (mission) {
    if (save.leadSignature !== mission.lead)
      return reject('This origin requires its canonical lead.')
    flagsAllowed.add(mission.flag)
    const completed = state.flags?.includes(mission.flag) === true
    if (
      (!completed &&
        state.civilians?.some((civilian) => civilian.status === 'rescued')) ||
      completed !==
        state.units.some(
          (unit) =>
            unit.id === 'backdraft' &&
            unit.identity === mission.lead &&
            unit.powerSpent,
        )
    )
      return reject('Origin rescue requires a genuine signature intervention.')
  }
  if (
    Array.isArray(state.flags) &&
    state.flags.includes('diner-hood-vented') &&
    !state.units.some((unit) => unit.id === 'backdraft' && unit.powerSpent)
  )
    return reject('The diner hood was not vented with a signature power.')
  if (
    state.flags?.includes('wheel-air-bridge') &&
    !state.units.some((unit) => unit.id === 'backdraft' && unit.powerSpent)
  )
    return reject(
      'The gondolas were not stabilized with Skyline’s signature power.',
    )
  if (
    state.flags?.includes('sinkhole-ramp-secured') &&
    !state.units.some(
      (unit) =>
        unit.id === 'backdraft' &&
        unit.identity === 'accident-earth' &&
        unit.powerSpent,
    )
  )
    return reject('The sinkhole ramp was not secured with Cornerstone’s power.')
  if (
    state.flags?.includes('valcourt-cape-pass') &&
    !state.units.some(
      (unit) =>
        unit.id === 'backdraft' &&
        unit.identity === 'accident-birthright' &&
        unit.powerSpent,
    )
  )
    return reject('The library escort did not use Valcourt’s signature cape.')
  if (
    state.flags?.includes('radio-counter-melody') &&
    !state.units.some(
      (unit) =>
        unit.id === 'backdraft' &&
        unit.identity === 'accident-social' &&
        unit.powerSpent,
    )
  )
    return reject(
      'The broadcast was not interrupted by Chorus’s counter-melody.',
    )
  if (
    state.flags !== undefined &&
    (!Array.isArray(state.flags) ||
      new Set(state.flags).size !== state.flags.length ||
      !state.flags.every((f) => flagsAllowed.has(f)))
  )
    return reject('Story flags are invalid.')

  // Civilians keep their authored names and tiles; only status may change.
  const authored = save.stage?.civilians ?? []
  if (
    authored.length
      ? !Array.isArray(state.civilians)
      : state.civilians !== undefined
  )
    return reject('Civilian list does not match the mission.')
  if (state.civilians) {
    if (state.civilians.length !== authored.length)
      return reject('Civilian list does not match the mission.')
    for (const [index, civilian] of state.civilians.entries()) {
      const base = authored[index]!
      if (
        Object.keys(civilian).sort().join() !== 'id,name,status,x,y' ||
        civilian.id !== base.id ||
        civilian.name !== base.name ||
        civilian.x !== base.x ||
        civilian.y !== base.y ||
        !['waiting', 'rescued', 'lost'].includes(civilian.status)
      )
        return reject('Civilian ' + String(civilian.id) + ' was forged.')
    }
  }
  if (
    state.fired.some(
      (id) => id.startsWith('picnic:') || id.startsWith('seen:picnic:'),
    ) &&
    save.stage?.scenes !== 'picnic-panic'
  )
    return reject('Picnic scenes fired outside Picnic Panic.')
  // Rebuild the starting roster and compare every immutable unit field.
  // A migrated pre-role battle keeps the legacy roster for its whole life.
  const legacy = state.units.every((unit) => unit.role === undefined)
  if (
    save.foilSignature !== undefined &&
    ((save.stage && !isCrossfireFoilStage(save.stage)) ||
      !isValidFoil(save.foilSignature, save.leadSignature))
  )
    return reject('Rival foil is not a valid canonical opponent.')
  if (
    state.crossfireCast !== undefined &&
    ((state.crossfireCast !== 1 && state.crossfireCast !== 2) ||
      legacy ||
      personalCastFor(save.leadSignature)?.foil !== save.foilSignature ||
      (save.stage && !isCrossfireFoilStage(save.stage)))
  )
    return reject('Personal Crossfire cast does not match the campaign.')
  if (
    state.crossfirePartner !== undefined &&
    (state.crossfireCast !== 2 ||
      !['hero', 'villain'].includes(save.perspective) ||
      !personalPartnerCast(save.leadSignature, state.crossfirePartner))
  )
    return reject('Crossfire partner choice does not match the preset.')
  const reference = trainingState(1, save.stage ?? undefined, {
    lead: save.leadSignature,
    foil: save.foilSignature,
    roles: !legacy,
    crossfireCast: state.crossfireCast,
    crossfirePartner: state.crossfirePartner,
  })
  // Reinforcements join the reference roster only once they have arrived.
  for (const id of state.field?.reinforced ?? []) {
    const unit = rules ? waveUnit(rules, id) : null
    if (!unit) return reject('Unknown reinforcement ' + id + '.')
    reference.units.push(unit)
  }
  if (state.units.length !== reference.units.length)
    return reject('Unit roster does not match the mission.')
  const occupied = new Set<string>()
  for (const unit of state.units) {
    const base = reference.units.find((u) => u.id === unit.id)
    if (!base) return reject('Unknown unit ' + String(unit.id) + '.')
    for (const field of Object.keys(unit))
      if (!MUTABLE.has(field) && !IMMUTABLE.includes(field as keyof Unit))
        return reject('Unexpected unit field ' + field + '.')
    for (const field of IMMUTABLE)
      if (unit[field] !== base[field])
        return reject(base.id + ' has a forged ' + field + '.')
    if (!isInt(unit.hp, 0, unit.maxHp))
      return reject(unit.id + ' HP is invalid.')
    if (!isInt(unit.ap, 0, MAX_ACTION_POINTS))
      return reject(unit.id + ' AP is invalid.')
    if (!isBool(unit.moved) || !isBool(unit.fired) || !isBool(unit.overwatch))
      return reject(unit.id + ' action flags are invalid.')
    if (
      !Array.isArray(unit.statuses) ||
      new Set(unit.statuses).size !== unit.statuses.length ||
      !unit.statuses.every((s) => STATUSES.includes(s))
    )
      return reject(unit.id + ' statuses are invalid.')
    // A fallen unit may lie on a weak floor that later gave way beneath it.
    const onRubble =
      unit.hp === 0 &&
      !!rules?.hazards.some(
        (h) =>
          h.kind === 'collapse' &&
          h.x === unit.x &&
          h.y === unit.y &&
          state.field?.collapsed.includes(h.id),
      )
    if (!onRubble && !isCell(unit, state))
      return reject(unit.id + ' stands off the map or in a wall.')
    if (unit.hp > 0) {
      const at = unit.x + ',' + unit.y
      if (occupied.has(at)) return reject('Two units share a tile.')
      occupied.add(at)
    }
    if (
      unit.phaseVictim != null &&
      !state.units.some((u) => u.id === unit.phaseVictim && u.team === 'squad')
    )
      return reject(unit.id + ' portal victim is invalid.')
    if (unit.windupRewinding !== undefined && !isBool(unit.windupRewinding))
      return reject(unit.id + ' wind-up state is invalid.')
    if (
      unit.crewDefected !== undefined &&
      (unit.crewDefected !== true ||
        unit.hp > 0 ||
        unit.team !== 'rival' ||
        unit.maxHp !== 1 ||
        (save.stage?.lairOwner ? !unit.henchmanName : !unit.henchmanType) ||
        !!unit.lieutenantName)
    )
      return reject(unit.id + ' crew defection is invalid.')
    if (
      unit.magicCrewTarget !== undefined &&
      (!magicCrewKind(unit) ||
        (unit.magicCrewTarget !== null &&
          !(
            Number.isInteger(unit.magicCrewTarget.x) &&
            Number.isInteger(unit.magicCrewTarget.y) &&
            inside(state.map, unit.magicCrewTarget)
          )))
    )
      return reject(unit.id + ' magic crew target is invalid.')
    if (
      unit.magicCrewRule !== undefined &&
      unit.magicCrewRule !== null &&
      (magicCrewKind(unit) !== 'magic-birthright' ||
        !unit.magicCrewTarget ||
        !['fire', 'move', 'guard'].includes(unit.magicCrewRule))
    )
      return reject(unit.id + ' magic crew house rule is invalid.')
    if (
      magicCrewKind(unit) === 'magic-birthright' &&
      unit.magicCrewTarget &&
      !unit.magicCrewRule
    )
      return reject(unit.id + ' magic crew house rule is missing.')
    for (const key of ['mutantCrewTarget', 'mutantCrewActive'] as const) {
      const point = unit[key]
      if (point === undefined) continue
      const kind = mutantCrewKind(unit)
      if (
        !kind ||
        (key === 'mutantCrewActive' &&
          kind !== 'mutant-fire' &&
          kind !== 'mutant-water' &&
          kind !== 'mutant-discipline' &&
          kind !== 'mutant-genius' &&
          kind !== 'mutant-birthright' &&
          kind !== 'mutant-social') ||
        (point !== null && !inside(state.map, point))
      )
        return reject(unit.id + ' mutant crew tile is invalid.')
    }
    for (const key of ['techCrewTarget', 'techCrewActive'] as const) {
      const point = unit[key]
      if (point === undefined) continue
      const kind = techCrewKind(unit)
      if (
        !kind ||
        (key === 'techCrewActive' &&
          kind !== 'tech-earth' &&
          kind !== 'tech-genius') ||
        (point !== null &&
          !(
            Number.isInteger(point.x) &&
            Number.isInteger(point.y) &&
            inside(state.map, point)
          ))
      )
        return reject(unit.id + ' technology crew tile is invalid.')
    }
    for (const key of [
      'alienCrewTarget',
      'alienCrewCounter',
      'alienCrewActive',
    ] as const) {
      const point = unit[key]
      if (point === undefined) continue
      const kind = alienCrewKind(unit)
      if (
        !kind ||
        (key === 'alienCrewActive' &&
          kind !== 'alien-air' &&
          kind !== 'alien-earth') ||
        (key === 'alienCrewCounter' &&
          kind !== 'alien-air' &&
          kind !== 'alien-earth' &&
          kind !== 'alien-birthright' &&
          kind !== 'alien-social') ||
        (point !== null && !inside(state.map, point))
      )
        return reject(unit.id + ' alien crew tile is invalid.')
    }
    if (unit.alienCrewLink != null) {
      const link = unit.alienCrewLink
      if (
        alienCrewKind(unit) !== 'alien-social' ||
        !Array.isArray(link) ||
        link.length !== 2 ||
        link[0] === link[1] ||
        !link.every((id) =>
          state.units.some((hero) => hero.id === id && hero.team === 'squad'),
        )
      )
        return reject(unit.id + ' alien crew link is invalid.')
    }
    if (unit.alienCrewCounter && !unit.alienCrewTarget)
      return reject(unit.id + ' alien crew counter has no warning.')
    if (
      unit.alienCrewTarget &&
      ['alien-air', 'alien-earth', 'alien-birthright', 'alien-social'].includes(
        unit.identity,
      ) &&
      (!unit.alienCrewCounter ||
        (unit.alienCrewCounter.x === unit.alienCrewTarget.x &&
          unit.alienCrewCounter.y === unit.alienCrewTarget.y))
    )
      return reject(unit.id + ' alien crew warning is missing its second tile.')
    for (const key of [
      'psychicCrewTarget',
      'psychicCrewCounter',
      'psychicCrewActive',
    ] as const) {
      const point = unit[key]
      if (point === undefined) continue
      const kind = psychicCrewKind(unit)
      if (
        !kind ||
        (key === 'psychicCrewCounter' && kind !== 'psychic-air') ||
        (key === 'psychicCrewActive' &&
          ![
            'psychic-fire',
            'psychic-air',
            'psychic-water',
            'psychic-social',
          ].includes(kind)) ||
        (point !== null && !inside(state.map, point))
      )
        return reject(unit.id + ' psychic crew tile is invalid.')
    }
    if (unit.psychicCrewCounter && !unit.psychicCrewTarget)
      return reject(unit.id + ' psychic receipt has no warning.')
    if (
      psychicCrewKind(unit) === 'psychic-air' &&
      unit.psychicCrewTarget &&
      (!unit.psychicCrewCounter ||
        (unit.psychicCrewTarget.x === unit.psychicCrewCounter.x &&
          unit.psychicCrewTarget.y === unit.psychicCrewCounter.y))
    )
      return reject(unit.id + ' psychic lift lacks a distinct receipt.')
    if (
      unit.cinderTarget !== undefined &&
      (unit.henchmanType !== 'cinder' ||
        (unit.cinderTarget !== null &&
          !(
            Number.isInteger(unit.cinderTarget.x) &&
            Number.isInteger(unit.cinderTarget.y) &&
            inside(state.map, unit.cinderTarget)
          )))
    )
      return reject(unit.id + ' insured tile is invalid.')
    if (
      unit.hushTarget !== undefined &&
      (unit.henchmanType !== 'hush' ||
        (unit.hushTarget !== null &&
          !(
            Number.isInteger(unit.hushTarget.x) &&
            Number.isInteger(unit.hushTarget.y) &&
            inside(state.map, unit.hushTarget)
          )))
    )
      return reject(unit.id + ' vacuum corridor is invalid.')
    if (
      unit.jingleMutedUntil !== undefined &&
      (unit.henchmanType !== 'jingle' ||
        !isInt(unit.jingleMutedUntil, 0, state.turn))
    )
      return reject(unit.id + ' jingle silence is invalid.')
    if (
      unit.errorTarget !== undefined &&
      (unit.henchmanType !== 'mistake' ||
        (unit.errorTarget !== null &&
          !(
            Number.isInteger(unit.errorTarget.x) &&
            Number.isInteger(unit.errorTarget.y) &&
            inside(state.map, unit.errorTarget)
          )))
    )
      return reject(unit.id + ' error calculation is invalid.')
    if (
      (unit.countdownMid !== undefined || unit.countdownFinish !== undefined) &&
      (unit.henchmanType !== 'countdown' ||
        !optionalCell(unit.countdownMid, state) ||
        !optionalCell(unit.countdownFinish, state) ||
        !!unit.countdownMid !== !!unit.countdownFinish ||
        (unit.countdownMid &&
          unit.countdownFinish &&
          unit.countdownMid.x === unit.countdownFinish.x &&
          unit.countdownMid.y === unit.countdownFinish.y))
    )
      return reject(unit.id + ' countdown route is invalid.')
    for (const point of [unit.drytapTarget, unit.drytapSlick]) {
      if (
        point !== undefined &&
        (unit.henchmanType !== 'drytap' ||
          (point !== null &&
            (!optionalCell(point, state) ||
              !rules?.hazards.some(
                (h) => h.kind === 'water' && h.x === point.x && h.y === point.y,
              ))))
      )
        return reject(unit.id + ' siphon tile is invalid.')
    }
    for (const point of [
      unit.phaseTarget,
      unit.burrowTarget,
      unit.seismicTarget,
      unit.signatureTarget,
      unit.signatureCounter,
    ])
      if (!optionalCell(point, state))
        return reject(unit.id + ' warning tile is invalid.')
    for (const charge of [unit.seismicChargeHp, unit.signatureChargeHp])
      if (charge !== undefined && !isInt(charge, 0, unit.maxHp))
        return reject(unit.id + ' charge is invalid.')
    const power = unit.power ? tacticFor(unit.power) : undefined
    if (power) {
      if (!isInt(unit.powerCooldown, 0, power.cooldown))
        return reject(unit.id + ' power recharge is invalid.')
      const ritualSpent =
        mission &&
        unit.id === 'backdraft' &&
        unit.identity === mission.lead &&
        state.flags?.includes(mission.flag) &&
        unit.powerCooldown === 0
      if (
        !isBool(unit.powerSpent) ||
        (unit.powerSpent && power.cooldown !== 0 && !ritualSpent)
      )
        return reject(unit.id + ' power use is invalid.')
    } else if (
      unit.powerCooldown !== undefined ||
      unit.powerSpent !== undefined
    )
      return reject(unit.id + ' has power state without a power.')
  }
  if (!state.units.some((u) => u.id === state.selected && u.team === 'squad'))
    return reject('Selected unit is not in the squad.')
  if (
    state.impact !== null &&
    !(
      state.units.some((u) => u.id === state.impact?.attacker) &&
      state.units.some((u) => u.id === state.impact?.target) &&
      isBool(state.impact?.hit) &&
      isInt(state.impact?.serial, 0, 1e9)
    )
  )
    return reject('Impact record is invalid.')

  const story = save.story
  if (
    !story ||
    !(story.current === null || BEATS.includes(story.current)) ||
    !Array.isArray(story.seen) ||
    new Set(story.seen).size !== story.seen.length ||
    !story.seen.every((beat) => BEATS.includes(beat)) ||
    !Array.isArray(story.decisions) ||
    story.decisions.length !== story.seen.length ||
    !story.decisions.every((effect) => EFFECTS.includes(effect)) ||
    !(
      story.approach === null || ['catwalk', 'service'].includes(story.approach)
    ) ||
    !isInt(story.civilians, 0, 20) ||
    !isInt(story.evidence, 0, 20) ||
    !isBool(story.mercy) ||
    !isBool(story.completed)
  )
    return reject('Story progress is malformed.')
  if (story.supportActions !== undefined) {
    if (
      save.stage ||
      !['hero', 'villain'].includes(save.perspective) ||
      !Array.isArray(story.supportActions) ||
      story.supportActions.length > 2 ||
      new Set(story.supportActions.map((action) => action?.beat)).size !==
        story.supportActions.length ||
      !story.supportActions.every(
        (action) =>
          action &&
          ['alarm', 'reckoning'].includes(action.beat) &&
          story.seen.includes(action.beat) &&
          ['guarded', 'marked'].includes(action.effect) &&
          state.units.some(
            (unit) =>
              unit.id === action.actor &&
              unit.team === 'squad' &&
              unit.id !== 'backdraft',
          ) &&
          state.units.some(
            (unit) =>
              unit.id === action.target &&
              unit.team === (action.effect === 'guarded' ? 'squad' : 'rival'),
          ),
      )
    )
      return reject('Supporting actor history is invalid.')
  }
  for (const beat of story.seen)
    if (!state.fired.includes('story:' + beat))
      return reject('Story beat ' + beat + ' is missing from trigger history.')
  if (
    story.completed &&
    !story.seen.some((b) => b === 'victory' || b === 'defeat')
  )
    return reject('Story claims an ending that never fired.')
  return { ok: true, save, migrated }
}

export function summarizeSave(save: EvtSave): EvtSaveSummary {
  const lead = IDENTITY_ARCS.find((arc) => arc.signature === save.leadSignature)
  return {
    slot: save.slot,
    mode: save.mode,
    savedAt: save.savedAt,
    lead: lead?.hero.alias ?? save.leadSignature,
    turn: save.state.turn,
    phase: save.state.phase,
    title: save.stage?.title ?? 'First Bell',
  }
}

/** Most recently saved valid slot, for Continue. */
export function latestSave(saves: readonly EvtSave[]): EvtSave | null {
  return (
    [...saves].sort(
      (a, b) =>
        Date.parse(b.savedAt) - Date.parse(a.savedAt) ||
        EVT_SAVE_SLOTS.indexOf(a.slot) - EVT_SAVE_SLOTS.indexOf(b.slot),
    )[0] ?? null
  )
}

export type SaveStorage = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>
/** Storage can be missing or throw (private mode, quota); never crash play. */
export function writeSlot(storage: SaveStorage | null, save: EvtSave): boolean {
  if (!storage) return false
  try {
    storage.setItem(evtSaveKey(save.slot), serializeSave(save))
    return true
  } catch {
    return false
  }
}
/** null means the slot is empty; a failed result explains a rejected save. */
export function readSlot(
  storage: SaveStorage | null,
  slot: EvtSaveSlot,
): LoadResult | null {
  if (!storage) return null
  let raw: string | null
  try {
    raw = storage.getItem(evtSaveKey(slot))
  } catch {
    return { ok: false, reason: 'Browser storage is unavailable.' }
  }
  if (raw === null) return null
  const result = loadSave(raw)
  if (result.ok && result.save.slot !== slot)
    return { ok: false, reason: 'Save was copied from another slot.' }
  return result
}
export function clearSlot(storage: SaveStorage | null, slot: EvtSaveSlot) {
  try {
    storage?.removeItem(evtSaveKey(slot))
  } catch {
    // Nothing to clear when storage is blocked.
  }
}
