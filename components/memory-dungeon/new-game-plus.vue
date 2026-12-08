<template>
  <button
    ref="trigger"
    type="button"
    :class="triggerClass"
    data-testid="memory-new-game-plus"
    :aria-expanded="open"
    @click="openDialog"
  >
    <span>New Game+</span>
    <small v-if="showHint">Begin again, stronger</small>
  </button>
  <Teleport to="body">
    <div
      v-if="open"
      class="md-ngp-backdrop"
      @click.self="close"
      @keydown.esc.prevent.stop="close"
      @keydown="trapMemoryDialogTab($event, dialog)"
    >
      <div
        ref="dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="memory-ngp-title"
        tabindex="-1"
        class="md-ngp"
        data-testid="memory-new-game-plus-dialog"
      >
        <img
          v-if="!artFailed"
          src="/memory-dungeon/newgame-plus.webp"
          alt=""
          class="md-ngp-art"
          @error="artFailed = true"
        />
        <div class="md-ngp-body">
          <p class="md-ngp-eyebrow">New Game+ {{ nextCycle }}</p>
          <h2 id="memory-ngp-title" class="md-ngp-title">
            Turn the first card over again
          </h2>
          <p class="md-ngp-text">
            Rowan wakes at Briar Camp with every world unmade, ready to choose
            differently and find the endings still missing.
          </p>
          <div class="md-ngp-lists">
            <div>
              <h3>Carried over</h3>
              <ul>
                <li>
                  Remembered endings ({{ endings }} of
                  {{ MEMORY_CORE_ENDINGS.length }})
                </li>
                <li>Companion levels</li>
                <li>Gallery cards, photographs and medals</li>
                <li>Your difficulty, deck and card back</li>
                <li>
                  {{ nextSlots }} keepsake{{ nextSlots === 1 ? '' : 's' }}
                  for Rowan this time
                </li>
              </ul>
            </div>
            <div>
              <h3>Starts over</h3>
              <ul>
                <li>Every world, dungeon and choice</li>
                <li>Hearts, wildflowers and lanterns</li>
                <li>Duels won</li>
              </ul>
            </div>
          </div>
          <div class="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2">
            <button
              type="button"
              class="md-ngp-go"
              data-testid="memory-new-game-plus-confirm"
              :disabled="busy"
              @click="confirm"
            >
              Begin New Game+
            </button>
            <button type="button" class="md-ngp-link" @click="close">
              Not yet
            </button>
          </div>
          <p v-if="error" role="alert" class="md-ngp-error">{{ error }}</p>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<script setup lang="ts">
import { computed, nextTick, onMounted, ref } from 'vue'
import { useMemoryProfileStore } from '~/stores/memoryProfileStore'
import { useMemoryWorldStore } from '~/stores/memoryWorldStore'
import { keepsakeSlots } from '~/utils/memoryDungeon/profile'
import { MEMORY_CORE_ENDINGS } from '~/utils/memoryDungeon/reimaginerCampaign'
import { trapMemoryDialogTab } from '~/utils/memoryDungeon/dialogFocus'

/** New Game+ (Silas, 2026-12-08 PT: "yes, new game +"). */
withDefaults(defineProps<{ triggerClass?: string; showHint?: boolean }>(), {
  triggerClass: 'md-title-item',
  showHint: true,
})
const profile = useMemoryProfileStore()
const world = useMemoryWorldStore()
const open = ref(false)
const busy = ref(false)
const error = ref('')
const artFailed = ref(false)
const trigger = ref<HTMLButtonElement | null>(null)
const dialog = ref<HTMLElement | null>(null)
const nextCycle = computed(() => profile.profile.cycle + 1)
const nextSlots = computed(() => keepsakeSlots(nextCycle.value))
const endings = computed(
  () => new Set(world.endingGallery.map((ending) => ending.id)).size,
)

async function openDialog(): Promise<void> {
  profile.hydrate()
  error.value = ''
  open.value = true
  await nextTick()
  dialog.value?.focus()
}

