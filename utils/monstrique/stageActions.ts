/**
 * MONSTRIQUE on-stage commands (task t-028). One tap on a hotspot looks at
 * it; everything else the hotspot offers (verbs, a held item, romance
 * answers, hanging out and conversation topics) is listed here as large
 * touch options for the popover drawn on the stage at that hotspot. Pure:
 * the scene feeds it the same edition-filtered topic chips, romance answers
 * and friendship it always computed, so nothing reachable before is lost.
 */
import type {
  CaseAction,
  HotelHotspot,
  TopicStatus,
  Verb,
} from '../monstressConvention/prologue'
import type { RomanceChoice } from '../monstressConvention/romance'
import { uiIconArt } from './stageArt'

export type StageOptionKind =
  'held' | 'look' | 'romance' | 'verb' | 'friend' | 'topic'

export interface StageOption {
  id: string
  kind: StageOptionKind
  label: string
  icon: string
  art: string | null
  tag: string | null
  disabled: boolean
  action: CaseAction
  testid: string
}

export interface HotspotOptionInput {
  hotspot: Pick<HotelHotspot, 'id' | 'verbs'>
  held: string | null
  heldLabel: string
  romance: readonly RomanceChoice[]
  friendship: boolean
  chips: ReadonlyArray<{ topic: string; status: TopicStatus }>
  topicLabel: (topic: string) => string
  otherActor: string
}

export const VERB_GLYPHS: Record<Verb, string> = {
  walk: 'kind-icon:map',
  look: 'kind-icon:eye',
  talk: 'kind-icon:book-open',
  take: 'kind-icon:hand',
  use: 'kind-icon:hand',
  photograph: 'kind-icon:camera',
  ask: 'kind-icon:book-open',
  flirt: 'kind-icon:heart',
}

/** Verbs a hotspot shows in its popover: look is the tap, ask is the topics. */
export function popoverVerbs(verbs: readonly Verb[]): Verb[] {
  return verbs.filter((verb) => verb !== 'look' && verb !== 'ask')
}

/**
 * What a single tap does. Empty-handed, it looks. Holding an item it does
 * nothing yet: the popover leads with "Use" so a stray tap never spends it.
 */
export function tapAction(
  hotspot: Pick<HotelHotspot, 'id' | 'verbs'>,
  held: string | null,
): CaseAction | null {
  if (held || !hotspot.verbs.includes('look')) return null
  return { verb: 'look', target: hotspot.id }
}

function art(key: string): string | null {
  return uiIconArt(key)?.src ?? null
}

export function hotspotOptions(input: HotspotOptionInput): StageOption[] {
  const target = input.hotspot.id
  const options: StageOption[] = []
  if (input.held)
    options.push({
      id: 'held',
      kind: 'held',
      label: 'Use ' + input.heldLabel,
      icon: 'kind-icon:gift',
      art: art('item:' + input.held) ?? art('button:use-held'),
      tag: null,
      disabled: false,
      action: { verb: 'use', target, item: input.held },
      testid: 'monstrique-use-held',
    })
  if (input.held && input.hotspot.verbs.includes('look'))
    options.push({
      id: 'look',
      kind: 'look',
      label: 'look',
      icon: VERB_GLYPHS.look,
      art: art('verb:look'),
      tag: null,
      disabled: false,
      action: { verb: 'look', target },
      testid: 'monstrique-option-look',
    })
  for (const choice of input.romance)
    options.push({
      id: 'romance-' + choice.answer,
      kind: 'romance',
      label: choice.label,
      icon: choice.answer === 'yes' ? 'kind-icon:heart' : 'kind-icon:users',
      art: art(
        choice.answer === 'yes' ? 'button:romance-yes' : 'button:romance-no',
      ),
      tag: null,
      disabled: false,
      action: { verb: 'flirt', target, topic: choice.answer },
      testid: 'monstrique-romance-answer',
    })
  for (const verb of popoverVerbs(input.hotspot.verbs))
    options.push({
      id: 'verb-' + verb,
      kind: 'verb',
      label: verb,
      icon: VERB_GLYPHS[verb],
      art: art('verb:' + verb),
      tag: null,
      disabled: false,
      action: { verb, target },
      testid: 'monstrique-verb',
    })
  if (input.friendship)
    options.push({
      id: 'friend',
      kind: 'friend',
      label: 'Hang out',
      icon: 'kind-icon:users',
      art: art('button:hang-out'),
      tag: null,
      disabled: false,
      action: { verb: 'talk', target, topic: 'friend' },
      testid: 'monstrique-hang-out',
    })
  for (const chip of input.chips)
    options.push({
      id: 'topic-' + chip.topic,
      kind: 'topic',
      label: input.topicLabel(chip.topic),
      icon: VERB_GLYPHS.ask,
      art: art('verb:ask'),
      tag:
        chip.status === 'spent'
          ? 'spent'
          : chip.status === 'echo'
            ? input.otherActor + ' asked'
            : null,
      disabled: chip.status === 'spent',
      action: { verb: 'ask', target, topic: chip.topic },
      testid: 'monstrique-topic',
    })
  return options
}
