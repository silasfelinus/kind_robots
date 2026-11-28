import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import { performFetch } from '~/stores/utils'
import { useUserStore } from '~/stores/userStore'
import { useAchievementStore } from '~/stores/achievementStore'
import { PLUMBER_ACHIEVEMENT_CODES } from '~/utils/arcade/games/savePlumberAchievements'
import {
  MAKER_BEST_LIMIT,
  MAKER_TIME_KEY,
  readMakerTimes,
  shouldSaveMakerTime,
} from '~/utils/arcade/games/savePlumberMakerTrial'
import {
  MAKER_SAVE_KEY,
  decodeMakerLevel,
  encodeMakerLevel,
  makerId,
  newMakerLevel,
  paintMakerTile,
  makerRectangle,
  makerFloodFill,
  makerCopy,
  makerMirrorStamp,
  makerPaste,
  makerTemplate,
  resizeMakerLevel,
  validateMakerLevel,
  type MakerLevel,
  type MakerRect,
  type MakerStamp,
  type MakerTemplate,
} from '~/utils/arcade/games/savePlumberMaker'

type Draft = { id: string; level: MakerLevel; updated: number }
type Library = { v: 1; drafts: Draft[] }
export type PlumberReview = {
  id: number
  rating: number
  comment: string | null
  username: string
  updatedAt: string | null
}
export type PlumberReviewSummary = {
  courseId: number | null
  average: number
  count: number
  myRating: number
  myComment: string
  reviews: PlumberReview[]
}
const blankReviewSummary = (): PlumberReviewSummary => ({
  courseId: null,
  average: 0,
  count: 0,
  myRating: 0,
  myComment: '',
  reviews: [],
})
const clone = (level: MakerLevel): MakerLevel => ({
  ...level,
  rows: level.rows.slice(),
  ...(level.autoScroll ? { autoScroll: { ...level.autoScroll } } : {}),
})

