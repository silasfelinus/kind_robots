<template>
  <section
    class="@container flex h-full min-h-0 flex-col gap-2 p-2"
    data-testid="villain-tactics-versus"
  >
    <div class="flex flex-wrap items-center gap-2">
      <div class="join" role="tablist" aria-label="Matchup type">
        <button
          v-for="option in modes"
          :key="option.id"
          type="button"
          role="tab"
          class="btn join-item btn-sm"
          :class="mode === option.id ? 'btn-primary' : 'btn-ghost'"
          :aria-selected="mode === option.id"
          @click="mode = option.id"
        >
          {{ option.label }}
        </button>
      </div>
      <div class="join" role="radiogroup" aria-label="Your side">
        <button
          v-for="side in allegiances"
          :key="side"
          type="button"
          role="radio"
          class="btn join-item btn-sm"
          :class="allegiance === side ? 'btn-secondary' : 'btn-ghost'"
          :aria-checked="allegiance === side"
          @click="allegiance = side"
        >
          {{ side === 'hero' ? 'Hero + Sidekick' : 'Villain + Henchman' }}
        </button>
      </div>
      <span v-if="mode === 'custom'" class="text-xs opacity-75">
        Picking: <strong>{{ slotLabel[customSlot] }}</strong>
      </span>
    </div>

    <div
      v-if="mode !== 'random'"
      class="kr-scroll min-h-0 flex-1 overflow-y-auto rounded-2xl bg-base-200 p-2"
    >
      <div v-for="origin in VT_ORIGIN_ORDER" :key="origin" class="mb-3">
        <p class="mb-1 text-xs font-bold uppercase tracking-widest opacity-60">
          {{ originName(origin) }}
        </p>
        <div class="grid grid-cols-4 gap-1.5 @min-[40rem]:grid-cols-8">
          <button
            v-for="fighter in byOrigin[origin]"
            :key="fighter.signature"
            type="button"
            class="relative overflow-hidden rounded-xl border-2 transition"
            :class="tileClass(fighter.signature)"
            :aria-label="`${fighter.alias}, ${fighter.power}`"
            :aria-pressed="isPicked(fighter.signature)"
            data-testid="villain-tactics-pick"
            @click="pick(fighter.signature)"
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
    </div>

    <div
      v-else
      class="grid min-h-0 flex-1 place-items-center rounded-2xl bg-base-200 p-4 text-center"
    >
      <div class="space-y-2">
        <Icon name="kind-icon:dice" class="mx-auto size-10 text-primary" />
        <p class="text-lg font-bold">Four strangers, one brawl.</p>
        <button type="button" class="btn btn-sm" @click="reroll">
          Roll again
        </button>
      </div>
    </div>

    <div
      v-if="preview"
      class="grid grid-cols-[1fr_auto_1fr] items-center gap-2 rounded-2xl bg-base-300/60 p-2"
      data-testid="villain-tactics-matchup"
    >
      <villain-tactics-team-chip :team="preview.player" side="player" />
      <span class="text-lg font-black">VS</span>
      <villain-tactics-team-chip :team="preview.rival" side="rival" />
    </div>

    <div
      v-if="mode === 'preset' && preset"
      class="flex flex-wrap items-center gap-2 text-xs"
    >
      <span class="opacity-75"
        >Choose a partner; the other joins your rival:</span
      >
      <button
        v-for="(candidate, index) in partnerOptions"
        :key="candidate.signature"
        type="button"
        class="btn btn-xs"
        :class="partnerChoice === index ? 'btn-secondary' : 'btn-ghost'"
        @click="partnerChoice = index as 0 | 1"
      >
        {{ candidate.alias }}{{ synergyHint(candidate.signature) }}
      </button>
    </div>

    <div class="flex items-center gap-2">
      <button
        type="button"
        class="btn btn-ghost btn-sm"
        @click="store.open('title')"
      >
        <Icon name="kind-icon:arrow-left" class="size-4" /> Back
      </button>
      <span class="min-w-0 flex-1 truncate text-xs text-error">
        {{ store.message }}
      </span>
      <button
        type="button"
        class="btn btn-primary btn-sm"
        :disabled="!preview"
        data-testid="villain-tactics-start"
        @click="preview && store.startBattle(preview)"
      >
        <Icon name="kind-icon:play" class="size-4" /> Fight
      </button>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useVillainTacticsStore } from '~/stores/villainTacticsStore'
import { vtSynergy } from '~/utils/villainTactics/pools'
import {
  POWER_ORIGINS,
  type PowerOriginId,
  type SignaturePowerId,
} from '~/utils/cometAcademy/specialPowers'
import type { VtMatchup } from '~/utils/villainTactics/matchups'
import {
  vtFighter,
  vtOrigin,
  vtPartnerCandidates,
  VT_ORIGIN_ORDER,
  VT_SIGNATURES,
} from '~/utils/villainTactics/roster'
import type { VtAllegiance } from '~/utils/villainTactics/types'

