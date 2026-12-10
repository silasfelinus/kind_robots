<template>
  <div
    class="flex min-h-0 flex-1 flex-col overflow-hidden"
    data-testid="superfamous-online-board"
  >
    <div class="sf-rail shrink-0 flex-wrap">
      <span
        >Round {{ view.round }}/8 · {{ view.villain.title }} · Doom
        {{ view.villain.pressure }}</span
      >
      <span v-if="match.status === 'playing'" class="sf-t-xs"
        >Deadline {{ new Date(match.game!.deadline).toLocaleString() }}</span
      >
      <button
        class="sf-ghost ml-auto"
        type="button"
        :disabled="online.busy"
        @click="online.close()"
      >
        Inbox
      </button>
      <button
        v-if="match.status === 'playing'"
        class="sf-ghost"
        type="button"
        :disabled="blocked"
        @click="resign"
      >
        Forfeit
      </button>
    </div>
    <div
      class="grid shrink-0 gap-1 p-1"
      :style="{
        gridTemplateColumns: 'repeat(' + view.seats.length + ', minmax(0,1fr))',
      }"
    >
      <div
        v-for="(seat, index) in view.seats"
        :key="index"
        class="sf-panel flex min-w-0 items-center gap-1 p-1"
        :class="{ 'ring-1 ring-primary': index === match.seat }"
      >
        <img
          v-if="portrait(index)"
          :src="portrait(index)!"
          alt=""
          class="size-8 shrink-0 rounded-full object-cover"
        />
        <div class="min-w-0">
          <p class="truncate sf-display">
            {{ name(index) }}{{ index === match.seat ? ' · You' : '' }}
          </p>
          <p class="sf-t-xs">
            ★ {{ seat.renown }} · Armor {{ seat.armor }} ·
            <img
              v-if="
                seat.alignment !== 'neutral' &&
                art.src(`piece-${seat.alignment}`)
              "
              :src="art.src(`piece-${seat.alignment}`) ?? undefined"
              alt=""
              class="inline size-4 object-contain"
            />
            {{ seat.alignment }}
          </p>
          <p class="sf-t-xs">
            {{ view.sealed[index] ? 'Sealed' : 'Unsealed' }}
          </p>
        </div>
      </div>
    </div>
    <div v-if="match.status === 'finished'" class="kr-scroll p-3">
      <h2 class="sf-display sf-t-xl">
        {{ view.finale?.stopped ? 'City saved' : 'Grand Villain wins' }}
      </h2>
      <p v-for="entry in view.dossier" :key="entry.seat">
        {{ entry.placement }} · {{ entry.name }} · {{ entry.renown }} Renown
      </p>
      <button
        class="sf-marquee"
        type="button"
        :disabled="blocked"
        @click="online.lobby('rematch')"
      >
        Rematch
      </button>
    </div>
    <template v-else>
      <div class="min-h-0 flex-1">
        <superfamous-city-board
          :threats="threats"
          :seats="view.seats.length"
          :overlays="view.villain.overlays"
          :scheme="view.villain"
          :restored-lanes="restoredLanes"
          :incident-lane="view.villain.incident?.lane"
          :allocations="canBid ? allocations : (view.bids[match.seat] ?? [])"
          :selected="selected"
          :read-only="!canBid || blocked"
          :psychic-tokens="view.psychic.read?.snapshot"
          :reduced-motion="props.reducedMotion"
          @select="selected = $event"
        />
      </div>
      <footer class="sf-tray shrink-0 space-y-1 p-2">
        <template v-if="canBid">
          <div class="flex flex-wrap items-center gap-1">
            <span class="sf-caps"
              >{{
                selected ? sfActivity(selected).title : 'Choose a location'
              }}
              · {{ tokensLeft }} tokens · {{ armorLeft }} Armor</span
            >
            <button
              class="sf-ghost"
              type="button"
              :disabled="blocked || !selected"
              @click="change(1, 0)"
            >
              + token
            </button>
            <button
              class="sf-ghost"
              type="button"
              :disabled="blocked || !selected"
              @click="change(-1, 0)"
            >
              − token
            </button>
            <button
              class="sf-ghost"
              type="button"
              :disabled="blocked || !selected"
              @click="change(0, 1)"
            >
              + Armor
            </button>
            <button
              class="sf-ghost"
              type="button"
              :disabled="blocked || !selected"
              @click="change(0, -1)"
            >
              − Armor
            </button>
            <button
              class="sf-marquee ml-auto"
              type="button"
              :disabled="blocked"
              @click="seal"
            >
              Seal bid
            </button>
          </div>
          <div class="flex flex-wrap gap-1">
            <button
              v-for="power in view.bidPowers.filter((p) => p.lane === selected)"
              :key="power.id"
              class="sf-ghost"
              type="button"
              :disabled="
                blocked || !allocations.some((bid) => bid.id === selected)
              "
              @click="mark(power.id)"
            >
              {{ power.id }}
            </button>
            <button
              v-for="(power, i) in view.powerOptions"
              :key="i"
              class="sf-ghost"
              type="button"
              :disabled="blocked"
              @click="send(power.command)"
            >
              {{ power.title }} · {{ power.label }}
            </button>
            <button
              v-for="gadget in view.gadgetOptions"
              :key="gadget.title"
              type="button"
              class="sf-ghost"
              :disabled="blocked"
              @click="send(gadget.command)"
            >
              {{ gadget.title }} · {{ gadget.ability }}
            </button>
            <button
              v-for="role in view.cast[match.seat]?.roles"
              :key="role.role"
              class="sf-ghost"
              type="button"
              :disabled="
                blocked ||
                role.points + (investment[role.role] ?? 0) >= 6 ||
                rizzLeft <= 0
              "
              @click="investment[role.role] = (investment[role.role] ?? 0) + 1"
            >
              <img
                v-if="art.src(`role-${role.role}`)"
                :src="art.src(`role-${role.role}`) ?? undefined"
                alt=""
                class="inline size-4 object-contain"
              />
              Invest {{ role.label }} ({{ investment[role.role] ?? 0 }})
            </button>
            <button
              v-if="Object.keys(investment).length"
              type="button"
              class="sf-ghost"
              :disabled="blocked"
              @click="investment = {}"
            >
              Clear investments
            </button>
          </div>
          <div
            v-if="view.psychic.option || view.psychic.capstone"
            class="flex flex-wrap gap-1"
          >
            <label
              >Psychic
              <select v-model="readMode" class="select select-sm">
                <option value="">None</option>
                <option v-if="view.psychic.option" value="ordinary">
                  Read rival
                </option>
                <option
                  v-if="view.psychic.capstone"
                  :value="view.psychic.capstone.id"
                >
                  {{ view.psychic.capstone.id }}
                </option>
              </select></label
            >
            <select
              v-if="readMode === 'ordinary' || readMode === 'checkmate'"
              v-model.number="target"
              class="select select-sm"
              aria-label="Read rival"
            >
              <option :value="null">Choose rival</option>
              <option
                v-for="(_, i) in view.seats"
                v-show="i !== match.seat"
                :key="i"
                :value="i"
              >
                {{ name(i) }}
              </option>
            </select>
            <select
              v-else-if="readMode === 'fateweaver'"
              v-model="readLane"
              class="select select-sm"
              aria-label="Read location"
            >
              <option :value="null">Choose location</option>
              <option
                v-for="lane in view.psychic.capstone?.lanes"
                :key="lane"
                :value="lane"
              >
                {{ sfActivity(lane).title }}
              </option>
            </select>
          </div>
        </template>
        <template v-else-if="view.psychic.reading && view.psychic.read">
          <label
            >Private read
            <select v-model="move" class="select select-sm">
              <option :value="null">Keep original bid</option>
              <option
                v-for="(entry, i) in view.psychic.read.moves"
                :key="i"
                :value="entry"
              >
                {{ entry.tokens }} from {{ sfActivity(entry.from).title }} to
                {{ sfActivity(entry.to).title }}
              </option>
            </select></label
          >
          <button
            class="sf-marquee"
            type="button"
            :disabled="blocked"
            @click="send({ type: 'read-adjust', move })"
          >
            Seal adjustment
          </button>
        </template>
        <template
          v-else-if="view.phase === 'reward' && !match.game?.ready[match.seat]"
        >
          <div class="max-h-40 overflow-y-auto overscroll-contain space-y-1">
            <p class="sf-display">
              {{ reward?.title ?? 'All mandatory rewards resolved' }}
            </p>
            <img
              v-if="reward?.art"
              :src="reward.art"
              alt=""
              class="float-left mr-2 aspect-[2/3] w-16 object-cover"
            />
            <p v-if="reward" class="sf-t-xs">{{ reward.text }}</p>
            <button
              v-for="(option, i) in reward?.options ?? []"
              :key="i"
              type="button"
              class="sf-ghost mr-1"
              :disabled="blocked"
              @click="send(option.command)"
            >
              {{ option.label }}
            </button>
          </div>
          <button
            v-if="
              !view.training && !view.rewards.length && !view.lastCall.length
            "
            class="sf-marquee"
            type="button"
            :disabled="blocked"
            @click="send({ type: 'finish-rewards' })"
          >
            Finish rewards
          </button>
        </template>
        <p v-else class="sf-caps">
          Waiting for the other players. Refresh to check for the next phase.
        </p>
        <p v-if="warning" role="alert" class="text-warning">{{ warning }}</p>
      </footer>
    </template>
  </div>
