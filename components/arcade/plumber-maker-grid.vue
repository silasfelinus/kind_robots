<template>
  <div class="maker-stage">
    <div class="maker-bar" role="toolbar" aria-label="Editing tools">
      <div class="maker-bar-set" role="group" aria-label="Tools">
        <button
          v-for="option in tools"
          :key="option.id"
          type="button"
          :aria-pressed="maker.tool === option.id"
          :title="option.help + ' (' + option.key.toUpperCase() + ')'"
          :disabled="option.id === 'paste' && !maker.clipboard"
          :data-tool="option.id"
          @click="useTool(option.id)"
        >
          <span aria-hidden="true">{{ option.icon }}</span>
          <small>{{ option.label }}</small>
        </button>
      </div>
      <div class="maker-bar-set" role="group" aria-label="History and zoom">
        <button
          type="button"
          :disabled="!maker.undoStack.length"
          title="Undo (Ctrl+Z)"
          @click="maker.undo()"
        >
          <span aria-hidden="true">↶</span><small>UNDO</small>
        </button>
        <button
          type="button"
          :disabled="!maker.redoStack.length"
          title="Redo (Ctrl+Y)"
          @click="maker.redo()"
        >
          <span aria-hidden="true">↷</span><small>REDO</small>
        </button>
        <button type="button" title="Zoom out (-)" @click="zoomBy(1 / 1.25)">
          <span aria-hidden="true">−</span><small>OUT</small>
        </button>
        <button type="button" title="Zoom in (+)" @click="zoomBy(1.25)">
          <span aria-hidden="true">＋</span><small>IN</small>
        </button>
      </div>
      <div
        v-if="maker.tool === 'select' || maker.tool === 'paste'"
        class="maker-bar-set"
        role="group"
        aria-label="Selection"
      >
        <button
          type="button"
          :aria-pressed="maker.addRegions"
          title="Add each new region to the selection (or hold Shift)"
          @click="maker.addRegions = !maker.addRegions"
        >
          <span aria-hidden="true">⊞</span><small>ADD</small>
        </button>
        <button
          type="button"
          title="Copy the selection (Ctrl+C)"
          :disabled="!maker.regions.length"
          @click="maker.copySelection()"
        >
          <span aria-hidden="true">⧉</span><small>COPY</small>
        </button>
        <button
          type="button"
          title="Cut the selection (Ctrl+X)"
          :disabled="!maker.regions.length"
          @click="maker.cutSelection()"
        >
          <span aria-hidden="true">✂</span><small>CUT</small>
        </button>
        <button
          type="button"
          title="Clear the selection (Delete)"
          :disabled="!maker.regions.length"
          @click="maker.eraseSelection()"
        >
          <span aria-hidden="true">⌫</span><small>CLEAR</small>
        </button>
        <button
          type="button"
          title="Turn the copied piece round"
          :disabled="!maker.clipboard"
          @click="maker.mirrorClipboard()"
        >
          <span aria-hidden="true">⇆</span><small>FLIP</small>
        </button>
        <button
          type="button"
          :aria-pressed="maker.transparentPaste"
          title="Keep what is under the empty tiles of a stamp"
          :disabled="!maker.clipboard"
          @click="maker.toggleTransparentPaste()"
        >
          <span aria-hidden="true">◇</span><small>OVERLAY</small>
        </button>
      </div>
    </div>

    <div
      ref="scroller"
      class="maker-grid-scroll kr-scroll"
      :style="{ backgroundImage: backdrop }"
      @scroll="redraw"
      @wheel="onWheel"
    >
      <div :style="{ width: worldW + 'px', height: worldH + 'px' }">
        <canvas
          ref="canvas"
          class="maker-grid"
          tabindex="0"
          role="application"
          aria-label="Course grid. Arrow keys move the cursor, Shift with an arrow moves it eight tiles, Space uses the tool. Two fingers move and zoom."
          :aria-describedby="hintId"
          @pointerdown="onDown"
          @pointermove="onMove"
          @pointerup="onUp"
          @pointercancel="onCancel"
          @contextmenu.prevent
          @keydown="onKey"
        />
      </div>
    </div>

    <div class="maker-status">
      <span aria-live="polite">{{ status }}</span>
      <span :id="hintId" class="maker-hint">{{ hint }}</span>
    </div>
  </div>
</template>

