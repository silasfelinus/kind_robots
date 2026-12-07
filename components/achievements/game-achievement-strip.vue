<template>
  <section
    v-if="entries.length"
    class="space-y-2"
    :aria-label="`${title} achievements`"
  >
    <div class="flex items-center justify-between gap-2">
      <p class="text-xs font-bold uppercase tracking-widest opacity-70">
        Achievements · {{ earnedCount }}/{{ entries.length }}
      </p>
      <NuxtLink
        v-if="layout !== 'icons'"
        :to="`/achievements?section=${entries[0]!.section}`"
        class="link link-primary text-xs"
      >
        All achievements
      </NuxtLink>
    </div>

    <ul v-if="layout === 'icons'" class="game-achievement-icons">
      <li
        v-for="entry in entries"
        :key="entry.code"
        class="game-achievement-icon min-w-0"
        :class="{ 'game-achievement-icon--open': openBadge === entry.code }"
        @keydown.esc="openBadge = ''"
      >
        <button
          type="button"
          class="relative block aspect-square w-full cursor-pointer overflow-hidden rounded-xl border focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          :class="
            entry.earned
              ? 'border-warning/70 bg-warning/10'
              : 'border-base-300 bg-base-300/60'
          "
          :aria-label="
            entry.label + ': ' + (entry.earned ? entry.message : entry.tooltip)
          "
          :aria-expanded="openBadge === entry.code"
          :aria-controls="detailId"
          :title="entry.label"
          @click="toggleBadge(entry.code)"
        >
          <img
            v-if="entry.imagePath"
            :src="entry.imagePath"
            alt=""
            class="kr-img-cover"
            :class="entry.earned ? '' : 'game-achievement-locked'"
            loading="lazy"
            @error="markImageFailed(entry.imagePath)"
          />
          <Icon
            v-else
            :name="entry.icon"
            class="absolute inset-0 m-auto size-8"
            :class="entry.earned ? 'text-warning' : 'text-base-content/35'"
            aria-hidden="true"
          />
          <span
            class="absolute bottom-1 left-1 flex gap-0.5 rounded-full bg-base-100/80 px-1 py-0.5"
            aria-hidden="true"
          >
            <Icon
              v-for="n in 3"
              :key="n"
              name="kind-icon:star"
              class="size-2.5"
              :class="n <= entry.tier ? 'text-warning' : 'text-base-content/20'"
            />
          </span>
        </button>
      </li>
    </ul>

    <!--
      Silas, 2026-12-07 PT: "we should actually get info when clicking achieved
      achievements, these are unclickable images with stars that mean nothing
      out of context". The old detail was an absolute tooltip under the grid,
      clipped by every scrolling panel that hosts the strip, so a tap showed
      nothing. The detail now sits in flow below the grid and says what the
      stars mean: they rate difficulty, not progress.
    -->
    <article
      v-if="layout === 'icons' && openEntry"
      :id="detailId"
      ref="detailEl"
      class="game-achievement-detail"
      :data-earned="openEntry.earned"
      data-testid="game-achievement-detail"
      aria-live="polite"
    >
      <div class="game-achievement-detail-art">
        <img
          v-if="openEntry.imagePath"
          :src="openEntry.imagePath"
          alt=""
          class="kr-img-cover"
          :class="openEntry.earned ? '' : 'game-achievement-locked'"
          @error="markImageFailed(openEntry.imagePath)"
        />
        <Icon
          v-else
          :name="openEntry.icon"
          class="absolute inset-0 m-auto size-10"
          :class="openEntry.earned ? 'text-warning' : 'text-base-content/35'"
          aria-hidden="true"
        />
      </div>
      <div class="min-w-0 flex-1 space-y-1">
        <div class="flex items-start justify-between gap-2">
          <h3 class="text-sm font-black leading-tight">
            {{ openEntry.label }}
          </h3>
          <button
            type="button"
            class="btn btn-ghost btn-xs btn-circle shrink-0"
            aria-label="Close achievement details"
            @click="openBadge = ''"
          >
            <Icon name="kind-icon:close" class="size-4" aria-hidden="true" />
          </button>
        </div>
        <p
          class="text-[0.7rem] font-bold uppercase tracking-widest"
          :class="openEntry.earned ? 'text-warning' : 'opacity-70'"
        >
          {{ openEntry.earned ? 'Earned' : 'Not earned yet' }}
        </p>
        <p class="text-xs leading-snug">
          {{ openEntry.earned ? openEntry.message : openEntry.tooltip }}
        </p>
        <p
          v-if="openEntry.earned && openEntry.tooltip !== openEntry.message"
          class="text-xs leading-snug opacity-70"
        >
          {{ openEntry.tooltip }}
        </p>
        <p class="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
          <span
            class="flex gap-0.5"
            role="img"
            :aria-label="`Difficulty ${openEntry.tier} of 3`"
          >
            <Icon
              v-for="n in 3"
              :key="n"
              name="kind-icon:star"
              class="size-3"
              :class="
                n <= openEntry.tier ? 'text-warning' : 'text-base-content/20'
              "
            />
          </span>
          <span class="opacity-80">{{ TIER_LABEL[openEntry.tier] }}</span>
          <span class="font-bold text-warning"
            >{{ openEntry.earned ? '' : '+' }}{{ openEntry.karma }} karma</span
          >
        </p>
      </div>
    </article>

    <ul v-else class="grid gap-2" :class="layoutClass">
      <li
        v-for="entry in entries"
        :key="entry.code"
        class="game-achievement flex min-w-0 gap-3 rounded-2xl border p-2"
        :class="
          entry.earned
            ? 'border-warning/50 bg-warning/10'
            : 'border-base-300 bg-base-100/60'
        "
        :data-earned="entry.earned"
      >
        <div
          class="relative aspect-square w-16 shrink-0 overflow-hidden rounded-xl bg-base-300"
        >
          <img
            v-if="entry.imagePath"
            :src="entry.imagePath"
            :alt="entry.earned ? entry.label : ''"
            class="kr-img-cover"
            :class="entry.earned ? '' : 'game-achievement-locked'"
            loading="lazy"
            @error="markImageFailed(entry.imagePath)"
          />
          <Icon
            v-else
            :name="entry.icon"
            class="absolute inset-0 m-auto size-8"
            :class="entry.earned ? 'text-warning' : 'text-base-content/35'"
          />
          <span
            class="absolute bottom-1 left-1 flex gap-0.5 rounded-full bg-base-100/80 px-1 py-0.5"
            role="img"
            :aria-label="`Tier ${entry.tier} of 3`"
          >
            <Icon
              v-for="n in 3"
              :key="n"
              name="kind-icon:star"
              class="size-2.5"
              :class="n <= entry.tier ? 'text-warning' : 'text-base-content/20'"
            />
          </span>
        </div>
        <div class="min-w-0 flex-1">
          <p class="kr-text-black-sm truncate">
            {{ entry.label }}
          </p>
          <p class="text-xs leading-snug opacity-80">
            {{ entry.earned ? entry.message : entry.tooltip }}
          </p>
          <p
            class="mt-1 text-[0.7rem] font-bold text-[color-mix(in_oklab,var(--color-accent)_60%,var(--color-base-content))]"
          >
            {{ entry.earned ? 'Earned' : `+${entry.karma} karma` }}
          </p>
        </div>
      </li>
    </ul>

    <p v-if="userStore.isGuest" class="text-xs opacity-70">
      Earned while signed out, these wait on this device and join your account
      when you sign in.
    </p>
  </section>
