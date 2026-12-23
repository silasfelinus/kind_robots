<!-- /components/slime-city-clash-hand.vue -->
<!-- Always-visible hand. Hover and selection redistribute the measured tray. -->
<template>
  <div
    ref="handRoot"
    class="cxh open persistent inline-hand"
    :class="{
      holding: big !== null || !!inspectCard,
      'swipe-hand': smallHand,
    }"
    :style="{
      ...trayStyle,
      ...(smallHand ? swipeStyle : {}),
      '--fan-count': handSlots,
      '--visible-count': Math.max(1, cards.length),
      '--held-offset': held === null ? 0 : held - (cards.length - 1) / 2,
    }"
    data-testid="clash-hand"
  >
    <TransitionGroup
      tag="div"
      name="cxh-deal"
      class="cxh-fan"
      aria-label="Cards in your hand"
      @before-leave="markLeaving"
    >
      <div
        v-for="(cardId, index) in cards"
        :key="cardId"
        :hidden="smallHand && !swipeOffsets.has(index)"
        class="cxh-slot"
        :data-id="cardId"
        :style="fanStyle(index)"
      >
        <div
          class="cxh-card"
          :class="{
            big: big === index,
            highlighted: inlineSelected === index,
            dim: ready && !playable(cardId),
            dragging: drag?.index === index && drag.moved,
          }"
          :style="
            drag?.index === index && drag.moved
              ? { '--dx': drag.dx + 'px', '--dy': drag.dy + 'px' }
              : undefined
          "
        >
          <button
            type="button"
            class="cxh-select"
            :tabindex="game.victor ? -1 : 0"
            :aria-pressed="held === index"
            :aria-label="
              cardById(cardId).name +
              '. ' +
              (isFree(cardId) ? 'Free play. ' : '') +
              clashCardText(
                cardById(cardId),
                clashLevel(game, me, cardId),
                held === index ? choicePick : undefined,
                game.balanceVersion ?? 1,
              )
            "
            :data-testid="'clash-hand-' + index"
            @pointerenter="previewHand($event, cardId)"
            @pointerleave="handHover = null"
            @focus="focusHand($event, cardId)"
            @blur="handHover = null"
            @pointerdown="grab($event, index)"
            @click="tap($event, index)"
          />
          <SlimeCityClashCardFace
            :art-toggle="!portrait && big === index && !drag?.moved"
            :balance-version="game.balanceVersion ?? 1"
            :card-id="cardId"
            :glossary-interactive="big === index && !drag?.moved"
            :pick="held === index ? choicePick : undefined"
            peek-powers
            :level="
              big === index && previewLevel
                ? previewLevel
                : clashLevel(game, me, cardId)
            "
            :preview="
              big === index &&
              !!previewLevel &&
              previewLevel !== clashLevel(game, me, cardId)
            "
          />
          <span
            v-if="isFree(cardId)"
            class="cxh-free"
            data-testid="clash-free-play"
            >FREE</span
          >
        </div>
      </div>
    </TransitionGroup>

    <div v-if="smallHand && canSwipe" class="cxh-swipe-controls">
      <button
        type="button"
        aria-label="Previous cards"
        data-testid="clash-hand-prev"
        @click="stepHand(-1)"
      >
        ‹
      </button>
      <button
        type="button"
        aria-label="Next cards"
        data-testid="clash-hand-next"
        @click="stepHand(1)"
      >
        ›
      </button>
    </div>

    <Transition name="cxh-pop">
      <div
        v-if="peekCard"
        :key="'peek-' + peekCard.id"
        class="cxh-card big cxh-inspect cxh-peek"
        :class="'dock-' + peekCard.dock"
        data-testid="clash-peek"
        aria-hidden="true"
      >
        <span
          v-if="peekStats"
          class="cxh-live-stats"
          data-testid="clash-live-stats"
        >
          CURRENT · ⚔ {{ peekStats.attack }} · ♥ {{ peekStats.hp }}/{{
            peekStats.maxHp
          }}
        </span>
        <SlimeCityClashCardFace
          :balance-version="game.balanceVersion ?? 1"
          :card-id="peekCard.id"
          :level="peekCard.level"
          :pick="peekCard.pick"
        />
      </div>
      <div
        v-else-if="inspectCard"
        :key="inspectCard.id"
        class="cxh-card big cxh-inspect"
        :class="'dock-' + (inspectCard.dock ?? 'right')"
        data-testid="clash-detail"
        aria-live="polite"
      >
        <span
          v-if="inspectStats"
          class="cxh-live-stats"
          data-testid="clash-live-stats"
        >
          CURRENT · ⚔ {{ inspectStats.attack }} · ♥ {{ inspectStats.hp }}/{{
            inspectStats.maxHp
          }}
        </span>
        <SlimeCityClashCardFace
          :balance-version="game.balanceVersion ?? 1"
          :card-id="inspectCard.id"
          art-toggle
          glossary-interactive
          :level="previewLevel ?? inspectCard.level"
          :pick="previewLevel ? undefined : inspectCard.pick"
          :preview="!!previewLevel && previewLevel !== inspectCard.level"
        />
      </div>
    </Transition>

    <div
      v-if="
        shown &&
        !peekCard &&
        (!smallHand || big === null || swipeOffsets.has(big))
      "
      class="cxh-levels"
      :class="{
        docked: true,
        'inline-levels': big !== null,
        'with-live-stats': big === null && !!inspectStats,
        'dock-left': big === null && inspectCard?.dock === 'left',
      }"
      :style="portraitTabsStyle"
      role="tablist"
      aria-label="Preview this card at each level"
      data-testid="clash-level-tabs"
    >
      <span
        v-if="CLASH_NEVER_UPGRADES.has(shown.id)"
        class="cxh-fixed"
        data-testid="clash-never-upgrades"
        >NEVER UPGRADES<small>FULL STRENGTH NOW</small></span
      >
      <button
        v-for="n in CLASH_NEVER_UPGRADES.has(shown.id) ? 0 : CLASH_MAX_LEVEL"
        :key="n"
        type="button"
        role="tab"
        :aria-selected="(previewLevel ?? shown.level) === n"
        :class="{
          on: (previewLevel ?? shown.level) === n,
          now: shown.level === n,
        }"
        @click="previewLevel = n === shown.level ? null : n"
      >
        LV {{ n }}<small>{{ shown.level === n ? 'NOW' : 'PREVIEW' }}</small>
      </button>
    </div>

    <Transition name="cxh-toast">
      <p
        v-if="toast"
        :key="toast.key"
        class="cxh-levelup"
        :class="{ max: toast.max }"
        data-testid="clash-level-up"
        aria-live="polite"
      >
        <b>{{ toast.max ? 'MAX LEVEL' : 'LEVEL UP' }}</b>
        <span>{{ toast.text }}</span>
      </p>
    </Transition>
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { cardById, type Side } from '~/utils/slimeCity/prototypes'
import {
  CLASH_HAND_SIZE,
  CLASH_MAX_LEVEL,
  CLASH_NEVER_UPGRADES,
  clashHandLimit,
  clashPlayLimit,
  clashBalance,
  canClashPlay,
  CLASH_LANES,
  clashCardText,
  clashLevel,
  clashEffectivePlayCost,
  type ClashState,
} from '~/utils/slimeCity/clash'

