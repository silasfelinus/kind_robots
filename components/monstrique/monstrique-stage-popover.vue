<template>
  <div
    ref="card"
    class="mq-popover"
    :class="below ? 'is-below' : 'is-above'"
    :style="placement"
    role="dialog"
    :aria-label="title"
    data-stage-ui
    data-testid="monstrique-stage-popover"
    @keydown.stop="onKey"
  >
    <header class="mq-popover-head">
      <img v-if="lookArt" :src="lookArt" alt="" class="mq-popover-head-art" />
      <Icon v-else name="kind-icon:search" class="size-4 shrink-0 opacity-70" />
      <strong class="mq-popover-title">{{ title }}</strong>
      <button
        type="button"
        class="mq-popover-close"
        aria-label="Close"
        data-testid="monstrique-popover-close"
        @click="emit('close')"
      >
        <img v-if="closeArt" :src="closeArt" alt="" class="size-6" />
        <Icon v-else name="kind-icon:close" class="size-5" />
      </button>
    </header>
    <div v-if="$slots.default" class="mq-popover-line">
      <slot />
    </div>
    <div v-if="options.length" ref="body" class="mq-popover-body kr-scroll">
      <div
        v-if="commands.length"
        class="mq-popover-commands"
        data-testid="monstrique-stage-options"
      >
        <button
          v-for="option in commands"
          :key="option.id"
          type="button"
          class="mq-option"
          :class="'is-' + option.kind"
          :data-kind="option.kind"
          :data-answer="option.action.topic"
          :data-option="option.id"
          :data-testid="option.testid"
          @click="emit('choose', option)"
        >
          <img
            v-if="option.art"
            :src="option.art"
            alt=""
            class="mq-option-art"
          />
          <Icon v-else :name="option.icon" class="size-5 shrink-0" />
          <span class="mq-option-label">{{ option.label }}</span>
        </button>
      </div>
      <div
        v-if="topics.length"
        class="mq-popover-topics"
        data-testid="monstrique-topic-row"
      >
        <p class="mq-popover-eyebrow">ASK ABOUT</p>
        <button
          v-for="option in topics"
          :key="option.id"
          type="button"
          class="mq-option is-topic"
          :class="{ 'is-echo': option.tag && !option.disabled }"
          :disabled="option.disabled"
          :data-status="option.disabled ? 'spent' : option.tag ? 'echo' : 'new'"
          :data-option="option.id"
          :data-testid="option.testid"
          @click="emit('choose', option)"
        >
          <img
            v-if="option.art"
            :src="option.art"
            alt=""
            class="mq-option-art"
          />
          <Icon v-else :name="option.icon" class="size-5 shrink-0" />
          <span class="mq-option-label">{{ option.label }}</span>
          <small v-if="option.tag" class="mq-option-tag">{{
            option.tag
          }}</small>
        </button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, onMounted, ref, watch } from 'vue'
import type { StageOption } from '~/utils/monstrique/stageActions'
import { uiIconArt } from '~/utils/monstrique/stageArt'

const props = defineProps<{
  title: string
  options: StageOption[]
  anchor: { x: number; y: number; width: number; height: number } | null
  focusFirst?: boolean
}>()
const emit = defineEmits<{ choose: [option: StageOption]; close: [] }>()

const lookArt = uiIconArt('button:hotspot')?.src ?? null
const closeArt = uiIconArt('button:close')?.src ?? null
const card = ref<HTMLElement | null>(null)
const body = ref<HTMLElement | null>(null)
const commands = computed(() =>
  props.options.filter((option) => option.kind !== 'topic'),
)
const topics = computed(() =>
  props.options.filter((option) => option.kind === 'topic'),
)

const GAP = 34
const CARD_WIDTH = 368
const WIDE_CARD_WIDTH = 460
const WIDE_STAGE = 900
const EDGE = 8
const below = computed(() =>
  props.anchor ? props.anchor.y <= props.anchor.height * 0.48 : false,
)
const placement = computed(() => {
  const anchor = props.anchor
  if (!anchor) return { left: EDGE + 'px', top: EDGE + 'px' }
  const width = Math.min(
    anchor.width >= WIDE_STAGE ? WIDE_CARD_WIDTH : CARD_WIDTH,
    anchor.width - 2 * EDGE,
  )
  const left = Math.max(
    EDGE,
    Math.min(anchor.x - width / 2, anchor.width - width - EDGE),
  )
  const room = below.value
    ? anchor.height - anchor.y - GAP - EDGE
    : anchor.y - GAP - EDGE
  const maxHeight = Math.max(room, Math.min(anchor.height - 2 * EDGE, 280))
  const edge = Math.max(
    EDGE,
    Math.min(
      below.value ? anchor.y + GAP : anchor.height - anchor.y + GAP,
      anchor.height - EDGE - maxHeight,
    ),
  )
  return {
    left: left + 'px',
    width: width + 'px',
    maxHeight: maxHeight + 'px',
    [below.value ? 'top' : 'bottom']: edge + 'px',
  }
})

function buttons(): HTMLButtonElement[] {
  return Array.from(
    card.value?.querySelectorAll<HTMLButtonElement>('button:not(:disabled)') ??
      [],
  )
}

