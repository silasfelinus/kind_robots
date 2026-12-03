<template>
  <section
    class="@container flex h-full min-h-0 flex-col gap-2 p-2"
    data-testid="villain-tactics-graduation"
  >
    <template v-if="!run || finished">
      <div
        v-if="run && finished"
        class="vt-panel flex flex-wrap items-center gap-3 rounded-2xl p-3"
        role="status"
      >
        <img
          v-if="leadArt"
          :src="leadArt"
          alt=""
          class="size-16 rounded-xl object-cover object-top"
        />
        <div class="min-w-0 flex-1">
          <p class="font-serif text-2xl font-black">
            {{ run.phase === 'graduated' ? 'Graduated' : 'Run over' }}
          </p>
          <p class="text-sm opacity-80">{{ run.message }}</p>
          <p class="text-xs opacity-70">
            {{ run.fightsWon }} fights won · reached
            {{ actName(run.act) }}
            <template v-if="run.bond.earned"> · bond earned</template>
          </p>
        </div>
        <button
          type="button"
          class="btn btn-ghost btn-sm"
          @click="store.abandonRun()"
        >
          New run
        </button>
      </div>

      <div v-else class="flex min-h-0 flex-1 flex-col gap-2">
        <div class="flex flex-wrap items-center gap-2">
          <p class="font-serif text-lg font-black">Road to Graduation</p>
          <div class="join ml-auto" role="radiogroup" aria-label="Your side">
            <button
              v-for="side in sides"
              :key="side"
              type="button"
              role="radio"
              class="btn join-item btn-sm"
              :class="allegiance === side ? 'btn-warning' : 'btn-ghost'"
              :aria-checked="allegiance === side"
              @click="allegiance = side"
            >
              {{ side === 'hero' ? 'Hero' : 'Villain' }}
            </button>
          </div>
        </div>
        <div
          class="kr-scroll min-h-0 flex-1 overflow-y-auto rounded-2xl bg-base-200 p-2"
        >
          <div class="grid grid-cols-4 gap-1.5 @min-[40rem]:grid-cols-8">
            <button
              v-for="fighter in fighters"
              :key="fighter.signature"
              type="button"
              class="relative overflow-hidden rounded-xl border-2 transition"
              :class="
                lead === fighter.signature
                  ? 'border-warning ring-2 ring-warning'
                  : 'border-transparent hover:border-warning'
              "
              :aria-pressed="lead === fighter.signature"
              :aria-label="`${fighter.alias}, ${fighter.power}`"
              data-testid="villain-tactics-run-pick"
              @click="pickLead(fighter.signature)"
            >
              <img
                v-if="fighter.art"
                :src="fighter.art"
                :alt="fighter.alias"
                class="aspect-square w-full object-cover object-top"
                loading="lazy"
              />
              <span
                class="absolute inset-x-0 bottom-0 truncate bg-base-300/85 px-1 text-[0.6rem] font-bold"
              >
                {{ fighter.alias }}
              </span>
            </button>
          </div>
        </div>
        <div v-if="lead" class="flex flex-wrap items-center gap-2 text-xs">
          <span class="opacity-75">
            {{ allegiance === 'hero' ? 'Sidekick' : 'Henchman' }}:
          </span>
          <button
            v-for="(candidate, index) in partners"
            :key="candidate.signature"
            type="button"
            class="btn btn-xs"
            :class="partnerChoice === index ? 'btn-warning' : 'btn-ghost'"
            @click="partnerChoice = index as 0 | 1"
          >
            {{ candidate.alias }}{{ synergyHint(candidate.signature) }}
          </button>
          <template v-if="store.runMeta.gadgets.length">
            <span class="ml-2 opacity-75">Gadget:</span>
            <select
              v-model="gadget"
              class="select select-xs"
              aria-label="Starting gadget"
            >
              <option :value="null">None</option>
              <option v-for="id in store.runMeta.gadgets" :key="id" :value="id">
                {{ gadgetName(id) }}
              </option>
            </select>
          </template>
          <button
            type="button"
            class="btn btn-warning btn-sm ml-auto"
            data-testid="villain-tactics-start-run"
            @click="start"
          >
            Enroll
          </button>
        </div>
      </div>
    </template>

    <template v-else>
      <div
        class="vt-panel flex flex-wrap items-center gap-2 rounded-2xl p-2 text-xs"
      >
        <img
          v-if="leadArt"
          :src="leadArt"
          alt=""
          class="size-10 rounded-lg object-cover object-top"
        />
        <div class="min-w-0">
          <p class="font-serif text-sm font-black leading-tight">
            {{ actName(run.act) }} · floor {{ run.floor + 1 }}/{{
              VT_FLOORS_PER_ACT
            }}
          </p>
          <div class="flex items-center gap-1">
            <progress
              class="progress progress-warning h-2 w-24"
              :value="run.life"
              :max="run.maxLife"
              aria-label="Grit"
            />
            <span class="font-bold">Grit {{ run.life }}/{{ run.maxLife }}</span>
          </div>
        </div>
        <span class="badge badge-sm">{{ run.credits }} credits</span>
        <span class="badge badge-sm">{{ run.deck.length }} cards</span>
        <span class="badge badge-sm" :title="bondTitle">
          Bond {{ run.bond.earned ? '✓' : `${run.bond.points}/2` }}
        </span>
        <span
          v-for="id in run.gadgets"
          :key="id"
          class="badge badge-sm badge-warning gap-1 py-2.5 pl-0.5"
          :title="gadgetText(id)"
        >
          <img
            v-if="gadgetArt(id)"
            :src="gadgetArt(id)!"
            alt=""
            class="size-5 rounded-full object-cover"
          />
          {{ gadgetName(id) }}
        </span>
      </div>

      <p class="text-sm opacity-85" aria-live="polite">
        {{ store.message || run.message }}
      </p>

      <div v-if="run.phase === 'map'" class="min-h-0 flex-1">
        <KrChoiceHand
          :choices="routeChoices"
          :question="`${actName(run.act)}: where to next?`"
          :deal-key="`${run.act}-${run.floor}`"
          testid-prefix="villain-tactics-route"
          @play="(choice) => store.chooseRoute(Number(choice.id))"
        />
      </div>

      <div
        v-else-if="run.phase === 'event' && run.node"
        class="flex min-h-0 flex-1 flex-col gap-2"
      >
        <div
          class="vt-panel flex min-h-0 gap-2 overflow-hidden rounded-2xl p-2"
        >
          <img
            v-if="run.node.art"
            :src="run.node.art"
            alt=""
            class="h-24 w-32 shrink-0 rounded-xl object-cover @min-[40rem]:h-36 @min-[40rem]:w-56"
          />
          <div class="min-w-0">
            <p class="font-serif text-lg font-black leading-tight">
              {{ run.node.title }}
            </p>
            <p class="text-sm opacity-80">{{ run.node.text }}</p>
          </div>
        </div>
        <KrChoiceHand
          :choices="optionChoices"
          :deal-key="run.node.id"
          testid-prefix="villain-tactics-option"
          @play="(choice) => store.chooseOption(choice.id)"
        />
      </div>

      <div
        v-else-if="run.phase === 'reward' && run.reward"
        class="flex min-h-0 flex-1 flex-col gap-2"
      >
        <p class="font-serif text-lg font-black">{{ run.reward.title }}</p>
        <div
          class="grid min-h-0 flex-1 grid-cols-3 gap-2 @min-[40rem]:max-w-xl"
        >
          <villain-tactics-card
            v-for="id in run.reward.cards"
            :key="id"
            :card="run.cards[id]!"
            :level="run.levels[id] ?? 1"
            data-testid="villain-tactics-reward-card"
            @click="store.takeReward(id)"
          />
        </div>
        <button
          type="button"
          class="btn btn-ghost btn-sm self-start"
          @click="store.takeReward(null)"
        >
          Skip
        </button>
      </div>

      <div
        v-else-if="run.phase === 'choose' && run.choice"
        class="flex min-h-0 flex-1 flex-col gap-2"
      >
        <p class="font-serif text-lg font-black">
          {{
            run.choice.mode === 'remove'
              ? `Remove up to ${run.choice.count}`
              : `Evolve ${run.choice.count}`
          }}
        </p>
        <div
          class="kr-scroll grid min-h-0 flex-1 auto-rows-[11rem] grid-cols-3 gap-2 overflow-y-auto @min-[40rem]:grid-cols-6"
        >
          <villain-tactics-card
            v-for="(id, index) in run.deck"
            :key="`${id}-${index}`"
            :card="run.cards[id]!"
            :level="run.levels[id] ?? 1"
            :selected="picks.includes(index)"
            @click="togglePick(index)"
          />
        </div>
        <button
          type="button"
          class="btn btn-warning btn-sm self-start"
          data-testid="villain-tactics-confirm-choice"
          @click="confirmPicks"
        >
          Confirm
        </button>
      </div>

      <div v-else-if="run.phase === 'battle'" class="flex flex-1 items-center">
        <button
          type="button"
          class="btn btn-warning"
          @click="store.beginRunFight()"
        >
          Fight {{ run.node?.title }}
        </button>
      </div>

      <button
        type="button"
        class="btn btn-ghost btn-xs self-start opacity-70"
        @click="store.abandonRun()"
      >
        Drop out
      </button>
    </template>
  </section>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useEveryVillainTacticsArtStore } from '~/stores/everyVillainTacticsArtStore'