<script setup lang="ts">
import {
  computed,
  nextTick,
  onMounted,
  onUnmounted,
  ref,
  useId,
  watch,
} from 'vue'
import {
  useSavePlumberMakerStore,
  type MakerTool,
} from '~/stores/savePlumberMakerStore'
import {
  MAKER_GROUPS,
  makerBounds,
  makerBrushCells,
  type MakerRect,
} from '~/utils/arcade/games/savePlumberMaker'
import {
  gadgetBox,
  gadgetDef,
  type MakerGadget,
} from '~/utils/arcade/games/savePlumberMakerCatalog'
import { MAKER_TILE_COLORS } from '~/utils/arcade/games/savePlumberMakerColors'
import { readFourButtonPad } from '~/utils/arcade/input'

type Cell = { x: number; y: number }
const emit = defineEmits<{ (event: 'play'): void }>()
const maker = useSavePlumberMakerStore()
const hintId = useId()

const TILE = 24
const tools: {
  id: MakerTool
  icon: string
  label: string
  key: string
  help: string
}[] = [
  {
    id: 'brush',
    icon: '✎',
    label: 'BRUSH',
    key: 'b',
    help: 'Paint tiles by dragging',
  },
  {
    id: 'erase',
    icon: '⌦',
    label: 'ERASE',
    key: 'e',
    help: 'Clear tiles by dragging',
  },
  {
    id: 'rectangle',
    icon: '▣',
    label: 'RECT',
    key: 'r',
    help: 'Drag out a filled rectangle',
  },
  {
    id: 'fill',
    icon: '◈',
    label: 'FILL',
    key: 'f',
    help: 'Fill a connected area',
  },
  {
    id: 'gadget',
    icon: '⚙',
    label: 'GADGET',
    key: 'g',
    help: 'Drag out the chosen gadget',
  },
  {
    id: 'pick',
    icon: '☝',
    label: 'PICK',
    key: 'i',
    help: 'Tap a gadget to change it or drag it, or a tile to paint with it',
  },
  {
    id: 'select',
    icon: '⬚',
    label: 'SELECT',
    key: 's',
    help: 'Drag round a region, then drag the region to move it',
  },
  {
    id: 'paste',
    icon: '▦',
    label: 'STAMP',
    key: 'v',
    help: 'Set the copied piece down',
  },
  {
    id: 'hand',
    icon: '✋',
    label: 'MOVE',
    key: 'h',
    help: 'Drag the view',
  },
]
const GADGET_COLORS: Record<string, string> = {
  Routes: '#ffd76b',
  Rides: '#ffab6b',
  Water: '#7cc8ff',
  Air: '#d4f3ff',
  Timing: '#ff9ad0',
  Light: '#fff3a0',
  Wildwater: '#7df0d2',
}
const tileInfo = Object.fromEntries(
  MAKER_GROUPS.flatMap((group) =>
    group.tiles.map((tile) => [tile.key, tile] as const),
  ),
)

const scroller = ref<HTMLElement | null>(null)
const canvas = ref<HTMLCanvasElement | null>(null)
const zoom = ref(1)
const cursor = ref<Cell>({ x: 3, y: 20 })
/** The first corner of a drag, or of a two-press keyboard shape. */
const anchor = ref<Cell | null>(null)
const cell = computed(() => TILE * zoom.value)
const worldW = computed(() => maker.grid.cols * cell.value)
const worldH = computed(() => maker.grid.rows * cell.value)
const backdrop = computed(() =>
  maker.level.space
    ? 'radial-gradient(ellipse at 70% 30%, #584a98 0%, #101b3d 35%, #040a1b 95%)'
    : `linear-gradient(#07141d8f, #07141dcf), url(/save-the-plumber/maps/world-${maker.level.theme}.webp)`,
)
const status = computed(() => {
  const at = `${cursor.value.x + 1},${cursor.value.y + 1}`
  const { tool } = maker
  if (tool === 'gadget')
    return `${gadgetDef(maker.selectedGadget).name} · ${at}`
  if (tool === 'brush' || tool === 'rectangle' || tool === 'fill')
    return `${tileInfo[maker.selectedTile]?.label ?? 'Tile'} · ${at}`
  return `${tools.find((t) => t.id === tool)!.label} · ${at}`
})
const hint = computed(() =>
  maker.tool === 'gadget'
    ? gadgetDef(maker.selectedGadget).help
    : tools.find((t) => t.id === maker.tool)!.help,
)

let frame = 0
function redraw() {
  if (!frame)
    frame = requestAnimationFrame(() => {
      frame = 0
      draw()
    })
}

