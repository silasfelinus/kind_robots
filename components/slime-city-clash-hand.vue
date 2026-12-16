<!-- /components/slime-city-clash-hand.vue -->
<!--
  CLASH HAND. Silas, 2026-11-07 PT: "The cards shift the layout in and out
  during turns and it's awkward ... I really want it to look like a floating
  icon when closed, and a hand of fanned out cards that grow large and show the
  text when selected. This needs great and fluid animation."

  The hand never takes layout space: it floats in a fixed-height zone at the
  bottom of the Clash screen. Closed, it is a deck icon; open, the cards form
  an upright row with no overlap. A selected card grows and shows its rules;
  drag a card onto an alley or tap a glowing alley to play it.
  Each card sits in a still wrapper (the TransitionGroup child) so Vue's
  move-FLIP never fights the card's own transforms.
-->
<template>
  <div
    class="cxh"
    :class="{
      open: isOpen,
      persistent,
      holding: big !== null || !!inspectCard,
      cycling: big !== null && cards.length > 1,
    }"
    :style="{
      '--fan-count': Math.max(1, cards.length),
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
        class="cxh-slot"
        :data-id="cardId"
        :style="fanStyle(index)"
      >
        <div
          class="cxh-card"
          :class="{
            big: big === index,
            'held-dock': big === index,
            'dock-right': big === index,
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
            :tabindex="isOpen ? 0 : -1"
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
            @pointerdown="grab($event, index)"
            @click="tap(index)"
          />
          <SlimeCityClashCardFace
            :art-toggle="big === index && !drag?.moved"
            :balance-version="game.balanceVersion ?? 1"
            :card-id="cardId"
            :glossary-interactive="big === index && !drag?.moved"
            :pick="held === index ? choicePick : undefined"
            :peek-powers="big !== index"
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
      v-if="shown && !peekCard"
      class="cxh-levels"
      :class="{
        docked: true,
        'held-dock': big !== null,
        'with-live-stats': big === null && !!inspectStats,
        'dock-left': big === null && inspectCard?.dock === 'left',
      }"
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

    <!--
      Silas, 2026-12-07 PT: "There should be chevrons on either side of the
      card to loop through the hand." Wraps at both ends; arrow keys too.
    -->
    <template v-if="big !== null && !drag?.moved && cards.length > 1">
      <button
        type="button"
        class="cxh-cycle prev"
        aria-label="Previous card in hand"
        data-testid="clash-hand-prev"
        @click="cycle(-1)"
      >
        ‹
      </button>
      <button
        type="button"
        class="cxh-cycle next"
        aria-label="Next card in hand"
        data-testid="clash-hand-next"
        @click="cycle(1)"
      >
        ›
      </button>
    </template>
    <button
      v-if="big !== null && !drag?.moved"
      type="button"
      class="cxh-deselect"
      data-testid="clash-hand-back"
      @click="emit('pick', null)"
    >
      ← Back
    </button>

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

    <Teleport v-if="!persistent" to="#clash-hand-dock" defer>
      <button
        type="button"
        class="cxh-toggle"
        :aria-expanded="isOpen"
        :aria-label="
          isOpen
            ? 'Close your hand'
            : 'Open your hand: ' + cards.length + ' cards'
        "
        data-testid="clash-hand-toggle"
        @click="toggle"
      >
        <span
          class="cxh-stack"
          aria-hidden="true"
          :data-card-back="backFrame ? backFrame.name : 'default'"
          data-testid="clash-hand-card-back"
          ><i
            v-for="n in 3"
            :key="n"
            :style="
              backFrame
                ? { '--n': n, background: backFrame.background }
                : { '--n': n }
            "
        /></span>
        <b>{{ cards.length }}</b>
        <small>{{ game.decks[me].length }} DECK</small>
      </button>
    </Teleport>
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { cardById, type Side } from '~/utils/slimeCity/prototypes'
import {
  CLASH_MAX_LEVEL,
  CLASH_NEVER_UPGRADES,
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
  /** Equipped crew card-back frame (slime-city/t-065); default back if absent. */
  backFrame?: { name: string; background: string } | null
  /** The seat whose hand this is: a VS duel guest plays the 'enemy' seat. */
  side?: Side
  /**
   * VS duels deal the next hand at turn end (Silas, 2026-11-22 PT: "you
   * should see your new hand at the end of a round"): show it open off-turn
   * too, still closable from the deck icon.
   */
  openOffTurn?: boolean
  /**
   * Silas, 2026-11-24 PT, VS duel: "The card enlarged is fully blocking the
   * middle lane." The held card docks to one side of the board instead of
   * standing over the middle alley. A parent can push it further out (onto a
   * rail beside the board) with the `--held-reach` CSS variable.
   */
  dockHeld?: boolean
  persistent?: boolean
}>()
const emit = defineEmits<{
  pick: [index: number | null]
  drop: [index: number, side: Side, lane: number]
}>()

