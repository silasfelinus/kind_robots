<template>
  <section
    class="kr-surface flex h-full min-h-0 flex-col overflow-hidden rounded-2xl bg-[#111b28] text-[#f3eadb]"
    data-layout="console-fixed"
    data-testid="memory-earth-act"
  >
    <header-page-bar console-theme="memory-dungeon">
      <div class="md-bar" data-testid="memory-earth-header">
        <h2 class="md-bar-title" title="The Reimaginer · The Borrowed Earth">
          {{
            earth.active === 'e03'
              ? 'Morrow, Out of His Element'
              : 'The City Beneath the Tide'
          }}
        </h2>
        <div class="md-bar-actions">
          <button
            v-if="earth.e04Unlocked && earth.active === 'e04'"
            type="button"
            class="btn btn-sm btn-ghost"
            @click="earth.select('e03')"
          >
            Earlier city
          </button>
          <button
            v-if="earth.e04Unlocked && earth.active === 'e03'"
            type="button"
            class="btn btn-sm btn-ghost"
            @click="earth.select('e04')"
          >
            Changed city
          </button>
          <button
            v-if="
              earth.active === 'e04' &&
              earth.position === '6,2' &&
              earth.e04Choices['6,2']
            "
            type="button"
            class="btn btn-sm btn-soft btn-accent"
            data-testid="memory-enter-drowned"
            @click="emit('drowned')"
          >
            Enter the Drowned Archive
          </button>
          <button
            v-if="
              earth.active === 'e03' &&
              earth.position === '6,2' &&
              earth.e03Choices['6,2']
            "
            type="button"
            class="btn btn-sm btn-soft btn-accent"
            data-testid="memory-enter-sublevel"
            @click="emit('sublevel')"
          >
            Enter Sublevel B
          </button>
          <button
            v-if="earth.active === 'e04' && earth.completed"
            type="button"
            class="btn btn-sm btn-soft btn-secondary"
            data-testid="memory-enter-scylla"
            @click="emit('sea')"
          >
            Scylla’s second chance
          </button>
        </div>
        <div class="md-bar-end">
          <memory-dungeon-stage-settings />
          <memory-dungeon-chronicle-trigger />
          <button
            class="btn btn-sm btn-outline"
            type="button"
            @click="emit('leave')"
          >
            Briar camp
          </button>
        </div>
      </div>
    </header-page-bar>
    <div
      v-if="!earth.unlocked"
      class="flex min-h-0 flex-1 flex-col items-center justify-center gap-3 p-4 text-center"
      data-testid="memory-earth-locked"
    >
      <h3 class="text-xl font-black">
        The forest has not released its witnesses.
      </h3>
      <p class="max-w-lg text-sm leading-relaxed text-[#d6c5a9]">
        Complete the Other Marches before Morrow's ordinary Earth becomes a
        place you can visit.
      </p>
      <button type="button" class="btn btn-warning" @click="emit('leave')">
        Return to the Marches
      </button>
    </div>
    <div
      v-else
      class="grid min-h-0 flex-1 grid-cols-1 grid-rows-[minmax(0,0.88fr)_minmax(0,1.12fr)] gap-2 p-2 md:grid-cols-[minmax(0,0.95fr)_minmax(0,1.25fr)] md:grid-rows-1"
    >
      <section
        class="flex min-h-0 flex-col overflow-hidden rounded-xl border border-[#9f8867]/40 bg-[#1f303d]"
        aria-label="Morrow's eight by eight city map"
      >
        <div
          class="flex shrink-0 flex-wrap items-center justify-between gap-2 p-2 text-xs"
        >
          <span class="font-bold text-[#f3cc93]">
            {{
              earth.active === 'e03'
                ? 'The ordinary city'
                : 'The enchanted city'
            }}
          </span>
          <span class="tabular-nums text-[#d3bf9c]">
            {{ earth.progress.revealed.length }}/64 found ·
            {{ Object.keys(earth.progress.choices).length }} resolved
          </span>
        </div>
        <div
          class="grid min-h-0 flex-1 grid-cols-8 grid-rows-8 gap-1 p-2"
          :class="earth.active === 'e03' ? 'md-city-day' : 'md-city-tide'"
          role="group"
          aria-label="Explore the city one neighboring square at a time"
        >
          <button
            v-for="tile in earth.tiles"
            :key="tile.key"
            type="button"
            class="relative min-h-0 min-w-0 rounded-md border text-center transition focus-visible:z-10 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-amber-200"
            :class="tileClass(tile)"
            :disabled="!tile.reachable"
            :aria-current="tile.current ? 'location' : undefined"
            :aria-label="
              tile.revealed
                ? tile.title +
                  (tile.resolved ? ', decided' : ', needs a decision')
                : tile.reachable
                  ? 'Enter ' + tile.key
                  : 'Undiscovered ' + tile.key
            "
            @click="earth.travel(tile.key)"
          >
            <span class="block text-xs font-black sm:text-base">
              {{
                tile.current
                  ? '◆'
                  : tile.resolved
                    ? '✓'
                    : tile.revealed
                      ? symbolFor(tile.kind)
                      : tile.reachable
                        ? '◇'
                        : '·'
              }}
            </span>
          </button>
        </div>
        <div
          v-if="
            earth.inventory &&
            (earth.inventory.targets.length || earth.inventory.used)
          "
          class="flex shrink-0 flex-wrap items-center gap-1 border-t border-[#a68a6b]/30 px-2 py-1 text-xs"
          data-testid="memory-earth-inventory"
        >
          <strong>Honest Inventory</strong>
          <span v-if="earth.inventory.used" role="status">
            {{ earth.inventory.used.key }}: {{ earth.inventory.used.category }}
            · consultation spent
          </span>
          <button
            v-for="key in earth.inventory.targets"
            :key="key"
            type="button"
            class="btn btn-xs btn-outline"
            :aria-label="
              'Spend your only inventory consultation to preview the category at ' +
              key
            "
            :data-testid="'memory-earth-inventory-' + key"
            @click="earth.consultInventory(key)"
          >
            Preview {{ key }}
          </button>
        </div>
        <div
          class="flex shrink-0 justify-between gap-3 border-t border-[#a68a6b]/30 p-2 text-xs text-[#e4ceb0]"
        >
          <span>Photos {{ earth.photographs }}/2</span>
          <span>Trust {{ earth.progress.trust }}</span>
          <span>Evidence {{ earth.progress.evidence }}</span>
          <span>Danger {{ earth.progress.danger }}</span>
        </div>
      </section>

      <section
        class="flex min-h-0 flex-col overflow-hidden rounded-xl border border-[#9f8867]/40 bg-[#202b36]"
        aria-label="Encounter stage and choices"
      >
        <template v-if="earth.current">
          <button
            v-if="earth.packetAvailable"
            type="button"
            class="btn btn-sm btn-outline relative z-20 m-2 shrink-0 bg-[#202b36]"
            data-testid="memory-earth-packet-toggle"
            :aria-pressed="packetOpen"
            @click="packetOpen = !packetOpen"
          >
            {{
              packetOpen ? 'Return to the main encounter' : earth.packet?.title
            }}
          </button>
          <div
            class="relative flex min-h-[6rem] flex-[1_1_42%] flex-col justify-end overflow-hidden border-b border-[#a68a6b]/40 p-3"
            :class="earth.active === 'e04' ? 'md-stage-night' : 'md-stage-day'"
          >
            <img
              v-if="stageArt && !failedArt.has(stageArt)"
              :src="stageArt"
              :alt="
                packetOpen && earth.packet
                  ? earth.packet.title
                  : earth.current.title
              "
              class="absolute inset-0 h-full w-full object-cover"
              @error="failedArt.add(stageArt)"
            />
            <div
              class="relative max-w-[42rem] rounded-lg bg-[#111a26]/85 p-3 backdrop-blur-sm"
            >
              <p
                class="mb-1 text-[10px] font-black uppercase tracking-[.17em] text-[#eac08c]"
              >
                {{ earth.current.place ?? earth.current.kind }} ·
                {{ earth.current.speaker }} · {{ earth.position }}
              </p>
              <h3 class="text-lg font-black leading-snug sm:text-2xl">
                {{
                  packetOpen && earth.packet
                    ? earth.packet.title
                    : earth.current.title
                }}
              </h3>
              <p
                class="mt-2 max-h-28 overflow-auto text-xs leading-relaxed sm:text-sm"
              >
                {{ packetOpen ? earth.packetOpening : earth.opening }}
              </p>
            </div>
            <span
              v-if="failedArt.has(stageArt)"
              class="absolute right-2 top-2 rounded bg-[#151d29]/90 px-2 py-1 text-[10px] text-[#e6cba6]"
            >
              Illustration pending
            </span>
          </div>
          <div
            class="kr-scroll min-h-0 flex-[0_1_auto] overflow-y-auto p-2 empty:hidden sm:p-3"
          >
            <template v-if="packetOpen && earth.packet">
              <p v-if="earth.packetChoice" role="status" class="text-sm">
                {{ earth.packetChoice.outcome }}
              </p>
              <p v-if="earth.trainRewards.trainToken" class="text-xs">
                Brass transit token earned
              </p>
              <p v-if="earth.trainRewards.trainRouteSlip" class="text-xs">
                Annotated route slip earned
              </p>
              <div
                v-if="
                  earth.active === 'e04' &&
                  earth.position === '2,1' &&
                  earth.secondPlatform
                "
                class="mt-2 rounded-lg border border-[#a68a6b]/40 p-2 text-xs"
                data-testid="memory-earth-second-platform"
              >
                <strong>Second Platform</strong>
                <p class="my-1">
                  The red-handled door and a door with a brass latch stand
                  beside the trackless platform.
                </p>
                <button
                  v-if="earth.secondPlatform.available"
                  type="button"
                  class="btn btn-xs btn-outline"
                  data-testid="memory-earth-platform-consult"
                  @click="earth.consultSecondPlatform()"
                >
                  Spend your route consultation
                </button>
                <template v-if="earth.secondPlatform.used">
                  <p role="status">
                    The brass latch leads back to the known concourse (1,1). The
                    red handle leads onward. Consultation spent.
                  </p>
                  <button
                    type="button"
                    class="btn btn-xs btn-outline mt-1"
                    data-testid="memory-earth-platform-return"
                    @click="earth.travel('1,1')"
                  >
                    Return through the brass-latch door
                  </button>
                </template>
              </div>
              <p v-if="earth.trainRewards.trainEchoFragment" class="text-xs">
                Train echo fragment earned
              </p>
            </template>
            <template v-else>
              <details
                v-if="earth.canConfigureUnlocks && earth.earnedUnlocks.length"
                class="mb-2 rounded-lg border border-[#a78c6f]/50 p-2 text-xs"
                data-testid="memory-earth-unlock-setup"
              >
                <summary class="cursor-pointer font-bold">
                  Chronicle unlocks for this expedition
                </summary>
                <p class="mt-1">
                  Disable optional choices before your first step. Discoveries
                  stay in your Chronicle.
                </p>
                <label
                  v-for="unlock in earth.earnedUnlocks"
                  :key="unlock.id"
                  class="mt-1 flex items-center gap-2"
                >
                  <input
                    type="checkbox"
                    class="checkbox checkbox-sm"
                    :checked="unlock.enabled"
                    @change="
                      earth.setUnlockEnabled(
                        unlock.id,
                        ($event.target as HTMLInputElement).checked,
                      )
                    "
                  />
                  {{ unlock.name }}
                </label>
              </details>
              <p
                v-if="earth.notice"
                class="mb-2 rounded-lg bg-[#33443d] p-2 text-xs"
                role="status"
              >
                {{ earth.notice }}
              </p>
              <div
                v-if="earth.chosen"
                class="rounded-xl border border-[#8ab49e] bg-[#2b443f] p-3"
                data-testid="memory-earth-consequence"
              >
                <p
                  class="text-[10px] font-black uppercase tracking-wider text-[#bce9c8]"
                >
                  Remembered consequence
                </p>
                <p class="mt-1 text-sm leading-relaxed">
                  {{ earth.chosen.outcome }}
                </p>
              </div>
              <div
                v-if="
                  earth.active === 'e03' &&
                  earth.position === '5,6' &&
                  earth.lightSource &&
                  (earth.lightSource.available || earth.lightSource.used)
                "
                class="mt-2 rounded-xl border border-[#eac68a]/60 bg-[#504033] p-2 text-xs"
              >
                <p v-if="earth.lightSource.used" role="status">
                  Last Light: you left a working lantern for the next traveler.
                </p>
                <button
                  v-else
                  type="button"
                  class="btn btn-sm w-full"
                  data-testid="memory-earth-leave-light"
                  @click="earth.leaveLight()"
                >
                  Leave Mrs Okoro’s emergency lantern on the landing
                </button>
              </div>
              <p
                v-if="
                  earth.active === 'e04' &&
                  earth.position === '6,1' &&
                  earth.borrowedName?.attempted &&
                  !earth.borrowedName.used
                "
                class="mt-2 text-xs"
                role="status"
              >
                Gloria could not verify your account. The ordinary choices
                remain open.
              </p>
              <div
                v-if="earth.readyToLeave"
                class="mt-2 rounded-xl border border-[#eac68a]/60 bg-[#504033] p-2"
              >
                <p class="mb-2 text-xs text-[#ffe9bf]">
                  You have witnessed the city, both photographs and the
                  crossing. The rest of the map remains explorable.
                </p>
                <button
                  type="button"
                  class="btn btn-sm w-full border-[#ffdc99] bg-[#d4a963] font-black text-[#1f252b]"
                  data-testid="memory-earth-finish"
                  @click="earth.conclude()"
                >
                  {{
                    earth.completed
                      ? earth.active === 'e03'
                        ? 'Return to the changed city'
                        : 'The crossing is remembered'
                      : earth.active === 'e03'
                        ? 'Follow the impossible tide'
                        : 'Commit the crossing to memory'
                  }}
                </button>
              </div>
            </template>
          </div>
          <memory-dungeon-choice-hand
            v-if="packetOpen && earth.packet && !earth.packetChoice"
            class="shrink-0"
            :choices="earth.packet.choices"
            :deal-key="earth.packet.scene"
            testid-prefix="memory-earth-packet-choice"
            @play="(choice) => earth.choosePacket(choice.id)"
          />
          <memory-dungeon-duel-gate
            v-if="!packetOpen && !earth.chosen"
            :request="siteDuel(earth.active, earth.current.key)"
          >
            <memory-dungeon-choice-hand
              class="shrink-0"
              :choices="earth.encounterChoices"
              :deal-key="earth.current.id"
              :icon="symbolFor(earth.current.kind)"
              testid-prefix="memory-earth-choice"
              @play="(choice) => earth.choose(choice.id)"
            />
          </memory-dungeon-duel-gate>
        </template>
      </section>
    </div>
    <footer
      v-if="earth.unlocked"
      class="flex shrink-0 items-center justify-between gap-2 border-t border-[#a78c6f]/30 px-3 py-1 text-[10px] text-[#d4c2a7]"
    >
      <span>
        Neighboring squares only ·
        {{
          earth.progress.choices['8,8']
            ? 'Gate witnessed'
            : 'Find the far-side crossing'
        }}
      </span>
      <span>
        {{
          earth.readyToLeave
            ? 'The next memory is ready'
            : 'Resolve twelve scenes, two photographs and the far-side crossing'
        }}
      </span>
    </footer>
  </section>