function line(ctx: CanvasRenderingContext2D, points: number[]) {
  ctx.beginPath()
  ctx.moveTo(points[0]!, points[1]!)
  for (let i = 2; i < points.length; i += 2)
    ctx.lineTo(points[i]!, points[i + 1]!)
  ctx.stroke()
}

function drawGadget(
  ctx: CanvasRenderingContext2D,
  gadget: MakerGadget,
  active: boolean,
) {
  const def = gadgetDef(gadget.kind)
  const box = gadgetBox(gadget)
  ctx.save()
  ctx.strokeStyle = ctx.fillStyle = GADGET_COLORS[def.group]!
  ctx.lineWidth = active ? 3.5 : 2
  const x = box.left * TILE
  const y = box.top * TILE
  const w = (box.right - box.left + 1) * TILE
  const h = (box.bottom - box.top + 1) * TILE
  if (def.shape === 'line') {
    const ax = (gadget.x + 0.5) * TILE
    const ay = (gadget.y + 0.5) * TILE
    const bx = (gadget.x2 + 0.5) * TILE
    const by = (gadget.y2 + 0.5) * TILE
    ctx.setLineDash(active ? [] : [7, 4])
    line(ctx, [ax, ay, bx, by])
    ctx.setLineDash([])
    ctx.beginPath()
    ctx.arc(ax, ay, 9, 0, Math.PI * 2)
    ctx.stroke()
    ctx.beginPath()
    ctx.arc(bx, by, 6, 0, Math.PI * 2)
    ctx.fill()
  } else {
    ctx.globalAlpha = active ? 0.34 : 0.17
    ctx.fillRect(x, y, w, h)
    ctx.globalAlpha = 1
    ctx.strokeRect(x + 1, y + 1, w - 2, h - 2)
    if (active) ctx.fillRect(x + w - 9, y + h - 9, 9, 9)
  }
  ctx.font = 'bold 14px system-ui'
  ctx.textAlign = 'left'
  ctx.textBaseline = 'top'
  const label = w >= 72 ? `${def.icon} ${def.name}` : def.icon
  const lx = x + 4
  const ly = def.shape === 'line' ? y - 18 : y + 4
  ctx.lineWidth = 3
  ctx.strokeStyle = '#0b1a25'
  ctx.strokeText(label, lx, ly)
  ctx.fillText(label, lx, ly)
  ctx.restore()
}

function outline(ctx: CanvasRenderingContext2D, area: MakerRect, dash = true) {
  const { left, right, top, bottom } = makerBounds([area])
  const w = (right - left + 1) * TILE
  const h = (bottom - top + 1) * TILE
  ctx.fillStyle = 'rgba(145, 221, 247, 0.18)'
  ctx.fillRect(left * TILE, top * TILE, w, h)
  ctx.strokeStyle = '#d8f7ff'
  ctx.lineWidth = 3
  ctx.setLineDash(dash ? [6, 4] : [])
  ctx.strokeRect(left * TILE + 1, top * TILE + 1, w - 2, h - 2)
  ctx.setLineDash([])
}

