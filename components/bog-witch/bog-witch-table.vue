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
          <span class="bog-plate-name">{{ witch.name }}</span>
          <span class="bog-plate-renown">
            <b>{{ witch.renown }}</b> Renown
          </span>
          <span class="bog-plate-state">
            {{ stateOf(witch) }}
            <span
              v-if="match.phase === 'forage' && witch.status === 'foraging'"
              class="bog-pips"
              role="img"
              :aria-label="
                witch.curses === 1 ? '1 curse' : `${witch.curses} curses`
              "
            >
              <span
                v-for="step in match.rules.curseLimit"
                :key="step"
                class="bog-pip"
                :class="{ 'bog-pip-awake': step <= witch.curses }"
              />
            </span>
          </span>
        </button>
      </li>
    </ol>

    <section class="bog-stage" :aria-label="stageTitle">
      <h2 class="bog-stage-title">{{ stageTitle }}</h2>
      <div
        class="bog-market"
        :class="{ 'bog-hexes': choosingHex && shownCards.length <= 3 }"
        :style="{
          '--cards': choosingHex ? shownCards.length : marketSize,
          '--narrow': narrowColumns,
        }"
      >
        <BogWitchCard
          v-for="id in shownCards"
          :id="id"
          :key="id"
          :ready="claims.has(id) || playable.has(id)"
          :playing="choosingHex"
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
            {{ emptyPouch }}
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
          >
            <BogWitchPicture
              v-if="step <= you.curses"
              asset="ingredient/curse"
            />
          </span>
        </span>
      </div>
      <button
        v-if="you.familiars.length > 0"
        type="button"
        class="bog-familiars"
        @click="looking = you.seat"
      >
        <span class="bog-label">Familiars</span>
        <span class="bog-familiar-names">{{ familiarNames }}</span>
        <b class="bog-familiar-count" aria-hidden="true">{{
          you.familiars.length
        }}</b>
      </button>
      <button
        v-for="id in hexesOnYou"
        :key="id"
        type="button"
        class="bog-familiars bog-hexed"
        @click="picked = id"
      >
        <span class="bog-label">Hexed</span>
        <span class="bog-familiar-names">{{ cardOf(id).name }}</span>
        <b class="bog-familiar-count" aria-hidden="true">1</b>
      </button>
    </section>

    <section class="bog-deck" aria-label="What you can do">
      <p class="bog-line" role="status" data-testid="bog-line">
        {{ prompt }}
      </p>
      <div class="bog-buttons">
        <template v-if="match.phase === 'forage' && you.status === 'foraging'">
          <button
            type="button"
            class="bog-button btn btn-secondary"
            :aria-disabled="!can('draw')"
            data-testid="bog-draw"
            @click="can('draw') && store.act({ type: 'draw' })"
          >
            {{ you.drawn.length > 0 ? 'Forage again' : 'Forage' }}
          </button>
          <button
            v-if="hasHat"
            type="button"
            class="bog-button btn btn-accent"
            :aria-disabled="!can('peek')"
            @click="can('peek') && store.act({ type: 'peek' })"
          >
            Ask the hat
          </button>
          <button
            type="button"
            class="bog-button btn btn-primary"
            :aria-disabled="!can('keep')"
            data-testid="bog-keep"
            @click="can('keep') && store.act({ type: 'keep' })"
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
          <p class="w-full text-sm font-bold">Play it on</p>
          <button
            v-for="target in playable.get(picked)"
            :key="target"
            type="button"
            class="btn btn-secondary h-auto min-h-11 flex-1 py-1 leading-tight"
            :data-testid="`bog-hex-${target}`"
            @click="hex(target)"
          >
            {{ store.names[target] }}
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
import { useBogWitchOnlineStore } from '~/stores/bogWitchOnlineStore'
import { useBogWitchStore } from '~/stores/bogWitchStore'
import { cardOf } from '~/utils/bogWitch/cards'
import { awake } from '~/utils/bogWitch/engine'
import { pouchSize } from '~/utils/bogWitch/pouch'
import type { Mark, Move, Witch } from '~/utils/bogWitch/types'
import { INGREDIENTS } from '~/utils/bogWitch/types'

defineEmits<{ again: []; home: [] }>()

