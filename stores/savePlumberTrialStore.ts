import { computed, reactive, ref } from 'vue'
import { defineStore } from 'pinia'
import { performFetch } from '~/stores/utils'
import { useArcadeStore } from '~/stores/arcadeStore'
import { useSavePlumberStore } from '~/stores/savePlumberStore'
import { useUserStore } from '~/stores/userStore'
import type { PlumberBoard } from '~/server/utils/plumberTimes'
import { OVERWORLD } from '~/utils/arcade/games/savePlumberOverworld'
import { PLUMBER_SLUG } from '~/utils/arcade/games/savePlumberSave'
import {
  betterPlumberTime,
  PLUMBER_TIMED_COURSES,
  plumberTimedCourse,
  plumberTimedCourseByKey,
  plumberTimeRecord,
  type PlumberTimedCourse,
} from '~/utils/arcade/games/savePlumberTimes'
import type { PlumberTrialResult } from '~/utils/arcade/games/savePlumberTrial'

const COURSES = PLUMBER_TIMED_COURSES.filter((c) => c.exit === 'normal')

/** Time trials and their boards (conductor save-the-plumber t-108). */
export const useSavePlumberTrialStore = defineStore('savePlumberTrial', () => {
  const arcade = useArcadeStore()
  const plumber = useSavePlumberStore()
  const user = useUserStore()

  const key = ref(COURSES[0]!.key)
  const course = computed(() => plumberTimedCourseByKey(key.value)!)
  const world = computed(() => course.value.world)
  const worlds = OVERWORLD.map(({ world: id, name, plate, special }) => ({
    id,
    name,
    plate,
    label: special ? 'SKY' : String(id),
  }))
  const courses = computed(() => COURSES.filter((c) => c.world === world.value))
  /** The boards of the chosen course: its full run, then any shortcut or cache. */
  const exits = computed(() =>
    PLUMBER_TIMED_COURSES.filter((c) => c.node === course.value.node),
  )

  function choose(next: string) {
    if (plumberTimedCourseByKey(next)) key.value = next
  }
  function chooseWorld(id: number) {
    const first = COURSES.find((c) => c.world === id)
    if (first) key.value = first.key
  }
  function chooseNode(node: string | undefined): boolean {
    const found = plumberTimedCourse(node, 'normal')
    if (found) key.value = found.key
    return !!found
  }

  function record(of: PlumberTimedCourse) {
    return plumberTimeRecord(plumber.file.times, of)
  }

  const signedIn = computed(
    () => user.authenticatedUserId !== null && !user.isGuest,
  )
  const boards = reactive(new Map<string, PlumberBoard>())
  const loading = ref(false)
  const boardError = ref('')
  let boardRequest = 0
  let boardOwner: number | null = null
  const board = computed(() => boards.get(key.value))

  async function fetchBoard() {
    const wanted = key.value
    const owner = user.authenticatedUserId
    const request = ++boardRequest
    boardError.value = ''
    if (owner !== boardOwner) boards.clear()
    boardOwner = owner
    if (!signedIn.value) {
      loading.value = false
      return
    }
    loading.value = true
    const res = await performFetch<PlumberBoard>(
      '/api/plumber-times/board?course=' + encodeURIComponent(wanted),
    )
    if (request !== boardRequest) return
    loading.value = false
    if (res.success && res.data) boards.set(wanted, res.data)
    else boardError.value = 'The board could not load.'
  }

  const running = ref<string>()
  let runOwner: number | null = null
  /** What the cabinet needs for the trial under way, or undefined for the campaign. */
  const setup = computed(() => {
    const asked = plumberTimedCourseByKey(running.value)
    return (
      asked && {
        course: asked.key,
        heroine: plumber.seed,
        best: record(asked)?.trial,
      }
    )
  })
  function begin(wanted: string) {
    running.value = wanted
    runOwner = user.authenticatedUserId
  }
  function leave() {
    running.value = undefined
  }

  const unsent = ref<PlumberTrialResult | null>(null)
  let unsentOwner: number | null = null

  /** Keep a finished trial's best on this file and offer the run to its board. */
  async function finish(finished: PlumberTrialResult) {
    const result = reactive(finished)
    if (runOwner !== user.authenticatedUserId) {
      result.note = 'NOT KEPT: THE ACCOUNT CHANGED MID-RUN'
      return
    }
    const times = betterPlumberTime(
      plumber.file.times,
      result.course,
      'trial',
      result.ticks,
    )
    if (times !== plumber.file.times)
      arcade.recordSave(PLUMBER_SLUG, { ...plumber.file, times })
    if (!signedIn.value) {
      result.note = 'SIGN IN TO JOIN THE BOARD'
      return
    }
    await send(result, runOwner)
  }

  async function send(result: PlumberTrialResult, owner: number | null) {
    result.note = 'CHECKING THE RUN…'
    const res = await performFetch<{
      ticks: number
      rank: number
      best: number
      improved: boolean
    }>(
      '/api/plumber-times/runs',
      {
        method: 'POST',
        body: JSON.stringify({
          course: result.course.key,
          revision: result.revision,
          replay: result.replay,
          expectedAccountId: owner,
        }),
      },
      1,
      30_000,
    )
    if (res.success && res.data) {
      const { rank, improved } = res.data
      result.note = improved
        ? `VERIFIED · YOU ARE NO. ${rank}`
        : `VERIFIED · YOUR BEST HOLDS NO. ${rank}`
      if (unsent.value?.replay === result.replay) unsent.value = null
      if (result.course.key === key.value) void fetchBoard()
      return
    }
    const refused = [400, 401, 403, 404, 409, 422].includes(res.status ?? 0)
    if (refused) {
      result.note =
        res.status === 409
          ? 'COURSE CHANGED: RELOAD THE PAGE'
          : 'NOT ON THE BOARD: THE RUN DID NOT CHECK OUT'
      if (unsent.value?.replay === result.replay) unsent.value = null
      return
    }
    result.note = 'NOT SENT: TRY AGAIN FROM TIME TRIALS'
    unsent.value = result
    unsentOwner = owner
  }

  async function sendAgain() {
    const result = unsent.value
    if (!result) return
    if (unsentOwner !== user.authenticatedUserId) {
      unsent.value = null
      return
    }
    await send(result, unsentOwner)
  }

  return {
    key,
    course,
    world,
    worlds,
    courses,
    exits,
    choose,
    chooseWorld,
    chooseNode,
    record,
    signedIn,
    board,
    loading,
    boardError,
    fetchBoard,
    setup,
    begin,
    leave,
    finish,
    unsent,
    sendAgain,
  }
})