/** Only the part in view is drawn, so a 240-tile course edits like a short one. */
function draw() {
  const view = scroller.value
  const surface = canvas.value
  const ctx = surface?.getContext('2d')
  if (!view || !surface || !ctx) return
  const w = Math.min(view.clientWidth, Math.ceil(worldW.value))
  const h = Math.min(view.clientHeight, Math.ceil(worldH.value))
  if (!w || !h) return
  const sharp = Math.min(2, window.devicePixelRatio || 1)
  if (surface.width !== Math.round(w * sharp)) surface.width = w * sharp
  if (surface.height !== Math.round(h * sharp)) surface.height = h * sharp
  surface.style.width = w + 'px'
  surface.style.height = h + 'px'
  const ox = Math.max(0, Math.min(view.scrollLeft, worldW.value - w))
  const oy = Math.max(0, Math.min(view.scrollTop, worldH.value - h))
  ctx.setTransform(1, 0, 0, 1, 0, 0)
  ctx.clearRect(0, 0, surface.width, surface.height)
  const scale = zoom.value * sharp
  ctx.setTransform(scale, 0, 0, scale, -ox * sharp, -oy * sharp)
  const { cols, rows } = maker.grid
  const x0 = Math.floor(ox / cell.value)
  const y0 = Math.floor(oy / cell.value)
  const x1 = Math.min(cols, Math.ceil((ox + w) / cell.value))
  const y1 = Math.min(rows, Math.ceil((oy + h) / cell.value))
  ctx.font = 'bold 16px system-ui'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  for (let y = y0; y < y1; y++)
    for (let x = x0; x < x1; x++) {
      const tile = maker.level.rows[y]![x]!
      if (tile === '.') continue
      ctx.fillStyle = MAKER_TILE_COLORS[tile] ?? '#efb7b7'
      ctx.globalAlpha = 0.85
      ctx.fillRect(x * TILE + 1, y * TILE + 1, TILE - 2, TILE - 2)
      ctx.globalAlpha = 1
      ctx.fillStyle = '#1d2938'
      ctx.fillText(
        tileInfo[tile]?.icon ?? tile,
        x * TILE + TILE / 2,
        y * TILE + TILE / 2,
      )
      if (tile === '&') {
        ctx.strokeStyle = 'rgba(251, 213, 157, 0.65)'
        ctx.lineWidth = 1.5
        ctx.setLineDash([5, 3])
        ctx.beginPath()
        ctx.arc(x * TILE + 12, y * TILE + 12, 51, 0, Math.PI * 2)
        ctx.stroke()
        ctx.setLineDash([])
      }
    }
  ctx.lineWidth = 1 / zoom.value
  for (let x = x0; x <= x1; x++) {
    ctx.strokeStyle =
      x % 10 ? 'rgba(240,255,249,0.16)' : 'rgba(240,255,249,0.42)'
    line(ctx, [x * TILE, y0 * TILE, x * TILE, y1 * TILE])
  }
  ctx.strokeStyle = 'rgba(240,255,249,0.16)'
  for (let y = y0; y <= y1; y++)
    line(ctx, [x0 * TILE, y * TILE, x1 * TILE, y * TILE])
  maker.level.gadgets?.forEach((gadget, index) =>
    drawGadget(ctx, preview(gadget, index), index === maker.activeGadget),
  )
  const shift = action === 'move' && anchor.value ? delta() : { x: 0, y: 0 }
  if (maker.tool === 'select')
    for (const area of maker.regions)
      outline(
        ctx,
        {
          x1: area.x1 + shift.x,
          x2: area.x2 + shift.x,
          y1: area.y1 + shift.y,
          y2: area.y2 + shift.y,
        },
        false,
      )
  if (anchor.value && shaping()) {
    if (maker.tool === 'gadget')
      drawGadget(ctx, maker.draftGadget(anchor.value, cursor.value), true)
    else outline(ctx, span())
  }
  if (maker.tool === 'paste' && maker.clipboard) {
    const { width, height } = maker.clipboard
    outline(ctx, {
      x1: cursor.value.x,
      y1: cursor.value.y,
      x2: cursor.value.x + width - 1,
      y2: cursor.value.y + height - 1,
    })
  }
  ctx.strokeStyle = '#fff3b2'
  ctx.lineWidth = 2.5
  ctx.strokeRect(
    cursor.value.x * TILE + 1,
    cursor.value.y * TILE + 1,
    TILE - 2,
    TILE - 2,
  )
}

type Action = '' | 'paint' | 'shape' | 'move' | 'gadget' | 'corner' | 'pan'
let action: Action = ''
const shaping = () => action === 'shape' || action === ''
const span = (): MakerRect => ({
  x1: anchor.value!.x,
  y1: anchor.value!.y,
  x2: cursor.value.x,
  y2: cursor.value.y,
})
const delta = (): Cell => ({
  x: cursor.value.x - anchor.value!.x,
  y: cursor.value.y - anchor.value!.y,
})

/** The gadget being dragged, shown where it would land. */
function preview(gadget: MakerGadget, index: number): MakerGadget {
  if (index !== maker.activeGadget || !anchor.value) return gadget
  const { x, y } = delta()
  if (action === 'corner')
    return { ...gadget, x2: gadget.x2 + x, y2: gadget.y2 + y }
  if (action !== 'gadget') return gadget
  return {
    ...gadget,
    x: gadget.x + x,
    x2: gadget.x2 + x,
    y: gadget.y + y,
    y2: gadget.y2 + y,
  }
}

function clamp({ x, y }: Cell): Cell {
  return {
    x: Math.max(0, Math.min(maker.grid.cols - 1, x)),
    y: Math.max(0, Math.min(maker.grid.rows - 1, y)),
  }
}
function cellAt(event: { clientX: number; clientY: number }): Cell {
  const bounds = canvas.value!.getBoundingClientRect()
  const view = scroller.value!
  return clamp({
    x: Math.floor((event.clientX - bounds.left + view.scrollLeft) / cell.value),
    y: Math.floor((event.clientY - bounds.top + view.scrollTop) / cell.value),
  })
}

