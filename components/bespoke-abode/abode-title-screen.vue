<template>
  <section
    class="abode-title"
    data-testid="abode-title"
    aria-label="Bespoke Abode title screen"
  >
    <div class="title-stage">
      <transition name="abode-fade" mode="out-in">
        <abode-stage :key="showcase.theme" :room="showcase" />
      </transition>
      <div class="title-vignette" />
    </div>

    <div class="title-brand">
      <p class="brand-kicker">Kind Robots presents</p>
      <h2 class="brand-title">Bespoke<span>Abode</span></h2>
      <p class="brand-tagline">Design it. Dye it. Make it yours.</p>
    </div>

    <nav class="title-menu" aria-label="Main menu">
      <button
        v-if="abode.hasSaves"
        type="button"
        class="menu-card is-primary"
        data-testid="abode-continue"
        @click="abode.continueLast()"
      >
        <img :src="itemSrc(continueArt)" alt="" class="menu-art" />
        <span class="menu-label">Continue</span>
        <span class="menu-sub">{{ continueName }}</span>
      </button>
      <button
        type="button"
        class="menu-card"
        :class="{ 'is-primary': !abode.hasSaves }"
        data-testid="abode-new"
        @click="abode.openSheet('new')"
      >
        <img :src="itemSrc('kawaii-bunny-armchair')" alt="" class="menu-art" />
        <span class="menu-label">New Home</span>
        <span class="menu-sub">Pick a style and start decorating</span>
      </button>
      <button
        type="button"
        class="menu-card"
        data-testid="abode-load"
        @click="abode.openSheet('load')"
      >
        <img :src="itemSrc('goth-coffin-bookcase')" alt="" class="menu-art" />
        <span class="menu-label">Load Home</span>
        <span class="menu-sub">{{ slotSummary }}</span>
      </button>
      <button
        type="button"
        class="menu-card"
        data-testid="abode-settings"
        @click="abode.openSheet('settings')"
      >
        <img
          :src="itemSrc('opulent-crystal-chandelier-lamp')"
          alt=""
          class="menu-art"
        />
        <span class="menu-label">Settings</span>
        <span class="menu-sub">Sound, motion and grid</span>
      </button>
      <div class="title-tiles" aria-label="More">
        <button
          type="button"
          class="tile"
          data-testid="abode-how-to-play"
          @click="experience.openGuide(BESPOKE_ABODE_EXPERIENCE.key)"
        >
          <img :src="itemSrc('home-stack-books')" alt="" />
          <span>How to play</span>
        </button>
        <button
          v-for="tile in tiles"
          :key="tile.label"
          type="button"
          class="tile"
          :data-testid="'abode-tile-' + tile.sheet"
          @click="abode.openSheet(tile.sheet)"
        >
          <img :src="itemSrc(tile.art)" alt="" />
          <span>{{ tile.label }}</span>
          <em v-if="tile.badge" class="tile-badge"
            ><abode-icon v-if="tile.badgeIcon" :name="tile.badgeIcon" />{{
              tile.badge
            }}</em
          >
        </button>
      </div>
    </nav>

    <div class="title-footer">
      <span class="theme-chip" :style="{ '--accent': theme.accent }">
        Now showing · {{ theme.title }}
      </span>
      <span class="account-chip" data-testid="abode-account">{{
        accountLabel
      }}</span>
    </div>
  </section>
</template>

<script setup lang="ts">
import {
  useBespokeAbodeStore,
  type AbodeSheet,
} from '@/stores/bespokeAbodeStore'
import { useGameExperienceStore } from '@/stores/gameExperienceStore'
import {
  ABODE_ITEM_MAP,
  ABODE_THEMES,
  ABODE_THEME_MAP,
  type AbodeThemeKey,
} from '~/utils/bespokeAbode/catalog'
import { showcaseRoom } from '~/utils/bespokeAbode/save'
import { BESPOKE_ABODE_EXPERIENCE } from '~/utils/gameExperience/games/bespokeAbode'

const abode = useBespokeAbodeStore()
const experience = useGameExperienceStore()
const showcaseKey = ref<AbodeThemeKey>(abode.showcaseTheme)
let timer: ReturnType<typeof setInterval> | null = null

const showcase = computed(() => showcaseRoom(showcaseKey.value))
const theme = computed(() => ABODE_THEME_MAP[showcaseKey.value])

const itemSrc = (key: string) => ABODE_ITEM_MAP[key]?.src ?? ''

