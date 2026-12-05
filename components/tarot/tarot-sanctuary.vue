<script setup lang="ts">
import { TAROT_HERO, TAROT_VIEW_ART } from '~/utils/tarot/interfaceArt'
import { useTarotReaderStore } from '~/stores/tarotReaderStore'

type Room =
  | 'readings'
  | 'horoscope'
  | 'chart'
  | 'deck'
  | 'collection'
  | 'journal'
  | 'circle'

const emit = defineEmits<{ visit: [room: Room] }>()
const store = useTarotReaderStore()

const rooms: { id: Room; title: string; invitation: string }[] = [
  {
    id: 'readings',
    title: 'The reading room',
    invitation: 'A little perspective for today',
  },
  {
    id: 'horoscope',
    title: 'The observatory',
    invitation: 'Reflect on the changing sky',
  },
  {
    id: 'chart',
    title: 'Your star map',
    invitation: 'Explore the sky at your birth',
  },
  {
    id: 'deck',
    title: 'The card library',
    invitation: 'Find stories in every card',
  },
  {
    id: 'collection',
    title: 'Moonbeam treasures',
    invitation: 'Collect art and beautiful card backs',
  },
  {
    id: 'journal',
    title: 'The quiet journal',
    invitation: 'Return to the words you kept',
  },
  {
    id: 'circle',
    title: 'The celestial circle',
    invitation: 'Make room for one another',
  },
]

function enterReading() {
  store.selectReading('daily')
  store.noteReadingViewed('daily')
  emit('visit', 'readings')
}
</script>

<template>
  <div
    class="sanctuary @container min-w-0 space-y-3 pb-3"
    :data-contrast="store.settings.highContrast ? 'high' : undefined"
  >
    <div class="sanctuary-main grid gap-3">
      <section
        class="sanctuary-hero relative isolate flex flex-col justify-end overflow-hidden rounded-2xl border border-primary/40 p-4 sm:p-6"
      >
        <img
          :src="store.cosmicSrc('scenes-hero', TAROT_HERO.src)"
          :alt="
            store.cosmicSrc('scenes-hero')
              ? 'A radiant celestial sanctuary'
              : TAROT_HERO.alt
          "
          class="sanctuary-scene absolute inset-0 -z-20 h-full w-full object-cover object-top"
          fetchpriority="high"
          @error="store.forgetCosmicArt('scenes-hero')"
        />
        <div class="relative max-w-md space-y-2">
          <p
            class="text-xs font-semibold uppercase tracking-[0.25em] text-primary"
          >
            A moment for yourself
          </p>
          <h1
            class="font-serif text-4xl leading-tight text-primary sm:text-5xl"
          >
            Kind Tarot
          </h1>
          <p class="max-w-xs text-sm leading-relaxed text-base-content">
            A gentle space to be curious, find perspective and carry a little
            kindness into your day.
          </p>
          <button
            class="sanctuary-enter btn btn-primary mt-2 min-h-10 px-5 font-serif"
            type="button"
            data-testid="tarot-enter-reading"
            @click="enterReading"
          >
            Meet today's cards
          </button>
          <p class="text-xs text-base-content/85">
            Reflection, not prediction. The next step is yours.
          </p>
        </div>
      </section>
      <section aria-label="Explore Kind Tarot" class="@container min-w-0">
        <h2 class="mb-2 font-serif text-lg text-primary">
          Find your corner of the stars
        </h2>
        <div class="grid grid-cols-2 gap-2 @lg:grid-cols-3">
          <button
            v-for="room in rooms"
            :key="room.id"
            class="sanctuary-room relative isolate flex min-h-28 flex-col justify-end overflow-hidden rounded-xl border border-primary/30 p-2 text-left focus-visible:outline-2 focus-visible:outline-primary"
            type="button"
            :data-room="room.id"
            @click="emit('visit', room.id)"
          >
            <img
              :src="
                store.cosmicSrc(
                  `scenes-${room.id}`,
                  TAROT_VIEW_ART[room.id].src,
                )
              "
              alt=""
              class="sanctuary-scene absolute inset-0 -z-20 h-full w-full object-cover"
              loading="lazy"
              @error="store.forgetCosmicArt(`scenes-${room.id}`)"
            />
            <img
              v-if="store.cosmicSrc(`navigation-${room.id}`)"
              :src="store.cosmicSrc(`navigation-${room.id}`)"
              alt=""
              class="absolute left-2 top-2 size-9 rounded-full border border-primary/50 object-cover shadow-lg"
              loading="lazy"
              @error="store.forgetCosmicArt(`navigation-${room.id}`)"
            />
            <span
              class="font-serif text-sm font-semibold leading-tight text-base-content sm:text-base"
              >{{ room.title }}</span
            >
            <span class="mt-1 text-xs leading-tight text-base-content/90">{{
              room.invitation
            }}</span>
          </button>
        </div>
      </section>
    </div>
    <section aria-label="Choose your tarot reader">
      <img
        v-if="store.cosmicSrc('ornaments-divider')"
        :src="store.cosmicSrc('ornaments-divider')"
        alt=""
        class="mx-auto mb-2 h-5 w-full max-w-72 object-cover object-center"
        @error="store.forgetCosmicArt('ornaments-divider')"
      />
      <div class="mb-2 flex flex-wrap items-baseline justify-between gap-1">
        <h2 class="font-serif text-lg text-primary">Who shall we sit with?</h2>
        <p class="text-xs opacity-80">Choose a companion for your reading.</p>
      </div>
      <div class="grid grid-cols-3 gap-2 sm:gap-3">
        <button
          v-for="reader in store.readers"
          :key="reader.id"
          class="sanctuary-guide group flex min-w-0 flex-col overflow-hidden rounded-xl border bg-base-100/90 text-left focus-visible:outline-2 focus-visible:outline-primary"
          :class="
            store.settings.reader === reader.id
              ? 'border-primary ring-1 ring-primary'
              : 'border-primary/25'
          "
          type="button"
          :aria-pressed="store.settings.reader === reader.id"
          @click="store.setReader(reader.id)"
        >
          <img
            :src="store.cosmicSrc(`readers-${reader.id}`, reader.portrait.src)"
            :alt="
              store.cosmicSrc(`readers-${reader.id}`)
                ? reader.name
                : reader.portrait.alt
            "
            class="aspect-[3/4] w-full object-cover object-top"
            loading="lazy"
            @error="store.forgetCosmicArt(`readers-${reader.id}`)"
          />
          <span class="flex flex-1 flex-col gap-1 p-2">
            <span
              class="font-serif text-sm font-semibold leading-tight text-primary sm:text-lg"
              >{{ reader.name }}</span
            >
            <span class="text-xs leading-tight">{{ reader.title }}</span>
            <span class="hidden text-xs leading-snug opacity-80 sm:block">{{
              reader.tagline
            }}</span>
            <span
              v-if="store.settings.reader === reader.id"
              class="mt-auto text-xs font-semibold text-primary"
              >Your companion</span
            >
          </span>
        </button>
      </div>
      <div
        class="mt-2 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-base-100/90 p-3"
      >
        <p class="min-w-0 flex-1 font-serif text-sm italic leading-relaxed">
          {{ store.reader.intro }}
        </p>
        <button
          class="btn btn-primary btn-sm"
          type="button"
          @click="emit('visit', 'readings')"
        >
          Sit together
        </button>
      </div>
    </section>
  </div>
