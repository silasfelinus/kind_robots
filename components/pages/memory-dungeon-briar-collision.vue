<template>
  <section
    class="kr-surface flex h-full min-h-0 w-full flex-col overflow-hidden rounded-2xl bg-[#141d24] text-[#f4ead7]"
    data-layout="console-fixed"
    data-testid="memory-briar-collision-console"
  >
    <header-page-bar console-theme="memory-dungeon">
      <div class="md-bar" data-testid="memory-briar-collision-header">
        <h2 class="md-bar-title" title="Rowan · The Forest Between Floors">
          The Briar Collision
        </h2>
        <span class="md-bar-chip">{{ collision.fragments }}/2 fragments</span>
        <div class="md-bar-end">
          <memory-dungeon-stage-settings />
          <memory-dungeon-chronicle-trigger />
          <button
            v-if="
              collision.position === '3,6' && collision.progress.choices['3,6']
            "
            type="button"
            class="btn btn-sm btn-soft btn-accent"
            data-testid="memory-enter-briar-vault"
            @click="emit('dungeon')"
          >
            Enter the memory vault
          </button>
          <button
            type="button"
            class="btn btn-sm btn-outline"
            @click="emit('leave')"
          >
            Briar camp
          </button>
        </div>
      </div>
    </header-page-bar>

    <div
      v-if="!collision.unlocked"
      class="flex min-h-0 flex-1 flex-col items-center justify-center gap-3 p-5 text-center"
      data-testid="memory-briar-collision-locked"
    >
      <h3 class="text-2xl font-black">The crossings have not been earned.</h3>
      <p class="max-w-lg text-sm leading-relaxed">
        Complete both Hoshimori journeys and preserve the earlier witnesses.
        Rowan cannot lead the crossing until those memories exist.
      </p>
      <button type="button" class="btn btn-warning" @click="emit('leave')">
        Return to the journey
      </button>
    </div>

    <div
      v-else-if="!collision.committed"
      class="kr-panes grid min-h-0 flex-1 gap-3 p-3 md:grid-cols-2"
      data-testid="memory-briar-collision-commit"
    >
      <div
        class="relative min-h-48 overflow-hidden rounded-xl border border-[#c49c71]/60 bg-[radial-gradient(circle_at_25%_35%,#677c74,#343b43_55%,#1a2430)]"
        role="img"
        aria-label="An imagined office corridor intersects the old Briar forest and a flooded stairwell; illustration pending"
      >
        <div class="absolute inset-x-4 bottom-4 rounded-lg bg-[#111a22]/85 p-3">
          <p class="text-sm font-black">One forest. Three incompatible maps.</p>
          <p class="mt-1 text-xs">Illustrated establishing scene pending.</p>
        </div>
      </div>
      <div
        class="kr-pane-scroll flex min-h-0 flex-col justify-center rounded-xl border border-[#c49c71]/40 bg-[#26343a] p-4"
      >
        <h3 class="text-xl font-black">
          Rowan notices the staircase is lying.
        </h3>
        <p class="mt-3 text-sm leading-relaxed">
          A research office has grown through the House That Remembers. Salt
          water fills the wolf road, and the people inside are being asked to
          surrender their names for a safe exit. Rowan recognizes three
          conflicting maps of the same building. Pip knows the old courier
          oaths, but Rowan must decide whose testimony to trust and how to bring
          the people inside home.
        </p>
        <p class="mt-3 text-sm leading-relaxed">
          Commit to this crossing to begin the next journey. The two displaced
          memories must be earned through decisions, not merely visited.
        </p>
        <button
          type="button"
          class="btn btn-warning mt-4 w-full"
          data-testid="memory-briar-collision-begin"
          @click="collision.commit()"
        >
          Rowan leads the crossing
        </button>
      </div>
    </div>

    <div
      v-else
      class="kr-panes grid min-h-0 flex-1 grid-rows-[minmax(0,0.85fr)_minmax(0,1.15fr)] gap-2 p-2 md:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)] md:grid-rows-1"
    >
      <section
        class="flex min-h-0 flex-col overflow-hidden rounded-xl border border-[#b19b7c]/40 bg-[#233b3b]"
        aria-label="Rowan's eight by eight Briar collision map"
      >
        <div class="flex shrink-0 justify-between gap-2 px-3 py-2 text-xs">
          <strong>Forest / Office / Tide</strong>
          <span>
            {{ collision.progress.revealed.length }}/64 explored ·
            {{ Object.keys(collision.progress.choices).length }} decisions
          </span>
        </div>
        <div
          class="md-square-map-viewport kr-pane-scroll p-2"
          data-testid="memory-briar-collision-map-viewport"
        >
          <div
            class="md-square-map grid grid-cols-8 grid-rows-8 gap-1"
            role="group"
            aria-label="Move one adjacent square to explore the collision"
          >
            <button
              v-for="tile in collision.tiles"
              :key="tile.key"
              :data-testid="'memory-briar-collision-tile-' + tile.key"
              type="button"
              class="relative min-h-0 min-w-0 rounded-md border text-xs font-black transition focus-visible:z-10 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#ffe3a7] sm:text-base"
              :class="
                tile.current
                  ? 'border-[#ffe3a7] bg-[#b48b57] text-[#142328]'
                  : tile.resolved
                    ? 'border-[#8dc6ae] bg-[#3d695c]'
                    : tile.revealed
                      ? 'border-[#b19b7c] bg-[#4c5e61]'
                      : tile.reachable
                        ? 'border-[#edc18c] bg-[#755942] hover:bg-[#936d4c]'
                        : 'border-[#34494b] bg-[#1b3034] text-[#78908d]'
              "
              :disabled="!tile.reachable || collision.completed"
              :aria-current="tile.current ? 'location' : undefined"
              :aria-label="
                tile.revealed
                  ? tile.title + (tile.resolved ? ', resolved' : ', unresolved')
                  : tile.reachable
                    ? 'Explore ' + tile.key
                    : 'Undiscovered ' + tile.key
              "
              @click="collision.travel(tile.key)"
            >
              {{
                tile.current
                  ? '◆'
                  : tile.resolved
                    ? '✓'
                    : tile.revealed
                      ? '◇'
                      : tile.reachable
                        ? '◈'
                        : '·'
              }}
            </button>
          </div>
        </div>
        <div
          class="flex shrink-0 flex-wrap justify-between gap-2 border-t border-[#b19b7c]/30 px-3 py-2 text-xs"
        >
          <span>Supplies {{ collision.progress.supplies }}</span>
          <span>Trust {{ collision.progress.trust }}</span>
          <span>Evidence {{ collision.progress.evidence }}</span>
          <span>Danger {{ collision.progress.danger }}</span>
        </div>
      </section>

      <section
        class="flex min-h-0 flex-col overflow-hidden rounded-xl border border-[#b19b7c]/40 bg-[#28323a]"
        aria-label="Current encounter and consequences"
      >
        <div
          v-if="collision.current"
          class="relative flex min-h-[6rem] flex-[1_1_42%] flex-col justify-end overflow-hidden border-b border-[#b19b7c]/30 bg-[linear-gradient(130deg,#394f55,#5b4e47,#263a42)] p-3"
        >
          <img
            v-if="!failedArt.has(collision.current.sceneArt.path)"
            :src="collision.current.sceneArt.path"
            :alt="collision.current.title"
            class="absolute inset-0 h-full w-full object-cover"
            @error="failedArt.add(collision.current.sceneArt.path)"
          />
          <div class="relative max-w-2xl rounded-lg bg-[#121e26]/85 p-3">
            <p
              class="text-[10px] font-black uppercase tracking-widest text-[#e9c48c]"
            >
              {{ collision.current.speaker }} · {{ collision.position }}
            </p>
            <h3 class="mt-1 text-lg font-black sm:text-2xl">
              {{ collision.current.title }}
            </h3>
            <div
              class="mt-2 max-h-28 overflow-y-auto text-xs leading-relaxed sm:text-sm"
            >
              <p>{{ collision.current.opening }}</p>
              <p
                v-if="collision.witnessCallback.opening"
                class="mt-2 text-[#f2d4a5]"
                data-testid="memory-briar-collision-witness-opening"
              >
                {{ collision.witnessCallback.opening }}
              </p>
            </div>
          </div>
          <span
            v-if="failedArt.has(collision.current.sceneArt.path)"
            class="absolute right-2 top-2 rounded bg-[#141d25]/85 px-2 py-1 text-[10px]"
          >
            Scene illustration pending
          </span>
        </div>
        <div class="kr-pane-scroll min-h-0 flex-[0_1_auto] p-3 empty:hidden">
          <p
            v-if="collision.notice"
            class="mb-2 text-xs text-[#f6d49a]"
            role="status"
          >
            {{ collision.notice }}
          </p>
          <div
            v-if="collision.chosen"
            class="rounded-xl border border-[#87c6ae]/60 bg-[#34524c] p-3"
            data-testid="memory-briar-collision-outcome"
          >
            <p class="text-xs font-black uppercase tracking-wider">
              Rowan's recorded decision
            </p>
            <p class="mt-2 text-sm leading-relaxed">
              {{ collision.chosen.outcome }}
            </p>
            <p
              v-if="collision.witnessCallback.outcome"
              class="mt-2 border-t border-[#87c6ae]/40 pt-2 text-sm leading-relaxed"
              data-testid="memory-briar-collision-witness-outcome"
            >
              {{ collision.witnessCallback.outcome }}
            </p>
          </div>
          <div
            v-if="collision.readyToLeave && !collision.completed"
            class="mt-3 rounded-xl border border-[#e9c48c]/60 bg-[#514336] p-3"
          >
            <p class="mb-2 text-sm">
              Both displaced memories are recovered. Rowan can keep
              investigating with Pip or carry their choices into Morrow's city.
            </p>
            <button
              type="button"
              class="btn btn-warning w-full"
              data-testid="memory-briar-collision-finish"
              @click="collision.conclude()"
            >
              Preserve the crossing
            </button>
          </div>
          <p v-if="collision.completed" class="mt-2 text-sm text-[#bde3cb]">
            Rowan's crossing, with Pip's testimony, is preserved in the campaign
            Chronicle.
          </p>
        </div>
        <memory-dungeon-duel-gate
          v-if="collision.current && !collision.chosen && !collision.completed"
          :request="siteDuel('e09', collision.current.key)"
        >
          <memory-dungeon-choice-hand
            class="shrink-0"
            :choices="collision.current.choices"
            :deal-key="collision.current.id"
            icon="◈"
            testid-prefix="memory-briar-collision-choice"
            @play="(choice) => collision.choose(choice.id)"
          />
        </memory-dungeon-duel-gate>
      </section>
    </div>
  </section>
</template>

<script setup lang="ts">
import MemoryDungeonChronicleTrigger from '~/components/memory-dungeon/chronicle-trigger.vue'
import { onMounted, reactive } from 'vue'
import MemoryDungeonDuelGate from '~/components/memory-dungeon/duel-gate.vue'
import { siteDuel } from '~/utils/memoryDungeon/duelSites'
import { useMemoryBriarCollisionStore } from '~/stores/memoryBriarCollisionStore'

const emit = defineEmits<{ leave: []; dungeon: [] }>()
const failedArt = reactive(new Set<string>())
const collision = useMemoryBriarCollisionStore()

onMounted(() => collision.hydrate())
</script>