/** One press of the current tool. Returns what a drag from here should do. */
function press(at: Cell, more = false): Action {
  const { tool } = maker
  if (tool === 'brush' || tool === 'erase') {
    maker.beginStroke()
    maker.paint(at.x, at.y)
    return 'paint'
  }
  if (tool === 'fill') maker.flood(at.x, at.y)
  else if (tool === 'paste') maker.pasteAt(at.x, at.y)
  else if (tool === 'pick') {
    const held = maker.activeGadget
    const gadget = held === null ? null : maker.level.gadgets?.[held]
    if (gadget && gadgetDef(gadget.kind).shape !== 'point') {
      const box = gadgetBox(gadget)
      const inLine = gadgetDef(gadget.kind).shape === 'line'
      const corner = inLine
        ? { x: gadget.x2, y: gadget.y2 }
        : { x: box.right, y: box.bottom }
      if (Math.abs(at.x - corner.x) <= 1 && Math.abs(at.y - corner.y) <= 1)
        return 'corner'
    }
    if (
      gadget &&
      at.x >= gadgetBox(gadget).left &&
      at.x <= gadgetBox(gadget).right &&
      at.y >= gadgetBox(gadget).top &&
      at.y <= gadgetBox(gadget).bottom
    )
      return 'gadget'
    maker.pick(at.x, at.y)
    if (maker.activeGadget !== null) return 'gadget'
  } else if (tool === 'select' && !more && maker.isSelected(at.x, at.y))
    return 'move'
  else if (tool !== 'hand') return 'shape'
  return ''
}

/** Finish a drag or a second keyboard press. */
function settle(more = false) {
  if (!anchor.value) return
  const { x, y } = delta()
  const { tool } = maker
  if (action === 'shape') {
    if (tool === 'rectangle') maker.rectangle(span())
    else if (tool === 'select') maker.select(span(), more || maker.addRegions)
    else if (tool === 'gadget') maker.placeGadget(anchor.value, cursor.value)
  } else if (action === 'move') maker.moveSelection(x, y)
  else if (action === 'gadget' && maker.activeGadget !== null) {
    if (x || y) maker.moveGadget(maker.activeGadget, x, y)
    else if (tapped === maker.activeGadget)
      maker.pick(cursor.value.x, cursor.value.y)
  } else if (action === 'corner' && maker.activeGadget !== null && (x || y)) {
    const gadget = maker.level.gadgets![maker.activeGadget]!
    maker.changeGadget(maker.activeGadget, {
      ...gadget,
      x2: gadget.x2 + x,
      y2: gadget.y2 + y,
    })
  }
  anchor.value = null
  action = ''
}

const fingers = new Map<number, { x: number; y: number }>()
let stroke = false
let pinch: { gap: number; x: number; y: number } | null = null
let tapped: number | null = null
let last: Cell = { x: 0, y: 0 }

function middle() {
  const [a, b] = [...fingers.values()]
  return {
    gap: Math.max(1, Math.hypot(a!.x - b!.x, a!.y - b!.y)),
    x: (a!.x + b!.x) / 2,
    y: (a!.y + b!.y) / 2,
  }
}
/** Drop what the first finger began when a second one lands. */
function abandon() {
  if (stroke) maker.cancelStroke()
  stroke = false
  anchor.value = null
  action = ''
}

function onDown(event: PointerEvent) {
  canvas.value!.focus({ preventScroll: true })
  canvas.value!.setPointerCapture(event.pointerId)
  fingers.set(event.pointerId, { x: event.clientX, y: event.clientY })
  if (fingers.size === 2) {
    abandon()
    pinch = middle()
    return
  }
  if (fingers.size > 1) return
  if (event.button === 1 || maker.tool === 'hand') {
    event.preventDefault()
    action = 'pan'
    return
  }
  const at = cellAt(event)
  cursor.value = at
  if (event.button === 2) {
    maker.pick(at.x, at.y)
    return
  }
  tapped = maker.activeGadget
  action = press(at, event.shiftKey)
  stroke = action === 'paint'
  anchor.value = action ? at : null
  last = at
  redraw()
}

