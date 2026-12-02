<!-- Shared save panel: account sync status, Save Now, the device-or-account
     choice when the two differ, and a backup file. A game mounts it with its
     slug; the keys come from utils/gameSaves/registry. After a restore the
     page reloads so the game reads its storage again. -->
<template>
  <section
    class="kr-saves"
    data-testid="save-panel"
    aria-label="Saved progress"
  >
    <header>
      <h3>Saved progress</h3>
      <p :data-phase="status.phase" data-testid="save-status" role="status">
        {{ line }}
      </p>
    </header>

    <div
      v-if="status.phase === 'conflict'"
      class="kr-saves-choice"
      data-testid="save-conflict"
    >
      <p>
        This device and your account hold different progress. Nothing has been
        changed. Pick the one to keep; the other is replaced.
      </p>
      <div>
        <button
          type="button"
          data-testid="save-keep-device"
          :disabled="busy"
          @click="keep('device')"
        >
          Keep this device
        </button>
        <button
          type="button"
          data-testid="save-keep-account"
          :disabled="busy || !status.remote"
          @click="keep('account')"
        >
          Use my account save<span v-if="accountDate">
            ({{ accountDate }})</span
          >
        </button>
      </div>
    </div>

    <div class="kr-saves-actions">
      <button
        v-if="signedIn"
        type="button"
        data-testid="save-now"
        :disabled="busy || status.phase === 'conflict'"
        @click="saveNow"
      >
        Save now
      </button>
      <button type="button" data-testid="save-download" @click="download">
        Download backup
      </button>
      <label class="kr-saves-file">
        Restore backup
        <input
          type="file"
          accept="application/json,.json"
          data-testid="save-restore"
          @change="restore"
        />
      </label>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { useGameSaveStore } from '~/stores/gameSaveStore'
import { useUserStore } from '~/stores/userStore'

const props = defineProps<{ game: string }>()
const saves = useGameSaveStore()
const userStore = useUserStore()
const busy = ref(false)

const status = computed(() => saves.statusFor(props.game))
const signedIn = computed(
  () =>
    typeof userStore.authenticatedUserId === 'number' &&
    userStore.authenticatedUserId !== 10,
)
const accountDate = computed(() => {
  const saved = status.value.remote?.savedAt
  return saved ? new Date(saved).toLocaleDateString() : ''
})
const line = computed(() => {
  if (!signedIn.value)
    return 'Saved on this device. Sign in to keep it in your account and pick it up anywhere.'
  if (status.value.phase === 'syncing') return 'Checking your account...'
  if (status.value.message) return status.value.message
  return status.value.phase === 'synced'
    ? 'Saved to your account.'
    : 'Saved on this device.'
})

async function saveNow() {
  busy.value = true
  await saves.saveNow(props.game)
  busy.value = false
}
async function keep(which: 'device' | 'account') {
  busy.value = true
  const done =
    which === 'device'
      ? await saves.resolve(props.game, 'device')
      : await saves.resolve(props.game, 'account')
  busy.value = false
  // The game reads its storage on load, so a restored save needs a fresh page.
  if (done && which === 'account') window.location.reload()
}
function download() {
  const text = saves.exportBackup(props.game)
  if (!text) return
  const link = document.createElement('a')
  link.href = URL.createObjectURL(
    new Blob([text], { type: 'application/json' }),
  )
  link.download = props.game + '-save.json'
  link.click()
  URL.revokeObjectURL(link.href)
}
async function restore(event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  input.value = ''
  if (!file) return
  if (saves.importBackup(props.game, await file.text()))
    window.location.reload()
}
</script>

<style scoped>
.kr-saves {
  display: grid;
  gap: 0.55rem;
  padding: 0.75rem;
  border: 1px solid
    var(--kr-save-line, color-mix(in srgb, currentColor 30%, transparent));
  border-radius: 10px;
  background: var(
    --kr-save-bg,
    color-mix(in srgb, currentColor 6%, transparent)
  );
  color: inherit;
  font-size: 0.85rem;
  text-align: left;
}
.kr-saves h3,
.kr-saves p {
  margin: 0;
}
.kr-saves h3 {
  font-size: 1.05rem;
}
.kr-saves [data-phase='conflict'],
.kr-saves [data-phase='error'] {
  font-weight: 700;
}
.kr-saves-choice {
  display: grid;
  gap: 0.45rem;
  padding: 0.55rem;
  border: 2px solid var(--kr-save-accent, #f2b84b);
  border-radius: 8px;
}
.kr-saves-choice div,
.kr-saves-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.45rem;
}
.kr-saves button,
.kr-saves-file {
  padding: 0.3rem 0.75rem;
  border: 1px solid currentColor;
  border-radius: 999px;
  background: transparent;
  color: inherit;
  font: inherit;
  font-weight: 700;
  cursor: pointer;
}
.kr-saves button:disabled {
  cursor: default;
  opacity: 0.55;
}
.kr-saves-file input {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
}
.kr-saves button:focus-visible,
.kr-saves-file:focus-within {
  outline: 3px solid var(--kr-save-accent, #f2b84b);
  outline-offset: 2px;
}
</style>
