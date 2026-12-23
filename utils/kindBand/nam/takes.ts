// The owner's own recordings of the Nam Edition script. Each becomes one of the
// three voices; none is ever played in the game as it was spoken.

export const TAKE_FOLDER = 'audio/kind-band/takes'
export const TAKE_LIMIT_BYTES = 12 * 1024 * 1024
export const TAKE_LIMIT_SECONDS = 60

export type HumanTake = {
  line: string
  file: string
  /** When it was recorded, in milliseconds. */
  at: number
  bytes: number
}

export type TakesByLine = Record<string, HumanTake[]>

const NAME = /^(\d{13})-([0-9a-f]{32})\.(webm|m4a|ogg|mp3|wav)$/

export const isTakeFile = (file: string) => NAME.test(file)
export const takeTime = (file: string) => Number(NAME.exec(file)?.[1] ?? 0)

/** The takes that will be used: as many as the line has readings, newest kept. */
export const chosenTakes = (takes: readonly HumanTake[], readings: number) =>
  [...takes].sort((a, b) => b.at - a.at).slice(0, readings)