type Mode = 'preset' | 'random' | 'custom'
type Slot = 'lead' | 'partner' | 'rivalLead' | 'rivalPartner'

const store = useVillainTacticsStore()
const modes: { id: Mode; label: string }[] = [
  { id: 'preset', label: 'Preset' },
  { id: 'random', label: 'Random' },
  { id: 'custom', label: 'Custom' },
]
const allegiances: VtAllegiance[] = ['hero', 'villain']
const mode = ref<Mode>('preset')
const allegiance = ref<VtAllegiance>('hero')
const preset = ref<SignaturePowerId | null>(null)
const partnerChoice = ref<0 | 1>(0)
const randomMatch = ref<VtMatchup>(store.buildRandom())
const custom = ref<Record<Slot, SignaturePowerId | null>>({
  lead: null,
  partner: null,
  rivalLead: null,
  rivalPartner: null,
})
const slotOrder: Slot[] = ['lead', 'partner', 'rivalLead', 'rivalPartner']
const slotLabel = computed<Record<Slot, string>>(() => ({
  lead: allegiance.value === 'hero' ? 'your hero' : 'your villain',
  partner: allegiance.value === 'hero' ? 'your sidekick' : 'your henchman',
  rivalLead: allegiance.value === 'hero' ? 'the villain' : 'the hero',
  rivalPartner:
    allegiance.value === 'hero'
      ? "the villain's henchman"
      : "the hero's sidekick",
}))
const customSlot = computed<Slot>(
  () => slotOrder.find((slot) => !custom.value[slot]) ?? 'rivalPartner',
)

const byOrigin = computed(() => {
  const groups = {} as Record<PowerOriginId, ReturnType<typeof vtFighter>[]>
  for (const origin of VT_ORIGIN_ORDER) groups[origin] = []
  for (const signature of VT_SIGNATURES)
    groups[vtOrigin(signature)].push(vtFighter(signature, allegiance.value))
  return groups
})

const partnerOptions = computed(() =>
  preset.value
    ? vtPartnerCandidates(preset.value).map((signature) =>
        vtFighter(signature, allegiance.value, true),
      )
    : [],
)

const preview = computed<VtMatchup | null>(() => {
  if (mode.value === 'random') return randomMatch.value
  if (mode.value === 'preset')
    return preset.value
      ? store.buildPreset(preset.value, allegiance.value, partnerChoice.value)
      : null
  const picks = custom.value
  if (!picks.lead || !picks.partner || !picks.rivalLead || !picks.rivalPartner)
    return null
  return store.buildCustom(
    {
      lead: picks.lead,
      partner: picks.partner,
      allegiance: allegiance.value,
      bond: true,
    },
    { lead: picks.rivalLead, partner: picks.rivalPartner, bond: true },
  )
})

watch(allegiance, (side) => {
  if (mode.value === 'random') randomMatch.value = store.buildRandom(side)
})

function synergyHint(partner: SignaturePowerId) {
  if (!preset.value) return ''
  const synergy = vtSynergy({ lead: preset.value, partner })
  if (synergy.sameOrigin && synergy.kindred) return ' · kindred, same story'
  if (synergy.sameOrigin) return ' · same story'
  if (synergy.kindred) return ' · kindred'
  return ''
}

function originName(origin: PowerOriginId) {
  return POWER_ORIGINS.find((entry) => entry.id === origin)?.name ?? origin
}

function isPicked(signature: SignaturePowerId) {
  if (mode.value === 'preset') return preset.value === signature
  return Object.values(custom.value).includes(signature)
}

function tileClass(signature: SignaturePowerId) {
  if (mode.value === 'preset')
    return preset.value === signature
      ? 'border-accent ring-2 ring-accent'
      : 'border-transparent hover:border-primary'
  const slot = slotOrder.find((entry) => custom.value[entry] === signature)
  if (!slot) return 'border-transparent hover:border-primary'
  return slot === 'lead' || slot === 'partner'
    ? 'border-primary ring-2 ring-primary'
    : 'border-error ring-2 ring-error'
}

function pick(signature: SignaturePowerId) {
  store.message = ''
  if (mode.value === 'preset') {
    preset.value = signature
    partnerChoice.value = 0
    return
  }
  const taken = slotOrder.find((slot) => custom.value[slot] === signature)
  if (taken) {
    custom.value = { ...custom.value, [taken]: null }
    return
  }
  custom.value = { ...custom.value, [customSlot.value]: signature }
}

function reroll() {
  randomMatch.value = store.buildRandom(allegiance.value)
}
</script>