const tiles = computed(() => {
  const list: {
    sheet: AbodeSheet
    label: string
    art: string
    badge?: string | number
    badgeIcon?: 'coin'
  }[] = [
    {
      sheet: 'quests',
      label: 'Quests',
      art: 'treehouse-mushroom-stool',
      badge: abode.questsReady || undefined,
    },
    {
      sheet: 'achievements',
      label: 'Badges',
      art: 'villain-shark-tank',
    },
    {
      sheet: 'collection',
      label: 'Collection',
      art: 'opulent-velvet-chaise',
    },
    {
      sheet: 'boutique',
      label: 'Boutique',
      art: 'opulent-crystal-chandelier-lamp',
      badge: abode.progress.coins,
      badgeIcon: 'coin' as const,
    },
    { sheet: 'gallery', label: 'Gallery', art: 'goth-candelabra' },
    { sheet: 'contest', label: 'Contest', art: 'villain-swivel-throne' },
    { sheet: 'album', label: 'Album', art: 'kawaii-cloud-lamp' },
    { sheet: 'chat', label: 'Lounge', art: 'conventional-three-seat-sofa' },
  ]
  if (abode.isDeskUser)
    list.push({
      sheet: 'desk',
      label: 'Request Desk',
      art: 'conventional-round-dining-table',
    })
  return list
})

const activeSlot = computed(() => {
  const index =
    abode.save.activeSlot ?? abode.save.slots.findIndex((slot) => !!slot)
  return index !== null && index >= 0 ? abode.save.slots[index] : null
})
const continueName = computed(() => activeSlot.value?.name ?? '')
const continueArt = computed(
  () =>
    ABODE_THEME_MAP[activeSlot.value?.rooms[0]?.theme ?? 'conventional']
      .signature,
)
const slotSummary = computed(() => {
  const used = abode.save.slots.filter(Boolean).length
  return used
    ? `${used} of ${abode.save.slots.length} slots in use`
    : 'No saved homes yet'
})
const accountLabel = computed(
  () =>
    ({
      guest: 'Saving on this device',
      checking: 'Checking your account…',
      synced: 'Synced to your account',
      offline: 'Account sync paused',
    })[abode.accountStatus],
)

onMounted(() => {
  timer = setInterval(() => {
    if (abode.settings.reducedMotion) return
    const index = ABODE_THEMES.findIndex(
      (entry) => entry.key === showcaseKey.value,
    )
    showcaseKey.value = ABODE_THEMES[(index + 1) % ABODE_THEMES.length]!.key
  }, 9000)
})

onBeforeUnmount(() => {
  if (timer) clearInterval(timer)
})
</script>

