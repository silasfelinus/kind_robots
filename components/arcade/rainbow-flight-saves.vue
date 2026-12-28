<template>
  <details
    class="rounded-2xl border border-base-300 bg-base-200 p-3"
    :open="opened"
    @toggle="rememberOpen"
  >
    <summary class="cursor-pointer font-bold">
      Slot {{ slot + 1 }} flight files
      <span v-if="conflicts.length" class="badge badge-warning ml-2">
        Save conflict
      </span>
    </summary>
    <div class="mt-3 space-y-3">
      <article
        v-for="{ key, conflict } in conflicts"
        :key="key"
        class="space-y-2 rounded-xl border border-warning/60 p-3"
      >
        <h3 class="font-bold">
          {{ isRainbowHangarKey(key) ? 'Hangar' : 'Checkpoint' }} has two copies
        </h3>
        <dl class="grid grid-cols-2 gap-2 text-sm">
          <div>
            <dt class="font-semibold">This device</dt>
            <dd>{{ summary(key, conflict.device) }}</dd>
          </div>
          <div>
            <dt class="font-semibold">Account</dt>
            <dd>{{ summary(key, conflict.account?.save) }}</dd>
          </div>
        </dl>
        <div class="flex flex-wrap gap-2">
          <button
            class="btn btn-outline btn-sm"
            type="button"
            :disabled="busy"
            @click="choose(key, 'device', conflict.account?.revision ?? null)"
          >
            Keep this device
          </button>
          <button
            class="btn btn-outline btn-sm"
            type="button"
            :disabled="busy"
            @click="choose(key, 'account', conflict.account?.revision ?? null)"
          >
            Use account copy
          </button>
        </div>
      </article>

      <p class="text-sm">
        Back up this slot’s checkpoint and Hangar. Quest progress has its own
        backup above.
      </p>
      <div class="flex flex-wrap gap-2">
        <button
          class="btn btn-outline btn-sm"
          type="button"
          :disabled="!backup || busy"
          @click="download"
        >
          Download flight backup
        </button>
        <label class="btn btn-ghost btn-sm focus-within:outline">
          Open flight backup
          <input
            class="sr-only"
            type="file"
            accept=".json,application/json"
            :disabled="busy || conflicts.length > 0"
            @change="pickBackup"
          />
        </label>
      </div>

      <div
        v-if="pending"
        class="rounded-xl border border-warning/60 p-3 text-sm"
      >
        <p>
          Replace slot {{ slot + 1 }}'s flight and Hangar with this backup from
          slot {{ pending.backup.slot + 1 }}? Other slots and quests stay
          intact.
        </p>
        <div class="mt-2 flex flex-wrap gap-2">
          <button
            class="btn btn-warning btn-sm"
            type="button"
            :disabled="busy || conflicts.length > 0"
            @click="restore"
          >
            Replace slot {{ slot + 1 }}
          </button>
          <button
            class="btn btn-ghost btn-sm"
            type="button"
            @click="pending = null"
          >
            Cancel
          </button>
        </div>
      </div>
      <p v-if="message" class="text-sm" role="status">{{ message }}</p>
    </div>
  </details>
</template>

<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import { useArcadeStore } from '~/stores/arcadeStore'
import { useUserStore } from '~/stores/userStore'
import type { CampaignConflictChoice } from '~/stores/helpers/campaignSlotCloud'
import { isRainbowHangarKey } from '~/utils/arcade/campaignCloudKeys'
import { readRainbowHangar } from '~/utils/arcade/games/rainbowHangar'
import { readRainbowSave } from '~/utils/arcade/games/rainbowLoadouts'
import { isRainbowCheckpoint } from '~/utils/arcade/games/rainbowPrincessPreview'
import {
  RAINBOW_SAVE_GAME,
  rainbowSlotSummary,
} from '~/utils/arcade/games/rainbowSaveSlots'
import {
  MAX_RAINBOW_BACKUP_BYTES,
  makeRainbowFlightBackup,
  parseRainbowFlightBackup,
  type RainbowFlightBackup,
} from '~/utils/arcade/games/rainbowFlightBackup'

