import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import { performFetch } from '~/stores/utils'
import { useUserStore } from '~/stores/userStore'
import type {
  ReportDecision,
  ReportFields,
  TimelineReportForReview,
  TimelineReportView,
} from '~/utils/timelineOfEverything/reports'

const URL = '/api/timeline-reports'
const FAILED = 'That did not go through. Please try again.'

export const useTimelineReportStore = defineStore('timelineReports', () => {
  const user = useUserStore()
  const mine = ref<TimelineReportView[]>([])
  const queue = ref<TimelineReportForReview[]>([])
  const queueStatus = ref<ReportDecision>('OPEN')
  const busy = ref(false)
  const error = ref('')
  const signedIn = computed(() => user.isLoggedIn)

  async function ask<T>(path = '', method = 'GET', body?: object) {
    busy.value = true
    error.value = ''
    const answer = await performFetch<T>(URL + path, {
      method,
      ...(body ? { body: JSON.stringify(body) } : {}),
    }).catch(() => null)
    busy.value = false
    if (answer?.success && answer.data) return answer.data
    error.value = answer?.message || FAILED
    return null
  }

  async function loadMine() {
    if (!signedIn.value) return
    mine.value = (await ask<TimelineReportView[]>('/mine')) ?? mine.value
  }

  async function send(report: Partial<ReportFields>, code?: string) {
    const saved = await ask<TimelineReportView>(
      code ? `/${code}` : '',
      code ? 'PATCH' : 'POST',
      report,
    )
    if (saved)
      mine.value = [
        saved,
        ...mine.value.filter((entry) => entry.code !== saved.code),
      ]
    return saved
  }

  async function withdraw(code: string) {
    if (await ask(`/${code}`, 'DELETE'))
      mine.value = mine.value.filter((entry) => entry.code !== code)
  }

  async function loadQueue(status = queueStatus.value) {
    queueStatus.value = status
    queue.value =
      (await ask<TimelineReportForReview[]>(`?status=${status}`)) ?? []
  }

  async function review(code: string, decision: ReportDecision, note: string) {
    if (await ask(`/${code}/review`, 'POST', { decision, note }))
      queue.value = queue.value.filter((entry) => entry.code !== code)
  }

  return {
    mine,
    queue,
    queueStatus,
    busy,
    error,
    signedIn,
    loadMine,
    send,
    withdraw,
    loadQueue,
    review,
  }
})
