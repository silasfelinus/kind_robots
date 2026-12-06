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
    class="sanctuary grid h-full min-h-0 min-w-0 gap-2 overflow-hidden"
    :data-contrast="store.settings.highContrast ? 'high' : undefined"
  >
    <div class="sanctuary-main grid min-h-0 gap-2">
      <section
        class="sanctuary-hero relative isolate flex flex-col justify-end overflow-hidden rounded-2xl border border-primary/40 p-3"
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
        <div class="sanctuary-welcome relative max-w-md space-y-1">
          <p
            class="sanctuary-kicker text-xs font-semibold uppercase tracking-[0.25em] text-primary"
          >
            A moment for yourself
          </p>
          <h1 class="sanctuary-title font-serif leading-tight text-primary">
            Kind Tarot
          </h1>
          <p
            class="sanctuary-description max-w-xs text-sm leading-snug text-base-content"
          >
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
          <p class="sanctuary-note text-xs text-base-content/85">
            Reflection, not prediction. The next step is yours.
          </p>
        </div>
      </section>
      <section
        aria-label="Explore Kind Tarot"
        class="sanctuary-destinations flex min-h-0 min-w-0 flex-col"
      >
        <h2 class="mb-1 shrink-0 font-serif text-base text-primary">
          Find your corner of the stars
        </h2>
        <div class="sanctuary-room-grid grid min-h-0 flex-1 gap-2">
          <button
            v-for="room in rooms"
            :key="room.id"
            class="sanctuary-room relative isolate flex min-h-0 min-w-0 flex-col justify-end overflow-hidden rounded-xl border border-primary/30 p-2 text-left focus-visible:outline-2 focus-visible:outline-primary"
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
              class="sanctuary-emblem absolute right-1 top-1 size-7 rounded-full border border-primary/50 object-cover shadow-lg"
              loading="lazy"
              @error="store.forgetCosmicArt(`navigation-${room.id}`)"
            />
            <span
              class="sanctuary-room-title font-serif font-semibold leading-tight text-base-content"
              >{{ room.title }}</span
            >
            <span
              class="sanctuary-room-note mt-1 text-xs leading-tight text-base-content/90"
              >{{ room.invitation }}</span
            >
          </button>
        </div>
      </section>
    </div>
    <section
      class="sanctuary-readers min-w-0"
      aria-label="Choose your tarot reader"
    >
      <img
        v-if="store.cosmicSrc('ornaments-divider')"
        :src="store.cosmicSrc('ornaments-divider')"
        alt=""
        class="sanctuary-divider mx-auto mb-1 h-3 w-full max-w-72 object-cover object-center"
        @error="store.forgetCosmicArt('ornaments-divider')"
      />
      <div class="mb-1 flex items-baseline justify-between gap-1">
        <h2 class="font-serif text-sm text-primary">Choose your oracle</h2>
        <p class="sanctuary-reader-hint text-xs opacity-80">
          {{ store.readers.length }} distinct voices
        </p>
      </div>
      <div class="sanctuary-reader-grid grid gap-2">
        <button
          v-for="reader in store.readers"
          :key="reader.id"
          class="sanctuary-guide group flex min-w-0 items-center gap-2 overflow-hidden p-1 rounded-xl border bg-base-100/90 text-left focus-visible:outline-2 focus-visible:outline-primary"
          :class="
            store.settings.reader === reader.id
              ? 'border-primary ring-1 ring-primary'
              : 'border-primary/25'
          "
          type="button"
          :aria-pressed="store.settings.reader === reader.id"
          :aria-label="`${reader.name}, ${reader.title}`"
          :title="reader.tagline"
          @click="store.setReader(reader.id)"
        >
          <img
            :src="store.cosmicSrc(`readers-${reader.id}`, reader.portrait.src)"
            :alt="
              store.cosmicSrc(`readers-${reader.id}`)
                ? reader.name
                : reader.portrait.alt
            "
            class="sanctuary-portrait shrink-0 rounded-lg object-cover object-top"
            loading="lazy"
            @error="store.forgetCosmicArt(`readers-${reader.id}`)"
          />
          <span class="flex min-w-0 flex-1 flex-col gap-0.5">
            <span
              class="sanctuary-reader-name font-serif font-semibold leading-tight text-primary"
              >{{ reader.name }}</span
            >
            <span class="sanctuary-reader-title text-xs leading-tight">{{
              reader.title
            }}</span>
            <span
              class="sanctuary-tagline hidden text-xs leading-snug opacity-80"
              >{{ reader.tagline }}</span
            >
            <span
              v-if="store.settings.reader === reader.id"
              class="sanctuary-selected text-[10px] font-semibold text-primary"
              >Your companion</span
            >
          </span>
        </button>
      </div>
    </section>
  </div>
</template>

<style scoped>
.sanctuary {
  container-type: size;
  grid-template-rows: minmax(0, 1fr) auto;
}

.sanctuary-main {
  grid-template-columns: minmax(0, 1fr);
  grid-template-rows: minmax(0, 1fr) minmax(0, 1fr);
}

.sanctuary-room-grid {
  grid-template-columns: repeat(3, minmax(0, 1fr));
  grid-auto-rows: minmax(0, 1fr);
}

.sanctuary-title {
  font-size: clamp(1.4rem, 6cqh, 3rem);
}

.sanctuary-room-title,
.sanctuary-reader-name {
  font-size: clamp(0.72rem, 2.5cqh, 1.1rem);
}

.sanctuary-reader-grid {
  grid-template-columns: repeat(5, minmax(0, 1fr));
}

.sanctuary-portrait {
  width: clamp(2rem, min(7cqh, 6cqw), 4.5rem);
  aspect-ratio: 1;
}

.sanctuary-hero {
  min-height: 0;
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

@container (min-width: 42rem) {
  .sanctuary-main {
    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
    grid-template-rows: minmax(0, 1fr);
  }
  .sanctuary-room-grid {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
}

@container (min-width: 64rem) and (min-height: 30rem) {
  .sanctuary-tagline {
    display: block;
  }
}

@container (max-width: 64rem) {
  .sanctuary-guide {
    flex-direction: column;
    text-align: center;
    gap: 0.125rem;
  }
  .sanctuary-room-note,
  .sanctuary-reader-hint,
  .sanctuary-reader-title,
  .sanctuary-emblem,
  .sanctuary-description {
    display: none;
  }
}

@container (max-height: 27rem) {
  .sanctuary-description,
  .sanctuary-kicker,
  .sanctuary-note,
  .sanctuary-room-note,
  .sanctuary-divider,
  .sanctuary-tagline,
  .sanctuary-reader-title,
  .sanctuary-selected,
  .sanctuary-emblem {
    display: none;
  }
}
</style>