const emit = defineEmits<{ changing: [active: boolean] }>()
const arcade = useArcadeStore()
const user = useUserStore()
const owner = () => user.authenticatedUserId ?? null
const slot = computed(() => arcade.rainbowSlot)
const conflicts = computed(() => arcade.rainbowFlightConflicts())
const opened = ref(false)
watch(
  () => conflicts.value.length,
  (count) => {
    if (count) opened.value = true
  },
  { immediate: true },
)
function rememberOpen(event: Event) {
  opened.value = (event.target as HTMLDetailsElement).open
}

const backup = computed(() =>
  makeRainbowFlightBackup(
    slot.value,
    arcade.saveFor(RAINBOW_SAVE_GAME),
    arcade.rainbowHangarForSlot(),
  ),
)
const pending = ref<{
  backup: RainbowFlightBackup
  owner: number | null
  slot: number
} | null>(null)
const message = ref('')
const busy = ref(false)
let fileEpoch = 0

watch(
  [owner, slot],
  () => {
    fileEpoch++
    pending.value = null
    message.value = ''
  },
  { flush: 'sync' },
)

function summary(key: string, copy: unknown) {
  if (!isRainbowHangarKey(key)) {
    const save = readRainbowSave(copy, isRainbowCheckpoint)
    if (!save) return rainbowSlotSummary(null)
    const seconds = Math.floor(save.checkpoint.frame / 60)
    const clock =
      Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0')
    return (
      rainbowSlotSummary(save) +
      ' · ' +
      clock +
      ' · ' +
      save.checkpoint.score.toLocaleString('en-US') +
      ' pts'
    )
  }
  if (!copy) return 'Empty Hangar'
  const hangar = readRainbowHangar(copy)
  const count = Object.keys(hangar.medals).length
  return [
    hangar.callSign,
    count + (count === 1 ? ' medal' : ' medals'),
    hangar.upgrades.length + ' upgrades',
  ]
    .filter(Boolean)
    .join(' · ')
}

async function choose(
  key: string,
  decision: CampaignConflictChoice,
  revision: number | null,
) {
  const epoch = fileEpoch
  busy.value = true
  emit('changing', true)
  try {
    await nextTick()
    if (epoch !== fileEpoch) return
    const kept = await arcade.resolveRainbowFlightConflict(
      key,
      decision,
      revision,
    )
    if (epoch === fileEpoch)
      message.value = kept
        ? 'Save choice applied.'
        : 'Could not apply this choice yet. Your device copy is safe.'
  } finally {
    busy.value = false
    emit('changing', false)
  }
}

function download() {
  if (!backup.value) return
  const url = URL.createObjectURL(
    new Blob([JSON.stringify(backup.value)], { type: 'application/json' }),
  )
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = 'space-princess-slot-' + (slot.value + 1) + '.json'
  anchor.click()
  URL.revokeObjectURL(url)
}

async function pickBackup(event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  input.value = ''
  if (!file) return
  const epoch = ++fileEpoch
  pending.value = null
  message.value = ''
  if (file.size > MAX_RAINBOW_BACKUP_BYTES) {
    message.value = 'That file is too large for a flight backup.'
    return
  }
  try {
    const parsed = parseRainbowFlightBackup(await file.text())
    if (epoch !== fileEpoch) return
    if (parsed)
      pending.value = { backup: parsed, owner: owner(), slot: slot.value }
    else message.value = 'That is not a valid Space Princess flight backup.'
  } catch {
    if (epoch === fileEpoch) message.value = 'Could not open that backup.'
  }
}

async function restore() {
  const selected = pending.value
  if (!selected) return
  const epoch = fileEpoch
  busy.value = true
  emit('changing', true)
  try {
    await nextTick()
    if (epoch !== fileEpoch) return
    if (
      arcade.restoreRainbowFlight(
        selected.owner,
        selected.slot,
        selected.backup,
      )
    ) {
      pending.value = null
      message.value = 'Flight restored on this device.'
    } else
      message.value = 'The selected slot changed or needs a save choice first.'
  } finally {
    busy.value = false
    emit('changing', false)
  }
}
</script>