import { vtArtId } from '~/utils/villainTactics/artManifest'
import { useVillainTacticsStore } from '~/stores/villainTacticsStore'
import { vtSynergy } from '~/utils/villainTactics/pools'
import type { SignaturePowerId } from '~/utils/cometAcademy/specialPowers'
import {
  vtOptionAffordable,
  vtRunFloor,
  VT_ACTS,
  VT_FLOORS_PER_ACT,
  type VtNodeKind,
} from '~/utils/villainTactics/graduation'
import {
  vtGadget,
  type VtGadgetId,
} from '~/utils/villainTactics/graduationContent'
import {
  vtFighter,
  vtPartnerCandidates,
  vtPortrait,
  VT_SIGNATURES,
} from '~/utils/villainTactics/roster'
import type { VtAllegiance } from '~/utils/villainTactics/types'

const store = useVillainTacticsStore()
const run = computed(() => store.run)
const finished = computed(
  () => run.value?.phase === 'failed' || run.value?.phase === 'graduated',
)

const sides: VtAllegiance[] = ['hero', 'villain']
const allegiance = ref<VtAllegiance>('hero')
const lead = ref<SignaturePowerId | null>(null)
const partnerChoice = ref<0 | 1>(0)
const gadget = ref<VtGadgetId | null>(null)
const picks = ref<number[]>([])