</template>

<script setup lang="ts">
import MemoryDungeonChronicleTrigger from '~/components/memory-dungeon/chronicle-trigger.vue'
import { computed, onMounted, reactive, ref, watch } from 'vue'
import MemoryDungeonDuelGate from '~/components/memory-dungeon/duel-gate.vue'
import { siteDuel } from '~/utils/memoryDungeon/duelSites'
import { earthPacketArtPath } from '~/utils/memoryDungeon/earthPackets'
import { useMemoryEarthStore } from '~/stores/memoryEarthStore'
import { useMemorySublevelStore } from '~/stores/memorySublevelStore'
import type { OverworldKind } from '~/utils/memoryDungeon/overworldEventCatalog'

const emit = defineEmits<{
  leave: []
  sea: []
  sublevel: []
  drowned: []
}>()
const failedArt = reactive(new Set<string>())
const earth = useMemoryEarthStore()
const packetOpen = ref(false)
const stageArt = computed(() => {
  if (packetOpen.value && earth.packet) {
    const path = earthPacketArtPath(earth.packet.scene)
    if (!failedArt.has(path)) return path
  }
  return earth.current?.sceneArt.path ?? ''
})
watch(
  () => [earth.active, earth.position],
  () => {
    packetOpen.value = false
  },
)
const sublevel = useMemorySublevelStore()

