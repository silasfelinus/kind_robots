import { readRainbowHangar, type RainbowHangar } from './rainbowHangar'
import { isRainbowCheckpoint } from './rainbowPrincessPreview'
import { readRainbowSave, type RainbowSave } from './rainbowLoadouts'
import { RAINBOW_SLOT_COUNT } from './rainbowSaveSlots'
import { MAX_SAVE_BYTES, serializedSaveBytes } from '../saves'

export const MAX_RAINBOW_BACKUP_BYTES = 2 * MAX_SAVE_BYTES + 256

export type RainbowFlightBackup = {
  kind: 'kr-rainbow-flight'
  version: 1
  slot: number
  flight: RainbowSave | null
  hangar: RainbowHangar
}

function fits(value: unknown) {
  const bytes = serializedSaveBytes(value)
  return bytes !== null && bytes <= MAX_SAVE_BYTES
}

function flightBackup(value: unknown): RainbowFlightBackup | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null
  const { kind, version, slot, flight, hangar } = value as Partial<
    Record<keyof RainbowFlightBackup, unknown>
  >
  if (
    kind !== 'kr-rainbow-flight' ||
    version !== 1 ||
    typeof slot !== 'number' ||
    !Number.isInteger(slot) ||
    slot < 0 ||
    slot >= RAINBOW_SLOT_COUNT ||
    !fits(flight) ||
    !fits(hangar) ||
    !hangar ||
    typeof hangar !== 'object' ||
    Array.isArray(hangar) ||
    (hangar as { v?: unknown }).v !== 1
  )
    return null
  const checkpoint =
    flight === null ? null : readRainbowSave(flight, isRainbowCheckpoint)
  if (flight !== null && !checkpoint) return null
  const locker = readRainbowHangar(hangar)
  if (
    !checkpoint &&
    !Object.keys(locker.medals).length &&
    !locker.upgrades.length &&
    !locker.callSign
  )
    return null
  return { kind, version, slot, flight: checkpoint, hangar: locker }
}

export function parseRainbowFlightBackup(
  text: string,
): RainbowFlightBackup | null {
  if (
    text.length > MAX_RAINBOW_BACKUP_BYTES ||
    new TextEncoder().encode(text).byteLength > MAX_RAINBOW_BACKUP_BYTES
  )
    return null
  try {
    return flightBackup(JSON.parse(text))
  } catch {
    return null
  }
}

export function makeRainbowFlightBackup(
  slot: number,
  flight: unknown,
  hangar: unknown,
): RainbowFlightBackup | null {
  return flightBackup({
    kind: 'kr-rainbow-flight',
    version: 1,
    slot,
    flight: flight ?? null,
    hangar,
  })
}
