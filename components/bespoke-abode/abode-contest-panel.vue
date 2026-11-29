<template>
  <div class="contest" data-testid="abode-contest">
    <p v-if="!community.contest" class="note">
      {{ community.message || 'Opening the contest hall…' }}
    </p>
    <template v-else>
      <section class="brief" :style="briefStyle">
        <img
          :src="artSrc(community.contest.brief.art)"
          alt=""
          class="brief-art"
        />
        <div class="brief-text">
          <p class="kicker">This week's theme · ends {{ endsIn }}</p>
          <h4>{{ community.contest.brief.title }}</h4>
          <p class="blurb">{{ community.contest.brief.blurb }}</p>
          <ul class="rules">
            <li v-for="rule in rules" :key="rule">{{ rule }}</li>
          </ul>
          <small>{{ community.contest.entries }} entries so far</small>
        </div>
      </section>

      <p v-if="community.message" class="note" role="status">
        {{ community.message }}
      </p>

      <section class="block">
        <h4>Your entry</h4>
        <div v-if="community.contest.myEntry" class="entry">
          <span class="mini-stage">
            <abode-stage
              v-if="community.contest.myEntry.room"
              :key="'entry-' + community.contest.myEntry.id"
              :room="community.contest.myEntry.room"
              still
            />
          </span>
          <div>
            <strong>{{ community.contest.myEntry.title }}</strong>
            <small
              >Score {{ community.contest.myEntry.rating }} ·
              {{ community.contest.myEntry.matches }} judgements</small
            >
          </div>
        </div>
        <p v-else-if="!eligible.length" class="note">
          Share a room that fits the brief (Save → Share in the designer), then
          enter it here.
        </p>
        <div class="eligible">
          <button
            v-for="card in eligible"
            :key="card.id"
            type="button"
            class="chip-btn"
            :data-testid="'abode-enter-' + card.id"
            @click="community.enter(card.id)"
          >
            Enter “{{ card.title }}”
          </button>
        </div>
        <p v-if="ineligibleCount" class="note small">
          {{ ineligibleCount }} of your shared rooms do not fit this week's
          brief.
        </p>
      </section>

      <section class="block">
        <h4>
          Judge
          <small>{{ community.contest.myVotes }} votes cast</small>
        </h4>
        <div v-if="community.pair" class="pair" data-testid="abode-pair">
          <button
            v-for="(card, index) in community.pair"
            :key="card.id"
            type="button"
            class="pair-card"
            :data-testid="'abode-vote-' + index"
            @click="castVote(index)"
          >
            <span class="pair-stage">
              <abode-stage
                v-if="card.room"
                :key="'pair-' + card.id"
                :room="card.room"
                still
              />
            </span>
            <strong>{{ card.title }}</strong>
            <small>by {{ card.author }}</small>
          </button>
        </div>
        <p v-else class="note">
          No rooms left for you to judge yet. Check back as more entries arrive.
        </p>
      </section>

      <section class="block">
        <h4>
          Last week's winners
          <small>{{ community.contest.last.brief.title }}</small>
        </h4>
        <p v-if="!community.contest.last.podium.length" class="note">
          No winners last week. This could be your week.
        </p>
        <div class="podium">
          <article
            v-for="(card, index) in community.contest.last.podium"
            :key="card.id"
            class="podium-card"
            :class="'place-' + (index + 1)"
          >
            <span class="ribbon"
              ><abode-icon
                :name="MEDAL_ICONS[index] ?? 'medal-bronze'"
                :label="['Gold', 'Silver', 'Bronze'][index]"
            /></span>
            <span class="mini-stage">
              <abode-stage v-if="card.room" :room="card.room" still />
            </span>
            <strong>{{ card.title }}</strong>
            <small>{{ card.author }}</small>
          </article>
        </div>
      </section>
    </template>
  </div>
</template>

<script setup lang="ts">
import type { AbodeIconName } from './abode-icon.vue'
import { useBespokeAbodeCommunityStore } from '@/stores/bespokeAbodeCommunityStore'
import { ABODE_ITEM_MAP, ABODE_THEME_MAP } from '~/utils/bespokeAbode/catalog'
import { briefRules, meetsBrief } from '~/utils/bespokeAbode/community'

const MEDAL_ICONS: AbodeIconName[] = [
  'medal-gold',
  'medal-silver',
  'medal-bronze',
]

const community = useBespokeAbodeCommunityStore()

const artSrc = (key: string) => ABODE_ITEM_MAP[key]?.src ?? ''
const rules = computed(() =>
  community.contest ? briefRules(community.contest.brief) : [],
)
const briefStyle = computed(() => {
  const theme = community.contest?.brief.theme
  const accent =
    theme && theme !== 'any' ? ABODE_THEME_MAP[theme].accent : '#ff8fc8'
  return { '--accent': accent }
})
const candidates = computed(() =>
  community.myShares.filter(
    (card) => card.room && card.id !== community.contest?.myEntry?.id,
  ),
)
const eligible = computed(() =>
  community.contest
    ? candidates.value.filter(
        (card) => meetsBrief(community.contest!.brief, card.room!).ok,
      )
    : [],
)
const ineligibleCount = computed(
  () => candidates.value.length - eligible.value.length,
)
const endsIn = computed(() => {
  if (!community.contest) return ''
  const ms = Date.parse(community.contest.endsAt) - Date.now()
  const days = Math.max(0, Math.floor(ms / 86400000))
  const hours = Math.max(0, Math.floor((ms % 86400000) / 3600000))
  return days ? `in ${days}d ${hours}h` : `in ${hours}h`
})

