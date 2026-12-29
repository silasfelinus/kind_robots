<template>
  <div v-if="match && you" class="bog-table" :data-phase="match.phase">
    <div class="bog-backdrop" aria-hidden="true">
      <BogWitchPicture asset="scene/table" />
    </div>

    <ol class="bog-plates" aria-label="Witches">
      <li v-for="witch in match.witches" :key="witch.seat">
        <button
          type="button"
          class="bog-plate"
          :class="{ 'bog-plate-turn': isActing(witch.seat) }"
          @click="looking = witch.seat"
        >
          <span class="bog-plate-face">
            <BogWitchPicture :asset="face(witch)">{{
              witch.name.charAt(0)
            }}</BogWitchPicture>
          </span>
          <span class="min-w-0 flex-1 text-left">
            <span class="block truncate font-bold leading-tight">{{
              witch.name
            }}</span>
            <span class="block truncate text-[0.88em] leading-tight">
              <b>{{ witch.renown }}</b> Renown
            </span>
          </span>
          <span class="bog-plate-state">{{ stateOf(witch) }}</span>
        </button>
      </li>
    </ol>

    <section class="bog-stage" :aria-label="stageTitle">
      <h2 class="bog-stage-title">{{ stageTitle }}</h2>
      <div class="bog-market" :style="{ '--cards': shownCards.length }">
        <BogWitchCard
          v-for="id in shownCards"
          :id="id"
          :key="id"
          :ready="claims.has(id) || playable.has(id)"
          :dim="match.phase === 'draft' && store.yourTurn && !claims.has(id)"
          :data-testid="`bog-card-${id}`"
          @click="picked = id"
        />
        <p v-if="shownCards.length === 0" class="bog-empty">
          Nothing left on the table tonight.
        </p>
      </div>
    </section>

    <section class="bog-harvest" aria-label="Your harvest">
      <div class="bog-pot">
        <span class="bog-label">
          Your harvest
          <b>{{ harvestSize }}</b>
        </span>
        <TransitionGroup tag="span" name="bog-drop" class="bog-pouch">
          <BogWitchIngredient
            v-for="entry in pouch"
            :key="entry.kind"
            :kind="entry.kind"
            :count="entry.count"
          />
          <span v-if="pouch.length === 0" key="none" class="opacity-70">
            {{ you.status === 'burst' ? 'Gone. All of it.' : 'Empty so far' }}
          </span>
        </TransitionGroup>
      </div>
      <div
        class="bog-curses"
        role="img"
        :aria-label="`${you.curses} of ${match.rules.curseLimit} curses`"
      >
        <span class="bog-label">Curses</span>
        <span class="flex gap-1">
          <span
            v-for="step in match.rules.curseLimit"
            :key="step"
            class="bog-curse"
            :class="{ 'bog-curse-awake': step <= you.curses }"
          />
        </span>
      </div>
      <button
        v-if="you.familiars.length > 0"
        type="button"
        class="bog-familiars"
        @click="looking = 0"
      >
        <span class="bog-label">Familiars</span>
        <span class="truncate">{{ familiarNames }}</span>
      </button>
    </section>

    <section class="bog-deck" aria-label="What you can do">
      <p class="bog-line" role="status" data-testid="bog-line">
        {{ prompt }}
      </p>
      <div class="bog-buttons">
        <template v-if="store.yourTurn && match.phase === 'forage'">
          <button
            type="button"
            class="bog-button btn btn-secondary"
            :disabled="!can('draw')"
            data-testid="bog-draw"
            @click="store.act({ type: 'draw' })"
          >
            {{ you.drawn.length > 0 ? 'Forage again' : 'Forage' }}
          </button>
          <button
            v-if="can('peek')"
            type="button"
            class="bog-button btn btn-accent"
            @click="store.act({ type: 'peek' })"
          >
            Ask the hat
          </button>
          <button
            type="button"
            class="bog-button btn btn-primary"
            :disabled="!can('keep')"
            data-testid="bog-keep"
            @click="store.act({ type: 'keep' })"
          >
            Keep harvest
          </button>
        </template>
        <button
          v-else-if="store.yourTurn && match.phase === 'draft'"
          type="button"
          class="bog-button btn btn-primary"
          data-testid="bog-pass"
          @click="store.act({ type: 'pass' })"
        >
          Done, stew the rest
        </button>
        <button
          v-else-if="store.yourTurn && match.phase === 'bewitch'"
          type="button"
          class="bog-button btn btn-primary"
          data-testid="bog-rest"
          @click="store.act({ type: 'rest' })"
        >
          Save my hexes
        </button>
        <p v-else class="bog-waiting">{{ waiting }}</p>
      </div>
    </section>

    <BogWitchSheet
      v-if="picked && pickedCard"
      :title="pickedCard.name"
      @close="picked = null"
    >
      <BogWitchCard :id="picked" full class="w-full" />
      <div v-if="mustRelease" class="mt-3">
        <p class="font-bold">Three familiars is plenty. Who goes home?</p>
        <div class="mt-2 flex flex-col gap-2">
          <button
            v-for="id in you.familiars"
            :key="id"
            type="button"
            class="btn btn-sm h-auto justify-start py-2"
            :class="{ 'btn-accent': release === id }"
            :aria-pressed="release === id"
            @click="release = id"
          >
            {{ cardOf(id).name }}
          </button>
        </div>
      </div>
      <template v-if="claims.has(picked) || playable.has(picked)" #actions>
        <button
          v-if="claims.has(picked)"
          type="button"
          class="btn btn-primary flex-1"
          :disabled="mustRelease && !release"
          data-testid="bog-claim"
          @click="claim"
        >
          Claim it
        </button>
        <template v-else>
          <button
            v-for="target in playable.get(picked)"
            :key="target"
            type="button"
            class="btn btn-secondary flex-1"
            :data-testid="`bog-hex-${target}`"
            @click="hex(target)"
          >
            Hex {{ store.names[target] }}
          </button>
        </template>
      </template>
    </BogWitchSheet>

    <BogWitchSheet
      v-else-if="looking !== null && lookedAt"
      :title="lookedAt.name"
      @close="looking = null"
    >
      <BogWitchDossier :witch="lookedAt" @look="lookCloser" />
    </BogWitchSheet>

    <BogWitchReport
      v-if="store.report"
      @again="$emit('again')"
      @home="$emit('home')"
    />
  </div>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useBogWitchStore } from '~/stores/bogWitchStore'