const props = defineProps<{
  game: ClashState
  held: number | null
  choicePick?: 0 | 1
  inspect: {
    id: string
    liveStats?: { attack: number; hp: number; maxHp: number }
    level: number
    pick?: 0 | 1
    hover?: boolean
    dock?: 'left' | 'right'
  } | null
  /** The seat whose hand this is: a VS duel guest plays the 'enemy' seat. */
  side?: Side
}>()
const emit = defineEmits<{
  pick: [index: number | null]
  drop: [index: number, side: Side, lane: number]
}>()

const me = computed<Side>(() => props.side ?? 'player')
const cards = computed(() => props.game.hands[me.value])
const handSlots = ref(CLASH_HAND_SIZE)
// Keep the widest hand this round, including opening bonuses and extra draws.
watch(
  [
    () => props.game.seed,
    () => props.game.round,
    me,
    () =>
      Math.max(
        CLASH_HAND_SIZE,
        clashHandLimit(props.game, me.value),
        cards.value.length,
      ),
  ],
  (
    [seed, round, seat, capacity],
    [previousSeed, previousRound, previousSeat],
  ) => {
    handSlots.value =
      seed === previousSeed && round === previousRound && seat === previousSeat
        ? Math.max(handSlots.value, capacity)
        : capacity
  },
  { immediate: true },
)
const ready = computed(
  () =>
    !props.game.victor &&
    props.game.active === me.value &&
    props.game.phase === 'play',
)
const handRoot = ref<HTMLElement | null>(null)
const trayStyle = ref<Record<string, string>>({})
const portrait = ref(false)
const smallHand = ref(false)
const traySize = ref({ width: 0, height: 0 })
const swipeStart = ref(0)
const swipeWidth = computed(() =>
  Math.min(144, Math.max(96, (traySize.value.height * 2) / 3)),
)
const swipeCapacity = computed(() =>
  Math.max(
    1,
    Math.min(
      4,
      Math.floor((traySize.value.width - 92 + 6) / (swipeWidth.value + 6)),
    ),
  ),
)
const canSwipe = computed(
  () => !props.game.victor && cards.value.length > swipeCapacity.value,
)
const swipeOffsets = computed(() => {
  const size = cards.value.length
  const count = Math.min(size, swipeCapacity.value)
  const start = canSwipe.value ? swipeStart.value % size : 0
  return new Map(
    Array.from(
      { length: count },
      (_, i) => [(start + i) % size, i - (count - 1) / 2] as const,
    ),
  )
})
const swipeStyle = computed(() => ({
  '--swipe-width': swipeWidth.value + 'px',
  '--swipe-height':
    Math.min(traySize.value.height, swipeWidth.value * 1.5) + 'px',
  '--swipe-drift':
    (drag.value?.horizontal
      ? Math.max(-22, Math.min(22, drag.value.dx / 3))
      : 0) + 'px',
}))
function stepHand(step: number): void {
  if (!canSwipe.value) return
  const size = cards.value.length
  swipeStart.value = (swipeStart.value + step + size) % size
}
watch([() => props.game.seed, () => props.game.round, me], () => {
  swipeStart.value = 0
})
watch(cards, (next) => {
  swipeStart.value = next.length ? swipeStart.value % next.length : 0
})
watch(
  () => props.held,
  (index) => {
    if (
      smallHand.value &&
      index !== null &&
      canSwipe.value &&
      !swipeOffsets.value.has(index)
    ) {
      swipeStart.value = index
    }
  },
)
const handHover = ref<string | null>(null)
let trayObserver: ResizeObserver | undefined
function measureTray(): void {
  portrait.value = window.matchMedia('(orientation: portrait)').matches
  smallHand.value = window.matchMedia(
    '(max-width: 640px), (max-width: 950px) and (max-height: 500px) and (pointer: coarse)',
  ).matches
  const root = handRoot.value
  const tray = root?.parentElement?.querySelector<HTMLElement>(
    '[data-clash-hand-tray]',
  )
  if (!root || !tray) return
  const outer = root.getBoundingClientRect()
  const box = tray.getBoundingClientRect()
  // client geometry is in CSS pixels, even when large-text zoom is enabled.
  const scale = outer.width / (root.offsetWidth || outer.width || 1) || 1
  const inset = 6
  traySize.value = {
    width: Math.max(0, box.width / scale - inset * 2),
    height: Math.max(0, box.height / scale - inset * 2),
  }
  trayStyle.value = {
    '--tray-width': Math.max(0, box.width / scale - inset * 2) + 'px',
    '--tray-height': Math.max(0, box.height / scale - inset * 2) + 'px',
    '--tray-center': (box.left + box.width / 2 - outer.left) / scale + 'px',
    '--tray-bottom': (outer.bottom - box.bottom) / scale + inset + 'px',
  }
}
onMounted(() => {
  measureTray()
  const root = handRoot.value
  const tray = root?.parentElement?.querySelector('[data-clash-hand-tray]')
  if (root && tray && typeof ResizeObserver !== 'undefined') {
    trayObserver = new ResizeObserver(measureTray)
    trayObserver.observe(root)
    trayObserver.observe(tray)
  }
  window.addEventListener('resize', measureTray)
})
onBeforeUnmount(() => {
  trayObserver?.disconnect()
  window.removeEventListener('resize', measureTray)
})
function previewHand(event: PointerEvent, id: string): void {
  if (event.pointerType === 'mouse') handHover.value = id
}
function focusHand(event: FocusEvent, id: string): void {
  if ((event.target as HTMLElement | null)?.matches(':focus-visible'))
    handHover.value = id
}
const big = computed(() => props.held)
/** Silas, 2026-11-07 PT: "The user should be able to select to see the upgraded versions." */
const previewLevel = ref<number | null>(null)
const inspectCard = computed(() =>
  props.inspect && !props.inspect.hover && props.held === null
    ? props.inspect
    : null,
)
const peekCard = computed<{
  id: string
  liveStats?: { attack: number; hp: number; maxHp: number }
  level: number
  pick?: 0 | 1
  dock: 'left' | 'right'
} | null>(() => {
  // Something clicked (a held card or a pinned fighter) keeps its level tabs;
  // hover previews only while nothing is pinned.
  if (props.held !== null || (props.inspect && !props.inspect.hover))
    return null
  return props.inspect?.hover
    ? { ...props.inspect, dock: props.inspect.dock ?? 'right' }
    : null
})
function changedStats(card: typeof peekCard.value) {
  if (!card?.liveStats) return null
  const printed = clashBalance(cardById(card.id), card.level)
  const stats = card.liveStats
  return stats.attack !== printed.attack ||
    stats.hp !== printed.hp ||
    stats.maxHp !== printed.hp
    ? stats
    : null
}
const peekStats = computed(() => changedStats(peekCard.value))
const inspectStats = computed(() =>
  previewLevel.value || !inspectCard.value
    ? null
    : changedStats({
        ...inspectCard.value,
        dock: inspectCard.value.dock ?? 'right',
      }),
)
const shown = computed<{ id: string; level: number } | null>(() => {
  const id = big.value === null ? null : cards.value[big.value]
  if (id) return { id, level: clashLevel(props.game, me.value, id) }
  return inspectCard.value
    ? { id: inspectCard.value.id, level: inspectCard.value.level }
    : null
})
watch(
  () => shown.value?.id,
  () => (previewLevel.value = null),
)