function close(): void {
  if (busy.value) return
  open.value = false
  void nextTick(() => trigger.value?.focus())
}

function confirm(): void {
  if (busy.value) return
  busy.value = true
  const result = profile.startNewGamePlus()
  if (result === 'reset') {
    window.location.reload()
    return
  }
  busy.value = false
  error.value =
    result === 'rollback-failed'
      ? 'Browser storage failed and some records could not be restored. Do not retry until storage is available.'
      : 'New Game+ could not start. Your current run was kept.'
}

onMounted(() => profile.hydrate())
</script>

<style scoped>
.md-ngp-pill {
  display: inline-flex;
  min-height: 2.5rem;
  align-items: center;
  padding: 0 1.2rem;
  border: 1px solid #f1d699;
  border-radius: 999px;
  background: linear-gradient(180deg, #f3d48d, #c48c3e);
  font-family: Georgia, serif;
  font-weight: 800;
  letter-spacing: 0.08em;
  color: #24180a;
  box-shadow: 0 0 16px rgba(255, 200, 110, 0.35);
}

.md-ngp-backdrop {
  position: fixed;
  inset: 0;
  z-index: 60;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 0.75rem;
  background: rgba(6, 10, 12, 0.88);
  backdrop-filter: blur(4px);
}

.md-ngp {
  position: relative;
  display: grid;
  width: 100%;
  max-width: 52rem;
  max-height: 100%;
  overflow-y: auto;
  overscroll-behavior: contain;
  border: 2px solid #c9a569;
  border-radius: 1rem;
  background: #10171a;
  color: #fff1d2;
  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.7);
}

@media (min-width: 48rem) {
  .md-ngp {
    grid-template-columns: minmax(0, 0.9fr) minmax(0, 1.1fr);
  }
}

.md-ngp-art {
  width: 100%;
  height: 100%;
  max-height: 16rem;
  object-fit: cover;
}

@media (min-width: 48rem) {
  .md-ngp-art {
    max-height: none;
  }
}

.md-ngp-body {
  padding: 1rem 1.1rem 1.2rem;
}

.md-ngp-eyebrow {
  font-size: 0.7rem;
  font-weight: 800;
  letter-spacing: 0.32em;
  text-transform: uppercase;
  color: #e7c98d;
}

.md-ngp-title {
  margin-top: 0.2rem;
  font-family: 'Iowan Old Style', 'Palatino Linotype', Palatino, Georgia, serif;
  font-size: clamp(1.3rem, 3.5vw, 2rem);
  font-weight: 900;
  line-height: 1.08;
}

.md-ngp-text {
  margin-top: 0.5rem;
  font-family: Georgia, serif;
  color: #e9d6ae;
}

.md-ngp-lists {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(12rem, 1fr));
  gap: 0.75rem;
  margin-top: 0.8rem;
  font-size: 0.88rem;
}

.md-ngp-lists h3 {
  font-size: 0.72rem;
  font-weight: 800;
  letter-spacing: 0.2em;
  text-transform: uppercase;
  color: #e7c98d;
}

.md-ngp-lists li {
  margin-top: 0.25rem;
  padding-left: 1rem;
  text-indent: -1rem;
}

.md-ngp-lists li::before {
  content: '✦ ';
  color: #c9a569;
}

.md-ngp-go {
  min-height: 2.75rem;
  padding: 0 1.4rem;
  border: 1px solid #f1d699;
  border-radius: 999px;
  background: linear-gradient(180deg, #f3d48d, #c48c3e);
  font-family: Georgia, serif;
  font-weight: 800;
  letter-spacing: 0.08em;
  color: #24180a;
}

.md-ngp-link {
  min-height: 2.75rem;
  font-weight: 700;
  letter-spacing: 0.14em;
  font-variant-caps: all-small-caps;
  color: #dcc290;
}

.md-ngp-error {
  margin-top: 0.6rem;
  font-size: 0.85rem;
  color: #ffb4a8;
}
</style>