const MARK_CARD: Record<Mark, string> = {
  loseFirst: 'the-inconvenient-boot',
  startCursed: 'eyes-in-the-duckweed',
  draftLast: 'the-very-slow-queue',
  weakPotion: 'something-in-the-pot',
  spill: 'butterfingers',
  familiarsRest: 'the-familiars-union',
  oneMore: 'go-on-one-more',
}

const props = defineProps<{ online?: boolean }>()
const local = useBogWitchStore()
const remote = useBogWitchOnlineStore()
const store = computed(() => (props.online ? remote : local))
const match = computed(() => store.value.match)
const you = computed(() => store.value.you)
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
const emptyPouch = computed(() => {
  if (you.value?.status === 'burst') return 'Gone. All of it.'
  return match.value?.phase === 'forage' ? 'Empty so far' : 'All spent'
})
const familiarNames = computed(() =>
  (you.value?.familiars ?? []).map((id) => cardOf(id).name).join(', '),
)
const claims = computed(
  () =>
    new Set(
      store.value.moves.flatMap((move) =>
        move.type === 'claim' ? [move.card] : [],
      ),
    ),
)
const playable = computed(() => {
  const targets = new Map<string, number[]>()
  for (const move of store.value.moves)
    if (move.type === 'hex')
      targets.set(move.card, [...(targets.get(move.card) ?? []), move.target])
  return targets
})
const choosingHex = computed(
  () => store.value.yourTurn && match.value?.phase === 'bewitch',
)
const shownCards = computed(() =>
  choosingHex.value ? (you.value?.hexes ?? []) : (match.value?.market ?? []),
)
const marketSize = computed(
  () =>
    (match.value?.witches.length ?? 2) + (match.value?.rules.marketExtra ?? 2),
)
const narrowColumns = computed(() => (marketSize.value <= 4 ? 2 : 3))
const hasHat = computed(() =>
  Boolean(you.value && awake(you.value, 'peek').length > 0),
)
const hexesOnYou = computed(() =>
  (you.value?.marks ?? []).map((mark) => MARK_CARD[mark]),
)
const mustRelease = computed(
  () =>
    pickedCard.value?.category === 'familiar' &&
    claims.value.has(picked.value ?? '') &&
    (you.value?.familiars.length ?? 0) >=
      (match.value?.rules.familiarLimit ?? 3),
)
const stageTitle = computed(() => {
  if (choosingHex.value) return 'Your hexes. Play one?'
  return match.value?.night === match.value?.rules.nights
    ? 'The Great Bog Sabbath. Potions and stew count double.'
    : 'The Bog Market'
})

const can = (type: Move['type']) =>
  store.value.moves.some((move) => move.type === type)
const isActing = (seat: number) =>
  match.value?.turn === seat &&
  match.value.phase !== 'over' &&
  !store.value.report

