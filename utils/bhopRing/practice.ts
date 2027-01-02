import { BhopRun } from './run'

export const PRACTICE_RUN_SPEED = 8
export const PRACTICE_HOP_CHAIN = 2
export const PRACTICE_STRAFE_SPEED = 16

export type PracticeStep = 'run' | 'hop' | 'strafe' | 'finish'

export function advancePractice(
  step: PracticeStep,
  hud: { speed: number; chain: number },
): PracticeStep {
  if (step === 'run' && hud.speed >= PRACTICE_RUN_SPEED) return 'hop'
  if (step === 'hop' && hud.chain >= PRACTICE_HOP_CHAIN) return 'strafe'
  if (step === 'strafe' && hud.chain > 0 && hud.speed >= PRACTICE_STRAFE_SPEED)
    return 'finish'
  return step
}

export class PracticeRun extends BhopRun {
  constructor() {
    super(1)
    this.body.vx = 0
    this.body.vz = 0
  }

  override get arena() {
    return 110
  }
}
