import type { SignaturePowerId } from '../cometAcademy/specialPowers'
import {
  SF_COUNTER_TEXT,
  type SfActivityId,
  type SfThreatCounter,
} from './locations'

const AFFINITY_COUNTERS = {
  fire: 'commit',
  air: 'precision',
  earth: 'attribute',
  water: 'unarmored',
  discipline: 'clash',
  genius: 'armor',
  birthright: 'solo',
  social: 'backup',
} as const satisfies Record<string, SfThreatCounter>

const MINOR_COUNTERS: Record<SfActivityId, SfThreatCounter> = {
  networking: 'backup',
  villain: 'commit',
  patrol: 'precision',
  training: 'attribute',
  research: 'armor',
  unknown: 'unarmored',
  'last-call': 'solo',
}

export function sfHenchmanCounter(
  npc: SignaturePowerId | null,
  lane: SfActivityId,
): SfThreatCounter {
  if (!npc) return MINOR_COUNTERS[lane]
  const affinity = npc.split('-')[1] as keyof typeof AFFINITY_COUNTERS
  return AFFINITY_COUNTERS[affinity]
}

export function sfHenchmanCounterText(counter: SfThreatCounter): string {
  return `Clear 1 extra threat if the ${SF_COUNTER_TEXT[counter]}.`
}