function isFree(id: string): boolean {
  return (
    ready.value &&
    clashEffectivePlayCost(props.game, me.value, cardById(id)) === 0
  )
}
function playable(id: string): boolean {
  return (
    ready.value &&
    clashEffectivePlayCost(props.game, me.value, cardById(id)) +
      props.game.plays[me.value] <=
      clashPlayLimit(props.game, me.value) &&
    Array.from({ length: CLASH_LANES }, (_, lane) => lane).some((lane) =>
      canClashPlay(props.game, me.value, id, lane),
    )
  )
}
function fanStyle(index: number): Record<string, string> {
  const n = cards.value.length
  const offset = smallHand.value
    ? (swipeOffsets.value.get(index) ?? 0)
    : index - (n - 1) / 2
  return {
    '--i': String(index),
    '--o': offset.toFixed(2),
  }
}

/** The last card the player played leaves upward; the rest sweep to the deck. */
const lastPlayed = computed(() => {
  for (let i = props.game.commands.length - 1; i >= 0; i--) {
    const c = props.game.commands[i]!
    if (c.t === 'play' && c.side === me.value) return c.card
    if (c.t === 'end') return null
  }
  return null
})
const toast = ref<{ key: number; text: string; max: boolean } | null>(null)
let toastTimer: ReturnType<typeof setTimeout> | null = null
watch(
  () => props.game.commands.length,
  (now, before) => {
    const c = props.game.commands[now - 1]
    if (now <= before || c?.t !== 'play' || c.side !== me.value) return
    const level = clashLevel(props.game, me.value, c.card)
    toast.value = {
      key: now,
      text: cardById(c.card).name + ' · LV ' + level,
      max: level >= CLASH_MAX_LEVEL,
    }
    if (toastTimer) clearTimeout(toastTimer)
    toastTimer = setTimeout(() => (toast.value = null), 1700)
  },
)
onBeforeUnmount(() => {
  if (toastTimer) clearTimeout(toastTimer)
})
function markLeaving(el: Element): void {
  ;(el as HTMLElement).classList.toggle(
    'played',
    (el as HTMLElement).dataset.id === lastPlayed.value,
  )
}