function symbolFor(kind: OverworldKind): string {
  return {
    memory: '◈',
    challenge: '◇',
    treasure: '✧',
    monster: '✕',
    dungeon: '▣',
    merchant: '¤',
    puzzle: '◎',
    companion: '✦',
  }[kind]
}
function tileClass(tile: {
  current: boolean
  resolved: boolean
  revealed: boolean
  reachable: boolean
}): string {
  if (tile.current) return 'border-[#ffe1a6] bg-[#a78354] text-white shadow-lg'
  if (tile.resolved) return 'border-[#88b7a5] bg-[#41655b] text-white'
  if (tile.revealed) return 'border-[#a6a092] bg-[#4b5961] text-white'
  if (tile.reachable)
    return 'border-[#f3ca82] bg-[#856048] text-[#fff1d9] hover:bg-[#a47d5b]'
  return 'border-[#3c5361] bg-[#1b2b36] text-[#516575]'
}

onMounted(() => {
  earth.hydrate()
  sublevel.hydrate()
})
</script>

<style scoped>
.md-city-day {
  background:
    repeating-linear-gradient(0deg, #a1865a44 0 2px, transparent 2px 12.5%),
    repeating-linear-gradient(90deg, #90b0c344 0 2px, #253743 2px 12.5%);
}
.md-city-tide {
  background:
    radial-gradient(ellipse at 40% 70%, #1e9ba244, transparent 60%),
    repeating-linear-gradient(90deg, #6683a433 0 5px, #1b293d 5px 14px);
}
.md-stage-day {
  background:
    radial-gradient(ellipse at 68% 20%, #dbaf8166, transparent 45%),
    linear-gradient(130deg, #253b4b, #6b5b55, #43485b);
}
.md-stage-night {
  background:
    radial-gradient(ellipse at 70% 10%, #7bd5d866, transparent 43%),
    linear-gradient(120deg, #25364f, #4a3761, #173f4b);
}
</style>
