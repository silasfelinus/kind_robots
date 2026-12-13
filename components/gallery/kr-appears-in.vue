<!-- /components/gallery/kr-appears-in.vue -->
<template>
  <section
    v-if="subject && (cards.length || showSkeleton || canAdd)"
    class="kr-appears-in mt-4"
    aria-label="Games this appears in"
  >
    <header class="mb-2 flex items-center gap-2">
      <span
        class="flex h-6 w-6 items-center justify-center rounded-full bg-primary/15 text-primary"
      >
        <Icon name="kind-icon:arcade" class="kr-icon-3-5" />
      </span>
      <h3
        class="text-xs font-bold uppercase tracking-widest text-base-content/70"
      >
        Appears in
      </h3>
      <span
        v-if="cards.length"
        class="badge badge-sm badge-primary badge-outline font-semibold"
      >
        {{ cards.length }} {{ cards.length === 1 ? 'game' : 'games' }}
      </span>
      <span
        v-else-if="canAdd && !showSkeleton"
        class="text-xs text-base-content/55"
      >
        Not in a game yet
      </span>
    </header>

    <div
      class="kr-appears-in__rail -mx-1 flex snap-x snap-mandatory gap-3 overflow-x-auto px-1 pb-2 pt-1"
    >
      <template v-if="showSkeleton">
        <div
          v-for="n in 3"
          :key="`skeleton-${n}`"
          class="skeleton aspect-[3/4] w-32 shrink-0 rounded-xl"
        />
      </template>

      <NuxtLink
        v-for="card in cards"
        :key="card.game.key"
        :to="card.game.route"
        class="kr-appears-in__cart group relative aspect-[3/4] w-32 shrink-0 snap-start overflow-hidden rounded-xl border-2 bg-base-300 shadow-md"
        :class="statusFrame(card.status)"
        :title="cardTitle(card)"
      >
        <img
          :src="card.game.image"
          :alt="`${card.game.title} cover`"
          loading="lazy"
          decoding="async"
          class="absolute inset-0 h-full w-full object-cover transition-transform duration-300 group-hover:scale-110"
        />
        <div
          class="absolute inset-0 bg-gradient-to-t from-black/90 via-black/25 to-black/10"
        />

        <span
          class="absolute left-1.5 top-1.5 flex items-center gap-1 rounded-full px-1.5 py-0.5 text-[0.6rem] font-bold uppercase tracking-wide shadow"
          :class="statusPill(card.status)"
        >
          <Icon :name="statusIcon(card.status)" class="kr-icon-3" />
          {{ statusLabel(card.status) }}
        </span>

        <span
          class="absolute right-1.5 top-1.5 flex h-6 w-6 items-center justify-center rounded-full bg-black/55 text-white ring-1 ring-white/30"
        >
          <Icon :name="card.game.icon" class="kr-icon-3-5" />
        </span>

        <div class="absolute inset-x-0 bottom-0 flex flex-col gap-1.5 p-2">
          <img
            v-if="card.game.titleArt"
            :src="card.game.titleArt"
            :alt="card.game.title"
            loading="lazy"
            decoding="async"
            class="kr-appears-in__logo max-h-9 w-full object-contain object-left"
          />
          <span
            v-else
            class="kr-appears-in__logo text-sm font-black leading-tight text-white"
          >
            {{ card.game.shortTitle }}
          </span>

          <div class="flex flex-wrap gap-1">
            <span
              v-for="role in card.roles"
              :key="role.id"
              class="rounded bg-primary px-1.5 py-0.5 text-[0.62rem] font-bold leading-none text-primary-content shadow"
            >
              {{ role.label }}
            </span>
          </div>
        </div>

        <span
          class="pointer-events-none absolute inset-0 flex items-center justify-center bg-primary/0 opacity-0 transition-all duration-200 group-hover:bg-primary/25 group-hover:opacity-100"
        >
          <span
            class="flex h-10 w-10 items-center justify-center rounded-full bg-base-100/90 text-primary shadow-lg"
          >
            <Icon name="kind-icon:play" class="kr-icon-5" />
          </span>
        </span>
      </NuxtLink>

      <button
        v-if="canAdd"
        type="button"
        class="kr-appears-in__cart kr-appears-in__add group relative flex aspect-[3/4] w-32 shrink-0 snap-start flex-col items-center justify-center gap-2 overflow-hidden rounded-xl border-2 border-dashed border-primary/50 bg-primary/5 p-2 text-center text-primary shadow-sm hover:border-primary hover:bg-primary/10"
        aria-haspopup="dialog"
        @click="pickerOpen = true"
      >
        <span
          class="flex h-11 w-11 items-center justify-center rounded-full bg-primary text-primary-content shadow-lg transition-transform duration-200 group-hover:rotate-90"
        >
          <Icon name="kind-icon:plus" class="kr-icon-6" />
        </span>
        <span class="text-sm font-black leading-tight">Add to a game</span>
        <span class="text-[0.62rem] font-semibold text-base-content/60">
          Pick a game and a role
        </span>
      </button>
    </div>

    <kr-add-to-game
      v-if="pickerOpen && subject"
      :entity-type="subject.entityType"
      :entity-id="subject.entityId"
      :subject-name="subjectName"
      :subject-art="subjectArt"
      @close="pickerOpen = false"
    />
  </section>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import {
  useGameAppearanceStore,
  type GameAppearanceCard,
} from '@/stores/gameAppearanceStore'
import { useUserStore } from '@/stores/userStore'
import {
  isGameAppearanceEntityType,
  type GameAppearanceEntityType,
  type GameAppearanceStatusValue,
} from '@/utils/gameRegistry'