const drag = ref<{
  index: number
  pointer: number
  x: number
  y: number
  dx: number
  dy: number
  moved: boolean
  horizontal: boolean
  canDrag: boolean
  swipeEnabled: boolean
} | null>(null)
const inlineSelected = computed(() => {
  if (drag.value?.moved || props.game.victor) return null
  if (big.value !== null) return big.value
  if (portrait.value || inspectCard.value || !handHover.value) return null
  const index = cards.value.indexOf(handHover.value)
  return index < 0 ? null : index
})
const portraitTabsStyle = computed(() => {
  if (
    big.value === null ||
    drag.value?.moved ||
    (smallHand.value && !swipeOffsets.value.has(big.value))
  )
    return undefined
  return {
    ...fanStyle(big.value),
    left: 'calc(var(--tray-center) + var(--o) * var(--fan-step))',
    right: 'auto',
    top: 'calc(100% - var(--tray-bottom) - var(--hand-h) + min(6rem, var(--hand-h) * 0.25))',
    bottom: 'auto',
    width: 'var(--fan-W)',
    transform: 'translateX(-50%)',
  }
})
let swallowClick = false
function grab(event: PointerEvent, index: number): void {
  if (event.button !== 0 || (smallHand.value && !event.isPrimary)) return
  swallowClick = false
  const canDrag = playable(cards.value[index]!)
  const swipeEnabled = smallHand.value && canSwipe.value
  if (!canDrag && !swipeEnabled) return
  drag.value = {
    index,
    pointer: event.pointerId,
    x: event.clientX,
    y: event.clientY,
    dx: 0,
    dy: 0,
    moved: false,
    horizontal: false,
    canDrag,
    swipeEnabled,
  }
  window.addEventListener('pointermove', follow)
  window.addEventListener('pointerup', release)
  window.addEventListener('pointercancel', abandon)
}
function follow(event: PointerEvent): void {
  const d = drag.value
  if (!d || event.pointerId !== d.pointer) return
  const dx = event.clientX - d.x
  const dy = event.clientY - d.y
  if (d.horizontal) {
    drag.value = { ...d, dx, dy }
    return
  }
  if (!d.moved && Math.hypot(dx, dy) < 10) return
  if (!d.moved && d.swipeEnabled && Math.abs(dx) > Math.abs(dy)) {
    drag.value = { ...d, dx, dy, horizontal: true }
    return
  }
  if (!d.canDrag) return
  if (!d.moved && props.held !== d.index) emit('pick', d.index)
  drag.value = { ...d, dx, dy, moved: true }
}
function release(event: PointerEvent): void {
  const d = drag.value
  if (!d || event.pointerId !== d.pointer) return
  if (d.horizontal) {
    swallowClick = true
    const distance = event.clientX - d.x
    if (Math.abs(distance) >= 24) stepHand(distance < 0 ? 1 : -1)
  } else if (d.moved) {
    swallowClick = true
    const slot = document
      .elementFromPoint(event.clientX, event.clientY)
      ?.closest<HTMLElement>('[data-clash-lane]')
    if (slot)
      emit(
        'drop',
        d.index,
        slot.dataset.clashSide as Side,
        Number(slot.dataset.clashLane),
      )
  }
  abandon()
}
function abandon(): void {
  drag.value = null
  window.removeEventListener('pointermove', follow)
  window.removeEventListener('pointerup', release)
  window.removeEventListener('pointercancel', abandon)
}
onBeforeUnmount(abandon)
/** Loop the held card through the hand, wrapping at both ends. */
function cycle(step: number): void {
  const n = cards.value.length
  if (big.value === null || n < 2) return
  emit('pick', (big.value + step + n) % n)
}
function cycleKey(event: KeyboardEvent): void {
  if (event.altKey || event.ctrlKey || event.metaKey) return
  if (
    smallHand.value &&
    canSwipe.value &&
    (event.target as HTMLElement | null)?.closest('.cxh-swipe-controls')
  ) {
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      stepHand(event.key === 'ArrowLeft' ? -1 : 1)
      event.preventDefault()
    }
    return
  }
  if (big.value === null) return
  const target = event.target as HTMLElement | null
  if (target?.closest('input, textarea, select, [contenteditable="true"]'))
    return
  if (event.key === 'ArrowLeft') cycle(-1)
  else if (event.key === 'ArrowRight') cycle(1)
  else return
  event.preventDefault()
}
onMounted(() => window.addEventListener('keydown', cycleKey))
onBeforeUnmount(() => window.removeEventListener('keydown', cycleKey))
function tap(event: MouseEvent, index: number): void {
  if (swallowClick && event.detail !== 0) {
    swallowClick = false
    return
  }
  handHover.value = null
  emit('pick', props.held === index ? null : index)
}
</script>

