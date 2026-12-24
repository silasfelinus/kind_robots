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
  MAKER_LINK_MAX,
  MAKER_SAVE_KEY,
  decodeMakerLevel,
  encodeMakerLevel,
  inMakerAreas,
  makerAddRoom,
  makerChangeGadget,
  makerErase,
  makerId,
  makerMove,
  makerPlaceGadget,
  newMakerLevel,
  paintMakerTile,
  makerRectangle,
  makerFloodFill,
  makerCopy,
  makerMirrorStamp,
  makerPaste,
  makerTemplate,
  readMakerLevel,
  resizeMakerLevel,
  type MakerLevel,
  type MakerRect,
  type MakerRoom,
  type MakerStamp,
  type MakerTemplate,
} from '~/utils/arcade/games/savePlumberMaker'
import {
  GADGET_GROUPS,
  gadgetBox,
  gadgetDef,
  gadgetsIn,
  shapeGadget,
  type MakerGadget,
  type MakerGadgetKind,
} from '~/utils/arcade/games/savePlumberMakerCatalog'
import type { MakerFinding } from '~/utils/arcade/games/savePlumberMakerCheck'

/** Which account course a draft is a copy of, and the version it started from. */
export type HostedLink = { code: string; version: number }
type Draft = {
  id: string
  level: MakerLevel
  updated: number
  hosted?: HostedLink
}
export type MakerTool =
  | 'hand'
  | 'brush'
  | 'erase'
  | 'rectangle'
  | 'fill'
  | 'gadget'
  | 'pick'
  | 'select'
  | 'paste'
export type MakerPanel =
  'tools' | 'library' | 'settings' | 'check' | 'courses' | 'reviews'
type Cell = { x: number; y: number }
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
const clone = (level: MakerLevel): MakerLevel =>
  JSON.parse(JSON.stringify(level)) as MakerLevel