</template>

<script setup lang="ts">
import { computed, nextTick, onMounted, ref, useId } from 'vue'
import { useAchievementStore } from '@/stores/achievementStore'
import { useUserStore } from '@/stores/userStore'
import {
  ACHIEVEMENT_GAMES,
  achievementsForGame,
} from '~/utils/achievements/gameAchievements'

const props = withDefaults(
  defineProps<{
    game: string
    artOverrides?: Readonly<Record<string, string>>
    artFallbacks?: Readonly<Record<string, number | null>>
    layout?: 'list' | 'row' | 'icons'
  }>(),
  { layout: 'list', artOverrides: () => ({}), artFallbacks: () => ({}) },
)

const achievementStore = useAchievementStore()
const userStore = useUserStore()
const openBadge = ref('')
const failedImages = ref(new Set<string>())

function markImageFailed(src: string | null) {
  if (src) failedImages.value.add(src)
}

const title = computed(
  () => ACHIEVEMENT_GAMES.find((game) => game.key === props.game)?.title ?? '',
)

const layoutClass = computed(() =>
  props.layout === 'row' ? 'md:grid-cols-3' : 'grid-cols-1',
)

const entries = computed(() =>
  achievementsForGame(props.game).map((entry) => {
    const row = achievementStore.achievementByCode(entry.code)
    const fallback = props.artFallbacks?.[entry.code]
    const imagePath = [
      props.artOverrides?.[entry.code],
      row?.imagePath,
      row?.artImageId ? '/api/art/images/' + row.artImageId + '/file' : null,
      fallback ? '/api/art/images/' + fallback + '/file' : null,
    ].find((src) => src && !failedImages.value.has(src))
    return {
      ...entry,
      imagePath: imagePath || null,
      earned: achievementStore.hasEarnedCode(entry.code),
    }
  }),
)

/** Stars rate how hard a badge is to earn; say so beside them. */
const TIER_LABEL: Record<number, string> = {
  1: 'Starter badge',
  2: 'Seasoned badge',
  3: 'Legendary badge',
}

const detailId = useId()
const detailEl = ref<HTMLElement | null>(null)

const openEntry = computed(
  () => entries.value.find((entry) => entry.code === openBadge.value) ?? null,
)

function toggleBadge(code: string) {
  openBadge.value = openBadge.value === code ? '' : code
  if (!openBadge.value) return
  void nextTick(() =>
    detailEl.value?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }),
  )
}

const earnedCount = computed(
  () => entries.value.filter((entry) => entry.earned).length,
)

onMounted(() => {
  void achievementStore.fetchAchievements()
})
</script>

<style scoped>
.game-achievement-icons {
  position: relative;
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 0.5rem;
}

.game-achievement-icon {
  position: static;
}

.game-achievement-icon button:focus-visible,
.game-achievement-icon--open button {
  outline: 2px solid var(--color-warning);
  outline-offset: 2px;
}

.game-achievement-detail {
  display: flex;
  gap: 0.75rem;
  border: 1px solid var(--color-base-300);
  border-radius: 1rem;
  background: var(--color-base-100);
  padding: 0.65rem;
  box-shadow: 0 10px 25px rgba(0, 0, 0, 0.2);
}

.game-achievement-detail[data-earned='true'] {
  border-color: color-mix(in oklab, var(--color-warning) 60%, transparent);
}

.game-achievement-detail-art {
  position: relative;
  width: 5.5rem;
  flex-shrink: 0;
  aspect-ratio: 1;
  overflow: hidden;
  border-radius: 0.75rem;
  background: var(--color-base-300);
}

.game-achievement-locked {
  filter: grayscale(0.85) brightness(0.65);
  opacity: 0.65;
}
</style>