const me = computed<Side>(() => props.side ?? 'player')
const cards = computed(() => props.game.hands[me.value])
const ready = computed(
  () =>
    !props.game.victor &&
    props.game.active === me.value &&
    props.game.phase === 'play',
)
const userClosed = ref(false)
const userPeek = ref(false)
const isOpen = computed(
  () =>
    props.persistent ||
    (ready.value
      ? !userClosed.value
      : (props.openOffTurn ? !userClosed.value : userPeek.value) &&
        cards.value.length > 0),
)
watch(ready, (now) => {
  if (props.persistent) return
  userClosed.value = false
  if (now) userPeek.value = false
})
function toggle(): void {
  if (props.persistent) return
  if (ready.value || props.openOffTurn) userClosed.value = !userClosed.value
  else userPeek.value = !userPeek.value
  if (!isOpen.value) emit('pick', null)
}
const big = computed(() => (isOpen.value ? props.held : null))
/** Silas, 2026-11-07 PT: "The user should be able to select to see the upgraded versions." */
const previewLevel = ref<number | null>(null)
const inspectCard = computed(() =>
  props.inspect &&
  !props.inspect.hover &&
  (props.held === null || !isOpen.value)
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
  const offset = index - (n - 1) / 2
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
} | null>(null)
let swallowClick = false
function grab(event: PointerEvent, index: number): void {
  if (event.button !== 0 || !playable(cards.value[index]!)) return
  drag.value = {
    index,
    pointer: event.pointerId,
    x: event.clientX,
    y: event.clientY,
    dx: 0,
    dy: 0,
    moved: false,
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
  if (!d.moved && Math.hypot(dx, dy) < 10) return
  if (!d.moved && props.held !== d.index) emit('pick', d.index)
  drag.value = { ...d, dx, dy, moved: true }
}
function release(event: PointerEvent): void {
  const d = drag.value
  if (d?.moved && event.pointerId === d.pointer) {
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
  if (big.value === null || event.altKey || event.ctrlKey || event.metaKey)
    return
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
function tap(index: number): void {
  if (swallowClick) {
    swallowClick = false
    return
  }
  if (!isOpen.value) return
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
.cxh-slot {
  --fan-step: calc(var(--fan-W) * var(--rest) + var(--hand-gap));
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
.cxh:not(.open) .cxh-card {
  --x: var(--icon-x);
  --y: 1.2rem;
  --s: 0.18;
  --r: 14deg;
  opacity: 0;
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
.cxh-toggle {
  position: relative;
  flex: none;
  width: 3.4rem;
  height: 3.4rem;
  cursor: pointer;
  border-radius: 999px;
  border: 2px solid #b9f15199;
  background: radial-gradient(circle at 35% 30%, #2c5a4f, #0b1f24);
  color: #f3fbf6;
  pointer-events: auto;
  display: grid;
  place-items: center;
  box-shadow:
    0 6px 18px #000b,
    0 0 16px #b9f15133;
  animation: cxh-float 3.2s ease-in-out infinite;
  transition:
    transform 0.3s var(--ease),
    border-color 0.3s;
  z-index: 7;
}
.cxh-toggle[aria-expanded='true'] {
  transform: scale(0.9);
  border-color: #ffffff55;
  animation: none;
}
.cxh-stack {
  position: absolute;
  inset: 0;
}
.cxh-stack i {
  position: absolute;
  left: 50%;
  top: 50%;
  width: 1.35rem;
  height: 2rem;
  margin: -1.15rem 0 0 -0.68rem;
  border-radius: 0.25rem;
  border: 1px solid #d7ff8999;
  background: repeating-linear-gradient(45deg, #1d4a40 0 4px, #13332e 4px 8px);
  transform: rotate(calc((var(--n) - 2) * 14deg))
    translateX(calc((var(--n) - 2) * 0.28rem));
  transition: transform 0.35s var(--ease);
}
.cxh-toggle[aria-expanded='true'] .cxh-stack i {
  transform: rotate(calc((var(--n) - 2) * 24deg))
    translateX(calc((var(--n) - 2) * 0.45rem));
}
.cxh-toggle b {
  position: absolute;
  top: -0.3rem;
  right: -0.3rem;
  min-width: 1.4rem;
  height: 1.4rem;
  border-radius: 999px;
  background: #ff5fa2;
  color: #fff;
  font-size: 0.78rem;
  font-weight: 950;
  display: grid;
  place-items: center;
}
.cxh-toggle small {
  position: absolute;
  bottom: -0.95rem;
  font-size: 0.52rem;
  font-weight: 850;
  letter-spacing: 0.06em;
  white-space: nowrap;
  color: #b5dfd1;
}
@keyframes cxh-float {
  0%,
  100% {
    translate: 0 0;
  }
  50% {
    translate: 0 -0.3rem;
  }
}
/* Deal: each card flies out of the deck icon into the row. */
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
  .cxh:not(.open) .cxh-card {
    --x: calc(var(--o) * var(--fan-step));
    --y: calc(var(--fan-W) * 1.5 * var(--rest) * (1 - var(--peek)));
    --s: var(--rest);
    --r: 0deg;
    opacity: 0.55;
  }
  .cxh-card.dragging {
    --s: 0.34;
  }
  .cxh-levels button {
    min-width: 2.9rem;
    padding: 0.2rem 0.45rem;
  }
}
@media (max-width: 700px) {
  .cxh-toggle {
    width: 3rem;
    height: 3rem;
  }
}
@media (prefers-reduced-motion: reduce) {
  .cxh-card,
  .cxh-stack i {
    transition-duration: 0.12s;
    transition-delay: 0ms;
  }
  .cxh-toggle {
    animation: none;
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
  --hand-h: calc(100cqh * var(--hand-share, 0.42) - 0.75rem);
  --fan-W: min(
    15rem,
    calc(
      (100cqw - 1rem - (var(--fan-count) - 1) * var(--hand-gap)) /
        var(--fan-count)
    )
  );
}
.cxh.persistent .cxh-slot {
  bottom: 0.35rem;
}
.cxh.persistent .cxh-slot > .cxh-card:not(.big):not(.dragging) {
  --rules-open: 1;
  --y: 0px;
  --s: 1;
  height: var(--hand-h);
  aspect-ratio: auto;
}
.cxh.persistent .cxh-slot > .cxh-card:not(.big) :deep(.ccf-rules) {
  gap: 0.1rem;
  padding: 0.2rem 0.25rem;
  max-height: 60%;
  overflow: hidden;
}
.cxh.persistent .cxh-slot > .cxh-card:not(.big) :deep(.ccf-text) {
  font-size: clamp(0.55rem, 6.8cqw, 0.95rem);
  line-height: 1.12;
}
.cxh.persistent .cxh-slot > .cxh-card:not(.big) :deep(.ccf-rules small) {
  font-size: clamp(0.48rem, 4.4cqw, 0.7rem);
}
</style>