function focusOption(): void {
  const list = buttons()
  ;(list[1] ?? list[0])?.focus()
}

function onKey(event: KeyboardEvent): void {
  if (event.key === 'Escape') {
    emit('close')
    return
  }
  if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return
  event.preventDefault()
  const list = buttons()
  const at = list.indexOf(document.activeElement as HTMLButtonElement)
  const step = event.key === 'ArrowDown' ? 1 : -1
  list[(at + step + list.length) % list.length]?.focus()
}

onMounted(() => {
  if (props.focusFirst) void nextTick(focusOption)
})
watch(
  () => props.title,
  () => body.value?.scrollTo({ top: 0 }),
)
watch(
  () => props.focusFirst,
  (focus) => {
    if (focus) void nextTick(focusOption)
  },
)
</script>

<style scoped>
.mq-popover {
  position: absolute;
  z-index: 30;
  display: flex;
  flex-direction: column;
  width: min(23rem, calc(100cqw - 1rem));
  border-radius: 1.1rem;
  background: linear-gradient(180deg, #2c1e39f7, #1a1425fa);
  border: 2px solid #e2a5ba;
  box-shadow:
    0 1rem 2.5rem #000a,
    0 0 0 1px #ffffff12 inset;
  color: white;
  overflow: hidden;
}
.mq-popover-head {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.35rem 0.35rem 0.35rem 0.8rem;
  border-bottom: 1px solid #ffffff1f;
  background: #ffffff0a;
}
.mq-popover-title {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 0.72rem;
  font-weight: 850;
  letter-spacing: 0.16em;
  text-transform: uppercase;
}
.mq-popover-close {
  display: grid;
  place-items: center;
  width: 2.75rem;
  height: 2.75rem;
  border-radius: 0.75rem;
}
.mq-popover-line {
  flex-shrink: 0;
  padding: 0.75rem 0.75rem 0;
}
.mq-popover-line + .mq-popover-body {
  margin-top: 0.75rem;
  border-top: 1px solid #ffffff1f;
}
.mq-popover-body {
  display: flex;
  flex-direction: column;
  gap: 0.7rem;
  min-height: 0;
  padding: 0.75rem;
  overflow-y: auto;
  overscroll-behavior: contain;
}
.mq-popover-commands {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(8.5rem, 1fr));
  gap: 0.5rem;
}
.mq-popover-topics {
  display: grid;
  gap: 0.45rem;
}
.mq-popover-eyebrow {
  font-size: 0.62rem;
  font-weight: 850;
  letter-spacing: 0.18em;
  opacity: 0.7;
}
.mq-option {
  display: flex;
  align-items: center;
  gap: 0.55rem;
  min-height: 2.9rem;
  padding: 0.5rem 0.75rem;
  border-radius: 0.8rem;
  border: 1px solid #9b7290;
  background: #3d2e4e;
  font-size: 0.9rem;
  font-weight: 700;
  text-align: left;
  text-transform: capitalize;
  touch-action: manipulation;
}
.mq-option:active:not(:disabled) {
  background: #8a3f6d;
  transform: translateY(1px);
}
.mq-option:focus-visible,
.mq-popover-close:focus-visible {
  outline: 3px solid #ffe4c7;
  outline-offset: 2px;
}
.mq-option-label {
  min-width: 0;
  flex: 1;
}
.mq-option-art {
  width: 2rem;
  height: 2rem;
  flex-shrink: 0;
  object-fit: contain;
}
.mq-popover-head-art {
  width: 1.5rem;
  height: 1.5rem;
  flex-shrink: 0;
  object-fit: contain;
}
.mq-option.is-held {
  grid-column: 1 / -1;
  background: #a83e71;
  border-color: #ffd0b2;
}
.mq-option.is-romance {
  background: #5a2f4c;
}
.mq-option.is-friend {
  background: #2f4a45;
}
.mq-option.is-topic {
  text-transform: none;
  font-weight: 600;
  background: #343b4d;
}
.mq-option.is-echo {
  border-style: dashed;
}
.mq-option:disabled {
  opacity: 0.5;
  cursor: default;
}
.mq-option:disabled .mq-option-label {
  text-decoration: line-through;
}
.mq-option-tag {
  flex-shrink: 0;
  font-size: 0.6rem;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  opacity: 0.8;
}
@container (max-width: 30rem) {
  .mq-popover-line {
    padding: 0.5rem 0.6rem 0;
  }
  .mq-popover-line + .mq-popover-body {
    margin-top: 0.5rem;
  }
  .mq-popover-body {
    gap: 0.45rem;
    padding: 0.5rem 0.6rem 0.6rem;
  }
  .mq-popover-commands {
    grid-template-columns: repeat(auto-fill, minmax(6.75rem, 1fr));
    gap: 0.4rem;
  }
  .mq-popover-topics {
    gap: 0.35rem;
  }
  .mq-option {
    min-height: 2.75rem;
    padding: 0.35rem 0.55rem;
    font-size: 0.85rem;
  }
}
@media (hover: hover) {
  .mq-option:hover:not(:disabled) {
    background: #8a3f6d;
  }
}
@media (prefers-reduced-motion: reduce) {
  .mq-option:active:not(:disabled) {
    transform: none;
  }
}
</style>
