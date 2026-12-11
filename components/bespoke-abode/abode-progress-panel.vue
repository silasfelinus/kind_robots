<template>
  <div class="progress-panel" :data-testid="'abode-panel-' + kind">
    <template v-if="kind === 'quests'">
      <div class="wallet">
        <span class="wallet-coins"
          ><abode-icon name="coin" label="Coins" />
          {{ abode.progress.coins }}</span
        >
        <span class="wallet-note"
          >Coins come from quests and badges. Spend them in the Boutique.</span
        >
      </div>
      <div class="streak" data-testid="abode-streak">
        <ol class="streak-track" aria-hidden="true">
          <li
            v-for="day in STREAK_CAP"
            :key="day"
            :class="{ lit: day <= Math.min(streak, STREAK_CAP) }"
          />
        </ol>
        <span class="streak-text">
          <strong>{{ streak }}-day streak</strong>
          <small
            >First daily claim each day adds +{{ nextBonus }} coins. Best:
            {{ abode.progress.streak.best }}.</small
          >
        </span>
      </div>
      <section v-for="period in PERIODS" :key="period.key" class="quest-block">
        <h4>
          {{ period.title }} <small>{{ period.note }}</small>
        </h4>
        <article
          v-for="quest in abode.quests[period.key]"
          :key="quest.id"
          class="quest-card"
          :class="{ done: quest.claimed }"
          :data-testid="'abode-quest-' + quest.id"
        >
          <div class="quest-text">
            <strong>{{ quest.title }}</strong>
            <span class="quest-bar"
              ><span
                :style="{ width: (quest.progress / quest.target) * 100 + '%' }"
            /></span>
            <small>{{ quest.progress }} / {{ quest.target }}</small>
          </div>
          <button
            type="button"
            class="claim"
            :disabled="quest.claimed || quest.progress < quest.target"
            :data-testid="'abode-claim-' + quest.id"
            @click="abode.claim(period.key, quest.id)"
          >
            <template v-if="quest.claimed">Claimed</template>
            <template v-else
              >+{{ quest.reward }} <abode-icon name="coin" label="coins"
            /></template>
          </button>
        </article>
      </section>
      <section class="quest-block" data-testid="abode-evergreen">
        <h4>Evergreen goals <small>never reset</small></h4>
        <article
          v-for="quest in abode.evergreenQuests"
          :key="quest.id"
          class="quest-card"
          :class="{ done: quest.claimed }"
          :data-testid="'abode-quest-' + quest.id"
        >
          <div class="quest-text">
            <strong>{{ quest.title }}</strong>
            <span class="quest-bar"
              ><span
                :style="{ width: (quest.progress / quest.target) * 100 + '%' }"
            /></span>
            <small>{{ quest.progress }} / {{ quest.target }}</small>
          </div>
          <button
            type="button"
            class="claim"
            :disabled="quest.claimed || quest.progress < quest.target"
            :data-testid="'abode-claim-' + quest.id"
            @click="abode.claim('evergreen', quest.id)"
          >
            <template v-if="quest.claimed">Claimed</template>
            <template v-else
              >+{{ quest.reward }} <abode-icon name="coin" label="coins"
            /></template>
          </button>
        </article>
      </section>
    </template>

    <template v-else-if="kind === 'achievements'">
      <p class="intro">
        {{ earnedCount }} of {{ BESPOKE_ABODE_ACHIEVEMENTS.length }} badges
        earned.
      </p>
      <div class="badge-grid">
        <article
          v-for="badge in BESPOKE_ABODE_ACHIEVEMENTS"
          :key="badge.key"
          class="badge"
          :class="{ earned: earned(badge.key) }"
          :title="badge.tooltip"
        >
          <span class="badge-art">
            <img
              v-if="abode.badgeArt['bespoke-abode-' + badge.key]"
              :src="abode.badgeArt['bespoke-abode-' + badge.key]"
              :alt="badge.label"
            />
            <icon v-else :name="badge.icon" class="badge-icon" />
          </span>
          <strong>{{ earned(badge.key) ? badge.label : '???' }}</strong>
          <small>{{
            earned(badge.key) ? badge.message : badge.subtleHint
          }}</small>
        </article>
      </div>
    </template>

    <template v-else-if="kind === 'collection'">
      <p class="intro">
        {{ abode.progress.used.length }} of {{ ABODE_ITEMS.length }} pieces
        placed at least once.
      </p>
      <section
        v-for="row in collection"
        :key="row.theme.key"
        class="collection-row"
        :style="{ '--accent': row.theme.accent }"
      >
        <h4>
          {{ row.theme.title }}
          <small>{{ row.found }} / {{ row.total }}</small>
        </h4>
        <div class="collection-grid">
          <span
            v-for="item in row.items"
            :key="item.key"
            class="collection-cell"
            :class="{ found: abode.progress.used.includes(item.key) }"
            :title="
              abode.progress.used.includes(item.key)
                ? item.title
                : 'Not placed yet'
            "
          >
            <img :src="item.src" :alt="item.title" loading="lazy" />
          </span>
        </div>
      </section>
    </template>

    <template v-else-if="kind === 'boutique'">
      <div class="wallet">
        <span class="wallet-coins"
          ><abode-icon name="coin" label="Coins" />
          {{ abode.progress.coins }}</span
        >
        <span class="wallet-note"
          >Earn coins from quests, starter steps and badges.</span
        >
      </div>
      <div class="shop-grid">
        <article
          v-for="entry in ABODE_SHOP"
          :key="entry.key"
          class="shop-card"
          :class="{ owned: owned(entry.key) }"
          :data-testid="'abode-shop-' + entry.key"
        >
          <img :src="ABODE_ITEM_MAP[entry.art]?.src" alt="" class="shop-art" />
          <strong>{{ entry.title }}</strong>
          <small>{{ entry.description }}</small>
          <button
            type="button"
            class="claim"
            :disabled="owned(entry.key) || !canBuy(abode.progress, entry.key)"
            :data-testid="'abode-buy-' + entry.key"
            @click="abode.purchase(entry.key)"
          >
            <template v-if="owned(entry.key)">Owned</template>
            <template v-else-if="entry.requires && !owned(entry.requires)"
              >Needs {{ shopTitle(entry.requires) }}</template
            >
            <template v-else
              >{{ entry.price }} <abode-icon name="coin" label="coins"
            /></template>
          </button>
        </article>
      </div>
    </template>
  </div>
