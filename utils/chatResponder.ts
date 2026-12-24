// utils/chatResponder.ts
//
// Which local text model answers a chat thread. An administrator may pick one
// for a thread; without a pick the usual model answers. Only models the home
// computer can run now may be picked. The rest are listed so that a downloaded
// model that is not running yet is not a mystery.
import {
  LANGUAGE_MODEL_PICKS,
  PICTURE_OLLAMA_TAGS,
  REVIEWED_OLLAMA_TAGS,
} from './languageModelDiscovery'

export type ChatResponder = {
  model: string
  label: string
  isMature: boolean
  /** Whether the home computer can answer with it now. */
  ready: boolean
  /** Whether it can also answer about a picture. */
  pictures: boolean
}

type ResponderModel = {
  provider: string
  model: string
  label: string
  served: boolean
  isMature: boolean
}

export function responderChoices(
  models: readonly ResponderModel[],
): ChatResponder[] {
  return models.map((row) => ({
    model: row.model,
    label:
      LANGUAGE_MODEL_PICKS.find((pick) => row.label.startsWith(pick.repo + '/'))
        ?.label ??
      REVIEWED_OLLAMA_TAGS.find(({ tag }) => tag === row.model)?.label ??
      row.label,
    isMature: row.isMature,
    ready: row.provider === 'ollama' && row.served,
    pictures: PICTURE_OLLAMA_TAGS.includes(row.model),
  }))
}

/** The picked model, when it can still answer; otherwise the automatic one. */
export function pickedResponder(
  picked: string | null | undefined,
  choices: readonly ChatResponder[],
): string | null {
  return (
    choices.find((choice) => choice.ready && choice.model === picked)?.model ??
    null
  )
}

/** Who answers a talk with a picture in it: the pick when it reads pictures,
 * otherwise the first model here that does. */
export function pictureResponder(
  picked: string | null | undefined,
  choices: readonly ChatResponder[],
): string | null {
  const able = choices.filter((choice) => choice.ready && choice.pictures)
  return (
    able.find((choice) => choice.model === picked)?.model ??
    able[0]?.model ??
    null
  )
}

export function parseResponder(value: unknown): string | null | undefined {
  if (value === null) return null
  return typeof value === 'string' &&
    /^[A-Za-z0-9][A-Za-z0-9._:/-]{0,190}$/.test(value)
    ? value
    : undefined
}