const chance = computed(() => `${Math.round(store.value.curseOdds * 100)}%`)
const prompt = computed(() => {
  const now = match.value
  const me = you.value
  if (!now || !me) return ''
  if (!store.value.yourTurn) return store.value.latest?.text ?? ''
  if (now.phase === 'forage') {
    if (store.value.peeked)
      return store.value.peeked === 'curse'
        ? 'The hat whispers: the next one is a curse.'
        : `The hat whispers: the next one is ${store.value.peeked === 'bogweed' ? 'bogweed' : `a ${store.value.peeked}`}.`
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
  if (!now || store.value.report) return ''
  const name = store.value.names[now.turn] ?? ''
  if (now.phase === 'forage') return `${name} is foraging…`
  if (now.phase === 'draft') return `${name} is choosing…`
  return `${name} is up to something…`
})

function face(witch: Witch): string {
  const id =
    witch.seat === you.value?.seat || witch.seat === 0
      ? 'you'
      : store.value.cast[witch.seat - 1]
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
    return witch.status === 'kept' ? `Kept ${size}` : `Has ${size}`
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
  store.value.act({
    type: 'claim',
    card,
    ...(goodbye ? { release: goodbye } : {}),
  })
  picked.value = null
}

function hex(target: number) {
  if (picked.value) store.value.act({ type: 'hex', card: picked.value, target })
  picked.value = null
}

watch(picked, () => (release.value = null))
watch(
  () => store.value.report,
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
  display: grid;
  width: 100%;
  height: 100%;
  min-width: 0;
  grid-template:
    'name' auto
    'renown' auto
    'state' minmax(1.25em, auto) / minmax(0, 1fr);
  align-content: center;
  align-items: center;
  column-gap: 0.6em;
  padding: 0.3em 0.45em;
  line-height: 1.25;
  text-align: left;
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
.bog-plate-name {
  grid-area: name;
  overflow: hidden;
  font-weight: 700;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.bog-plate-renown {
  grid-area: renown;
  white-space: nowrap;
}
.bog-plate-face {
  display: none;
  grid-area: face;
  width: 2.5em;
  height: 2.5em;
  overflow: hidden;
  border-radius: 0.5em;
}
.bog-plate-face :deep(img) {
  object-position: 50% 45%;
  scale: 1.4;
}
.bog-plate-state {
  display: flex;
  grid-area: state;
  align-items: center;
  gap: 0.5em;
  white-space: nowrap;
}
.bog-pips {
  display: inline-flex;
  gap: 0.18em;
}
.bog-pip {
  width: 0.62em;
  height: 0.62em;
  border: 1.5px solid var(--color-secondary);
  border-radius: 50%;
}
.bog-pip-awake {
  background: var(--color-secondary);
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
  grid-template-columns: repeat(var(--narrow), minmax(0, 1fr));
  grid-template-rows: repeat(2, minmax(0, 1fr));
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
  border-color: transparent;
}
.bog-curse-awake :deep(img) {
  scale: 1.55;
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
.bog-familiar-names {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.bog-familiar-count {
  display: none;
}
.bog-hexed .bog-label {
  color: var(--color-warning);
  opacity: 1;
}
.bog-deck {
  grid-area: deck;
}
.bog-line {
  display: grid;
  min-height: 2.5em;
  padding-bottom: 0.4em;
  box-sizing: content-box;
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
  line-height: 1.1;
}
.bog-button[aria-disabled='true'] {
  border-color: transparent;
  background: var(--color-base-100);
  color: color-mix(in oklab, var(--color-base-content) 60%, transparent);
  cursor: default;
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

@container bog (min-width: 640px) {
  .bog-plate {
    grid-template:
      'face name' auto
      'face renown' auto
      'face state' minmax(1.25em, auto) / auto minmax(0, 1fr);
  }
  .bog-plate-face {
    display: block;
    width: 3.2em;
    height: 3.2em;
  }
}
@container bog (min-width: 980px) or ((min-width: 640px) and (max-height: 430px)) {
  .bog-plate {
    grid-template:
      'face name state' auto
      'face renown state' auto / auto minmax(0, 1fr) auto;
  }
  .bog-plate-face {
    width: 2.5em;
    height: 2.5em;
  }
  .bog-plate-state {
    flex-direction: column;
    align-items: flex-end;
    gap: 0.2em;
  }
}
@container bog (min-width: 640px) and (max-aspect-ratio: 11/10) {
  .bog-market {
    grid-template-rows: repeat(2, minmax(0, 24rem));
    align-content: center;
  }
}
@container bog (min-width: 900px) and (min-aspect-ratio: 11/10) {
  .bog-market {
    grid-template-columns: repeat(var(--cards), minmax(0, 15rem));
    grid-template-rows: minmax(0, 24rem);
    place-content: center;
  }
}
@container bog (max-width: 460px) {
  .bog-harvest {
    flex-wrap: nowrap;
    gap: 0.9em;
  }
  .bog-familiars {
    flex: none;
  }
  .bog-familiar-names {
    position: absolute;
    clip-path: inset(50%);
  }
  .bog-familiar-count {
    display: block;
    line-height: 1.55;
  }
}
@container bog (max-width: 460px) and (max-height: 590px) {
  .bog-market {
    --bog-card-type: 0.69rem;
  }
  .bog-stage-title {
    display: none;
  }
}
@container bog (min-width: 620px) and (max-height: 430px) {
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
    grid-template-rows: repeat(2, minmax(0, 1fr));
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
.bog-market.bog-hexes {
  display: flex;
  align-items: center;
  justify-content: center;
}
.bog-hexes > * {
  height: min(100%, 22rem);
  flex: 0 1 min(48%, 15rem);
}
@media (prefers-reduced-motion: reduce) {
  .bog-drop-enter-active {
    transition: none;
  }
}
</style>