</template>

<script setup lang="ts">
import { useBespokeAbodeStore } from '@/stores/bespokeAbodeStore'
import { BESPOKE_ABODE_ACHIEVEMENTS } from '~/utils/achievements/catalog/main/bespoke-abode'
import { ABODE_ITEMS, ABODE_ITEM_MAP } from '~/utils/bespokeAbode/catalog'
import {
  ABODE_SHOP,
  canBuy,
  collectionByTheme,
  liveStreak,
  STREAK_CAP,
  STREAK_STEP,
} from '~/utils/bespokeAbode/progress'

defineProps<{ kind: 'quests' | 'achievements' | 'collection' | 'boutique' }>()

const abode = useBespokeAbodeStore()

const PERIODS = [
  { key: 'daily', title: 'Daily quests', note: 'new every day' },
  { key: 'weekly', title: 'Weekly quests', note: 'new every Monday' },
] as const

const earned = (key: string) =>
  abode.progress.awarded.includes('bespoke-abode-' + key)
const earnedCount = computed(
  () => BESPOKE_ABODE_ACHIEVEMENTS.filter((badge) => earned(badge.key)).length,
)
const collection = computed(() => collectionByTheme(abode.progress))
const streak = computed(() => liveStreak(abode.progress))
const nextBonus = computed(() => {
  const claimedToday = abode.progress.streak.last === abode.progress.day
  const next = claimedToday ? streak.value : streak.value + 1
  return STREAK_STEP * Math.min(Math.max(1, next), STREAK_CAP)
})
const owned = (key: string) => abode.progress.unlocks.includes(key)
const shopTitle = (key: string) =>
  ABODE_SHOP.find((entry) => entry.key === key)?.title ?? key
</script>

