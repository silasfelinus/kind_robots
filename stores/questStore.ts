// Shared daily, weekly and evergreen quests (utils/quests). Games report what
// the player does with `record`; the board reads `board` and calls `claim`.
// Progress lives in browser storage under the game's quest key, which the
// shared save carries to the player's account.
import { ref } from 'vue'
import { defineStore } from 'pinia'
import { useUserStore } from '~/stores/userStore'
import { gameSaveBySlug } from '~/utils/gameSaves/registry'
import {
  accountStorageKey,
  gameProgressOwner,
} from '~/utils/gameSaves/accountStorage'
import {
  claimQuest,
  questBoard,
  readQuestState,
  recordQuestMetric,
  recordEvergreenReceipt,
  rollQuestState,
} from '~/utils/quests/engine'
import { questBookBySlug, questStorageKey } from '~/utils/quests/registry'
import type { QuestProgress, QuestState } from '~/utils/quests/types'

export const useQuestStore = defineStore('quests', () => {
  const states = ref<Record<string, QuestState>>({})
  const user = useUserStore()
  function scoped(game: string, key: string) {
    if (game === 'zuzu-gamebook' || gameSaveBySlug(game)?.accountScoped)
      return accountStorageKey(gameProgressOwner(user.authenticatedUserId), key)
    const owner = game === 'ruler-hooked' ? user.authenticatedUserId : null
    return owner ? `${key}:account:${owner}` : key
  }

  function storage() {
    try {
      return typeof localStorage === 'undefined' ? null : localStorage
    } catch {
      return null
    }
  }
  function stored(game: string): string | null {
    try {
      return storage()?.getItem(scoped(game, questStorageKey(game))) ?? null
    } catch {
      return null
    }
  }
  /** Re-reads a game's quests from storage, for instance after a restore. */
  function load(game: string): QuestState {
    const state = readQuestState(stored(game), new Date())
    states.value = { ...states.value, [scoped(game, game)]: state }
    return state
  }
  /** For actions: loads on first use and rolls to today, keeping the result. */
  function current(game: string): QuestState {
    const key = scoped(game, game)
    const held = states.value[key]
    if (!held) return load(game)
    const rolled = rollQuestState(held, new Date())
    if (rolled !== held) states.value = { ...states.value, [key]: rolled }
    return rolled
  }
  /** For rendering: the same view without writing state mid-render. */
  function peek(game: string): QuestState {
    const held = states.value[scoped(game, game)]
    return held
      ? rollQuestState(held, new Date())
      : readQuestState(null, new Date())
  }
  function keep(game: string, state: QuestState) {
    states.value = { ...states.value, [scoped(game, game)]: state }
    try {
      storage()?.setItem(
        scoped(game, questStorageKey(game)),
        JSON.stringify(state),
      )
    } catch {
      // Quests still count for this visit when storage is blocked.
    }
  }

  /** A game reports that the player did something `amount` times. */
  function record(game: string, metric: string, amount = 1) {
    if (!questBookBySlug(game)) return
    const before = current(game)
    const after = recordQuestMetric(before, metric, amount, new Date())
    if (after !== before) keep(game, after)
  }

  function recordReceipt(
    game: string,
    receipt: string,
    metrics: readonly string[],
    observedNow = false,
  ) {
    const book = questBookBySlug(game)
    if (!book) return
    const allowed = new Set(book.evergreen.map((quest) => quest.metric))
    const before = current(game)
    const after = recordEvergreenReceipt(
      before,
      receipt,
      metrics.filter((metric) => allowed.has(metric)),
      new Date(),
    )
    if (after !== before) {
      let next = after
      // Historical receipts are lifetime-only; a newly observed transition
      // can also count in the current day/week without bumping lifetime twice.
      if (observedNow) {
        for (const metric of new Set(
          metrics.filter((metric) => allowed.has(metric)),
        )) {
          const bumped = recordQuestMetric(next, metric, 1, new Date())
          next = { ...bumped, evergreen: next.evergreen }
        }
      }
      keep(game, next)
    }
  }

  function snapshot(game: string): QuestState {
    return current(game)
  }

  function restore(game: string, source: unknown) {
    keep(game, readQuestState(source, new Date()))
  }

  function board(game: string): QuestProgress[] {
    const book = questBookBySlug(game)
    return book ? questBoard(book, peek(game), new Date()) : []
  }
  /** Stars earned by the claim; zero when there was nothing to claim. */
  function claim(game: string, questId: string): number {
    const book = questBookBySlug(game)
    if (!book) return 0
    const result = claimQuest(book, current(game), questId, new Date())
    if (result.stars > 0) keep(game, result.state)
    return result.stars
  }
  const stars = (game: string): number =>
    questBookBySlug(game) ? peek(game).stars : 0
  /** Finished quests waiting to be claimed: the number on the menu badge. */
  const claimable = (game: string): number =>
    board(game).filter((row) => row.complete && !row.claimed).length

  return {
    states,
    load,
    record,
    recordReceipt,
    board,
    claim,
    stars,
    claimable,
    snapshot,
    restore,
  }
})