import { cardOf } from '~/utils/bogWitch/cards'
import { pouchSize } from '~/utils/bogWitch/pouch'
import type { Move, Witch } from '~/utils/bogWitch/types'
import { INGREDIENTS } from '~/utils/bogWitch/types'

defineEmits<{ again: []; home: [] }>()

const store = useBogWitchStore()
const match = computed(() => store.match)
const you = computed(() => store.you)
const picked = ref<string | null>(null)
const release = ref<string | null>(null)
const looking = ref<number | null>(null)

const lookedAt = computed(() =>
  looking.value === null ? null : match.value?.witches[looking.value],
)
const pickedCard = computed(() => (picked.value ? cardOf(picked.value) : null))
const harvestSize = computed(() => (you.value ? pouchSize(you.value.pouch) : 0))
const pouch = computed(() =>
  INGREDIENTS.map((kind) => ({
    kind,
    count: you.value?.pouch[kind] ?? 0,
  })).filter((entry) => entry.count > 0),
)
const familiarNames = computed(() =>
  (you.value?.familiars ?? []).map((id) => cardOf(id).name).join(', '),
)
const claims = computed(
  () =>
    new Set(
      store.moves.flatMap((move) => (move.type === 'claim' ? [move.card] : [])),
    ),
)
const playable = computed(() => {
  const targets = new Map<string, number[]>()
  for (const move of store.moves)
    if (move.type === 'hex')
      targets.set(move.card, [...(targets.get(move.card) ?? []), move.target])
  return targets
})
const choosingHex = computed(
  () => store.yourTurn && match.value?.phase === 'bewitch',
)
const shownCards = computed(() =>
  choosingHex.value ? (you.value?.hexes ?? []) : (match.value?.market ?? []),
)
const mustRelease = computed(
  () =>
    pickedCard.value?.category === 'familiar' &&
    claims.value.has(picked.value ?? '') &&
    (you.value?.familiars.length ?? 0) >=
      (match.value?.rules.familiarLimit ?? 3),
)
const stageTitle = computed(() =>
  choosingHex.value ? 'Your hexes. Play one?' : 'The Bog Market',
)