function castVote(index: number) {
  const pair = community.pair
  if (!pair) return
  const winner = pair[index]!
  const loser = pair[index === 0 ? 1 : 0]!
  void community.vote(winner.id, loser.id)
}

onMounted(async () => {
  await community.fetchContest()
  await community.fetchPair()
})
</script>

<style scoped>
.contest {
  display: grid;
  gap: 0.9rem;
}
.note {
  margin: 0;
  font-size: calc(0.8rem * var(--abode-text, 1));
  opacity: 0.8;
}
.note.small {
  font-size: calc(0.72rem * var(--abode-text, 1));
}
.brief {
  display: flex;
  gap: 0.9rem;
  align-items: center;
  padding: 0.8rem;
  border-radius: 1.1rem;
  background: linear-gradient(
    135deg,
    color-mix(in srgb, var(--accent) 30%, transparent),
    rgba(255, 255, 255, 0.04)
  );
  border: 1px solid var(--accent);
}
.brief-art {
  width: 5rem;
  height: 5rem;
  object-fit: contain;
  filter: drop-shadow(0 6px 8px rgba(0, 0, 0, 0.5));
}
.brief-text h4 {
  margin: 0.1rem 0;
  font-family: Georgia, serif;
  font-size: calc(1.3rem * var(--abode-text, 1));
}
.kicker {
  margin: 0;
  font-size: calc(0.65rem * var(--abode-text, 1));
  letter-spacing: 0.15em;
  text-transform: uppercase;
  opacity: 0.75;
}
.blurb {
  margin: 0 0 0.3rem;
  font-size: calc(0.8rem * var(--abode-text, 1));
}
.rules {
  display: flex;
  flex-wrap: wrap;
  gap: 0.25rem;
  margin: 0 0 0.3rem;
  padding: 0;
  list-style: none;
}
.rules li {
  padding: 0.1rem 0.5rem;
  border-radius: 999px;
  background: rgba(10, 6, 18, 0.5);
  font-size: calc(0.68rem * var(--abode-text, 1));
}
.block h4 {
  margin: 0 0 0.4rem;
  font-family: Georgia, serif;
}
.block h4 small {
  font-family: system-ui, sans-serif;
  font-size: calc(0.7rem * var(--abode-text, 1));
  opacity: 0.65;
  margin-left: 0.4rem;
}
.entry {
  display: flex;
  align-items: center;
  gap: 0.7rem;
  font-size: calc(0.78rem * var(--abode-text, 1));
}
.entry div {
  display: grid;
}
.mini-stage {
  display: block;
  width: 9rem;
  height: 6rem;
  border-radius: 0.7rem;
  overflow: hidden;
  background: radial-gradient(circle, #3b2552, #140d1f);
}
.eligible {
  display: flex;
  flex-wrap: wrap;
  gap: 0.35rem;
  margin-top: 0.4rem;
}
.chip-btn {
  padding: 0.3rem 0.8rem;
  border-radius: 999px;
  background: #ffd166;
  color: #1d1028;
  font-weight: 700;
  font-size: calc(0.75rem * var(--abode-text, 1));
}
.pair {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(12rem, 1fr));
  gap: 0.6rem;
}
.pair-card {
  display: grid;
  gap: 0.25rem;
  padding: 0.4rem;
  border-radius: 1rem;
  background: rgba(255, 255, 255, 0.05);
  border: 2px solid rgba(255, 255, 255, 0.1);
  color: inherit;
  text-align: left;
  font-size: calc(0.75rem * var(--abode-text, 1));
}
.pair-card:hover,
.pair-card:focus-visible {
  border-color: #ff8fc8;
  outline: none;
}
.pair-stage {
  display: block;
  height: 11rem;
  border-radius: 0.75rem;
  overflow: hidden;
  background: radial-gradient(circle, #3b2552, #140d1f);
}
.pair-card strong {
  font-family: Georgia, serif;
  font-size: calc(0.95rem * var(--abode-text, 1));
}
.podium {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(9.5rem, 1fr));
  gap: 0.5rem;
}
.podium-card {
  position: relative;
  display: grid;
  gap: 0.2rem;
  padding: 0.4rem;
  border-radius: 0.9rem;
  background: rgba(255, 255, 255, 0.05);
  font-size: calc(0.72rem * var(--abode-text, 1));
}
.podium-card .mini-stage {
  width: 100%;
}
.place-1 {
  border: 1px solid #ffd166;
}
.ribbon {
  position: absolute;
  top: 0.2rem;
  left: 0.3rem;
  z-index: 1;
  font-size: calc(1.2rem * var(--abode-text, 1));
}
</style>