function readHostedLink(value: unknown): HostedLink | undefined {
  const link = (value ?? {}) as Record<string, unknown>
  return typeof link.code === 'string' &&
    /^[a-z0-9]{8}$/.test(link.code) &&
    Number.isInteger(link.version)
    ? { code: link.code, version: link.version as number }
    : undefined
}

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
  const tool = ref<MakerTool>('brush')
  /** Selected regions; a new one replaces them unless addRegions is on. */
  const regions = ref<MakerRect[]>([])
  const addRegions = ref(false)
  const selectedGadget = ref<MakerGadgetKind>('pipe')
  const gadgetGroup = ref(GADGET_GROUPS[0]!.name)
  /** The placed gadget whose settings are open. */
  const activeGadget = ref<number | null>(null)
  const hosted = ref<HostedLink | null>(null)
  const findings = ref<MakerFinding[]>([])
  const checked = ref(false)
  const clipboard = ref<MakerStamp | null>(null)
  const transparentPaste = ref(false)
  const selectedGroup = ref('Terrain')
  const palette = ref<'tiles' | 'gadgets'>('tiles')
  const panel = ref<MakerPanel>('tools')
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

  /** Put another level on the bench: its reviews and checks start over. */
  function show(next: MakerLevel) {
    if (next === level.value) return
    level.value = next
    ++reviewRequest
    reviewsBusy.value = false
    reviewSummary.value = blankReviewSummary()
    reviewComment.value = ''
    checked.value = false
    if (activeGadget.value !== null && !next.gadgets?.[activeGadget.value])
      activeGadget.value = null
  }

  /** Open a whole course, leaving the last one's history and selection behind. */
  function open(
    next: MakerLevel,
    from: { draft?: string; imported?: boolean; hosted?: HostedLink } = {},
  ) {
    show(next)
    currentDraft.value = from.draft ?? null
    imported.value = from.imported ?? false
    hosted.value = from.hosted ?? null
    regions.value = []
    activeGadget.value = null
    tool.value = 'brush'
    undoStack.value = []
    redoStack.value = []
    error.value = ''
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
              level: readMakerLevel(candidate.level),
              updated:
                typeof candidate.updated === 'number' ? candidate.updated : 0,
              hosted: readHostedLink(candidate.hosted),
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

  /** Take back a stroke that turned out to be a pinch. */
  function cancelStroke() {
    const before = undoStack.value.pop()
    if (before) show(before)
  }

  function paint(x: number, y: number) {
    show(
      paintMakerTile(
        level.value,
        x,
        y,
        tool.value === 'erase' ? '.' : selectedTile.value,
      ),
    )
  }

  function applyEdit(
    action: (source: MakerLevel) => MakerLevel,
    successMessage: string,
  ): boolean {
    try {
      const next = action(level.value)
      if (next === level.value) return true
      pushUndo()
      show(next)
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

  function select(area: MakerRect, add = addRegions.value) {
    regions.value = add ? [...regions.value, area].slice(-24) : [area]
    message.value =
      regions.value.length > 1
        ? `${regions.value.length} regions selected.`
        : ''
  }

  function isSelected(x: number, y: number): boolean {
    return inMakerAreas(regions.value, x, y)
  }

  function copySelection(): boolean {
    if (!regions.value.length) {
      error.value = 'Select a region first.'
      return false
    }
    try {
      clipboard.value = makerCopy(level.value, regions.value)
      message.value = `Copied ${clipboard.value.width} × ${clipboard.value.height}. Choose STAMP and tap to place it.`
      error.value = ''
      return true
    } catch (cause) {
      error.value =
        cause instanceof Error ? cause.message : 'Cannot copy region.'
      return false
    }
  }

  function eraseSelection(): boolean {
    return (
      regions.value.length > 0 &&
      applyEdit((source) => makerErase(source, regions.value), 'Cleared.')
    )
  }

  function cutSelection(): boolean {
    return copySelection() && eraseSelection()
  }

  function moveSelection(dx: number, dy: number): boolean {
    if (!regions.value.length || (!dx && !dy)) return false
    const areas = regions.value
    if (!applyEdit((source) => makerMove(source, areas, dx, dy), 'Moved.'))
      return false
    regions.value = areas.map((a) => ({
      x1: a.x1 + dx,
      x2: a.x2 + dx,
      y1: a.y1 + dy,
      y2: a.y2 + dy,
    }))
    return true
  }

  const grid = computed(() => ({
    cols: level.value.rows[0]!.length,
    rows: level.value.rows.length,
  }))

  /** The gadget a drag would place, for the grid to preview. */
  function draftGadget(from: Cell, to: Cell): MakerGadget {
    return shapeGadget(selectedGadget.value, from, to, grid.value)
  }

  function placeGadget(from: Cell, to: Cell): boolean {
    const { name } = gadgetDef(selectedGadget.value)
    if (
      !applyEdit(
        (source) => makerPlaceGadget(source, draftGadget(from, to)),
        `${name} placed.`,
      )
    )
      return false
    activeGadget.value = level.value.gadgets!.length - 1
    return true
  }

  function changeGadget(index: number, next: MakerGadget | null): boolean {
    const before = level.value.gadgets?.[index]
    if (!before) return false
    const { name } = gadgetDef(before.kind)
    const done = applyEdit(
      (source) => makerChangeGadget(source, index, next),
      next ? `${name} changed.` : `${name} removed.`,
    )
    if (done && !next) activeGadget.value = null
    return done
  }

  function setGadgetValue(key: string, value: number) {
    const index = activeGadget.value
    const gadget = index === null ? null : level.value.gadgets?.[index]
    if (!gadget) return
    changeGadget(index!, { ...gadget, set: { ...gadget.set, [key]: value } })
  }

  function moveGadget(index: number, dx: number, dy: number): boolean {
    const gadget = level.value.gadgets?.[index]
    if (!gadget || (!dx && !dy)) return false
    const tall = gadgetDef(gadget.kind).shape === 'columns' ? 0 : dy
    return changeGadget(index, {
      ...gadget,
      x: gadget.x + dx,
      x2: gadget.x2 + dx,
      y: gadget.y + tall,
      y2: gadget.y2 + tall,
    })
  }

  /** The smallest gadget over a tile; pressing again steps to the next one. */
  function gadgetAt(x: number, y: number): number | null {
    const over = (level.value.gadgets ?? [])
      .map((gadget, index) => ({ index, box: gadgetBox(gadget) }))
      .filter(
        ({ box }) =>
          x >= box.left && x <= box.right && y >= box.top && y <= box.bottom,
      )
      .sort(
        (a, b) =>
          (a.box.right - a.box.left + 1) * (a.box.bottom - a.box.top + 1) -
          (b.box.right - b.box.left + 1) * (b.box.bottom - b.box.top + 1),
      )
      .map(({ index }) => index)
    if (!over.length) return null
    const held = over.indexOf(activeGadget.value ?? -1)
    return over[(held + 1) % over.length]!
  }

  /** Take the gadget or the tile under a cell into the hand. */
  function pick(x: number, y: number) {
    const found = gadgetAt(x, y)
    activeGadget.value = found
    if (found !== null) {
      const { kind } = level.value.gadgets![found]!
      selectedGadget.value = kind
      gadgetGroup.value = gadgetDef(kind).group
      palette.value = 'gadgets'
      panel.value = 'tools'
      return
    }
    const tile = level.value.rows[y]?.[x]
    if (!tile || tile === '.') return
    chooseTile(tile)
    message.value = 'Tile picked up. Paint with it.'
  }

  function chooseTile(tile: string) {
    selectedTile.value = tile
    palette.value = 'tiles'
    if (!['brush', 'rectangle', 'fill'].includes(tool.value))
      tool.value = 'brush'
    activeGadget.value = null
  }

  function chooseGadget(kind: MakerGadgetKind) {
    selectedGadget.value = kind
    tool.value = 'gadget'
    activeGadget.value = null
    message.value = gadgetDef(kind).help
    error.value = ''
  }

  function stepGadget(by: number) {
    const kinds = GADGET_GROUPS.flatMap(({ name }) =>
      gadgetsIn(name).map(({ kind }) => kind),
    )
    const at = kinds.indexOf(selectedGadget.value)
    const kind = kinds[(at + by + kinds.length) % kinds.length]!
    gadgetGroup.value = gadgetDef(kind).group
    chooseGadget(kind)
  }

  function chooseGadgetGroup(name: string) {
    gadgetGroup.value = name
    chooseGadget(gadgetsIn(name)[0]!.kind)
  }

  /** Build a sealed sub-area with a pipe at `at`; returns rows added above. */
  function addRoom(size: MakerRoom, at: Cell): MakerRect | null {
    let made: ReturnType<typeof makerAddRoom> | undefined
    const done = applyEdit((source) => {
      made = makerAddRoom(source, size, at)
      return made.level
    }, 'Sub-area added. Its pipe is where your cursor was.')
    return done && made ? made.room : null
  }

  async function check() {
    const { checkMakerLevel } =
      await import('~/utils/arcade/games/savePlumberMakerCheck')
    try {
      findings.value = checkMakerLevel(level.value)
    } catch (cause) {
      findings.value = [
        {
          weight: 'stop',
          text:
            cause instanceof Error ? cause.message : 'It cannot be checked.',
        },
      ]
    }
    checked.value = true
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
    open(makerTemplate(name))
    message.value = 'Starter course loaded. Build something new!'
  }

  function undo() {
    const previous = undoStack.value.pop()
    if (!previous) return
    redoStack.value.push(clone(level.value))
    show(previous)
  }

  function redo() {
    const next = redoStack.value.pop()
    if (!next) return
    undoStack.value.push(clone(level.value))
    show(next)
  }

  function resize(cols: number, rows: number): boolean {
    if (cols === grid.value.cols && rows === grid.value.rows) return true
    return applyEdit(
      (source) => resizeMakerLevel(source, cols, rows),
      `Course resized: ${cols} × ${rows} tiles.`,
    )
  }

  function updateSettings(
    patch: Partial<
      Pick<
        MakerLevel,
        | 'title'
        | 'author'
        | 'theme'
        | 'dark'
        | 'snow'
        | 'space'
        | 'autoScroll'
        | 'rules'
      >
    >,
  ) {
    try {
      const next = readMakerLevel({ ...level.value, ...patch })
      if (JSON.stringify(next) === JSON.stringify(level.value)) return
      pushUndo()
      show(next)
      error.value = ''
    } catch (cause) {
      error.value =
        cause instanceof Error ? cause.message : 'Invalid course settings.'
    }
  }

  function newDraft() {
    open(newMakerLevel())
    message.value = 'New course ready.'
  }

  function saveDraft() {
    try {
      level.value = readMakerLevel(level.value)
      const id =
        currentDraft.value ||
        'draft-' +
          Date.now().toString(36) +
          '-' +
          Math.floor(Math.random() * 100000).toString(36)
      const entry: Draft = {
        id,
        level: clone(level.value),
        updated: Date.now(),
        ...(hosted.value ? { hosted: { ...hosted.value } } : {}),
      }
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
    open(clone(found.level), { draft: found.id, hosted: found.hosted })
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
      open(decodeMakerLevel(code), { imported: true })
      message.value = 'Shared course loaded. Play or save a copy to edit.'
      return true
    } catch (cause) {
      error.value =
        cause instanceof Error ? cause.message : 'Invalid share link'
      return false
    }
  }

  /** Open a course kept on an account. Only its builder's copy saves back to it. */
  function openHosted(course: {
    code: string
    version: number
    level: string
    mine: boolean
  }): boolean {
    if (!loadShare(course.level)) return false
    if (course.mine) {
      hosted.value = { code: course.code, version: course.version }
      imported.value = false
    }
    message.value = course.mine
      ? 'Your course is open. SAVE TO ACCOUNT makes a new version.'
      : 'Course opened. Changing it makes your own copy.'
    return true
  }

  /** An account course is gone: copies of it on this device stand alone. */
  function dropHosted(code: string) {
    if (hosted.value?.code === code) hosted.value = null
    for (const draft of drafts.value)
      if (draft.hosted?.code === code) delete draft.hosted
    persist()
  }

  const siteLink = (query: string) =>
    (import.meta.client ? window.location.origin : 'https://kindrobots.org') +
    '/play/save-the-plumber?' +
    query

  function shareUrl(): string {
    const code = encodeMakerLevel(level.value)
    if (code.length > MAKER_LINK_MAX)
      throw new Error('This course is too big for a link.')
    return siteLink('level=' + code)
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
      ++reviewRequest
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
    regions,
    addRegions,
    select,
    isSelected,
    eraseSelection,
    cutSelection,
    moveSelection,
    grid,
    palette,
    selectedGadget,
    gadgetGroup,
    activeGadget,
    draftGadget,
    placeGadget,
    changeGadget,
    setGadgetValue,
    moveGadget,
    pick,
    chooseTile,
    chooseGadget,
    chooseGadgetGroup,
    stepGadget,
    addRoom,
    findings,
    checked,
    check,
    hosted,
    openHosted,
    dropHosted,
    siteLink,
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
    cancelStroke,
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
