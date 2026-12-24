import { computed, reactive, ref } from 'vue'
import { defineStore } from 'pinia'
import { performFetch } from '~/stores/utils'
import { useSavePlumberMakerStore } from '~/stores/savePlumberMakerStore'
import { useUserStore } from '~/stores/userStore'
import {
  decodeMakerLevel,
  encodeMakerLevel,
  makerId,
  type MakerLevel,
} from '~/utils/arcade/games/savePlumberMaker'
import type {
  CourseReport,
  HostedCourse,
  HostedCourseSort,
  OpenedCourse,
  PlumberCourseTag,
} from '~/utils/arcade/games/savePlumberHosting'

/** A finished playtest: the buttons that cleared one exact course. */
export type RecordedClear = {
  course: string
  heroine: number
  /** Whether she played with a still camera. */
  still: boolean
  ticks: number
  replay: string
}
type CoursePage = {
  released: boolean
  more: boolean
  page: number
  courses: HostedCourse[]
}
export type CourseDetails = Partial<
  Pick<HostedCourse, 'summary' | 'spoiler' | 'forkable'> & {
    tags: PlumberCourseTag[]
  }
>

const REPLAY_WAIT = 30_000

/** Maker courses kept on accounts (conductor save-the-plumber t-027). */
export const useSavePlumberCourseStore = defineStore(
  'savePlumberCourse',
  () => {
    const maker = useSavePlumberMakerStore()
    const user = useUserStore()
    const signedIn = computed(
      () => user.authenticatedUserId !== null && !user.isGuest,
    )
    const isAdmin = computed(() => signedIn.value && user.isAdmin)

    const scope = ref<'mine' | 'browse' | 'reports'>('mine')
    const query = reactive<{
      q: string
      theme: number
      tag: '' | PlumberCourseTag
      sort: HostedCourseSort
      uncleared: boolean
    }>({ q: '', theme: 0, tag: '', sort: 'new', uncleared: false })
    const courses = ref<HostedCourse[]>([])
    const page = ref(1)
    const more = ref(false)
    const released = ref(false)
    const reports = ref<CourseReport[]>([])
    const loading = computed(() => busy.value === 'load')
    const busy = ref('')
    const error = ref('')
    const notice = ref('')
    /** The course whose details are open in the panel. */
    const focus = ref<OpenedCourse | null>(null)
    /** The account course on the bench or in play, and the level it was. */
    const current = ref<OpenedCourse | null>(null)
    const lastClear = ref<RecordedClear | null>(null)
    let request = 0

    async function call<T>(
      name: string,
      path: string,
      init: { method?: string; body?: unknown; wait?: number } = {},
    ): Promise<T | null> {
      busy.value = name
      error.value = ''
      const res = await performFetch<T>(
        '/api/plumber-courses' + path,
        {
          method: init.method ?? 'GET',
          ...(init.body ? { body: JSON.stringify(init.body) } : {}),
        },
        1,
        init.wait ?? 10_000,
      )
      busy.value = ''
      if (res.success && res.data !== undefined && res.data !== null)
        return res.data
      error.value = res.message || 'That did not work. Try again.'
      return null
    }

    async function load(wanted = 1) {
      const mine = ++request
      if (scope.value === 'reports') {
        if (!isAdmin.value) scope.value = 'mine'
        else {
          const found = await call<CourseReport[]>('load', '/reports')
          if (found && mine === request) reports.value = found
          return
        }
      }
      if (scope.value === 'mine' && !signedIn.value) {
        courses.value = []
        more.value = false
        return
      }
      const ask = new URLSearchParams({
        scope: scope.value,
        sort: query.sort,
        page: String(wanted),
      })
      if (query.q.trim()) ask.set('q', query.q.trim())
      if (query.theme) ask.set('theme', String(query.theme))
      if (query.tag) ask.set('tag', query.tag)
      if (query.uncleared) ask.set('uncleared', '1')
      const found = await call<CoursePage>('load', '?' + ask)
      if (mine !== request) return
      if (!found) return
      courses.value = found.courses
      page.value = found.page
      more.value = found.more
      released.value = found.released
    }

    function show(next: 'mine' | 'browse' | 'reports') {
      scope.value = next
      focus.value = null
      notice.value = ''
      return load()
    }

    /** Swap a course's card and open details for what the server now holds. */
    function keep(course: OpenedCourse) {
      const at = courses.value.findIndex((c) => c.code === course.code)
      if (at >= 0) courses.value[at] = course
      if (focus.value?.code === course.code) focus.value = course
      if (current.value?.code === course.code) current.value = course
    }

    async function look(code: string, version?: number) {
      const found = await call<OpenedCourse>(
        'look',
        `/${encodeURIComponent(code)}${version ? '?version=' + version : ''}`,
      )
      if (found) focus.value = found
      return found
    }

    /** Fetch a course and put it on the bench. */
    async function openCourse(code: string, version?: number) {
      const found = await call<OpenedCourse>(
        'open',
        `/${encodeURIComponent(code)}${version ? '?version=' + version : ''}`,
      )
      if (!found) return null
      if (!maker.openHosted(found)) {
        error.value = maker.error
        return null
      }
      current.value = found
      return found
    }

    /** The course on the bench, while the level is still the one it holds. */
    const playing = computed(() => {
      const course = current.value
      if (!course || course.opened !== course.version) return null
      return sameLevel(course.level, maker.level) ? course : null
    })
    function sameLevel(code: string, level: MakerLevel): boolean {
      try {
        return makerId(decodeMakerLevel(code)) === makerId(level)
      } catch {
        return false
      }
    }

    /** Save the bench to the account: a new version of its course, or a new one. */
    async function saveToAccount(asNew = false) {
      let level: string
      try {
        level = encodeMakerLevel(maker.level)
      } catch (cause) {
        error.value =
          cause instanceof Error ? cause.message : 'It cannot be saved yet.'
        return null
      }
      const link = asNew ? null : maker.hosted
      const saved = await call<OpenedCourse>(
        'save',
        link ? '/' + link.code : '',
        {
          method: link ? 'PATCH' : 'POST',
          body: link ? { level, from: link.version } : { level },
        },
      )
      if (!saved) return null
      maker.hosted = { code: saved.code, version: saved.version }
      maker.saveDraft()
      current.value = saved
      if (scope.value === 'mine') void load()
      focus.value = saved
      notice.value = saved.published
        ? 'Saved.'
        : `Version ${saved.version} is on your account, private to you.`
      return saved
    }

    async function changeDetails(code: string, details: CourseDetails) {
      const saved = await call<OpenedCourse>('details', '/' + code, {
        method: 'PATCH',
        body: details,
      })
      if (saved) keep(saved)
      return !!saved
    }

    /** The clear on hand, when it is of this course's current version. */
    function clearFor(course: OpenedCourse): RecordedClear | null {
      const clear = lastClear.value
      if (!clear || course.opened !== course.version) return null
      try {
        return makerId(decodeMakerLevel(course.level)) === clear.course
          ? clear
          : null
      } catch {
        return null
      }
    }

    async function publish(course: OpenedCourse, on: boolean) {
      const clear = on && !course.proven ? clearFor(course) : null
      const saved = await call<OpenedCourse & { released: boolean }>(
        'publish',
        `/${course.code}/publish`,
        {
          method: 'POST',
          body: {
            publish: on,
            ...(clear
              ? {
                  heroine: clear.heroine,
                  still: clear.still,
                  replay: clear.replay,
                }
              : {}),
          },
          wait: REPLAY_WAIT,
        },
      )
      if (!saved) return false
      released.value = saved.released
      keep(saved)
      notice.value = !on
        ? 'Private again.'
        : saved.released
          ? 'Published. Players can find it now.'
          : 'Ready to publish. Player courses are not open to the public yet, so only you can see it.'
      return true
    }

    async function fork(code: string) {
      const copy = await call<OpenedCourse>('fork', `/${code}/fork`, {
        method: 'POST',
        body: {},
      })
      if (!copy || !maker.openHosted(copy)) return false
      current.value = copy
      notice.value = 'This copy is yours, and private. Make it different.'
      return true
    }

    async function remove(code: string) {
      const gone = await call<{ code: string }>('delete', '/' + code, {
        method: 'DELETE',
      })
      if (!gone) return false
      courses.value = courses.value.filter((course) => course.code !== code)
      if (focus.value?.code === code) focus.value = null
      if (current.value?.code === code) current.value = null
      maker.dropHosted(code)
      notice.value = 'Deleted from your account.'
      return true
    }

    async function report(code: string, reason: string, detail: string) {
      const sent = await call('report', `/${code}/reports`, {
        method: 'POST',
        body: { reason, detail },
      })
      if (sent) notice.value = 'Thank you. A moderator will look at it.'
      return !!sent
    }

    async function moderate(
      code: string,
      action: 'remove' | 'restore' | 'dismiss',
      note = '',
    ) {
      const done = await call<HostedCourse>('moderate', `/${code}/moderate`, {
        method: 'POST',
        body: { action, note },
      })
      if (!done) return false
      reports.value = reports.value.filter((r) => r.course.code !== code)
      notice.value =
        action === 'remove'
          ? 'Taken down.'
          : action === 'restore'
            ? 'Put back, as a private course.'
            : 'Reports dismissed.'
      return true
    }

    /** Count the start of a run at somebody's course; a miss is not worth a word. */
    function countStart() {
      const course = playing.value
      if (!course || course.mine || !signedIn.value) return
      void performFetch(`/api/plumber-courses/${course.code}/plays`, {
        method: 'POST',
        body: JSON.stringify({ version: course.version }),
      })
    }

    /** Keep a clear for publishing, and send it when the course is somebody's. */
    async function finish(clear: RecordedClear) {
      lastClear.value = clear
      const course = playing.value
      if (!course || course.mine || !signedIn.value) return
      const res = await performFetch<{ best: number }>(
        `/api/plumber-courses/${course.code}/plays`,
        {
          method: 'POST',
          body: JSON.stringify({
            version: course.version,
            heroine: clear.heroine,
            still: clear.still,
            replay: clear.replay,
          }),
        },
        1,
        REPLAY_WAIT,
      )
      if (res.success) {
        if (current.value?.code === course.code) current.value.cleared = true
        notice.value = 'Clear checked and counted.'
      } else notice.value = 'This clear could not be counted.'
    }

    return {
      signedIn,
      isAdmin,
      scope,
      query,
      courses,
      page,
      more,
      released,
      reports,
      loading,
      busy,
      error,
      notice,
      focus,
      current,
      playing,
      lastClear,
      load,
      show,
      look,
      openCourse,
      saveToAccount,
      changeDetails,
      clearFor,
      publish,
      fork,
      remove,
      report,
      moderate,
      countStart,
      finish,
    }
  },
)
