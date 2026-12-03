<template>
  <main
    class="kr-surface @container flex h-full min-h-0 flex-col gap-2 overflow-hidden p-2"
    data-testid="villain-tactics-bible"
  >
    <header-page-bar>
      <div class="flex min-w-0 flex-1 items-center gap-2 text-sm font-bold">
        <NuxtLink to="/admin/villain-tactics" class="btn btn-ghost btn-xs">
          Back to the game
        </NuxtLink>
        <span class="truncate">VILLAIN TACTICS · CAST BIBLE</span>
        <div
          class="ml-auto flex shrink-0 gap-1"
          role="tablist"
          aria-label="Cast bible"
        >
          <button
            v-for="option in tabs"
            :key="option.id"
            type="button"
            role="tab"
            class="btn btn-xs"
            :class="tab === option.id ? 'btn-primary' : 'btn-ghost'"
            :aria-selected="tab === option.id"
            @click="tab = option.id"
          >
            {{ option.label }}
          </button>
        </div>
      </div>
    </header-page-bar>

    <template
      v-if="userStore.initialized && userStore.isLoggedIn && userStore.isAdmin"
    >
      <details class="rounded-2xl border border-base-300 bg-base-200 p-2">
        <summary class="cursor-pointer text-sm font-bold">
          General notes
        </summary>
        <div class="mt-2">
          <villain-tactics-review-note
            :id="null"
            subject="general"
            level="all"
            label="General Villain Tactics feedback"
          />
        </div>
      </details>
      <p
        v-if="review.storageWarning"
        class="text-xs text-warning"
        role="status"
      >
        {{ review.storageWarning }}
      </p>

      <div class="kr-scroll min-h-0 flex-1 overflow-y-auto">
        <div
          v-if="tab === 'cast'"
          class="grid items-start gap-2 @min-[56rem]:grid-cols-[20rem_minmax(0,1fr)]"
        >
          <aside
            class="flex min-w-0 flex-col gap-2 rounded-2xl bg-base-200 p-2"
            aria-label="The 48 characters"
          >
            <input
              v-model="search"
              type="search"
              class="input input-bordered input-sm"
              placeholder="Search name, alias, power"
              aria-label="Search characters"
            />
            <div v-for="origin in VT_ORIGIN_ORDER" :key="origin">
              <p
                class="mb-1 text-xs font-bold uppercase tracking-widest opacity-60"
              >
                {{ originName(origin) }}
              </p>
              <div class="grid grid-cols-4 gap-1">
                <button
                  v-for="person in castBy(origin)"
                  :key="person.signature"
                  type="button"
                  class="relative overflow-hidden rounded-xl border-2"
                  :class="
                    selected === person.signature
                      ? 'border-primary ring-2 ring-primary'
                      : 'border-transparent'
                  "
                  :aria-label="person.alias"
                  :aria-pressed="selected === person.signature"
                  data-testid="vt-bible-person"
                  @click="selected = person.signature"
                >
                  <img
                    v-if="person.art"
                    :src="person.art"
                    alt=""
                    class="aspect-square w-full object-cover object-top"
                    loading="lazy"
                  />
                  <span
                    class="absolute inset-x-0 bottom-0 truncate bg-base-300/85 px-0.5 text-[0.55rem] font-bold"
                  >
                    {{ person.alias }}
                  </span>
                  <span
                    v-if="review.reviewed.has('character:' + person.signature)"
                    class="badge badge-success badge-xs absolute right-0.5 top-0.5"
                    aria-label="Reviewed"
                  >
                    ✓
                  </span>
                </button>
              </div>
            </div>
          </aside>

          <section
            v-if="profile"
            class="flex min-w-0 flex-col gap-3 rounded-2xl bg-base-200 p-3"
            :aria-label="profile.hero.alias"
          >
            <div class="flex flex-wrap items-start gap-3">
              <img
                v-for="portrait in profile.portraits"
                :key="portrait.label"
                :src="portrait.src"
                :alt="portrait.label"
                :title="portrait.label"
                class="h-32 w-28 rounded-xl object-cover object-top"
              />
              <div class="min-w-0 flex-1 space-y-1">
                <p class="font-serif text-2xl font-black">
                  {{ profile.hero.alias }}
                </p>
                <p class="text-sm opacity-80">
                  {{ profile.arc.realName }} · {{ profile.arc.pronouns }} ·
                  {{ originName(profile.origin) }} ·
                  {{ affinityName(profile.affinity) }} ·
                  {{ profile.hero.power }}
                </p>
                <label class="flex items-center gap-2 text-xs">
                  <input
                    type="checkbox"
                    class="checkbox checkbox-xs"
                    :checked="
                      review.reviewed.has('character:' + profile.signature)
                    "
                    @change="
                      review.toggleReviewed(
                        'character:' + profile.signature,
                        ($event.target as HTMLInputElement).checked,
                      )
                    "
                  />
                  Character reviewed
                </label>
              </div>
            </div>

            <div class="grid gap-2 text-sm @min-[44rem]:grid-cols-2">
              <p><strong>Backstory.</strong> {{ profile.arc.backstory }}</p>
              <p>
                <strong>As a student.</strong>
                {{ profile.arc.student.conflict }}
              </p>
              <p><strong>As a hero.</strong> {{ profile.arc.hero.method }}</p>
              <p>
                <strong>As a villain.</strong> {{ profile.arc.villain.method }}
              </p>
              <p>
                <strong>Hero's choice.</strong> {{ profile.arc.heroDecision }}
              </p>
              <p>
                <strong>Villain's choice.</strong>
                {{ profile.arc.villainDecision }}
              </p>
              <p><strong>As a sidekick.</strong> {{ profile.arc.sidekick }}</p>
              <p><strong>Romance.</strong> {{ profile.arc.romance }}</p>
            </div>

            <div class="space-y-2">
              <p class="font-serif text-lg font-black">Matchups</p>
              <div class="grid gap-2 @min-[44rem]:grid-cols-2">
                <div
                  v-for="match in profile.matchups"
                  :key="match.label"
                  class="flex items-center gap-2 rounded-xl bg-base-100 p-2"
                >
                  <img
                    v-if="match.person.art"
                    :src="match.person.art"
                    alt=""
                    class="size-12 rounded-lg object-cover object-top"
                  />
                  <div class="min-w-0 text-xs">
                    <p class="font-bold opacity-70">{{ match.label }}</p>
                    <p class="font-serif text-sm font-black">
                      {{ match.person.alias }}
                    </p>
                    <p v-if="match.note" class="opacity-80">{{ match.note }}</p>
                  </div>
                  <button
                    type="button"
                    class="btn btn-ghost btn-xs ml-auto"
                    @click="selected = match.person.signature"
                  >
                    Open
                  </button>
                </div>
              </div>
              <div
                v-if="profile.crew"
                class="rounded-xl bg-base-100 p-2 text-xs"
              >
                <p class="font-bold opacity-70">Henchman crew (as villain)</p>
                <p class="font-serif text-sm font-black">
                  {{ profile.crew.name }} · led by {{ profile.crew.captain }}
                </p>
                <p>{{ profile.crew.look }}</p>
                <p class="opacity-80">
                  Move: {{ profile.crew.move }} · Counter:
                  {{ profile.crew.counter }}
                </p>
              </div>
            </div>

            <villain-tactics-review-note
              :id="profile.signature"
              subject="character"
              level="all"
              :label="`Note on ${profile.hero.alias} (character, matchups, kit)`"
            />

            <div class="space-y-2">
              <p class="font-serif text-lg font-black">Card set</p>
              <villain-tactics-review-card
                v-for="entry in profile.cards"
                :key="entry.card.id"
                :card="entry.card"
                :tag="entry.group"
              />
            </div>
          </section>
        </div>

        <div v-else class="space-y-3 rounded-2xl bg-base-200 p-3">
          <section
            v-for="pool in pools"
            :key="pool.kind + pool.id"
            class="space-y-2"
          >
            <p class="font-serif text-lg font-black">
              {{ pool.name }}
              <span class="text-xs font-normal opacity-70">
                {{ pool.kind === 'origin' ? 'origin pool' : 'affinity pool' }}
              </span>
            </p>
            <villain-tactics-review-card
              v-for="card in pool.cards"
              :key="card.id"
              :card="card"
              tag="Pool card"
            />
            <villain-tactics-review-card
              v-for="card in pool.extras"
              :key="card.id"
              :card="card"
              :tag="
                pool.kind === 'origin'
                  ? 'Same-story joint card'
                  : 'Kindred version'
              "
            />
          </section>
        </div>
      </div>
    </template>
    <p v-else class="p-6 text-center opacity-70">
      The cast bible is for administrators.
    </p>
  </main>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useUserStore } from '~/stores/userStore'