export const useSavePlumberMakerStore = defineStore('savePlumberMaker', () => {
  const level = ref<MakerLevel>(newMakerLevel())
  const drafts = ref<Draft[]>([])
  const bestTimes = ref<Record<string, number>>({})
  const userStore = useUserStore()
  const reviewSummary = ref<PlumberReviewSummary>(blankReviewSummary())
  const reviewComment = ref('')
  const ratingBusy = ref(false)
  const reviewsBusy = ref(false)
  let reviewRequest = 0
  const currentDraft = ref<string | null>(null)
  const imported = ref(false)
  const error = ref('')
  const message = ref('')
  const undoStack = ref<MakerLevel[]>([])
  const redoStack = ref<MakerLevel[]>([])
  const selectedTile = ref('#')
  const tool = ref<'brush' | 'rectangle' | 'fill' | 'select' | 'paste'>('brush')
  const selection = ref<MakerRect | null>(null)
  const clipboard = ref<MakerStamp | null>(null)
  const transparentPaste = ref(false)
  const selectedGroup = ref('Terrain')
  const panel = ref<'tools' | 'library' | 'settings' | 'reviews'>('tools')
  const hasChanges = computed(
    () =>
      !currentDraft.value ||
      JSON.stringify(
        drafts.value.find((item) => item.id === currentDraft.value)?.level,
      ) !== JSON.stringify(level.value),
  )
  const courseId = computed(() => makerId(level.value))
  const bestFrames = computed(() => bestTimes.value[courseId.value] ?? null)
  const myRating = computed(() => reviewSummary.value.myRating)
  const ratingAverage = computed(() => reviewSummary.value.average)
  const ratingCount = computed(() => reviewSummary.value.count)
  const reviews = computed(() => reviewSummary.value.reviews)

  function invalidateReviewRequest() {
    ++reviewRequest
    reviewsBusy.value = false
  }

  function readLibrary() {
    if (!import.meta.client) return
    try {
      const raw = JSON.parse(localStorage.getItem(MAKER_SAVE_KEY) || '{}')
      if (raw?.v !== 1 || !Array.isArray(raw.drafts)) return
      drafts.value = raw.drafts.slice(0, 24).flatMap((entry: unknown) => {
        if (!entry || typeof entry !== 'object') return []
        const candidate = entry as Record<string, unknown>
        try {
          if (typeof candidate.id !== 'string' || candidate.id.length > 64)
            return []
          return [
            {
              id: candidate.id,
              level: validateMakerLevel(candidate.level),
              updated:
                typeof candidate.updated === 'number' ? candidate.updated : 0,
            },
          ]
        } catch {
          return []
        }
      })
    } catch {
      error.value = 'Some saved courses could not be read.'
    }
  }

  function readBestTimes() {
    if (!import.meta.client) return
    try {
      bestTimes.value = readMakerTimes(
        JSON.parse(localStorage.getItem(MAKER_TIME_KEY) || '{}'),
      )
    } catch {
      bestTimes.value = {}
    }
  }

  function recordClearTime(frames: number): boolean {
    const id = courseId.value
    if (!shouldSaveMakerTime(bestTimes.value[id], frames)) return false
    bestTimes.value = Object.fromEntries(
      [
        [id, frames],
        ...Object.entries(bestTimes.value).filter(([key]) => key !== id),
      ].slice(0, MAKER_BEST_LIMIT),
    )
    if (import.meta.client) {
      try {
        localStorage.setItem(MAKER_TIME_KEY, JSON.stringify(bestTimes.value))
      } catch {
        error.value = 'Personal best could not be saved on this device.'
      }
    }
    return true
  }

  function persist() {
    if (!import.meta.client) return
    try {
      const data: Library = {
        v: 1,
        drafts: drafts.value,
      }
      localStorage.setItem(MAKER_SAVE_KEY, JSON.stringify(data))
    } catch {
      error.value =
        'Device storage is full or disabled. Use Share to back up this course.'
    }
  }

  function initialize(shareCode?: string) {
    readLibrary()
    readBestTimes()
    if (shareCode) loadShare(shareCode)
  }

  function pushUndo() {
    undoStack.value.push(clone(level.value))
    if (undoStack.value.length > 40) undoStack.value.shift()
    redoStack.value = []
  }

  function beginStroke() {
    pushUndo()
    error.value = ''
    message.value = ''
  }

  function paint(x: number, y: number) {
    const next = paintMakerTile(level.value, x, y, selectedTile.value)
    if (next !== level.value) {
      invalidateReviewRequest()
      reviewSummary.value = blankReviewSummary()
      reviewComment.value = ''
    }
    level.value = next
  }

  function applyEdit(
    action: (source: MakerLevel) => MakerLevel,
    successMessage: string,
  ): boolean {
    try {
      const next = action(level.value)
      if (next === level.value) return true
      pushUndo()
      level.value = next
      invalidateReviewRequest()
      reviewSummary.value = blankReviewSummary()
      reviewComment.value = ''
      message.value = successMessage
      error.value = ''
      return true
    } catch (cause) {
      error.value =
        cause instanceof Error ? cause.message : 'Edit could not be applied.'
      return false
    }
  }

  function rectangle(area: MakerRect): boolean {
    return applyEdit(
      (source) => makerRectangle(source, area, selectedTile.value),
      'Rectangle painted.',
    )
  }

  function flood(x: number, y: number): boolean {
    return applyEdit(
      (source) => makerFloodFill(source, x, y, selectedTile.value),
      'Region filled.',
    )
  }

  function copySelection(): boolean {
    if (!selection.value) {
      error.value = 'Select a region first.'
      return false
    }
    try {
      clipboard.value = makerCopy(level.value, selection.value)
      tool.value = 'paste'
      message.value = `Copied ${clipboard.value.width} × ${clipboard.value.height}. Tap to stamp.`
      error.value = ''
      return true
    } catch (cause) {
      error.value =
        cause instanceof Error ? cause.message : 'Cannot copy region.'
      return false
    }
  }

  function mirrorClipboard(): boolean {
    if (!clipboard.value) return false
    clipboard.value = makerMirrorStamp(clipboard.value)
    tool.value = 'paste'
    message.value = 'Stamp mirrored. Tap to place.'
    error.value = ''
    return true
  }

  function toggleTransparentPaste() {
    if (!clipboard.value) return
    transparentPaste.value = !transparentPaste.value
    tool.value = 'paste'
    message.value = transparentPaste.value
      ? 'Overlay stamp: empty tiles leave terrain intact.'
      : 'Solid stamp: empty tiles replace terrain.'
    error.value = ''
  }

  function pasteAt(x: number, y: number): boolean {
    if (!clipboard.value) {
      error.value = 'Select and copy a region first.'
      return false
    }
    return applyEdit(
      (source) =>
        makerPaste(source, x, y, clipboard.value!, transparentPaste.value),
      transparentPaste.value ? 'Selection overlaid.' : 'Selection stamped.',
    )
  }

  function loadTemplate(name: MakerTemplate) {
    level.value = makerTemplate(name)
    currentDraft.value = null
    imported.value = false
    selection.value = null
    tool.value = 'brush'
    undoStack.value = []
    redoStack.value = []
    invalidateReviewRequest()
    reviewSummary.value = blankReviewSummary()
    reviewComment.value = ''
    message.value = 'Starter course loaded. Build something new!'
    error.value = ''
  }

  function undo() {
    const previous = undoStack.value.pop()
    if (!previous) return
    redoStack.value.push(clone(level.value))
    level.value = previous
    invalidateReviewRequest()
    reviewSummary.value = blankReviewSummary()
    reviewComment.value = ''
  }

  function redo() {
    const next = redoStack.value.pop()
    if (!next) return
    undoStack.value.push(clone(level.value))
    level.value = next
    invalidateReviewRequest()
    reviewSummary.value = blankReviewSummary()
    reviewComment.value = ''
  }

  function resize(cols: number, rows: number): boolean {
    try {
      const next = resizeMakerLevel(level.value, cols, rows)
      if (
        next.rows.length === level.value.rows.length &&
        next.rows[0]!.length === level.value.rows[0]!.length
      )
        return true
      pushUndo()
      level.value = next
      invalidateReviewRequest()
      reviewSummary.value = blankReviewSummary()
      reviewComment.value = ''
      message.value = `Course resized: ${cols} × ${rows} tiles.`
      error.value = ''
      return true
    } catch (cause) {
      error.value =
        cause instanceof Error ? cause.message : 'Cannot resize this course.'
      return false
    }
  }

  function updateSettings(
    patch: Partial<
      Pick<
        MakerLevel,
        'title' | 'author' | 'theme' | 'dark' | 'snow' | 'space' | 'autoScroll'
      >
    >,
  ) {
    try {
      const next = validateMakerLevel({ ...level.value, ...patch })
      if (JSON.stringify(next) === JSON.stringify(level.value)) return
      pushUndo()
      level.value = next
      invalidateReviewRequest()
      reviewSummary.value = blankReviewSummary()
      reviewComment.value = ''
      error.value = ''
    } catch (cause) {
      error.value =
        cause instanceof Error ? cause.message : 'Invalid course settings.'
    }
  }

  function newDraft() {
    invalidateReviewRequest()
    reviewSummary.value = blankReviewSummary()
    reviewComment.value = ''
    level.value = newMakerLevel()
    selection.value = null
    tool.value = 'brush'
    currentDraft.value = null
    imported.value = false
    undoStack.value = []
    redoStack.value = []
    error.value = ''
    message.value = 'New course ready.'
  }

  function saveDraft() {
    try {
      level.value = validateMakerLevel(level.value)
      const id =
        currentDraft.value ||
        'draft-' +
          Date.now().toString(36) +
          '-' +
          Math.floor(Math.random() * 100000).toString(36)
      const entry = { id, level: clone(level.value), updated: Date.now() }
      drafts.value = [
        entry,
        ...drafts.value.filter((draft) => draft.id !== id),
      ].slice(0, 24)
      currentDraft.value = id
      imported.value = false
      persist()
      message.value = 'Course saved on this device.'
      error.value = ''
      void useAchievementStore().rewardAchievementByCode(
        PLUMBER_ACHIEVEMENT_CODES.maker,
      )
      return true
    } catch (cause) {
      error.value =
        cause instanceof Error ? cause.message : 'Course cannot be saved'
      return false
    }
  }

  function loadDraft(id: string) {
    const found = drafts.value.find((entry) => entry.id === id)
    if (!found) return false
    level.value = clone(found.level)
    selection.value = null
    tool.value = 'brush'
    invalidateReviewRequest()
    reviewSummary.value = blankReviewSummary()
    reviewComment.value = ''
    currentDraft.value = found.id
    imported.value = false
    undoStack.value = []
    redoStack.value = []
    error.value = ''
    message.value = 'Course loaded for editing.'
    return true
  }

  function deleteDraft(id: string) {
    drafts.value = drafts.value.filter((entry) => entry.id !== id)
    if (currentDraft.value === id) currentDraft.value = null
    persist()
  }

  function loadShare(code: string) {
    try {
      level.value = decodeMakerLevel(code)
      selection.value = null
      tool.value = 'brush'
      invalidateReviewRequest()
      reviewSummary.value = blankReviewSummary()
      reviewComment.value = ''
      currentDraft.value = null
      imported.value = true
      undoStack.value = []
      redoStack.value = []
      error.value = ''
      message.value = 'Shared course loaded. Play or save a copy to edit.'
      return true
    } catch (cause) {
      error.value =
        cause instanceof Error ? cause.message : 'Invalid share link'
      return false
    }
  }

  function shareUrl(): string {
    const code = encodeMakerLevel(level.value)
    return (
      (import.meta.client ? window.location.origin : 'https://kindrobots.org') +
      '/play/save-the-plumber?level=' +
      code
    )
  }

  async function copyShareLink(): Promise<boolean> {
    try {
      await navigator.clipboard.writeText(shareUrl())
      message.value = 'Playable course link copied.'
      error.value = ''
      return true
    } catch {
      error.value =
        'Clipboard unavailable. Use the share link field to copy manually.'
      return false
    }
  }

  async function fetchReviews() {
    let code: string
    try {
      code = encodeMakerLevel(level.value)
    } catch {
      invalidateReviewRequest()
      reviewSummary.value = blankReviewSummary()
      return
    }
    const request = ++reviewRequest
    reviewsBusy.value = true
    try {
      const res = await performFetch<PlumberReviewSummary>(
        '/api/plumber-levels/reviews?code=' + encodeURIComponent(code),
      )
      if (request !== reviewRequest || code !== encodeMakerLevel(level.value))
        return
      if (!res.success || !res.data) {
        error.value = res.message || 'Unable to load course reviews.'
        return
      }
      reviewSummary.value = res.data
      reviewComment.value = res.data.myComment
      error.value = ''
    } catch {
      if (request === reviewRequest && code === encodeMakerLevel(level.value))
        error.value = 'Unable to load course reviews. Please try again.'
    } finally {
      if (request === reviewRequest) reviewsBusy.value = false
    }
  }

  async function rate(stars: number): Promise<boolean> {
    if (!Number.isInteger(stars) || stars < 1 || stars > 5) return false
    if (userStore.isGuest) {
      error.value = 'Log in to rate and review this course.'
      return false
    }
    if (ratingBusy.value) return false
    ratingBusy.value = true
    try {
      const code = encodeMakerLevel(level.value)
      const res = await performFetch<PlumberReviewSummary>(
        '/api/plumber-levels/reviews',
        {
          method: 'POST',
          body: JSON.stringify({
            code,
            rating: stars,
            comment: reviewComment.value,
          }),
        },
      )
      if (!res.success || !res.data) {
        error.value = res.message || 'Could not save your review.'
        return false
      }
      if (code === encodeMakerLevel(level.value)) {
        reviewSummary.value = res.data
        message.value = 'Review saved in Kind Robots.'
        error.value = ''
      }
      return true
    } catch (cause) {
      error.value =
        cause instanceof Error ? cause.message : 'Could not save review.'
      return false
    } finally {
      ratingBusy.value = false
    }
  }

  return {
    level,
    drafts,
    bestFrames,
    recordClearTime,
    currentDraft,
    imported,
    error,
    message,
    undoStack,
    redoStack,
    selectedTile,
    selectedGroup,
    tool,
    selection,
    clipboard,
    transparentPaste,
    panel,
    hasChanges,
    courseId,
    myRating,
    reviewSummary,
    reviewComment,
    ratingBusy,
    reviewsBusy,
    ratingAverage,
    ratingCount,
    reviews,
    initialize,
    beginStroke,
    paint,
    rectangle,
    flood,
    copySelection,
    mirrorClipboard,
    toggleTransparentPaste,
    pasteAt,
    loadTemplate,
    resize,
    undo,
    redo,
    updateSettings,
    newDraft,
    saveDraft,
    loadDraft,
    deleteDraft,
    loadShare,
    shareUrl,
    copyShareLink,
    fetchReviews,
    rate,
  }
})