<style scoped>
.streak {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  padding: 0.5rem 0.75rem;
  border-radius: 0.75rem;
  background: rgb(255 255 255 / 0.06);
}
.streak-track {
  display: flex;
  gap: 0.25rem;
  margin: 0;
  padding: 0;
  list-style: none;
}
.streak-track li {
  width: 0.75rem;
  height: 0.75rem;
  border-radius: 999px;
  border: 2px solid rgb(255 214 120 / 0.6);
}
.streak-track li.lit {
  background: rgb(255 196 80);
  box-shadow: 0 0 8px rgb(255 196 80 / 0.7);
}
.streak-text {
  display: grid;
  line-height: 1.2;
}
.streak-text small {
  opacity: 0.75;
}
.progress-panel {
  display: grid;
  gap: 0.8rem;
}
.intro {
  margin: 0;
  font-size: calc(0.8rem * var(--abode-text, 1));
  opacity: 0.8;
}
.wallet {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 0.6rem;
}
.wallet-coins {
  font-size: calc(1.4rem * var(--abode-text, 1));
  font-weight: 700;
  color: #ffd166;
}
.wallet-note {
  font-size: calc(0.75rem * var(--abode-text, 1));
  opacity: 0.75;
}
.quest-block h4,
.collection-row h4 {
  margin: 0 0 0.4rem;
  font-family: Georgia, serif;
  font-size: calc(1rem * var(--abode-text, 1));
}
.quest-block h4 small,
.collection-row h4 small {
  font-family: system-ui, sans-serif;
  font-size: calc(0.7rem * var(--abode-text, 1));
  opacity: 0.6;
  margin-left: 0.4rem;
}
.quest-card {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  gap: 0.6rem;
  align-items: center;
  padding: 0.55rem 0.7rem;
  margin-bottom: 0.4rem;
  border-radius: 0.9rem;
  background: rgba(255, 255, 255, 0.06);
  border: 1px solid rgba(255, 255, 255, 0.1);
}
.quest-card.done {
  opacity: 0.6;
}
.quest-text {
  display: grid;
  gap: 0.25rem;
  font-size: calc(0.8rem * var(--abode-text, 1));
}
.quest-bar {
  height: 0.4rem;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.1);
  overflow: hidden;
}
.quest-bar span {
  display: block;
  height: 100%;
  background: linear-gradient(90deg, #ff8fc8, #a77bd6);
}
.claim {
  padding: 0.35rem 0.8rem;
  border-radius: 999px;
  background: #ffd166;
  color: #1d1028;
  font-weight: 700;
  font-size: calc(0.75rem * var(--abode-text, 1));
  white-space: nowrap;
}
.claim:disabled {
  background: rgba(255, 255, 255, 0.1);
  color: rgba(255, 255, 255, 0.55);
  font-weight: 400;
}
.badge-grid,
.shop-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(9rem, 1fr));
  gap: 0.55rem;
}
.badge,
.shop-card {
  display: grid;
  justify-items: center;
  gap: 0.3rem;
  padding: 0.7rem 0.5rem;
  border-radius: 1rem;
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid rgba(255, 255, 255, 0.1);
  text-align: center;
  font-size: calc(0.75rem * var(--abode-text, 1));
}
.badge small,
.shop-card small {
  opacity: 0.7;
  font-size: calc(0.68rem * var(--abode-text, 1));
}
.badge-art {
  display: grid;
  place-items: center;
  width: 4rem;
  height: 4rem;
  border-radius: 50%;
  overflow: hidden;
  background: radial-gradient(circle, #3b2552, #1a1028);
  filter: grayscale(1) brightness(0.55);
}
.badge.earned .badge-art {
  filter: none;
  box-shadow:
    0 0 0 2px #ffd166,
    0 0 16px rgba(255, 209, 102, 0.45);
}
.badge-art img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}
.badge-icon {
  width: 1.8rem;
  height: 1.8rem;
}
.collection-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(3.2rem, 1fr));
  gap: 0.3rem;
}
.collection-cell {
  aspect-ratio: 1;
  display: grid;
  place-items: center;
  border-radius: 0.6rem;
  background: rgba(255, 255, 255, 0.05);
}
.collection-cell img {
  width: 88%;
  height: 88%;
  object-fit: contain;
  filter: brightness(0) opacity(0.35);
}
.collection-cell.found {
  background: rgba(255, 255, 255, 0.1);
  box-shadow: inset 0 0 0 1px var(--accent);
}
.collection-cell.found img {
  filter: drop-shadow(0 2px 3px rgba(0, 0, 0, 0.5));
}
.shop-card.owned {
  border-color: #7dffb0;
}
.shop-art {
  width: 4.5rem;
  height: 4.5rem;
  object-fit: contain;
  filter: drop-shadow(0 4px 5px rgba(0, 0, 0, 0.45));
}
</style>