import { useVillainTacticsReviewStore } from '~/stores/villainTacticsReviewStore'
import henchmen from '~/utils/cometAcademy/villainHenchmen.json'
import { identityFor } from '~/utils/cometAcademy/identityArcs'
import {
  POWER_AFFINITIES,
  POWER_ORIGINS,
  type PowerAffinityId,
  type PowerOriginId,
  type SignaturePowerId,
} from '~/utils/cometAcademy/specialPowers'
import { PERSONAL_CASTS } from '~/utils/everyVillainTactics/personalCasts'
import { vtSynergy } from '~/utils/villainTactics/pools'
import { vtCharacterCards, vtReviewPools } from '~/utils/villainTactics/review'
import {
  vtAffinity,
  vtFighter,
  vtOrigin,
  vtPartnerCandidates,
  vtPortrait,
  VT_ORIGIN_ORDER,
  VT_SIGNATURES,
} from '~/utils/villainTactics/roster'

const userStore = useUserStore()
const review = useVillainTacticsReviewStore()
const tabs = [
  { id: 'cast', label: 'Cast' },
  { id: 'pools', label: 'Card pools' },
] as const
const tab = ref<(typeof tabs)[number]['id']>('cast')
const search = ref('')
const selected = ref<SignaturePowerId>(VT_SIGNATURES[0]!)
const pools = vtReviewPools()

