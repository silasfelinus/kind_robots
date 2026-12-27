// /utils/forumBotLooks.ts
//
// Finds LoRAs in someone's library that suit a look: style LoRAs whose title
// has one of the look's words in it. Nothing is ever suggested that is not
// really there, and a look with no match gets none.
import { FORUM_BOT_KREA2, type ForumBotLora } from './forumBots'
import type { ResourceFamily } from './resourceFamily'

export type LookModel = {
  id: number
  label: string
  family: ResourceFamily
  isMature: boolean
  isStyle?: boolean
  file?: string
}

const MOST = 3
const STRENGTH = 0.7
/** Checkpoints a LoRA's family may be drawn with when a look names none. */
const HOUSE_CHECKPOINTS = [
  'dreamshaperXL_v21TurboDPMSDE',
  'novaComicXL_v20',
  'arthemyWesternArt_v30',
  'realcartoonPony_v1',
]
const NOT_A_LOOK = /\b(nsfw|hentai|nudes?|naked|sexy|porn|pov|character)\b/i

function words(text: string): string {
  return ` ${text
    .toLowerCase()
    .replace(/[’`]/g, "'")
    .replace(/[^\p{L}\p{N}']+/gu, ' ')
    .trim()} `
}

export function suggestForumBotLook(
  look: { loraTerms?: readonly string[]; checkpoints?: readonly string[] },
  models: {
    checkpoints: readonly LookModel[]
    loras: readonly LookModel[]
  },
  mature: boolean,
): { loras: ForumBotLora[]; checkpoints: number[] } {
  const shown = (model: LookModel) => mature || !model.isMature
  const file = (name: string) =>
    models.checkpoints.find(
      (model) => shown(model) && model.file?.includes(name),
    )
  const named = (look.checkpoints ?? []).flatMap((name) => file(name) ?? [])
  const house = [
    ...named,
    ...HOUSE_CHECKPOINTS.flatMap((name) => file(name) ?? []),
  ]
  const usable = (family: ResourceFamily) =>
    family === 'krea2' || house.some((model) => model.family === family)
  const reach = (family: ResourceFamily) =>
    family === 'krea2' ? 0 : named.some((m) => m.family === family) ? 1 : 2

  const terms = (look.loraTerms ?? []).map(words)
  const found = models.loras
    .filter(
      (model) =>
        model.isStyle &&
        shown(model) &&
        usable(model.family) &&
        !NOT_A_LOOK.test(model.label),
    )
    .flatMap((model) => {
      const title = words(model.label)
      const term = terms.findIndex((entry) => title.includes(entry))
      return term === -1 ? [] : [{ model, term }]
    })
    .sort(
      (a, b) =>
        a.term - b.term ||
        reach(a.model.family) - reach(b.model.family) ||
        a.model.id - b.model.id,
    )
  const picked: LookModel[] = []
  for (const { model } of found) {
    if (picked.length === MOST) break
    const title = words(model.label)
    if (!picked.some((other) => words(other.label) === title)) {
      picked.push(model)
    }
  }
  const drawnWith = picked.flatMap(
    (lora) => house.find((model) => model.family === lora.family) ?? [],
  )
  return {
    loras: picked.map(({ id }) => ({ id, strength: STRENGTH })),
    checkpoints: [
      FORUM_BOT_KREA2,
      ...new Set([...named, ...drawnWith].map((model) => model.id)),
    ],
  }
}
