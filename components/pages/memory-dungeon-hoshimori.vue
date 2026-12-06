<template>
  <section
    class="kr-surface flex h-full min-h-0 w-full flex-col overflow-hidden rounded-2xl bg-base-300 text-base-content"
    data-layout="console-fixed"
    data-testid="memory-hoshimori-console"
  >
    <header-page-bar>
      <div class="md-bar" data-testid="memory-hoshimori-header">
        <h2
          class="md-bar-title"
          title="Vesper returns to the mountain roads of their childhood."
        >
          Hoshimori · Lantern Village
        </h2>
        <span class="md-bar-chip">
          {{ hoshimori.progress.visited.length }}/{{
            HOSHIMORI_WARM_SITES.length
          }}
          paths
        </span>
        <span class="md-bar-chip">
          Food {{ hoshimori.progress.rations }} · Trust
          {{ hoshimori.progress.trust }}
        </span>
        <div class="md-bar-actions">
          <button
            type="button"
            class="btn btn-sm btn-ghost"
            data-testid="memory-hoshimori-chronicle-open"
            aria-haspopup="dialog"
            @click="chronicleOpen = true"
          >
            Earth Chronicle
          </button>
          <button
            type="button"
            class="btn btn-sm btn-ghost"
            @click="hoshimori.restart()"
          >
            New journey
          </button>
        </div>
        <div class="md-bar-end">
          <memory-dungeon-stage-settings />
          <button
            type="button"
            class="btn btn-sm btn-outline"
            @click="emit('leave')"
          >
            Back
          </button>
        </div>
      </div>
    </header-page-bar>

    <div
      class="grid min-h-0 flex-1 grid-rows-[minmax(0,1fr)_minmax(0,1fr)] gap-2 p-2 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] md:grid-rows-1"
    >
      <div
        class="relative flex min-h-0 min-w-0 flex-col overflow-hidden rounded-2xl border border-warning/40 bg-gradient-to-br from-success/20 via-base-200 to-warning/20 p-2"
      >
        <div
          class="flex shrink-0 items-center justify-between gap-2 px-1 pb-2 text-xs font-bold"
        >
          <span>The mountain paths</span>
          <span class="opacity-70">Move to a neighboring lantern</span>
        </div>
        <div
          class="grid min-h-0 flex-1 grid-cols-8 grid-rows-8 gap-1"
          role="group"
          aria-label="Hoshimori eight by eight exploration map"
        >
          <template v-for="key in tiles" :key="key">
            <button
              v-if="siteFor(key)"
              type="button"
              class="min-h-0 min-w-0 rounded-md border text-sm font-black transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-warning sm:text-xl"
              :class="
                key === hoshimori.progress.current
                  ? 'border-warning bg-warning text-warning-content shadow-lg'
                  : hoshimori.canMove(key)
                    ? 'border-success/80 bg-success/25 hover:bg-success/45'
                    : hoshimori.progress.visited.includes(key)
                      ? 'border-base-content/25 bg-base-300/70'
                      : 'border-base-content/10 bg-base-300/30'
              "
              :disabled="!hoshimori.canMove(key)"
              :aria-label="
                hoshimori.progress.visited.includes(key)
                  ? siteFor(key)?.title
                  : hoshimori.canMove(key)
                    ? 'Explore neighboring location'
                    : 'Unexplored location'
              "
              :aria-current="
                key === hoshimori.progress.current ? 'location' : undefined
              "
              @click="hoshimori.act({ type: 'move', to: key })"
            >
              {{
                key === hoshimori.progress.current
                  ? '✦'
                  : hoshimori.progress.visited.includes(key)
                    ? '◆'
                    : hoshimori.canMove(key)
                      ? '◈'
                      : '·'
              }}
            </button>
            <span
              v-else
              class="rounded-md border border-base-content/5 bg-base-content/5"
              aria-hidden="true"
            />
          </template>
        </div>
        <div class="shrink-0 px-1 pt-2 text-xs opacity-75">
          All village paths are charted. The Red Oven still has deeper rooms.
        </div>
      </div>

      <div
        class="kr-scroll flex min-h-0 min-w-0 flex-col gap-3 overflow-y-auto overscroll-contain rounded-2xl border border-base-content/20 bg-base-200 p-3 sm:p-4"
        aria-live="polite"
      >
        <p
          v-if="hoshimori.notice"
          class="rounded-lg border border-warning/50 bg-warning/10 p-2 text-sm"
          role="status"
        >
          {{ hoshimori.notice }}
        </p>

        <p
          v-if="hoshimori.lastOvenOutcome"
          class="rounded-xl border border-success/30 bg-success/15 p-3 text-base leading-relaxed"
          role="status"
        >
          {{ hoshimori.lastOvenOutcome }}
        </p>

        <template v-if="hoshimori.currentOvenRoom">
          <p class="text-xs font-bold uppercase tracking-widest text-warning">
            The Red Oven
          </p>
          <img
            v-if="
              hoshimori.ovenRoomArt && !failedArt.has(hoshimori.ovenRoomArt)
            "
            :src="hoshimori.ovenRoomArt"
            :alt="hoshimori.currentOvenRoom.title"
            class="aspect-video w-full rounded-xl object-cover"
            data-testid="memory-oven-room-art"
            @error="failedArt.add(hoshimori.ovenRoomArt)"
          />
          <h3 class="text-xl font-black">
            {{ hoshimori.currentOvenRoom.title }}
          </h3>
          <p class="text-base leading-relaxed">
            {{ hoshimori.currentOvenRoom.opening }}
          </p>
          <p
            v-if="hoshimori.progress.ovenChoices[hoshimori.currentOvenRoom.id]"
            class="rounded-xl bg-success/15 p-3 text-base leading-relaxed"
          >
            {{
              hoshimori.currentOvenRoom.choices.find(
                (choice) =>
                  choice.id ===
                  hoshimori.progress.ovenChoices[hoshimori.currentOvenRoom!.id],
              )?.outcome
            }}
          </p>
          <div class="flex flex-col gap-2">
            <memory-dungeon-choice-hand
              :choices="handOf(hoshimori.currentOvenRoom.choices)"
              :deal-key="hoshimori.currentOvenRoom.id"
              icon="🔥"
              palette="theme"
              testid-prefix="memory-hoshimori-oven-choice"
              @play="
                (choice) =>
                  hoshimori.act({ type: 'oven-choice', id: choice.id })
              "
            />
            <button
              type="button"
              class="btn btn-outline"
              @click="hoshimori.act({ type: 'leave' })"
            >
              Return to the village
            </button>
          </div>
        </template>

        <template v-else>
          <p class="text-xs font-bold uppercase tracking-widest text-success">
            Vesper’s Hoshimori · Village encounter
          </p>
          <img
            v-if="hoshimori.sceneArt && !failedArt.has(hoshimori.sceneArt)"
            :src="hoshimori.sceneArt"
            :alt="hoshimori.currentSite?.title"
            class="aspect-video w-full rounded-xl object-cover"
            data-testid="memory-hoshimori-scene-art"
            @error="failedArt.add(hoshimori.sceneArt)"
          />
          <h3 class="text-xl font-black">{{ hoshimori.currentSite?.title }}</h3>
          <p class="text-base leading-relaxed">
            {{ hoshimori.currentSite?.opening }}
          </p>
          <p
            v-if="
              hoshimori.progress.current === '1,1' &&
              hoshimori.vesperBriarHistory
            "
            class="rounded-xl border border-warning/30 bg-warning/10 p-3 text-base leading-relaxed"
            data-testid="memory-hoshimori-vesper-briar-history"
          >
            {{ hoshimori.vesperBriarHistory }}
          </p>
          <template v-if="selectedChoice">
            <p
              class="rounded-xl border border-success/30 bg-success/15 p-3 text-base leading-relaxed"
            >
              {{ selectedChoice.outcome }}
            </p>
          </template>
          <memory-dungeon-choice-hand
            v-else-if="hoshimori.currentSite"
            :choices="handOf(hoshimori.currentSite.choices)"
            :deal-key="hoshimori.currentSite.key"
            icon="🏮"
            palette="theme"
            testid-prefix="memory-hoshimori-choice"
            @play="(choice) => hoshimori.act({ type: 'choose', id: choice.id })"
          />

          <p
            v-if="
              hoshimori.progress.current === '8,6' && hoshimori.ridgeAccount
            "
            class="rounded-xl border border-success/30 bg-success/15 p-3 text-base leading-relaxed"
            data-testid="memory-hoshimori-ridge-account"
          >
            {{ hoshimori.ridgeAccount }}
          </p>
          <p
            v-if="
              hoshimori.progress.current === '4,6' && hoshimori.lowlandAccount
            "
            class="rounded-xl border border-success/30 bg-success/15 p-3 text-base leading-relaxed"
            data-testid="memory-hoshimori-lowland-account"
          >
            {{ hoshimori.lowlandAccount }}
          </p>
          <p
            v-if="
              hoshimori.progress.current === '8,2' && hoshimori.windwardAccount
            "
            class="rounded-xl border border-success/30 bg-success/15 p-3 text-base leading-relaxed"
            data-testid="memory-hoshimori-windward-account"
          >
            {{ hoshimori.windwardAccount }}
          </p>
          <p
            v-if="
              hoshimori.progress.current === '8,8' && hoshimori.southernAccount
            "
            class="rounded-xl border border-success/30 bg-success/15 p-3 text-base leading-relaxed"
            data-testid="memory-hoshimori-southern-account"
          >
            {{ hoshimori.southernAccount }}
          </p>
          <section
            v-if="
              hoshimori.progress.current === '8,8' && hoshimori.vesperReckoning
            "
            class="rounded-xl border border-warning/30 bg-warning/10 p-3"
            data-testid="memory-hoshimori-vesper-reckoning"
            aria-label="Vesper’s childhood reckoning"
          >
            <h4 class="mb-2 font-bold">The map Vesper will carry</h4>
            <p class="text-base leading-relaxed">
              {{ hoshimori.vesperReckoning }}
            </p>
          </section>
          <div
            v-if="hoshimori.clues.length"
            class="rounded-xl border border-warning/30 bg-warning/10 p-3"
          >
            <p class="font-bold">The lantern sequence</p>
            <p class="text-sm">
              Remember the symbols found along the paths, in their numbered
              order.
            </p>
            <p class="mt-1 text-sm font-bold">
              {{
                hoshimori.clues
                  .map((clue) => `${clue.position}. ${clue.symbol}`)
                  .join(' · ')
              }}
            </p>
            <div
              v-if="!hoshimori.progress.lanternLit"
              class="mt-2 flex flex-wrap items-center gap-2"
            >
              <select
                v-for="(_, index) in lanternSymbols"
                :key="index"
                v-model="lanternSymbols[index]"
                class="select select-bordered select-sm min-w-0 flex-1"
                :aria-label="`Lantern symbol ${index + 1}`"
              >
                <option v-for="symbol in symbols" :key="symbol" :value="symbol">
                  {{ symbol }}
                </option>
              </select>
              <button
                type="button"
                class="btn btn-sm btn-warning"
                :disabled="hoshimori.clues.length !== 3"
                @click="
                  hoshimori.act({ type: 'light', symbols: [...lanternSymbols] })
                "
              >
                Light lanterns
              </button>
            </div>
            <p v-else class="mt-2 text-sm font-bold text-success">
              The lantern route is open.
            </p>
          </div>
          <button
            v-if="hoshimori.canEnterOven"
            type="button"
            class="btn btn-warning min-h-12 text-base"
            @click="hoshimori.act({ type: 'enter' })"
          >
            Enter the Red Oven
          </button>
          <button
            v-if="hoshimori.canEnterOvenWing"
            type="button"
            class="btn btn-warning min-h-12 text-base"
            data-testid="memory-hoshimori-enter-ash-wing"
            @click="hoshimori.act({ type: 'enter-wing' })"
          >
            Return to the Red Oven · Ash Wing
          </button>
          <button
            v-if="hoshimori.canEnterOvenEmberWing"
            type="button"
            class="btn btn-warning min-h-12 text-base"
            data-testid="memory-hoshimori-enter-ember-wing"
            @click="hoshimori.act({ type: 'enter-ember-wing' })"
          >
            Return to the Red Oven · Ember Wing
          </button>
          <button
            v-if="hoshimori.canEnterOvenCinderWing"
            type="button"
            class="btn btn-warning min-h-12 text-base"
            data-testid="memory-hoshimori-enter-cinder-wing"
            @click="hoshimori.act({ type: 'enter-cinder-wing' })"
          >
            Return to the Red Oven · Cinder Wing
          </button>
          <button
            v-if="hoshimori.canEnterOvenSaffronWing"
            type="button"
            class="btn btn-warning min-h-12 text-base"
            data-testid="memory-hoshimori-enter-saffron-wing"
            @click="hoshimori.act({ type: 'enter-saffron-wing' })"
          >
            Return to the Red Oven · Saffron Wing
          </button>
          <button
            v-if="hoshimori.canEnterOvenGlassWing"
            type="button"
            class="btn btn-warning min-h-12 text-base"
            data-testid="memory-hoshimori-enter-glass-wing"
            @click="hoshimori.act({ type: 'enter-glass-wing' })"
          >
            Return to the Red Oven · Glass Wing
          </button>
          <button
            v-if="hoshimori.canEnterOvenLastBell"
            type="button"
            class="btn btn-warning min-h-12 text-base"
            data-testid="memory-hoshimori-enter-last-bell"
            @click="hoshimori.act({ type: 'enter-last-bell' })"
          >
            Enter the Red Oven · Seventh Bell
          </button>
          <p
            v-if="hoshimori.resolution"
            class="rounded-xl border border-success/30 bg-success/15 p-3 text-base leading-relaxed"
          >
            {{ hoshimori.resolution }}
          </p>
          <p
            v-if="hoshimori.secondAccount"
            class="rounded-xl border border-warning/40 bg-warning/10 p-3 text-base leading-relaxed"
            data-testid="memory-hoshimori-ash-wing-account"
          >
            {{ hoshimori.secondAccount }}
          </p>
          <p
            v-if="hoshimori.guardianResolution"
            class="rounded-xl border border-success/40 bg-success/10 p-3 text-base leading-relaxed"
            data-testid="memory-hoshimori-guardian-resolution"
          >
            {{ hoshimori.guardianResolution }}
          </p>
          <p
            v-if="hoshimori.thirdAccount"
            class="rounded-xl border border-warning/40 bg-warning/10 p-3 text-base leading-relaxed"
            data-testid="memory-hoshimori-ember-wing-account"
          >
            {{ hoshimori.thirdAccount }}
          </p>
          <p
            v-if="hoshimori.fourthAccount"
            class="rounded-xl border border-warning/40 bg-warning/10 p-3 text-base leading-relaxed"
            data-testid="memory-hoshimori-cinder-wing-account"
          >
            {{ hoshimori.fourthAccount }}
          </p>
          <p
            v-if="hoshimori.fifthAccount"
            class="rounded-xl border border-warning/40 bg-warning/10 p-3 text-base leading-relaxed"
            data-testid="memory-hoshimori-saffron-wing-account"
          >
            {{ hoshimori.fifthAccount }}
          </p>
          <p
            v-if="hoshimori.sixthAccount"
            class="rounded-xl border border-warning/40 bg-warning/10 p-3 text-base leading-relaxed"
            data-testid="memory-hoshimori-glass-wing-account"
          >
            {{ hoshimori.sixthAccount }}
          </p>
          <p
            v-if="hoshimori.seventhAccount"
            class="rounded-xl border border-warning/40 bg-warning/10 p-3 text-base leading-relaxed"
            data-testid="memory-hoshimori-seventh-bell-account"
          >
            {{ hoshimori.seventhAccount }}
          </p>
          <p
            v-if="hoshimori.finalGuardianResolution"
            class="rounded-xl border border-success/40 bg-success/10 p-3 text-base leading-relaxed"
            data-testid="memory-hoshimori-final-guardian"
          >
            {{ hoshimori.finalGuardianResolution }}
          </p>
        </template>
      </div>
    </div>
    <memory-dungeon-earth-chronicle
      v-if="chronicleOpen"
      @close="chronicleOpen = false"
    />
  </section>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { HOSHIMORI_WARM_SITES } from '~/utils/memoryDungeon/hoshimoriWarm'
