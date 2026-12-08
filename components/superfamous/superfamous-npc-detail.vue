<template>
  <aside
    class="kr-scroll flex max-h-[55%] min-h-0 flex-col gap-2 overflow-y-auto border border-primary bg-base-100 p-2 @min-[56rem]:max-h-none @min-[56rem]:w-[26rem]"
    data-testid="superfamous-deck-detail"
  >
    <h2 class="text-xl leading-tight font-black">{{ npc.alias }}</h2>
    <div class="flex gap-2 text-xs">
      <span
        class="block aspect-[3/4] w-28 shrink-0 overflow-hidden border border-base-300 bg-base-200"
      >
        <img
          v-if="active.art"
          :src="active.art"
          :alt="npc.alias + ' as ' + active.role.name"
          class="size-full object-cover object-top"
        />
      </span>
      <p class="min-w-0">
        <span class="font-bold italic">"{{ npc.power }}"</span>
        <br />
        {{ npc.realName }}
        <br />
        {{ npc.pronouns }}
        <br />
        {{ npc.origin }} · {{ npc.affinity }}
        <br />
        <span class="badge badge-sm badge-primary">
          {{ sfAttributeName(npc.attribute) }}
        </span>
        <span
          v-if="store.selectedSlot"
          class="mt-1 block font-bold text-accent"
          data-testid="superfamous-in-top-friends"
        >
          In your Top Friends as {{ store.selectedSlot.label }}
        </span>
      </p>
    </div>

    <superfamous-box :title="'Contacting ' + npc.alias" sub>
      <div
        class="grid grid-cols-2 gap-x-2 gap-y-1"
        role="tablist"
        aria-label="Role"
      >
        <button
          v-for="entry in npc.roles"
          :key="entry.role.id"
          type="button"
          role="tab"
          class="flex min-w-0 items-center gap-1 text-left"
          :aria-selected="entry.role.id === store.role"
          @click="store.role = entry.role.id"
        >
          <Icon
            :name="
              entry.role.id === store.role
                ? 'kind-icon:star'
                : 'kind-icon:person'
            "
            class="size-3 shrink-0"
          />
          <span
            class="link min-w-0 truncate link-primary"
            :class="{ 'font-black': entry.role.id === store.role }"
          >
            {{ entry.role.name }}
          </span>
        </button>
      </div>

      <div class="mt-2 border-t border-base-300 pt-2">
        <p class="flex flex-wrap items-center gap-1.5 text-sm font-black">
          {{ active.role.name }}
          <span v-if="active.role.villainName" class="text-xs font-normal">
            ({{ active.role.villainName }} for villains)
          </span>
          <span v-if="!active.role.standard" class="badge badge-ghost badge-xs">
            Legacy
          </span>
          <span
            v-if="active.role.id === 'nemesis-partner'"
            class="badge badge-xs badge-warning"
            >Provisional slot</span
          >
        </p>
        <p class="opacity-70">{{ active.role.purpose }}</p>
        <p class="mt-1 text-sm">
          <strong v-if="hasTiers">Level 1:</strong> {{ tierText(1) }}
        </p>
        <p
          v-if="hasTiers"
          class="mt-1 border-l-2 border-accent pl-2"
          :class="{ 'opacity-70': !isReinforced }"
          data-testid="superfamous-reinforced-effect"
        >
          <span class="font-bold text-accent"> Level 2: </span>
          {{ tierText(2) }}
        </p>
        <p v-if="hasTiers" class="mt-1 border-l-2 border-accent pl-2">
          <span class="font-bold text-accent">Level 3:</span>
          {{ tierText(3) }}
        </p>
        <p v-if="active.role.id === 'team'" class="text-xs opacity-70">
          Authored Legacy team effect; not available in Standard matches.
        </p>
        <p v-if="flavor" class="mt-1 italic opacity-75">{{ flavor }}</p>
        <p v-if="active.role.id === 'grand-villain'" class="mt-2 opacity-70">
          Nobody picks the Grand Villain. They add everyone first.
        </p>
        <p
          v-else-if="npc.signature === store.me"
          class="mt-2 font-bold text-accent"
        >
          This is you. You cannot be your own {{ active.role.name }}.
        </p>
        <p
          v-else-if="store.selectedRoleStatus !== 'open'"
          class="mt-2 opacity-70"
          data-testid="superfamous-role-taken"
        >
          {{
            store.selectedRoleStatus === 'held'
              ? 'Already in your Top Friends. A role is a role.'
              : 'That role is taken. A role is a role.'
          }}
        </p>
        <button
          v-else
          type="button"
          class="btn mt-2 btn-xs btn-accent"
          data-testid="superfamous-add-friend"
          @click="store.addFriend(npc.signature, active.role.id)"
        >
          Add to Top Friends as {{ active.role.name }}
        </button>
      </div>
    </superfamous-box>

    <superfamous-box :title="npc.alias + '\'s Blurbs'" tone="accent" sub>
      <p class="font-bold text-accent">About me:</p>
      <p>{{ npc.backstory }}</p>
      <p class="mt-2 font-bold text-accent">Signature evolution</p>
      <p class="text-xs opacity-75">
        Proposed powers, not the current Versus dice effects.
      </p>
      <ul class="mt-1 flex flex-col gap-2">
        <li v-for="power in powers" :key="power.level">
          <span class="font-bold">
            Level {{ power.level }} · {{ power.name }}
          </span>
          <template v-if="admin">
            <p><strong>Hero:</strong> {{ power.hero }}</p>
            <p><strong>Villain:</strong> {{ power.villain }}</p>
          </template>
        </li>
      </ul>
      <p class="mt-2 opacity-70">
        New powers from other characters are planned; acquisition limits are
        still being tested.
      </p>
      <template v-if="admin">
        <p class="mt-2 font-bold text-accent">Visual redesign</p>
        <p>{{ visual }}</p>
      </template>
      <p class="mt-2 font-bold text-accent">If I ran this city:</p>
      <p>{{ npc.scheme.name }}. {{ npc.scheme.plan }}</p>
    </superfamous-box>

    <template v-if="admin">
      <superfamous-review-note
        :key="'power-' + npc.signature + '-' + active.role.id"
        kind="power"
        :signature="npc.signature"
        :role="active.role.id"
        :initial="reviewDraft"
        label="Edit this role's power and submit"
      />
      <superfamous-review-note
        :key="'art-' + npc.signature + '-' + active.role.id"
        kind="art"
        :signature="npc.signature"
        :role="active.role.id"
        label="Ask for an art revamp for this role"
      />
    </template>
  </aside>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useSuperfamousStore } from '~/stores/superfamousStore'