<style scoped>
.cxh {
  --W: min(48cqw, calc((100cqh - 3rem) * 4 / 15));
  --selected-W: min(
    calc(var(--W) * 1.4),
    calc((100cqh - 6rem) * 2 / 3),
    90cqw,
    calc(100cqw - 2 * var(--cycle-reserve, 0rem)),
    var(--selected-max-W, 100cqw)
  );
  --big-y: -0.5rem;
  --cycle-width: clamp(2.75rem, 7cqmin, 3.5rem);
  --held-edge: 0.6rem;
  /* A parent may raise the docked big card (and its tabs and Back) by this. */
  --dock-lift: 0rem;
  --rest: 1.4;
  --peek: 0.62;
  --hand-gap: 0.25rem;
  --fan-W: min(
    var(--W),
    calc(
      (100cqw - 1rem - (var(--fan-count) - 1) * var(--hand-gap)) /
        (var(--rest) * var(--fan-count))
    ),
    var(--fan-max-W, 100cqw)
  );
  --ease: cubic-bezier(0.2, 0.9, 0.25, 1.12);
  container-type: size;
  position: absolute;
  inset: 0;
  overflow: clip;
  pointer-events: none;
  z-index: 6;
}
.cxh.cycling {
  --cycle-reserve: calc(var(--cycle-width) + 0.4rem);
  --held-edge: calc(var(--cycle-reserve) + var(--held-reach, 0rem));
}
.cxh-fan {
  position: absolute;
  inset: 0;
  clip-path: inset(-100cqh -100cqw 0 -100cqw);
}
.cxh-slot,
.cxh-levels {
  --fan-step: calc(var(--fan-W) * var(--rest) + var(--hand-gap));
}
.cxh-slot {
  --icon-x: calc(50cqw + var(--shift, 0rem));
  position: absolute;
  left: calc(50% - var(--shift, 0rem));
  bottom: 0;
  width: 0;
  height: 0;
}
.cxh-card {
  --dx: 0px;
  --dy: 0px;
  --x: calc(var(--o) * var(--fan-step));
  --y: calc(var(--fan-W) * 1.5 * var(--rest) * (1 - var(--peek)));
  --s: var(--rest);
  --r: 0deg;
  position: absolute;
  left: 0;
  bottom: 0;
  width: var(--fan-W);
  aspect-ratio: 2 / 3;
  padding: 0;
  border: 0;
  border-radius: 0;
  background: none;
  color: #f3fbf6;
  pointer-events: auto;
  transform-origin: 50% 100%;
  transform: translate(
      calc(-50% + var(--x) + var(--dx)),
      calc(var(--y) + var(--dy))
    )
    rotate(var(--r)) scale(var(--s));
  opacity: 1;
  transition:
    transform 0.46s var(--ease),
    opacity 0.3s ease,
    filter 0.3s ease;
  transition-delay: calc(var(--i, 0) * 32ms);
  cursor: pointer;
  touch-action: none;
}
.cxh-select {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  padding: 0;
  border: 0;
  background: transparent;
  cursor: pointer;
}
.cxh-slot > .cxh-card > :deep(.ccf) {
  pointer-events: none;
}
.cxh.open:not(.holding)
  .cxh-card:not(.big):not(.dragging):is(:hover, :focus-within) {
  /* Lift a peeking card; a card already shown whole stays put. */
  --y: min(
    calc(var(--fan-W) * 0.3),
    calc(var(--fan-W) * 1.5 * var(--rest) * (1 - var(--peek)))
  );
  --s: var(--rest);
  --r: 0deg;
  transition-delay: 0ms;
  z-index: 4;
}
.cxh-card.dim {
  filter: saturate(0.35) brightness(0.7);
}
.cxh-free {
  position: absolute;
  top: 50%;
  right: 0.25rem;
  z-index: 2;
  padding: 0.18rem 0.45rem;
  border-radius: 0.4rem;
  border: 1px solid #fff4ad;
  background: #113d30ed;
  color: #f5ffbf;
  font-weight: 950;
  font-size: 0.85rem;
  letter-spacing: 0.08em;
  pointer-events: none;
}
.cxh-card.big {
  --x: 0px;
  --y: var(--big-y);
  --s: 1;
  --r: 0deg;
  width: var(--selected-W);
  z-index: 5;
  transition-delay: 0ms;
}
.cxh-card.dragging {
  width: var(--fan-W);
  --s: 0.42;
  --r: 0deg;
  z-index: 8;
  transition:
    transform 0.08s linear,
    opacity 0.2s;
  pointer-events: none;
}
.cxh-levelup {
  position: absolute;
  left: 50%;
  bottom: calc(var(--fan-W) * 1.5 * var(--rest) * var(--peek) + 1.2rem);
  transform: translateX(-50%);
  margin: 0;
  padding: 0.45rem 0.9rem;
  border-radius: 999px;
  border: 2px solid #ffd34d;
  background: #1b1405ee;
  color: #ffe6a6;
  display: flex;
  gap: 0.5rem;
  align-items: baseline;
  white-space: nowrap;
  box-shadow: 0 0 22px #ffb80077;
  pointer-events: none;
  z-index: 9;
}
.cxh-levelup b {
  font-size: 0.8rem;
  font-weight: 950;
  letter-spacing: 0.12em;
  color: #ffd34d;
}
.cxh-levelup span {
  font-size: 0.78rem;
  font-weight: 800;
}
.cxh-levelup.max {
  border-color: #ff8fd2;
  box-shadow: 0 0 22px #ff5fa288;
}
.cxh-toast-enter-active {
  animation: cxh-toast 0.55s var(--ease) both;
}
.cxh-toast-leave-active {
  transition:
    opacity 0.35s ease,
    transform 0.35s ease;
}
.cxh-toast-leave-to {
  opacity: 0;
  transform: translate(-50%, -1.2rem);
}
@keyframes cxh-toast {
  from {
    opacity: 0;
    transform: translate(-50%, 1rem) scale(0.6);
  }
  60% {
    opacity: 1;
    transform: translate(-50%, -0.3rem) scale(1.12);
  }
}
.cxh-levels {
  position: absolute;
  left: calc(50% - var(--shift, 0rem));
  bottom: calc(var(--W) * 1.5 - var(--big-y) + 0.4rem);
  transform: translateX(-50%);
  display: flex;
  gap: 0.3rem;
  padding: 0.25rem;
  border-radius: 999px;
  background: #061418ee;
  border: 1px solid #b9f15155;
  box-shadow: 0 6px 18px #000a;
  pointer-events: auto;
  z-index: 9;
  animation: cxh-tabs 0.35s var(--ease) both;
}
.cxh-levels button {
  display: flex;
  flex-direction: column;
  align-items: center;
  min-width: 3.4rem;
  padding: 0.25rem 0.55rem;
  border: 0;
  border-radius: 999px;
  background: transparent;
  color: #cfe3dc;
  font-size: 0.78rem;
  font-weight: 900;
  letter-spacing: 0.06em;
  cursor: pointer;
  transition:
    background 0.2s,
    color 0.2s;
}
.cxh-levels button small {
  font-size: 0.52rem;
  letter-spacing: 0.1em;
  opacity: 0.75;
}
.cxh-levels button.on {
  background: #ffd34d;
  color: #1b1405;
}
.cxh-levels button.now:not(.on) {
  color: #b9f151;
}
/* Narrow boards (phones, the VS duel's portrait lanes) keep all three tabs on screen. */
@container (max-width: 520px) {
  .cxh-levels button {
    min-width: 2.5rem;
    padding: 0.25rem 0.4rem;
    font-size: 0.68rem;
  }
  .cxh-levels button small {
    display: none;
  }
}
@keyframes cxh-tabs {
  from {
    opacity: 0;
    transform: translate(-50%, 0.6rem);
  }
}
.cxh-inspect {
  --pop-x: 0rem;
  top: calc(50% - var(--dock-lift, 0rem));
  bottom: auto;
  transform: translateY(-50%);
  pointer-events: none;
  z-index: 10;
}
.cxh-live-stats {
  position: absolute;
  bottom: 100%;
  left: 0;
  right: 0;
  z-index: 1;
  padding: 0.3rem 0.2rem;
  border: 1px solid #e9c969;
  border-radius: 0.5rem;
  background: #111e29;
  color: #fff3ca;
  text-align: center;
  font-size: clamp(0.65rem, 1.6cqw, 0.95rem);
  font-weight: 850;
  white-space: nowrap;
}
.cxh-inspect.dock-right {
  left: auto;
  right: 0.6rem;
  --pop-x: 2rem;
}
.cxh-inspect.dock-left {
  left: 0.6rem;
  --pop-x: -2rem;
}
.cxh .cxh-card.cxh-inspect {
  opacity: 1;
  filter: none;
}
.cxh-levels.docked {
  left: auto;
  right: calc(0.6rem + var(--selected-W) / 2);
  bottom: calc(
    50% + var(--dock-lift, 0rem) + var(--selected-W) * 0.75 + 0.4rem
  );
  width: var(--selected-W);
  transform: translateX(50%);
  animation: none;
}
.cxh-levels.docked button {
  flex: 1;
  min-width: 0;
  padding-inline: 0.1rem;
}
.cxh-levels.docked.with-live-stats {
  bottom: calc(
    50% + var(--dock-lift, 0rem) + var(--selected-W) * 0.75 + 2.2rem
  );
}
.cxh-levels.docked.dock-left {
  right: auto;
  left: calc(0.6rem + var(--selected-W) / 2);
  transform: translateX(-50%);
}
.cxh-card.big {
  --rules-open: 1;
}
/*
  A docked held card stands at full size, centred top to bottom against one
  edge (or past it by --held-reach), so no middle alley sits under it. The
  card's slot is the board's centre, so --x is measured from there.
*/
.cxh .cxh-card.big.held-dock:not(.dragging) {
  --x: calc(
    50cqw - var(--held-edge) - var(--selected-W) / 2 + var(--held-reach, 0rem) +
      var(--shift, 0rem)
  );
  --y: calc(var(--selected-W) * 0.75 - 50cqh - var(--dock-lift, 0rem));
}
.cxh .cxh-levels.docked.held-dock {
  right: calc(
    var(--held-edge) + var(--selected-W) / 2 - var(--held-reach, 0rem)
  );
}
.cxh .cxh-levels.docked.held-dock.dock-left {
  right: auto;
  left: calc(0.6rem + var(--selected-W) / 2 - var(--held-reach, 0rem));
}
.cxh-deselect {
  position: absolute;
  right: calc(
    var(--held-edge) + var(--selected-W) / 2 - var(--held-reach, 0rem)
  );
  top: calc(50% - var(--dock-lift, 0rem) + var(--selected-W) * 0.75 + 0.4rem);
  transform: translateX(50%);
  z-index: 11;
  padding: 0.35rem 0.7rem;
  border: 1px solid #b9f151;
  border-radius: 0.35rem;
  background: #061418;
  color: #f3fbf6;
  font-weight: 900;
  pointer-events: auto;
  cursor: pointer;
}
.cxh-cycle {
  position: absolute;
  top: calc(50% - var(--dock-lift, 0rem));
  z-index: 11;
  display: grid;
  place-items: center;
  width: var(--cycle-width);
  height: clamp(3.5rem, 11cqmin, 5rem);
  padding: 0;
  border: 0;
  background: transparent;
  color: #f8ffad;
  font-size: clamp(2rem, 6cqmin, 3rem);
  font-weight: 900;
  line-height: 1;
  text-shadow: 0 2px 4px #000;
  pointer-events: auto;
  cursor: pointer;
  transform: translateY(-50%);
  animation: cxh-cycle-in 0.3s var(--ease) both;
}
.cxh-cycle.prev {
  right: calc(
    var(--held-edge) + var(--selected-W) - var(--held-reach, 0rem) + 0.2rem
  );
}
.cxh-cycle.next {
  right: calc(
    var(--held-edge) - var(--held-reach, 0rem) - var(--cycle-width) - 0.2rem
  );
}
.cxh-cycle:hover,
.cxh-cycle:focus-visible {
  color: #fff;
}
.cxh-cycle:focus-visible {
  outline: 2px solid #b9f151;
  outline-offset: -2px;
}
@keyframes cxh-cycle-in {
  from {
    opacity: 0;
  }
}
.cxh-card.big :deep(.ccf) {
  border-color: #f8ffad;
  box-shadow:
    0 0 0 3px #f8ffad44,
    0 0 34px #b9f15166,
    0 18px 40px #000c;
}
/* Deal and discard use the hand edge, not a hidden deck icon. */
.cxh-deal-enter-active {
  animation: cxh-deal 0.6s var(--ease) both;
  animation-delay: calc(var(--i) * 70ms);
}
.cxh-deal-leave-active {
  animation: cxh-discard 0.42s cubic-bezier(0.5, 0, 0.75, 0) both;
  animation-delay: calc(var(--i) * 40ms);
}
.cxh-deal-leave-active.played {
  animation: cxh-played 0.42s cubic-bezier(0.5, 0, 0.75, 0) both;
}
@keyframes cxh-deal {
  from {
    transform: translate(calc(var(--icon-x) - var(--o) * var(--fan-step)), 3rem)
      rotate(35deg) scale(0.3);
    opacity: 0;
  }
  35% {
    opacity: 1;
  }
}
@keyframes cxh-discard {
  to {
    transform: translate(calc(var(--icon-x) - var(--o) * var(--fan-step)), 3rem)
      rotate(-25deg) scale(0.25);
    opacity: 0;
  }
}
@keyframes cxh-played {
  to {
    transform: translateY(-45cqw) scale(0.6);
    opacity: 0;
  }
}
.cxh-pop-enter-active,
.cxh-pop-leave-active {
  transition:
    transform 0.4s var(--ease),
    opacity 0.25s ease;
}
.cxh-pop-enter-from,
.cxh-pop-leave-to {
  transform: translate(var(--pop-x), -50%) scale(0.7);
  opacity: 0;
}
@container clash (max-width: 46rem) or (max-aspect-ratio: 1 / 1) {
  .cxh-card.dragging {
    --s: 0.34;
  }
  .cxh-levels button {
    min-width: 2.9rem;
    padding: 0.2rem 0.45rem;
  }
}
@media (prefers-reduced-motion: reduce) {
  .cxh-card {
    transition-duration: 0.12s;
    transition-delay: 0ms;
  }
  .cxh-deal-enter-active,
  .cxh-deal-leave-active,
  .cxh-deal-leave-active.played {
    animation-duration: 0.15s;
    animation-delay: 0ms;
  }
}
.cxh-fixed {
  display: grid;
  place-items: center;
  padding: 0.2rem 0.6rem;
  font-weight: 900;
  letter-spacing: 0.06em;
  color: #ffd34d;
}
.cxh-fixed small {
  font-size: 0.6em;
  color: #d9f7c4;
}