const can = (type: Move['type']) =>
  store.moves.some((move) => move.type === type)
const isActing = (seat: number) =>
  match.value?.turn === seat && match.value.phase !== 'over' && !store.report

const chance = computed(() => `${Math.round(store.curseOdds * 100)}%`)
const prompt = computed(() => {
  const now = match.value
  const me = you.value
  if (!now || !me) return ''
  if (!store.yourTurn) return store.latest?.text ?? ''
  if (now.phase === 'forage') {
    if (store.peeked)
      return store.peeked === 'curse'
        ? 'The hat whispers: the next one is a curse.'
        : `The hat whispers: the next one is ${store.peeked === 'bogweed' ? 'bogweed' : `a ${store.peeked}`}.`
    const danger = me.curses >= now.rules.curseLimit - 1
    return danger
      ? `One more curse is a Bogburst. Chance on the next draw: ${chance.value}.`
      : `Chance of a curse on the next draw: ${chance.value}.`
  }
  if (now.phase === 'draft')
    return 'Your pick. Tap a card to read it and claim it.'
  return 'Your cauldron is on the boil. Tap a hex to play it, or save it.'
})
const waiting = computed(() => {
  const now = match.value
  if (!now || store.report) return ''
  const name = store.names[now.turn] ?? ''
  if (now.phase === 'forage') return `${name} is foraging…`
  if (now.phase === 'draft') return `${name} is choosing…`
  return `${name} is up to something…`
})

function face(witch: Witch): string {
  const id = witch.seat === 0 ? 'you' : store.cast[witch.seat - 1]
  const mood =
    witch.status === 'burst'
      ? 'burst'
      : witch.status === 'kept'
        ? 'smug'
        : witch.curses >= 2
          ? 'cursed'
          : witch.curses === 1
            ? 'tempted'
            : 'calm'
  return `witch/${id}/${mood}`
}

function stateOf(witch: Witch): string {
  if (witch.status === 'burst') return 'Bogburst'
  const size = pouchSize(witch.pouch)
  if (match.value?.phase === 'forage')
    return witch.status === 'kept'
      ? `Kept ${size}`
      : `${size} in, ${witch.curses} cursed`
  return match.value?.phase === 'draft' ? `${size} to spend` : ''
}

function lookCloser(id: string) {
  looking.value = null
  picked.value = id
}

function claim() {
  const card = picked.value
  if (!card) return
  const goodbye = mustRelease.value ? release.value : null
  store.act({ type: 'claim', card, ...(goodbye ? { release: goodbye } : {}) })
  picked.value = null
}

function hex(target: number) {
  if (picked.value) store.act({ type: 'hex', card: picked.value, target })
  picked.value = null
}

watch(picked, () => (release.value = null))
watch(
  () => store.report,
  (report) => {
    if (!report) return
    picked.value = null
    looking.value = null
  },
)
</script>

