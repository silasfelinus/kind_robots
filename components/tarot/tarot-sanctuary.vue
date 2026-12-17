<script setup lang="ts">
import { TAROT_HERO, TAROT_VIEW_ART } from '~/utils/tarot/interfaceArt'
import { useTarotReaderStore } from '~/stores/tarotReaderStore'

type Room = 'readings' | 'horoscope' | 'deck' | 'collection'

const emit = defineEmits<{ visit: [room: Room] }>()
const store = useTarotReaderStore()

const rooms: { id: Room; title: string; invitation: string }[] = [
  {
    id: 'horoscope',
    title: 'The observatory',
    invitation: 'Horoscope and your birth chart',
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
    :data-reader-world="store.reader.id"
    :data-contrast="store.settings.highContrast ? 'high' : undefined"
  >
    <div class="sanctuary-main grid min-h-0 gap-2">
      <section
        class="sanctuary-hero relative isolate grid overflow-hidden rounded-2xl border border-primary/40"
      >
        <img
          :key="store.worldSrc('scenes-hero', TAROT_HERO.src)"
          :src="store.worldSrc('scenes-hero', TAROT_HERO.src)"
          :alt="store.world.title"
          class="sanctuary-scene sanctuary-hero-art h-full min-h-0 w-full object-contain"
          fetchpriority="high"
          @error="store.forgetWorldArt('scenes-hero', $event)"
        />
        <div class="sanctuary-welcome min-w-0 space-y-1 p-2 sm:p-3">
          <p
            class="sanctuary-kicker text-xs font-semibold uppercase tracking-[0.25em] text-primary"
          >
            {{ store.world.kicker }}
          </p>
          <h1 class="sanctuary-title font-serif leading-tight text-primary">
            {{ store.world.title }}
          </h1>
          <p
            class="sanctuary-description max-w-xs text-sm leading-snug text-base-content"
          >
            {{ store.world.description }}
          </p>
          <label class="flex min-w-0 items-center gap-2 text-xs font-semibold">
            <span class="shrink-0">Deck</span>
            <select
              class="select select-bordered select-sm min-w-0 flex-1"
              aria-label="Choose your tarot deck"
              data-testid="tarot-welcome-deck"
              :value="store.activeDeckSlug"
              @change="
                store.selectDeck(($event.target as HTMLSelectElement).value)
              "
            >
              <option
                v-for="deck in store.decks"
                :key="deck.slug"
                :value="deck.slug"
              >
                {{ deck.title }}
              </option>
            </select>
          </label>
          <button
            class="sanctuary-enter btn btn-primary mt-2 min-h-10 px-5 font-serif"
            type="button"
            data-testid="tarot-enter-reading"
            @click="enterReading"
          >
            Enter the reading room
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
          {{ store.world.invitation }}
        </h2>
        <div class="sanctuary-room-grid grid min-h-0 flex-1 gap-2">
          <button
            v-for="room in rooms"
            :key="room.id"
            class="sanctuary-room relative isolate flex min-h-0 min-w-0 flex-col overflow-hidden rounded-xl border border-primary/30 text-left focus-visible:outline-2 focus-visible:outline-primary"
            type="button"
            :data-room="room.id"
            @click="emit('visit', room.id)"
          >
            <div
              class="sanctuary-room-art relative min-h-0 flex-1 overflow-hidden"
            >
              <img
                v-if="
                  store.worldSrc(
                    `scenes-${room.id}`,
                    TAROT_VIEW_ART[room.id].src,
                  )
                "
                :key="
                  store.worldSrc(
                    `scenes-${room.id}`,
                    TAROT_VIEW_ART[room.id].src,
                  )
                "
                :src="
                  store.worldSrc(
                    `scenes-${room.id}`,
                    TAROT_VIEW_ART[room.id].src,
                  )
                "
                alt=""
                class="sanctuary-scene absolute inset-0 h-full w-full object-cover object-center"
                loading="lazy"
                @error="store.forgetWorldArt(`scenes-${room.id}`, $event)"
              />
              <img
                v-if="
                  store.reader.id === 'kind' &&
                  store.cosmicSrc(`navigation-${room.id}`)
                "
                :src="store.cosmicSrc(`navigation-${room.id}`)"
                alt=""
                class="sanctuary-emblem absolute right-1 top-1 size-7 rounded-full border border-primary/50 object-cover shadow-lg"
                loading="lazy"
                @error="store.forgetCosmicArt(`navigation-${room.id}`)"
              />
            </div>
            <div class="sanctuary-room-caption shrink-0 px-2 py-1">
              <span
                class="sanctuary-room-title block font-serif font-semibold leading-tight text-base-content"
                >{{ room.title }}</span
              >
              <span
                class="sanctuary-room-note block text-xs leading-tight text-base-content/90"
                >{{ room.invitation }}</span
              >
            </div>
          </button>
        </div>
      </section>
    </div>
    <section
      class="sanctuary-readers min-w-0"
      aria-label="Choose your tarot reader"
    >
      <img
        v-if="
          store.reader.id === 'kind' && store.cosmicSrc('ornaments-divider')
        "
        :src="store.cosmicSrc('ornaments-divider')"
        alt=""
        class="sanctuary-divider mx-auto mb-1 h-3 w-full max-w-72 object-cover object-center"
        @error="store.forgetCosmicArt('ornaments-divider')"
      />
      <div class="mb-1 flex items-baseline justify-between gap-1">
        <h2 class="font-serif text-sm text-primary">Choose your oracle</h2>
        <p class="sanctuary-reader-hint text-xs opacity-80">
          {{ store.readers.length }} distinct worlds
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
  font-size: clamp(1.15rem, 4.5cqh, 2.5rem);
}

.sanctuary-room-title,
.sanctuary-reader-name {
  font-size: clamp(0.72rem, 2.5cqh, 1.1rem);
}

.sanctuary-reader-grid {
  grid-template-columns: repeat(5, minmax(0, 1fr));
}

.sanctuary-portrait {
  width: clamp(2rem, min(10cqh, 8cqw), 5rem);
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

.sanctuary-hero {
  grid-template-rows: minmax(0, 1fr) auto;
  background: var(--color-base-100);
}

.sanctuary-hero-art,
.sanctuary-room-art {
  background: var(--color-base-300);
}

.sanctuary-room-caption {
  min-width: 0;
  width: 100%;
  overflow-wrap: anywhere;
  background: var(--color-base-100);
  border-top: 1px solid
    color-mix(in oklab, var(--color-primary) 20%, transparent);
}

.sanctuary-description,
.sanctuary-note {
  display: none;
}

/* Room labels must fit even in the three-across phone layout. */
@container (max-width: 42rem) {
  .sanctuary-room-caption {
    padding-inline: 0.3rem;
  }

  .sanctuary-room-title {
    font-size: clamp(0.72rem, 3.2cqw, 0.9rem);
    overflow-wrap: anywhere;
  }
}

@container (min-width: 42rem) and (min-height: 36rem) {
  .sanctuary-description {
    display: block;
  }
}

.sanctuary-room:hover,
.sanctuary-guide:hover {
  border-color: var(--color-primary);
  box-shadow: 0 0 1.25rem
    color-mix(in oklab, var(--color-primary) 22%, transparent);
}

.sanctuary[data-contrast='high'] .sanctuary-scene {
  opacity: 1;
}

@container (min-width: 42rem) {
  .sanctuary-main {
    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
    grid-template-rows: minmax(0, 1fr);
  }
  .sanctuary-room-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@container (min-width: 80rem) and (min-height: 42rem) {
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

.sanctuary[data-reader-world='celestine'] .sanctuary-hero,
.sanctuary[data-reader-world='celestine'] .sanctuary-room {
  border-radius: 2rem 2rem 0.75rem 0.75rem;
}

.sanctuary[data-reader-world='sprocket'] .sanctuary-hero,
.sanctuary[data-reader-world='sprocket'] .sanctuary-room {
  border-width: 2px;
  border-radius: 0.35rem;
}

.sanctuary[data-reader-world='sprocket'] .sanctuary-title,
.sanctuary[data-reader-world='sprocket'] .sanctuary-room-title {
  font-family: system-ui, sans-serif;
  font-weight: 900;
  text-transform: uppercase;
}

.sanctuary[data-reader-world='nocturne'] .sanctuary-hero,
.sanctuary[data-reader-world='nocturne'] .sanctuary-room {
  border-radius: 3rem 3rem 0.2rem 0.2rem;
}

.sanctuary[data-reader-world='cosmic-rebel'] .sanctuary-hero,
.sanctuary[data-reader-world='cosmic-rebel'] .sanctuary-room {
  border-radius: 0.25rem;
  border-width: 2px;
}

.sanctuary[data-reader-world='cosmic-rebel'] .sanctuary-title,
.sanctuary[data-reader-world='cosmic-rebel'] .sanctuary-room-title {
  font-family: ui-monospace, monospace;
  font-weight: 800;
}

@container (min-width: 42rem) and (min-height: 27rem) {
  .sanctuary[data-reader-world='celestine'] .sanctuary-main {
    grid-template-columns: minmax(0, 1fr);
    grid-template-rows: minmax(0, 5fr) minmax(0, 6fr);
  }

  .sanctuary[data-reader-world='celestine'] .sanctuary-hero {
    grid-template-columns: minmax(0, 3fr) minmax(0, 2fr);
    grid-template-rows: minmax(0, 1fr);
  }

  .sanctuary[data-reader-world='celestine'] .sanctuary-welcome {
    align-self: center;
  }

  .sanctuary[data-reader-world='celestine'] .sanctuary-room-grid {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }

  .sanctuary[data-reader-world='sprocket'] .sanctuary-main {
    grid-template-columns: minmax(0, 5fr) minmax(0, 4fr);
  }

  .sanctuary[data-reader-world='sprocket'] .sanctuary-room-grid {
    grid-template-rows: minmax(0, 3fr) minmax(0, 2fr);
  }

  .sanctuary[data-reader-world='sprocket'] [data-room='horoscope'] {
    grid-column: span 2;
  }

  .sanctuary[data-reader-world='nocturne'] .sanctuary-main {
    grid-template-columns: minmax(0, 2fr) minmax(0, 3fr);
  }

  .sanctuary[data-reader-world='nocturne'] .sanctuary-room-grid {
    grid-template-columns: minmax(0, 1fr);
  }

  .sanctuary[data-reader-world='nocturne'] .sanctuary-room-grid {
    grid-template-rows: repeat(3, minmax(0, 1fr));
  }

  .sanctuary[data-reader-world='cosmic-rebel'] .sanctuary-main {
    grid-template-columns: minmax(0, 3fr) minmax(0, 5fr);
  }

  .sanctuary[data-reader-world='cosmic-rebel'] .sanctuary-room-grid {
    grid-template-columns: minmax(0, 3fr) minmax(0, 2fr);
  }

  .sanctuary[data-reader-world='cosmic-rebel'] [data-room='horoscope'] {
    grid-column: span 2;
  }

  .sanctuary[data-reader-world='cosmic-rebel'] .sanctuary-room:nth-child(2n) {
    border-color: var(--color-secondary);
  }
}
</style>