import { useMemoryHoshimoriStore } from '~/stores/memoryHoshimoriStore'
import type { MemoryHandChoice } from '~/components/memory-dungeon/memory-dungeon-choice-hand.vue'

const emit = defineEmits<{ leave: [] }>()
const hoshimori = useMemoryHoshimoriStore()
const failedArt = reactive(new Set<string>())
const chronicleOpen = ref(false)
const symbols = ['bell', 'leaf', 'flame'] as const
const lanternSymbols = ref<string[]>(['bell', 'leaf', 'flame'])
const tiles = Array.from(
  { length: 64 },
  (_, index) => `${(index % 8) + 1},${Math.floor(index / 8) + 1}`,
)
const sites = new Map(HOSHIMORI_WARM_SITES.map((site) => [site.key, site]))
const siteFor = (key: string) => sites.get(key)
const selectedChoice = computed(() =>
  hoshimori.currentSite?.choices.find(
    (choice) =>
      choice.id === hoshimori.progress.choices[hoshimori.progress.current],
  ),
)

function handOf(
  choices: readonly { id: string; label: string; rations?: number }[],
): MemoryHandChoice[] {
  return choices.map((choice) => {
    const rations = choice.rations ?? 0
    return {
      id: choice.id,
      label: choice.label,
      chip: rations < 0 ? `Costs ${-rations} food` : undefined,
      disabled: hoshimori.progress.rations + rations < 0,
      image: hoshimori.choiceArt(choice.id),
    }
  })
}

onMounted(() => hoshimori.hydrate())
</script>