</template>

<script setup lang="ts">
import { computed, inject, onMounted, ref, watch } from 'vue'
import { useSuperfamousOnlineStore } from '~/stores/superfamousOnlineStore'
import { useSuperfamousArtStore } from '~/stores/superfamousArtStore'
import { sfNpc } from '~/utils/superfamous/deck'
import {
  sfActivity,
  type SfActivityId,
  type SfThreatBoard,
} from '~/utils/superfamous/locations'
import type { SfDraftAllocation } from '~/utils/superfamous/draftMatch'
import type { SfRoleInvestment } from '~/utils/superfamous/draftCast'
import type { SfReadMove } from '~/utils/superfamous/psychicRead'
import {
  sfOnlineCanBid,
  sfOnlineDraftKey,
  sfOnlineChangeBid,
  type SfOnlineView,
  type SfOnlineCommand,
} from '~/utils/superfamous/onlineClient'
import { sfOnlineReward } from '~/utils/superfamous/onlineRewards'
import { SF_AUDIO_KEY } from '~/utils/superfamous/sound'

const props = defineProps<{ match: SfOnlineView; reducedMotion?: boolean }>()
const online = useSuperfamousOnlineStore()
const art = useSuperfamousArtStore()
const sound = inject(SF_AUDIO_KEY, null)
onMounted(() => {
  art.load('board')
  art.load('forms')
})
const match = computed(() => props.match)
const view = computed(() => match.value.game!.game)
const threats = computed(() => view.value.threats as SfThreatBoard)
const player = computed(() => view.value.seats[match.value.seat]!)
const blocked = computed(() => online.busy || online.needsRefresh)
const canBid = computed(() => sfOnlineCanBid(match.value))
const allocations = ref<SfDraftAllocation[]>([])
const selected = ref<SfActivityId | null>(null)
const investment = ref<SfRoleInvestment>({})
const readMode = ref('')
const target = ref<number | null>(null)
const readLane = ref<SfActivityId | null>(null)
const move = ref<SfReadMove | null>(null)
const warning = ref('')
const restoredLanes = ref<SfActivityId[]>([])
const tokensLeft = computed(
  () =>
    view.value.tokens -
    allocations.value.reduce((sum, bid) => sum + bid.tokens, 0),
)
const armorLeft = computed(
  () =>
    player.value.armor -
    allocations.value.reduce((sum, bid) => sum + bid.armor, 0),
)
const rizzLeft = computed(
  () =>
    player.value.stats.rizz -
    (view.value.cast[match.value.seat]?.roles.reduce(
      (sum, role) => sum + role.points,
      0,
    ) ?? 0) -
    Object.values(investment.value).reduce(
      (sum, points) => sum + (points ?? 0),
      0,
    ),
)
const reward = computed(() => {
  const pending = sfOnlineReward(view.value, match.value.seat)
  if (pending?.options.some((option) => option.command.type === 'villain'))
    return {
      ...pending,
      art:
        art.formArt(view.value.villain.boss, 3, 'villain').url ?? pending.art,
    }
  return pending
})
function name(index: number) {
  const id = view.value.cast[index]?.player
  return id ? sfNpc(id).alias : 'Player ' + (index + 1)
}
function portrait(index: number) {
  const id = view.value.cast[index]?.player
  const seat = view.value.seats[index]
  return id && seat
    ? art.formArt(
        id,
        seat.form,
        seat.alignment === 'villain' ? 'villain' : 'hero',
      ).url
    : null
}
watch(
  match,
  (next, previous) => {
    const game = next.game?.game
    const before = previous?.game?.game
    sound?.setMood(game?.round === 8 ? 'finale' : 'table')
    // First load, switching matches and repeated refreshes are not new events.
    if (
      !game ||
      !before ||
      next.id !== previous?.id ||
      next.seat !== previous.seat ||
      next.revision <= previous.revision
    )
      return
    restoredLanes.value = []
    if (game.round === before.round) {
      if (!before.sealed[next.seat] && game.sealed[next.seat])
        sound?.play('bid-seal')
      if (before.phase === 'bid' && game.phase === 'reward') {
        restoredLanes.value = (
          Object.keys(before.threats) as SfActivityId[]
        ).filter(
          (id) => before.threats[id]?.destroyed && !game.threats[id]?.destroyed,
        )
        sound?.play(
          game.villain.pressure > before.villain.pressure ? 'doom' : 'reveal',
        )
        if (game.outcomes.some((lane) => lane.contested))
          sound?.play('showdown-hit')
      }
      const oldRoles = before.cast[next.seat]?.roles ?? []
      if (
        (game.cast[next.seat]?.roles ?? []).some(
          (role) =>
            !oldRoles.some(
              (old) => old.npc === role.npc && old.role === role.role,
            ),
        )
      )
        sound?.play('npc-recruited')
      if (
        (game.signatures[next.seat] ?? []).some(
          (slot) =>
            slot.borrowed &&
            !(before.signatures[next.seat] ?? []).some(
              (old) =>
                old.tier === slot.tier &&
                old.title === slot.title &&
                old.borrowed,
            ),
        )
      )
        sound?.play('power-discovered')
    }
    if (
      game.seats.some(
        (seat, index) => seat.alignment !== before.seats[index]?.alignment,
      )
    )
      sound?.play('headline')
  },
  { immediate: true },
)
watch(
  () => sfOnlineDraftKey(match.value),
  () => {
    allocations.value = []
    investment.value = {}
    selected.value = null
    readMode.value = ''
    target.value = null
    readLane.value = null
    move.value = null
    warning.value = ''
  },
)
function change(tokens: number, armor: number) {
  if (!selected.value) return
  const next = sfOnlineChangeBid(
    match.value,
    allocations.value,
    selected.value,
    tokens,
    armor,
  )
  if (next) {
    allocations.value = next
    warning.value = ''
    sound?.play(armor ? 'plot-armor' : 'token-place')
  } else
    warning.value =
      'That allocation exceeds your available resources or location limit.'
}
function mark(id: NonNullable<SfDraftAllocation['signature']>) {
  const wasMarked = allocations.value.some(
    (bid) => bid.id === selected.value && bid.signature === id,
  )
  allocations.value = allocations.value.map(
    ({ signature: _signature, ...bid }) =>
      !wasMarked && bid.id === selected.value ? { ...bid, signature: id } : bid,
  )
}
function send(command: SfOnlineCommand) {
  if (!blocked.value)
    void online.command(
      JSON.parse(JSON.stringify(command)),
      match.value.revision,
    )
}
function seal() {
  if (
    ((readMode.value === 'ordinary' || readMode.value === 'checkmate') &&
      (target.value === null || target.value === match.value.seat)) ||
    (readMode.value === 'fateweaver' && readLane.value === null)
  ) {
    warning.value = 'Select a psychic target.'
    return
  }
  send({
    type: 'seal',
    allocations: allocations.value,
    investment: investment.value,
    ...(readMode.value === 'ordinary' && target.value !== null
      ? { readTarget: target.value }
      : readMode.value === 'checkmate' && target.value !== null
        ? { readPower: 'checkmate', readTarget: target.value }
        : readMode.value === 'fateweaver' && readLane.value
          ? { readPower: 'fateweaver', readLane: readLane.value }
          : {}),
  })
}
function resign() {
  if (window.confirm('Forfeit this online match?')) void online.lobby('resign')
}
</script>