function onMove(event: PointerEvent) {
  const held = fingers.get(event.pointerId)
  if (!held) {
    if (maker.tool === 'paste') {
      cursor.value = cellAt(event)
      redraw()
    }
    return
  }
  const view = scroller.value!
  if (pinch && fingers.size >= 2) {
    fingers.set(event.pointerId, { x: event.clientX, y: event.clientY })
    const now = middle()
    view.scrollLeft -= now.x - pinch.x
    view.scrollTop -= now.y - pinch.y
    zoomBy(now.gap / pinch.gap, now)
    pinch = now
    return
  }
  if (action === 'pan') {
    view.scrollLeft -= event.clientX - held.x
    view.scrollTop -= event.clientY - held.y
  }
  fingers.set(event.pointerId, { x: event.clientX, y: event.clientY })
  if (!action || action === 'pan') return
  const edge = view.getBoundingClientRect()
  if (event.clientX > edge.right - 20) view.scrollLeft += cell.value
  else if (event.clientX < edge.left + 20) view.scrollLeft -= cell.value
  if (event.clientY > edge.bottom - 20) view.scrollTop += cell.value
  else if (event.clientY < edge.top + 20) view.scrollTop -= cell.value
  const at = cellAt(event)
  if (action === 'paint') {
    const single = maker.selectedTile === '@' || maker.selectedTile === 'G'
    if (single && maker.tool === 'brush') maker.paint(at.x, at.y)
    else
      for (const step of makerBrushCells(last, at)) maker.paint(step.x, step.y)
    last = at
  }
  cursor.value = at
  redraw()
}

function onUp(event: PointerEvent) {
  if (!fingers.delete(event.pointerId)) return
  if (pinch) {
    if (!fingers.size) pinch = null
    return
  }
  if (fingers.size) return
  settle(event.shiftKey)
  action = ''
  stroke = false
  anchor.value = null
  redraw()
}
function onCancel(event: PointerEvent) {
  fingers.delete(event.pointerId)
  if (!fingers.size) pinch = null
  abandon()
  redraw()
}

/** Zoom about a point on screen, or the middle of the view. */
function zoomBy(factor: number, about?: { x: number; y: number }) {
  const view = scroller.value
  if (!view) return
  const next = Math.max(0.3, Math.min(2.5, zoom.value * factor))
  const bounds = view.getBoundingClientRect()
  const px = about ? about.x - bounds.left : view.clientWidth / 2
  const py = about ? about.y - bounds.top : view.clientHeight / 2
  const grown = next / zoom.value
  const left = (view.scrollLeft + px) * grown - px
  const top = (view.scrollTop + py) * grown - py
  zoom.value = next
  void nextTick(() => {
    view.scrollLeft = left
    view.scrollTop = top
    draw()
  })
}
function onWheel(event: WheelEvent) {
  if (!event.ctrlKey && !event.metaKey) return
  event.preventDefault()
  zoomBy(event.deltaY < 0 ? 1.12 : 1 / 1.12, {
    x: event.clientX,
    y: event.clientY,
  })
}

function reveal({ x, y }: Cell, margin = 2) {
  const view = scroller.value
  if (!view) return
  const pad = cell.value * margin
  const left = x * cell.value
  const top = y * cell.value
  if (left - pad < view.scrollLeft) view.scrollLeft = left - pad
  else if (left + cell.value + pad > view.scrollLeft + view.clientWidth)
    view.scrollLeft = left + cell.value + pad - view.clientWidth
  if (top - pad < view.scrollTop) view.scrollTop = top - pad
  else if (top + cell.value + pad > view.scrollTop + view.clientHeight)
    view.scrollTop = top + cell.value + pad - view.clientHeight
}
function go(at: Cell) {
  cursor.value = clamp(at)
  reveal(cursor.value, 5)
  redraw()
}
defineExpose({ go, cursor })

function useTool(next: MakerTool) {
  maker.tool = next
  anchor.value = null
  action = ''
  if (next === 'gadget') maker.palette = 'gadgets'
  else if (next === 'brush' || next === 'rectangle' || next === 'fill')
    maker.palette = 'tiles'
  if (next !== 'pick') maker.activeGadget = null
  redraw()
}

/** Space, Enter or the pad's A: shapes take two presses, everything else one. */
function act() {
  if (anchor.value) {
    settle()
    return redraw()
  }
  const at = { ...cursor.value }
  tapped = null
  action = press(at)
  if (action === 'shape' && !isPointGadget()) anchor.value = at
  else if (action === 'shape') {
    anchor.value = at
    settle()
  } else action = ''
  redraw()
}
const isPointGadget = () =>
  maker.tool === 'gadget' && gadgetDef(maker.selectedGadget).shape === 'point'

function moveCursor(dx: number, dy: number) {
  cursor.value = clamp({ x: cursor.value.x + dx, y: cursor.value.y + dy })
  reveal(cursor.value)
  redraw()
}