</template>

<style scoped>
.sanctuary-main {
  grid-template-columns: minmax(0, 1fr);
}

.sanctuary-hero {
  min-height: clamp(17rem, 36cqw, 29rem);
  box-shadow: inset 0 0 2rem
    color-mix(in oklab, var(--color-primary) 15%, transparent);
}

.sanctuary-enter {
  box-shadow: 0 0 1.5rem
    color-mix(in oklab, var(--color-primary) 35%, transparent);
}

.sanctuary-hero::before,
.sanctuary-room::before {
  position: absolute;
  inset: 0;
  z-index: -1;
  background: linear-gradient(0deg, var(--color-base-300), transparent 95%);
  content: '';
}

.sanctuary-hero::before {
  background: linear-gradient(
    0deg,
    var(--color-base-300),
    color-mix(in oklab, var(--color-base-300) 88%, transparent) 35%,
    transparent 85%
  );
}

.sanctuary-room::before {
  background: linear-gradient(
    0deg,
    var(--color-base-300),
    color-mix(in oklab, var(--color-base-300) 88%, transparent) 43%,
    transparent 85%
  );
}

.sanctuary-room:hover,
.sanctuary-guide:hover {
  border-color: var(--color-primary);
  box-shadow: 0 0 1.25rem
    color-mix(in oklab, var(--color-primary) 22%, transparent);
}

.sanctuary[data-contrast='high'] .sanctuary-scene {
  opacity: 0.12;
}

@container (min-width: 64rem) {
  .sanctuary-main {
    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  }
  .sanctuary-room {
    min-height: 7rem;
  }
  .sanctuary-guide img {
    max-height: 12rem;
  }
}
</style>