<style scoped>
.abode-title {
  position: relative;
  height: 100%;
  min-height: 0;
  overflow: hidden;
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(15rem, 22rem);
  grid-template-rows: auto minmax(0, 1fr) auto;
  gap: 0.75rem;
  padding: clamp(0.75rem, 2.5cqi, 2rem);
  background: radial-gradient(circle at 40% 45%, #3b2552 0%, #140d1f 70%);
}
.title-stage {
  position: absolute;
  inset: 0;
}
.title-vignette {
  position: absolute;
  inset: 0;
  pointer-events: none;
  background:
    linear-gradient(90deg, rgba(10, 6, 18, 0) 45%, rgba(10, 6, 18, 0.78) 100%),
    linear-gradient(180deg, rgba(10, 6, 18, 0.55) 0%, rgba(10, 6, 18, 0) 30%),
    linear-gradient(0deg, rgba(10, 6, 18, 0.6) 0%, rgba(10, 6, 18, 0) 22%);
}
.title-brand {
  position: relative;
  grid-column: 1 / -1;
  color: #fff7ee;
  text-shadow: 0 4px 24px rgba(0, 0, 0, 0.6);
}
.brand-kicker {
  margin: 0;
  font-size: calc(0.7rem * var(--abode-text, 1));
  letter-spacing: 0.32em;
  text-transform: uppercase;
  opacity: 0.75;
}
.brand-title {
  margin: 0.1rem 0 0;
  font-family: Georgia, 'Times New Roman', serif;
  font-size: clamp(2rem, 6cqi, 4.2rem);
  line-height: 0.95;
  font-weight: 700;
  letter-spacing: -0.01em;
}
.brand-title span {
  display: block;
  font-style: italic;
  color: #ffc9e6;
  padding-left: 0.6em;
}
.brand-tagline {
  margin: 0.4rem 0 0;
  font-size: clamp(0.8rem, 1.6cqi, 1rem);
  opacity: 0.85;
}
.title-menu {
  position: relative;
  grid-column: 2;
  grid-row: 2;
  align-self: center;
  display: grid;
  gap: 0.6rem;
}
.title-tiles {
  grid-column: 1 / -1;
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(4.6rem, 1fr));
  gap: 0.35rem;
  margin-top: 0.2rem;
}
.tile {
  position: relative;
  display: grid;
  justify-items: center;
  gap: 0.1rem;
  padding: 0.35rem 0.2rem;
  border-radius: 0.85rem;
  background: rgba(20, 12, 32, 0.82);
  border: 1px solid rgba(255, 255, 255, 0.12);
  color: #fff7ee;
  font-size: calc(0.66rem * var(--abode-text, 1));
  backdrop-filter: blur(6px);
}
.tile:hover,
.tile:focus-visible {
  border-color: rgba(255, 201, 230, 0.7);
  outline: none;
}
.tile img {
  width: 2rem;
  height: 2rem;
  object-fit: contain;
  filter: drop-shadow(0 3px 4px rgba(0, 0, 0, 0.5));
}
.tile-badge {
  position: absolute;
  top: -0.35rem;
  right: -0.2rem;
  padding: 0 0.35rem;
  border-radius: 999px;
  background: #ff8fc8;
  color: #1d1028;
  font-size: calc(0.6rem * var(--abode-text, 1));
  font-style: normal;
  font-weight: 700;
}
.menu-card {
  position: relative;
  display: grid;
  grid-template-columns: 3.4rem minmax(0, 1fr);
  grid-template-rows: auto auto;
  column-gap: 0.75rem;
  align-items: center;
  text-align: left;
  padding: 0.55rem 0.9rem 0.55rem 0.55rem;
  border-radius: 1.1rem;
  border: 1px solid rgba(255, 255, 255, 0.16);
  background: linear-gradient(
    135deg,
    rgba(42, 28, 60, 0.86),
    rgba(20, 12, 32, 0.9)
  );
  color: #fff7ee;
  box-shadow: 0 10px 30px rgba(0, 0, 0, 0.35);
  backdrop-filter: blur(6px);
  transition:
    transform 0.18s ease,
    border-color 0.18s ease,
    box-shadow 0.18s ease;
}
.menu-card:hover,
.menu-card:focus-visible {
  transform: translateX(-4px) scale(1.02);
  border-color: rgba(255, 201, 230, 0.7);
  box-shadow: 0 14px 40px rgba(255, 143, 200, 0.25);
  outline: none;
}
.menu-card.is-primary {
  background: linear-gradient(
    135deg,
    rgba(255, 143, 200, 0.95),
    rgba(167, 123, 214, 0.95)
  );
  color: #1d1028;
  border-color: rgba(255, 255, 255, 0.5);
}
.menu-art {
  grid-row: 1 / span 2;
  width: 3.4rem;
  height: 3.4rem;
  object-fit: contain;
  filter: drop-shadow(0 4px 6px rgba(0, 0, 0, 0.45));
}
.menu-label {
  font-family: Georgia, serif;
  font-size: calc(1.15rem * var(--abode-text, 1));
  font-weight: 700;
}
.menu-sub {
  font-size: calc(0.75rem * var(--abode-text, 1));
  opacity: 0.8;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.title-footer {
  position: relative;
  grid-column: 1 / -1;
  grid-row: 3;
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  gap: 0.5rem;
  font-size: calc(0.75rem * var(--abode-text, 1));
  color: #fff7ee;
}
.theme-chip,
.account-chip {
  padding: 0.3rem 0.75rem;
  border-radius: 999px;
  background: rgba(10, 6, 18, 0.65);
  border: 1px solid rgba(255, 255, 255, 0.14);
}
.theme-chip {
  border-color: var(--accent);
}
.abode-fade-enter-active,
.abode-fade-leave-active {
  transition: opacity 0.9s ease;
}
.abode-fade-enter-from,
.abode-fade-leave-to {
  opacity: 0;
}
@container abode (max-width: 900px) {
  .abode-title {
    grid-template-columns: minmax(0, 1fr);
    grid-template-rows: auto minmax(0, 1fr) auto auto;
  }
  .title-menu {
    grid-column: 1;
    grid-row: 3;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 0.45rem;
  }
  .menu-card {
    grid-template-columns: 2.4rem minmax(0, 1fr);
    padding: 0.45rem 0.6rem 0.45rem 0.4rem;
  }
  .menu-art {
    width: 2.4rem;
    height: 2.4rem;
  }
  .menu-label {
    font-size: calc(0.95rem * var(--abode-text, 1));
  }
  .title-footer {
    grid-row: 4;
  }
  .title-vignette {
    background:
      linear-gradient(180deg, rgba(10, 6, 18, 0.6) 0%, rgba(10, 6, 18, 0) 30%),
      linear-gradient(0deg, rgba(10, 6, 18, 0.88) 0%, rgba(10, 6, 18, 0) 50%);
  }
}
</style>