const ARROWS: Record<string, [number, number]> = {
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
}
function onKey(event: KeyboardEvent) {
  const key = event.key.toLowerCase()
  if (event.ctrlKey || event.metaKey) {
    const run = {
      z: () => (event.shiftKey ? maker.redo() : maker.undo()),
      y: () => maker.redo(),
      c: () => maker.copySelection(),
      x: () => maker.cutSelection(),
      v: () => maker.pasteAt(cursor.value.x, cursor.value.y),
    }[key]
    if (!run) return
    event.preventDefault()
    run()
    return redraw()
  }
  const arrow = ARROWS[event.key]
  if (arrow) {
    event.preventDefault()
    const [dx, dy] = arrow
    if (event.altKey) {
      if (maker.activeGadget !== null)
        maker.moveGadget(maker.activeGadget, dx, dy)
      else maker.moveSelection(dx, dy)
      return moveCursor(dx, dy)
    }
    const far = event.shiftKey ? 8 : 1
    return moveCursor(dx * far, dy * far)
  }
  if (event.altKey) return
  if (event.code === 'Space' || event.key === 'Enter') {
    event.preventDefault()
    if (event.repeat) return
    return act()
  }
  if (event.key === 'Escape') {
    if (anchor.value) anchor.value = null
    else {
      maker.regions = []
      maker.activeGadget = null
    }
    action = ''
    return redraw()
  }
  if (event.key === 'Delete' || event.key === 'Backspace') {
    event.preventDefault()
    if (maker.activeGadget !== null)
      maker.changeGadget(maker.activeGadget, null)
    else maker.eraseSelection()
    return
  }
  if (key === '+' || key === '=') return zoomBy(1.25)
  if (key === '-') return zoomBy(1 / 1.25)
  if (key === 'p') return emit('play')
  const tool = tools.find((option) => option.key === key)
  if (tool && (tool.id !== 'paste' || maker.clipboard)) useTool(tool.id)
}

/** Shortcuts keep working after a press on a button elsewhere in the maker. */
function onAnyKey(event: KeyboardEvent) {
  const { target } = event
  if (
    event.defaultPrevented ||
    target === canvas.value ||
    (target instanceof HTMLElement && target.closest('input, textarea, select'))
  )
    return
  const shortcut = event.ctrlKey || event.metaKey
  if (shortcut && window.getSelection()?.toString()) return
  if (shortcut || /^[a-oq-z+=-]$/i.test(event.key)) onKey(event)
}

/** A controller edits too: D-pad moves, A uses, B lifts, X and Y change hands. */
let padFrame = 0
let padBefore: Record<string, boolean> = {}
let padWait = 0
let padNow = 0
function pollPad(now: number) {
  padFrame = requestAnimationFrame(pollPad)
  const spent = now - padNow
  padNow = now
  const pad = [...(navigator.getGamepads?.() ?? [])].find((p) => p?.connected)
  if (!pad || document.hidden) return
  const down: Record<string, boolean> = {
    ...readFourButtonPad(pad),
    lb: Boolean(pad.buttons[4]?.pressed),
    rb: Boolean(pad.buttons[5]?.pressed),
    lt: Boolean(pad.buttons[6]?.pressed),
    rt: Boolean(pad.buttons[7]?.pressed),
    back: Boolean(pad.buttons[8]?.pressed),
  }
  const hit = (name: string) => down[name] && !padBefore[name]
  const dx = Number(!!down.right) - Number(!!down.left)
  const dy = Number(!!down.down) - Number(!!down.up)
  const turned = ['left', 'right', 'up', 'down'].some(hit)
  padWait -= spent
  if ((dx || dy) && (turned || padWait <= 0)) {
    padWait = turned ? 260 : 55
    const from = { ...cursor.value }
    moveCursor(dx, dy)
    if (down.a && !hit('a') && stroke)
      for (const step of makerBrushCells(from, cursor.value))
        maker.paint(step.x, step.y)
  }
  if (hit('a')) {
    stroke = maker.tool === 'brush' || maker.tool === 'erase'
    act()
  }
  if (!down.a && padBefore.a) stroke = false
  if (hit('b')) {
    if (anchor.value) {
      anchor.value = null
      action = ''
      redraw()
    } else maker.pick(cursor.value.x, cursor.value.y)
  }
  if (hit('x')) stepTool()
  if (hit('y')) maker.undo()
  if (hit('lb')) stepTile(-1)
  if (hit('rb')) stepTile(1)
  if (hit('lt')) zoomBy(1 / 1.25)
  if (hit('rt')) zoomBy(1.25)
  if (hit('back') && maker.activeGadget !== null)
    maker.changeGadget(maker.activeGadget, null)
  if (hit('start')) emit('play')
  padBefore = down
}
function stepTool() {
  const at = tools.findIndex((option) => option.id === maker.tool)
  let next = at
  do next = (next + 1) % tools.length
  while (
    tools[next]!.id === 'hand' ||
    (tools[next]!.id === 'paste' && !maker.clipboard)
  )
  useTool(tools[next]!.id)
}
function stepTile(by: number) {
  if (maker.tool === 'gadget') return maker.stepGadget(by)
  const all = MAKER_GROUPS.flatMap((group) =>
    group.tiles.map((tile) => ({ key: tile.key, group: group.name })),
  )
  const at = all.findIndex((tile) => tile.key === maker.selectedTile)
  const next = all[(at + by + all.length) % all.length]!
  maker.selectedGroup = next.group
  maker.chooseTile(next.key)
}

