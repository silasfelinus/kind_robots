/**
 * Recorded clears of maker courses (conductor save-the-plumber t-027). The
 * maker's playtest and the server start a run the same way here, so the
 * buttons of a clear play out the same on both: a course is published on a
 * clear the server has watched, never on the browser's word.
 */
import type { ArcadeGameOptions } from '../types'
import { makerId, toMakerStage, type MakerLevel } from './savePlumberMaker'
import {
  MAKER_REPLAY_MAX_FRAMES,
  makerReplayRandom,
  unpackMakerReplayFrame,
} from './savePlumberMakerReplay'
import { PlumberRun } from './savePlumberPreview'
import { PLUMBER_TIME_RULES } from './savePlumberTimes'

/** A clear stops counting when the physics it was played on change. */
export const MAKER_PROOF_RULES = PLUMBER_TIME_RULES

export function beginMakerRun(
  level: MakerLevel,
  heroine: number,
  look: Partial<ArcadeGameOptions> = {},
): PlumberRun {
  return new PlumberRun(
    {
      sound: { play() {} },
      ...look,
      rng: makerReplayRandom(makerId(level)),
      demo: false,
      hiScore: 0,
      resume: undefined,
    },
    { customLevel: toMakerStage(level), heroine },
  )
}

export type MakerVerdict =
  | { ok: true; ticks: number; exit: 'normal' | 'secret'; deaths: number }
  | { ok: false; reason: string }

const JUDGE_SLICE = 300

/**
 * Play a recorded run; it counts when its last tick is the one that clears.
 * `stillCamera` is hers too: forced scrolling starts from where the view is.
 */
export async function judgeMakerRun(
  level: MakerLevel,
  { heroine, stillCamera }: { heroine: number; stillCamera: boolean },
  frames: readonly number[],
  rest: () => Promise<void> = async () => {},
): Promise<MakerVerdict> {
  if (!frames.length || frames.length > MAKER_REPLAY_MAX_FRAMES)
    return { ok: false, reason: 'That run is empty or too long to check.' }
  const run = beginMakerRun(level, heroine, { stillCamera })
  for (let i = 0; i < frames.length; i++) {
    if (run.mode === 'clear' || run.over)
      return { ok: false, reason: 'The run goes on after its end.' }
    run.update(unpackMakerReplayFrame(frames[i]!))
    if (i % JUDGE_SLICE === JUDGE_SLICE - 1) await rest()
  }
  if (run.mode !== 'clear')
    return { ok: false, reason: 'The run does not reach the finish.' }
  return {
    ok: true,
    ticks: frames.length,
    exit: run.clearedExit,
    deaths: run.deaths,
  }
}