<style scoped>
.bog-table {
  --gap: clamp(0.35rem, 1.2cqmin, 0.75rem);
  position: relative;
  display: grid;
  width: 100%;
  height: 100%;
  min-height: 0;
  grid-template:
    'plates' auto
    'stage' minmax(0, 1fr)
    'harvest' auto
    'deck' auto / minmax(0, 1fr);
  gap: var(--gap);
  padding: var(--gap);
  overflow: hidden;
  background: var(--color-base-200);
  color: var(--color-base-content);
  font-size: clamp(0.72rem, 1.5cqmin + 0.35rem, 1rem);
  isolation: isolate;
}
.bog-backdrop {
  position: absolute;
  inset: 0;
  z-index: -1;
  opacity: 0.55;
}
.bog-backdrop :deep([data-art-missing]) {
  background: transparent;
}
.bog-plates {
  grid-area: plates;
  display: grid;
  grid-auto-flow: column;
  grid-auto-columns: minmax(0, 1fr);
  gap: var(--gap);
}
.bog-plate {
  display: flex;
  width: 100%;
  height: 100%;
  min-width: 0;
  align-items: center;
  gap: 0.5em;
  padding: 0.35em 0.5em;
  border: 2px solid transparent;
  border-radius: 0.6em;
  background: var(--color-base-100);
  cursor: pointer;
}
.bog-plate:focus-visible,
.bog-familiars:focus-visible {
  outline: 3px solid var(--color-primary);
}
.bog-plate-turn {
  border-color: var(--color-primary);
}
.bog-plate-face {
  flex: none;
  width: 2.5em;
  height: 2.5em;
  overflow: hidden;
  border-radius: 0.5em;
}
.bog-plate-state {
  flex: none;
  font-size: 0.88em;
  white-space: nowrap;
}
.bog-stage {
  grid-area: stage;
  display: flex;
  min-height: 0;
  flex-direction: column;
  gap: 0.3em;
}
.bog-stage-title {
  flex: none;
  font-weight: 800;
  text-align: center;
}
.bog-market {
  --bog-card-type: clamp(0.66rem, 0.34rem + 1.7cqmin, 1.05rem);
  display: grid;
  min-height: 0;
  flex: 1 1 0;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  grid-auto-rows: minmax(0, 1fr);
  gap: var(--gap);
}
.bog-empty {
  grid-column: 1 / -1;
  align-self: center;
  text-align: center;
}
.bog-harvest {
  grid-area: harvest;
  display: flex;
  min-width: 0;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.4em 1em;
  padding: 0.5em 0.7em;
  border-radius: 0.7em;
  background: var(--color-base-100);
}
.bog-pot {
  flex: 1 1 12em;
  min-width: 0;
}
.bog-pouch {
  display: flex;
  flex-wrap: wrap;
  min-height: 1.7em;
  align-items: center;
  gap: 0.3em;
}
.bog-label {
  display: block;
  font-size: 0.85em;
  font-weight: 700;
  opacity: 0.8;
}
.bog-curse {
  width: 1.35em;
  height: 1.35em;
  border: 2px solid var(--color-secondary);
  border-radius: 50%;
}
.bog-curse-awake {
  background: var(--color-secondary);
}
.bog-familiars {
  display: flex;
  min-width: 0;
  max-width: 100%;
  flex: 1 1 12em;
  flex-direction: column;
  text-align: left;
  cursor: pointer;
}
.bog-deck {
  grid-area: deck;
}
.bog-line {
  display: grid;
  min-height: 2.6em;
  place-items: center;
  font-size: 1.05em;
  font-weight: 600;
  line-height: 1.25;
  text-align: center;
  text-wrap: balance;
}
.bog-buttons {
  display: flex;
  height: 3.1rem;
  align-items: stretch;
  gap: var(--gap);
}
.bog-button {
  height: 100%;
  flex: 1 1 0;
  padding-inline: 0.5rem;
  font-size: 1rem;
  font-weight: 800;
}
.bog-waiting {
  flex: 1;
  align-self: center;
  text-align: center;
  opacity: 0.8;
}
.bog-drop-enter-active {
  transition:
    translate 220ms ease-out,
    opacity 220ms ease-out;
}
.bog-drop-enter-from {
  translate: 0 -0.8em;
  opacity: 0;
}

@container bog (min-width: 700px) {
  .bog-market {
    grid-template-columns: repeat(var(--cards), minmax(0, 15rem));
    grid-template-rows: minmax(0, 24rem);
    place-content: center;
  }
}
@container bog (min-width: 700px) and (max-height: 430px) {
  .bog-table {
    grid-template:
      'plates plates' auto
      'stage harvest' auto
      'stage deck' minmax(0, 1fr) / minmax(0, 1fr) 15.5rem;
  }
  .bog-stage-title {
    display: none;
  }
  .bog-market {
    --bog-card-type: 0.66rem;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    grid-template-rows: none;
    place-content: stretch;
  }
  .bog-deck {
    display: flex;
    flex-direction: column;
    justify-content: space-between;
  }
}
@container bog (min-width: 1000px) and (min-height: 560px) {
  .bog-table {
    font-size: 1rem;
  }
  .bog-deck {
    width: min(100%, 44rem);
    justify-self: center;
  }
}
@media (prefers-reduced-motion: reduce) {
  .bog-drop-enter-active {
    transition: none;
  }
}
</style>