let watcher: ResizeObserver | null = null
watch(
  () => [
    maker.level,
    maker.regions,
    maker.activeGadget,
    maker.tool,
    maker.clipboard,
  ],
  () => {
    cursor.value = clamp(cursor.value)
    void nextTick(redraw)
  },
)
function startPosition() {
  const y = maker.level.rows.findIndex((row) => row.includes('@'))
  return { x: maker.level.rows[y]!.indexOf('@'), y }
}
onMounted(() => {
  cursor.value = startPosition()
  if (scroller.value!.clientWidth < 600) zoom.value = 0.85
  watcher = new ResizeObserver(redraw)
  watcher.observe(scroller.value!)
  void nextTick(() => go(cursor.value))
  padFrame = requestAnimationFrame(pollPad)
  window.addEventListener('keydown', onAnyKey)
})
onUnmounted(() => {
  watcher?.disconnect()
  cancelAnimationFrame(frame)
  cancelAnimationFrame(padFrame)
  window.removeEventListener('keydown', onAnyKey)
})
</script>

<style scoped>
.maker-stage {
  display: grid;
  grid-template-rows: auto minmax(0, 1fr) auto;
  min-width: 0;
  min-height: 0;
  background: #0b1a25;
}
.maker-bar {
  display: flex;
  flex-wrap: wrap;
  gap: 0.25rem 0.75rem;
  padding: 0.3rem;
  background: #152a38;
}
.maker-bar-set {
  display: flex;
  gap: 0.2rem;
}
button {
  display: grid;
  place-items: center;
  align-content: center;
  min-width: 2.3rem;
  min-height: 2.3rem;
  padding: 0.15rem 0.3rem;
  font: inherit;
  color: #fff7df;
  background: #25495c;
  border: 1px solid #69949f;
  border-radius: 0.45rem;
  cursor: pointer;
}
button span {
  font-size: 1rem;
  line-height: 1.1;
}
button small {
  font-size: 0.6rem;
  letter-spacing: 0.04em;
}
button:disabled {
  opacity: 0.35;
  cursor: default;
}
button[aria-pressed='true'] {
  background: #e5ad59;
  color: #152a35;
  border-color: #ffeab1;
}
button:focus-visible,
canvas:focus-visible {
  outline: 3px solid #fff1a8;
  outline-offset: -3px;
}
.maker-grid-scroll {
  min-width: 0;
  min-height: 0;
  overflow: auto;
  overscroll-behavior: contain;
  background-position: center;
  background-size: cover;
}
.maker-grid {
  position: sticky;
  top: 0;
  left: 0;
  display: block;
  max-width: none;
  touch-action: none;
  cursor: crosshair;
}
.maker-status {
  display: flex;
  justify-content: space-between;
  gap: 0.75rem;
  padding: 0.25rem 0.55rem;
  background: #152a38;
  font-size: 0.7rem;
}
.maker-status span:first-child {
  flex-shrink: 0;
}
.maker-hint {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  color: #b7d8d4;
}
@media (max-width: 760px) {
  .maker-bar-set {
    flex: 1 1 auto;
    gap: 0.12rem;
  }
  .maker-bar {
    gap: 0.15rem;
    padding: 0.15rem;
  }
  button {
    flex: 1;
    min-width: 0;
    padding: 0.1rem;
  }
  button small {
    font-size: 0.5rem;
    letter-spacing: 0;
  }
}
@media (max-height: 570px) {
  button {
    min-height: 1.9rem;
  }
  button small,
  .maker-status {
    display: none;
  }
}
</style>