const props = defineProps<{
  entityType?: string | null
  entityId?: number | string | null
  subjectName?: string | null
  subjectArt?: string | null
}>()

const store = useGameAppearanceStore()
const userStore = useUserStore()
const pickerOpen = ref(false)

const subject = computed<{
  entityType: GameAppearanceEntityType
  entityId: number
} | null>(() => {
  const entityType = props.entityType ?? ''
  const entityId = Number(props.entityId)
  if (!isGameAppearanceEntityType(entityType)) return null
  if (!Number.isInteger(entityId) || entityId <= 0) return null
  return { entityType, entityId }
})

const cards = computed<GameAppearanceCard[]>(() =>
  subject.value
    ? store.cardsFor(subject.value.entityType, subject.value.entityId)
    : [],
)

const canAdd = computed(() => Boolean(subject.value) && userStore.isAdmin)

const showSkeleton = computed(() => {
  if (!subject.value) return false
  const { entityType, entityId } = subject.value
  return (
    !store.isLoaded(entityType, entityId) &&
    Boolean(store.loading[`${entityType}:${entityId}`])
  )
})

const STATUS_META: Record<
  GameAppearanceStatusValue,
  { label: string; icon: string; pill: string; frame: string }
> = {
  CANON: {
    label: 'Canon',
    icon: 'kind-icon:star',
    pill: 'bg-warning text-warning-content',
    frame: 'border-warning hover:shadow-warning/40',
  },
  WIRED: {
    label: 'In game',
    icon: 'kind-icon:play',
    pill: 'bg-success text-success-content',
    frame:
      'border-base-content/20 hover:border-primary hover:shadow-primary/40',
  },
  PLANNED: {
    label: 'Planned',
    icon: 'kind-icon:sparkles',
    pill: 'bg-base-100/90 text-base-content',
    frame: 'border-dashed border-base-content/40 hover:border-primary',
  },
}

function statusLabel(status: GameAppearanceStatusValue): string {
  return STATUS_META[status].label
}

function statusIcon(status: GameAppearanceStatusValue): string {
  return STATUS_META[status].icon
}

function statusPill(status: GameAppearanceStatusValue): string {
  return STATUS_META[status].pill
}

function statusFrame(status: GameAppearanceStatusValue): string {
  return STATUS_META[status].frame
}

function cardTitle(card: GameAppearanceCard): string {
  const roles = card.roles.map((role) => role.label).join(', ')
  const notes = card.roles
    .map((role) => role.note)
    .filter(Boolean)
    .join(' ')
  return [`${card.game.title}: ${roles}`, card.game.tagline, notes]
    .filter(Boolean)
    .join('\n')
}

watch(
  subject,
  (value) => {
    if (!value) return
    void store.fetchForEntity(value.entityType, value.entityId)
  },
  { immediate: true },
)
</script>

<style scoped>
.kr-appears-in__rail {
  scrollbar-width: thin;
}

.kr-appears-in__cart {
  transition:
    transform 200ms ease,
    box-shadow 200ms ease,
    border-color 200ms ease;
}

.kr-appears-in__cart:hover,
.kr-appears-in__cart:focus-visible {
  transform: translateY(-4px) rotate(-1deg);
  box-shadow: 0 12px 24px -8px rgb(0 0 0 / 0.45);
}

.kr-appears-in__logo {
  filter: drop-shadow(0 2px 3px rgb(0 0 0 / 0.85));
}

@media (prefers-reduced-motion: reduce) {
  .kr-appears-in__cart,
  .kr-appears-in__cart img {
    transition: none;
  }

  .kr-appears-in__cart:hover,
  .kr-appears-in__cart:focus-visible {
    transform: none;
  }
}
</style>