watch(
  () => [userStore.initialized, userStore.userId] as const,
  ([ready, id]) => {
    if (ready) review.loadChecklist(id)
  },
  { immediate: true },
)

const cast = VT_SIGNATURES.map((signature) => {
  const hero = vtFighter(signature, 'hero')
  return {
    signature,
    alias: hero.alias,
    power: hero.power,
    realName: hero.realName,
    art: hero.art,
  }
})

function castBy(origin: PowerOriginId) {
  const term = search.value.trim().toLowerCase()
  return cast.filter(
    (person) =>
      vtOrigin(person.signature) === origin &&
      (!term ||
        [person.alias, person.realName, person.power, person.signature]
          .join(' ')
          .toLowerCase()
          .includes(term)),
  )
}

function originName(id: PowerOriginId) {
  return POWER_ORIGINS.find((entry) => entry.id === id)?.name ?? id
}

function affinityName(id: PowerAffinityId) {
  return POWER_AFFINITIES.find((entry) => entry.id === id)?.name ?? id
}

type Crew = {
  signature: string
  name: string
  captain: string
  look: string
  move: string
  counter: string
}
const crews = new Map(
  (henchmen.roster as Crew[]).map((entry) => [entry.signature, entry]),
)

const profile = computed(() => {
  const signature = selected.value
  const arc = identityFor(signature)
  const hero = vtFighter(signature, 'hero')
  const cast = PERSONAL_CASTS[signature]
  const portraits = [
    { label: 'Hero', src: vtPortrait(signature, 'hero') },
    { label: 'Villain', src: vtPortrait(signature, 'villain') },
    { label: 'Partner', src: vtPortrait(signature, 'partner') },
  ].filter((entry): entry is { label: string; src: string } => !!entry.src)
  const synergyNote = (partner: SignaturePowerId) => {
    const synergy = vtSynergy({ lead: signature, partner })
    if (synergy.sameOrigin) return 'Same story: 18-card deck and a joint card'
    if (synergy.kindred)
      return `Kindred ${affinityName(synergy.kindred)}: kindred cards and an empowered team-up`
    return ''
  }
  const matchups = [
    ...vtPartnerCandidates(signature).map((partner, index) => ({
      label: `Partner option ${index + 1} (sidekick or henchman)`,
      person: vtFighter(partner, 'hero', true),
      note: synergyNote(partner),
    })),
    ...(cast
      ? [
          {
            label: 'Authored foil (the other partner joins them)',
            person: vtFighter(cast.foil, 'villain'),
            note: '',
          },
          ...cast.rivals.map((rival, index) => ({
            label: `Rival ${index + 1} (Graduation Act ${index + 1} boss)`,
            person: vtFighter(rival, 'villain'),
            note: '',
          })),
        ]
      : []),
  ]
  return {
    signature,
    arc,
    hero,
    origin: vtOrigin(signature),
    affinity: vtAffinity(signature),
    portraits,
    matchups,
    crew: crews.get(signature) ?? null,
    cards: vtCharacterCards(signature),
  }
})
</script>