const fighters = computed(() =>
  VT_SIGNATURES.map((signature) => vtFighter(signature, allegiance.value)),
)
const partners = computed(() =>
  lead.value
    ? vtPartnerCandidates(lead.value).map((signature) =>
        vtFighter(signature, allegiance.value, true),
      )
    : [],
)
const leadArt = computed(() =>
  run.value ? vtPortrait(run.value.team.lead, run.value.team.allegiance) : null,
)
const bondTitle = computed(() =>
  run.value
    ? `${vtFighter(run.value.team.partner, run.value.team.allegiance, true).alias}: ${run.value.bond.path ?? 'getting to know each other'}`
    : '',
)

const KIND_LABEL: Record<VtNodeKind, string> = {
  bout: 'Fight',
  monster: 'Monster · gadget',
  mystery: 'Mystery',
  lab: 'Mad Science Lab',
  store: 'Shop',
  infirmary: 'Rest',
  club: 'Card gift',
  detention: 'Trim the deck',
  date: 'Partner',
  boss: 'Boss',
}
const KIND_ICON: Record<VtNodeKind, string> = {
  bout: '⚔',
  monster: '👹',
  mystery: '❓',
  lab: '⚗',
  store: '🪙',
  infirmary: '✚',
  club: '🎴',
  detention: '✂',
  date: '❦',
  boss: '♛',
}

const routeChoices = computed(() =>
  run.value
    ? vtRunFloor(run.value).map((node, index) => ({
        id: String(index),
        label: node.title,
        chip: KIND_LABEL[node.kind],
        hint: node.text,
        image: node.art,
        icon: KIND_ICON[node.kind],
      }))
    : [],
)

const optionChoices = computed(() =>
  run.value
    ? run.value.options.map((option) => ({
        id: option.id,
        label: option.label,
        chip: option.cost ? `${option.cost} credits` : undefined,
        hint: option.text,
        image: option.art ?? run.value!.node?.art ?? null,
        disabled: !vtOptionAffordable(run.value!, option),
      }))
    : [],
)

watch(
  () => run.value?.choice,
  () => {
    picks.value = []
  },
)

function actName(act: number) {
  return VT_ACTS[act]?.name ?? 'Graduation'
}

const artStore = useEveryVillainTacticsArtStore()
watch(
  () => run.value?.gadgets ?? [],
  (ids) => {
    for (const id of ids) artStore.ensure(vtArtId(`gadgets/${id}`))
  },
  { immediate: true },
)

function gadgetArt(id: string) {
  const artId = vtArtId(`gadgets/${id}`)
  const loaded = artId ? artStore.images[artId] : null
  return loaded?.status === 'loaded' ? loaded.src : null
}

function gadgetName(id: string) {
  return vtGadget(id)?.name ?? id
}

function gadgetText(id: string) {
  return vtGadget(id)?.text ?? ''
}

function synergyHint(partner: SignaturePowerId) {
  if (!lead.value) return ''
  const synergy = vtSynergy({ lead: lead.value, partner })
  if (synergy.sameOrigin && synergy.kindred) return ' · kindred, same story'
  if (synergy.sameOrigin) return ' · same story'
  if (synergy.kindred) return ' · kindred'
  return ''
}

function pickLead(signature: SignaturePowerId) {
  lead.value = signature
  partnerChoice.value = 0
}

function start() {
  if (!lead.value) return
  store.startRun({
    lead: lead.value,
    partner: vtPartnerCandidates(lead.value)[partnerChoice.value],
    allegiance: allegiance.value,
    gadget: gadget.value,
  })
}

function togglePick(index: number) {
  const limit = run.value?.choice?.count ?? 0
  if (picks.value.includes(index))
    picks.value = picks.value.filter((entry) => entry !== index)
  else if (picks.value.length < limit) picks.value = [...picks.value, index]
}

function confirmPicks() {
  store.applyChoice(picks.value)
}
</script>

<style scoped>
.vt-panel {
  border: 2px solid color-mix(in oklab, var(--color-warning) 55%, transparent);
  background: color-mix(
    in oklab,
    var(--color-warning) 6%,
    var(--color-base-100)
  );
}
</style>