.cxh.persistent {
  --rest: 1;
  --peek: 1;
  --hand-h: var(--tray-height, 0px);
  --fan-W: min(
    calc(var(--hand-h) * 2 / 3),
    calc(
      (var(--tray-width, 0px) - (var(--fan-count) - 1) * var(--hand-gap)) /
        var(--fan-count)
    )
  );
}
.cxh.persistent .cxh-slot {
  left: var(--tray-center, 50%);
  bottom: var(--tray-bottom, 0.35rem);
}
.cxh.persistent .cxh-slot > .cxh-card:not(.big):not(.dragging) {
  --rules-open: 1;
  --y: 0px;
  --s: 1;
  height: var(--hand-h);
  aspect-ratio: auto;
}
.cxh.persistent .cxh-slot > .cxh-card:not(.big) :deep(.ccf-rules) {
  opacity: 1;
  transform: none;
  gap: 0.1rem;
  padding: 0.2rem 0.25rem;
  max-height: 72%;
  overflow: hidden;
}
.cxh.persistent .cxh-slot > .cxh-card:not(.big) :deep(.ccf-text) {
  font-size: clamp(0.65rem, 8cqw, 1.1rem);
  line-height: 1.12;
}
.cxh.persistent .cxh-slot > .cxh-card:not(.big) :deep(.ccf-rules small) {
  font-size: clamp(0.55rem, 5.2cqw, 0.8rem);
}
@media (max-width: 690px), (orientation: portrait) {
  .cxh.persistent {
    --fan-W: min(
      calc(var(--hand-h) * 2 / 3),
      calc(
        (
            var(--tray-width, 0px) - (var(--visible-count) - 1) *
              var(--hand-gap)
          ) /
          var(--visible-count)
      )
    );
  }
}
.cxh.inline-hand .cxh-slot > .cxh-card {
  --x: calc(var(--o) * var(--fan-step));
  --y: 0px;
}
.cxh.inline-hand .cxh-slot > .cxh-card:not(.dragging) {
  --rules-open: 1;
  --s: 1;
  width: var(--fan-W);
  height: var(--hand-h);
  aspect-ratio: auto;
  transition:
    transform 0.2s ease,
    filter 0.2s ease;
  transition-delay: 0ms;
}
.cxh.inline-hand .cxh-slot > .cxh-card.highlighted :deep(.ccf-rules) {
  gap: 0.15rem;
  padding: 0.25rem 0.35rem;
  max-height: 82%;
  overflow: hidden;
}
.cxh.inline-hand .cxh-slot > .cxh-card.highlighted :deep(.ccf-text) {
  font-size: clamp(0.75rem, 8cqw, 1.2rem);
  line-height: 1.16;
}
.cxh.inline-hand .cxh-slot > .cxh-card.highlighted :deep(.ccf-rules small) {
  font-size: clamp(0.6rem, 5.2cqw, 0.85rem);
}
.cxh.inline-hand .cxh-slot > .cxh-card.highlighted {
  z-index: 5;
}
.cxh.inline-hand .cxh-slot > .cxh-card.highlighted :deep(.ccf) {
  border-color: #fff4ae;
  box-shadow:
    inset 0 0 0 2px #fff4ae,
    0 0 1rem #e5ff7899;
}
.cxh.inline-hand .cxh-levels.inline-levels {
  gap: 0.1rem;
  padding: 0.15rem;
  animation: none;
}
.cxh.inline-hand .cxh-levels.inline-levels button {
  min-width: 0;
  padding: 0.2rem 0.1rem;
  font-size: 0.65rem;
}
.cxh.inline-hand .cxh-levels.inline-levels button small {
  display: none;
}
@media (prefers-reduced-motion: reduce) {
  .cxh.inline-hand .cxh-slot > .cxh-card:not(.dragging) {
    transition: none;
  }
}
.cxh .cxh-card.cxh-peek {
  pointer-events: none;
}
.cxh.persistent.swipe-hand {
  --hand-gap: 6px;
  --hand-h: var(--swipe-height);
  --fan-W: var(--swipe-width);
}
.cxh.swipe-hand .cxh-slot > .cxh-card:not(.dragging) {
  --x: calc(var(--o) * var(--fan-step) + var(--swipe-drift));
  transition-property: filter;
}
.cxh.swipe-hand .cxh-slot > .cxh-card :deep(.ccf-hand-top) {
  grid-template-columns: 1fr 1fr;
  row-gap: 2px;
}
.cxh.swipe-hand .cxh-slot > .cxh-card :deep(.ccf-hand-top .ccf-level) {
  grid-area: 2 / 1 / 3 / 3;
}
.cxh.swipe-hand .cxh-slot > .cxh-card :deep(.ccf-hand-top .ccf-toughness),
.cxh.swipe-hand .cxh-slot > .cxh-card :deep(.ccf-hand-right) {
  grid-area: 1 / 2;
}
.cxh.swipe-hand
  .cxh-slot
  > .cxh-card
  :deep(.ccf-hand-top :is(.ccf-attack, .ccf-toughness)) {
  font-size: 1.1rem;
  padding: 2px 3px;
  background: #071a20;
}
.cxh-swipe-controls {
  position: absolute;
  bottom: calc(var(--tray-bottom) + var(--hand-h) / 2);
  left: calc(var(--tray-center) - var(--tray-width) / 2);
  width: var(--tray-width);
  transform: translateY(50%);
  display: flex;
  justify-content: space-between;
  z-index: 7;
  pointer-events: none;
}
.cxh-swipe-controls button {
  touch-action: manipulation;
  pointer-events: auto;
  width: 44px;
  height: 44px;
  padding: 0;
  border-radius: 0.5rem;
  border: 1px solid #b9f151;
  background: #071a20;
  color: #f3fbf6;
  font-weight: 900;
  font-size: 1.6rem;
  line-height: 1;
}
.cxh-swipe-controls button:focus-visible {
  outline: 2px solid #fff4ae;
  outline-offset: -4px;
}
</style>