import { sfAttributeName } from '~/utils/superfamous/deck'
import { sfRelationshipText } from '~/utils/superfamous/cityRelationships'
import { sfLegacyTeamText } from '~/utils/superfamous/legacyTeam'
import { sfBossTwist } from '~/utils/superfamous/bossTwists'
import { sfEvolution, sfPowerLine } from '~/utils/superfamous/powers'

defineProps<{ admin?: boolean }>()

const store = useSuperfamousStore()
const npc = computed(() => store.selectedNpc)
const active = computed(
  () =>
    npc.value.roles.find((entry) => entry.role.id === store.role) ??
    npc.value.roles[0]!,
)
const powers = computed(() => sfPowerLine(npc.value.signature))
const visual = computed(() => sfEvolution(npc.value.signature).visual)
const isReinforced = computed(
  () =>
    store.selectedReinforced &&
    store.selectedSlot?.role === active.value.role.id,
)
function tierText(level: 1 | 2 | 3): string {
  const role = active.value.role.id
  if (role === 'sidekick' || role === 'love' || role === 'nemesis')
    return (
      sfRelationshipText(npc.value.signature, role, level, true) ??
      'Effect unavailable.'
    )
  if (role === 'team') return sfLegacyTeamText(npc.value.signature, level)
  if (role === 'grand-villain')
    return active.value.effect + ' ' + sfBossTwist(npc.value.signature).plan
  return 'Reserved concept; final Legacy slot count is not decided.'
}
const hasTiers = computed(
  () =>
    Boolean(active.value.reinforced) &&
    active.value.role.id !== 'nemesis-partner',
)
const reviewDraft = computed(() =>
  hasTiers.value
    ? tierText(1) + '\nLevel 2: ' + tierText(2) + '\nLevel 3: ' + tierText(3)
    : tierText(1),
)
const flavor = computed(() =>
  active.value.role.id === 'sidekick'
    ? npc.value.sidekickLine
    : active.value.role.id === 'love'
      ? npc.value.romanceLine
      : '',
)
</script>
