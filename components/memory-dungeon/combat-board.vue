<template>
  <div class="md-combat flex min-h-0 flex-1 flex-col" @keydown="onKey">
    <div class="md-combat-layout">
      <div class="md-combat-side">
        <div class="md-foe-row flex shrink-0 items-stretch gap-2">
          <div
            class="md-foe relative isolate min-w-0 flex-1 overflow-hidden rounded-xl"
            data-testid="memory-combat-enemy-plate"
          >
            <img
              v-if="enemyArtPath"
              :key="enemyArtPath"
              :src="enemyArtPath"
              :alt="'Illustration of ' + fight.enemy.name"
              class="absolute inset-0 -z-20 h-full w-full object-cover"
              draggable="false"
              @error="advanceEnemyArt($event)"
            />
            <span
              v-else
              class="md-foe-fallback absolute inset-0 -z-20 flex items-center justify-center"
              aria-hidden="true"
              data-testid="memory-combat-enemy-art-fallback"
              ><memory-dungeon-hud-icon name="enemy"
            /></span>
            <div
              class="md-foe-strike absolute right-2 top-2 flex flex-col items-center justify-center"
              :aria-label="`${fight.enemy.name} strikes for ${fight.enemy.attack} in ${fight.enemy.beatsLeft} ${fight.enemy.beatsLeft === 1 ? 'action' : 'actions'}`"
              role="img"
            >
              <span class="md-foe-beats">{{ fight.enemy.beatsLeft }}</span>
              <span class="md-foe-attack"
                ><memory-dungeon-hud-icon name="strike" />{{
                  fight.enemy.attack
                }}</span
              >
            </div>
            <div class="absolute inset-x-0 bottom-0 px-3 pb-2 pt-6">
              <div class="flex items-end justify-between gap-2">
                <span class="md-foe-name">{{ fight.enemy.name }}</span>
                <span v-if="fight.variant === 'rescue'" class="md-foe-hp"
                  >{{ (fight.enemy.maxHp - fight.enemy.hp) / 2 }}/{{
                    fight.enemy.maxHp / 2
                  }}
                  rescued</span
                >
                <span v-else class="md-foe-hp"
                  >{{ fight.enemy.hp }}/{{ fight.enemy.maxHp }}</span
                >
              </div>
              <div
                class="md-foe-bar mt-1"
                role="meter"
                :aria-valuenow="fight.enemy.hp"
                :aria-valuemax="fight.enemy.maxHp"
                aria-valuemin="0"
                :aria-label="
                  fight.variant === 'rescue'
                    ? 'Bindings remaining'
                    : `${fight.enemy.name} health`
                "
              >
                <div
                  class="h-full motion-safe:transition-all"
                  :style="{
                    width: `${(100 * fight.enemy.hp) / fight.enemy.maxHp}%`,
                  }"
                />
              </div>
              <p
                v-if="fight.variant === 'rescue'"
                class="md-foe-rule"
                data-testid="memory-rescue-objective"
              >
                Match pairs to free witnesses. Bullseyes do not free extra
                witnesses.
              </p>
              <p
                v-if="fight.variant === 'seal'"
                class="md-foe-rule"
                aria-live="polite"
                data-testid="memory-seal-telegraph"
              >
                <span v-if="fight.sealedColumn !== undefined"
                  >Column {{ columnName(fight.sealedColumn) }} sealed. Scout or
                  aim elsewhere.
                </span>
                <span v-if="nextSeal !== null"
                  >Next strike seals column {{ columnName(nextSeal) }}.</span
                >
              </p>
            </div>
          </div>
          <div class="md-vitals flex shrink-0 flex-col justify-center gap-1.5">
            <span
              class="md-vital md-vital-heart"
              role="img"
              :aria-label="`Health ${fight.playerHp}`"
              ><memory-dungeon-hud-icon name="heart" />{{
                fight.playerHp
              }}</span
            >
            <span
              class="md-vital md-vital-focus"
              role="img"
              :aria-label="`Focus ${fight.focus}`"
              ><memory-dungeon-hud-icon name="focus" />{{ fight.focus }}</span
            >
            <span
              class="md-vital md-vital-guard"
              role="img"
              :aria-label="`Guard ${fight.guard}`"
              ><memory-dungeon-hud-icon name="guard" />{{ fight.guard }}</span
            >
            <span
              v-if="ally"
              class="md-vital md-vital-ally"
              role="img"
              :aria-label="`${ally.name}, level ${ally.level}`"
              data-testid="memory-combat-ally"
            >
              <img
                :src="`/memory-dungeon/companions/${ally.id}.webp`"
                alt=""
                class="md-ally-face"
                @error="
                  ($event.target as HTMLImageElement).style.visibility =
                    'hidden'
                "
              /><span class="md-ally-lv">{{ ally.level }}</span>
            </span>
          </div>
        </div>

        <p
          v-if="levelUpNote"
          class="md-levelup"
          role="status"
          data-testid="memory-combat-level-up"
        >
          {{ levelUpNote }}
        </p>

        <div
          class="md-deck kr-scroll -mx-1 flex shrink-0 gap-1.5 overflow-x-auto px-1 pb-1 pt-1.5"
          role="toolbar"
          aria-label="Weapons"
        >
          <button
            v-for="tool in tools"
            :key="tool.id"
            type="button"
            class="md-weapon"
            :class="{ 'md-weapon-on': selected === tool.id }"
            :aria-pressed="selected === tool.id"
            :disabled="tool.blocked !== null"
            :title="tool.blocked ?? tool.hint"
            @click="choose(tool.id)"
          >
            <span class="md-weapon-art">
              <img
                v-if="!missingWeaponArt.has(tool.id)"
                :src="weaponArt(tool.id)"
                alt=""
                draggable="false"
                @error="missingWeaponArt.add(tool.id)"
              />
              <span
                class="md-weapon-shape grid gap-px"
                :class="{
                  'md-weapon-shape-only': missingWeaponArt.has(tool.id),
                }"
                :style="{
                  gridTemplateColumns: `repeat(${tool.icon.cols}, var(--md-shape-cell))`,
                }"
                aria-hidden="true"
              >
                <span
                  v-for="(on, k) in tool.icon.cells"
                  :key="k"
                  class="aspect-square w-[var(--md-shape-cell)] rounded-[1px]"
                  :class="
                    on === 2 ? 'bg-[#f2d68f]' : on === 1 ? 'bg-[#e9dcc0]' : ''
                  "
                />
              </span>
              <span v-if="tool.cost" class="md-weapon-cost"
                ><memory-dungeon-hud-icon name="focus" />{{ tool.cost }}</span
              >
              <span v-if="tool.cooling" class="md-weapon-cooling"
                ><memory-dungeon-hud-icon name="cooldown" />{{
                  tool.cooling
                }}</span
              >
            </span>
            <span class="md-weapon-name">{{ tool.label }}</span>
          </button>
        </div>
      </div>
      <div class="md-combat-main">
        <div
          class="flex min-h-0 flex-1 items-center justify-center [container-type:size]"
        >
          <div
            class="grid gap-1.5 sm:gap-2"
            :style="{
              aspectRatio: `${fight.cols} / ${fight.rows}`,
              width: `min(100cqw, ${(100 * fight.cols) / fight.rows}cqh)`,
              gridTemplateColumns: `repeat(${fight.cols}, minmax(0, 1fr))`,
              gridTemplateRows: `repeat(${fight.rows}, minmax(0, 1fr))`,
            }"
            role="grid"
            :aria-label="`${fight.rows} by ${fight.cols} memory board. Arrow keys move, Enter scouts or aims, R rotates, Escape returns to Scout. Strike commits a weapon.`"
          >
            <div v-for="r in fight.rows" :key="r" role="row" class="contents">
              <button
                v-for="c in fight.cols"
                :key="c"
                :ref="(el) => setCellRef(el, r - 1, c - 1)"
                type="button"
                role="gridcell"
                class="md-card-container relative aspect-square min-h-0 min-w-0 overflow-hidden rounded-lg border-2 shadow-lg focus-visible:outline-2 focus-visible:outline-white"
                :class="cellClass(r - 1, c - 1)"
                :tabindex="isFocus(r - 1, c - 1) ? 0 : -1"
                :aria-label="cellLabel(r - 1, c - 1)"
                :disabled="turnLocked || fight.outcome !== 'fighting'"
                @mouseenter="aim(r - 1, c - 1)"
                @focus="aim(r - 1, c - 1)"
                @click="act(r - 1, c - 1)"
              >
                <span
                  class="md-card-inner"
                  :class="{ flipped: faceUp(r - 1, c - 1) }"
                >
                  <span
                    class="md-card-back bg-[#29384b] text-2xl text-[#dec28a]"
                    aria-hidden="true"
                    >✦<img
                      :key="world.cardBack"
                      :src="memoryCardBackPath(world.cardBack)"
                      class="absolute inset-0 h-full w-full object-cover"
                      alt=""
                      draggable="false"
                      @error="hideMissingMemoryCardBack"
                  /></span>
                  <img
                    class="md-card-front"
                    :src="imageAt(r - 1, c - 1)"
                    :class="cardAt(r - 1, c - 1)?.matched ? 'opacity-55' : ''"
                    alt=""
                    draggable="false"
                  />
                </span>
                <span
                  v-if="fight.sealedColumn === c - 1"
                  class="pointer-events-none absolute left-0 top-0 rounded-br bg-[#702e20] px-1 text-[10px] font-bold text-white"
                  aria-hidden="true"
                  >SEALED</span
                >
                <span
                  v-if="bullseyeAt(r - 1, c - 1)"
                  class="pointer-events-none absolute inset-0 m-auto h-1/2 w-1/2 rounded-full border-4 border-[#f2d68f]"
                  aria-hidden="true"
                />
              </button>
            </div>
          </div>
        </div>

        <div class="md-combat-foot flex shrink-0 flex-wrap items-center gap-2">
          <p
            class="min-w-0 flex-1 basis-32 text-xs leading-snug"
            aria-live="polite"
          >
            <span
              v-if="preview && selected !== 'scout'"
              class="block"
              data-testid="memory-combat-preview"
            >
              {{ WEAPONS[selected].name }}, rotation {{ rotation * 90 }}°:
              {{ preview.mask.cells.map(cellName).join(', ') }}. Bullseye:
              {{ preview.mask.bullseye.map(cellName).join(', ') || 'none' }}.
            </span>
            <span
              v-if="partyMove"
              class="block"
              data-testid="memory-party-preview"
              >{{ partyMove.preview }}</span
            >
            <span v-if="previewProblem" class="font-bold text-[#f3a08f]">{{
              previewProblem
            }}</span>
            <span v-else>{{ combatNote || hint }}</span>
          </p>
          <div class="flex shrink-0 items-center gap-2">
            <button
              v-if="
                !isDuel &&
                world.activeReality === 'e01' &&
                world.state.party.active &&
                world.state.party.skills[world.state.waveIndex]
              "
              type="button"
              class="md-combat-aside"
              :disabled="!world.planPartyAid(cellIndex(fight.cols, focus))"
              @click="world.usePartyAid(cellIndex(fight.cols, focus))"
            >
              Companion clue · {{ cellName(focus) }}
            </button>
            <button
              v-if="partyMove"
              type="button"
              class="md-combat-aside"
              :aria-label="partyMove.label + '. ' + partyMove.preview"
              :title="partyMove.preview"
              data-testid="memory-party-move"
              @click="confirmPartyMove"
            >
              {{ partyMove.label }}
            </button>
            <button
              v-if="rotations.length > 1"
              type="button"
              class="md-combat-rotate"
              aria-label="Rotate"
              aria-keyshortcuts="R"
              title="Rotate (R)"
              @click="rotate()"
            >
              ⟳
            </button>
            <button
              v-if="selected !== 'scout'"
              type="button"
              class="md-combat-strike"
              :disabled="
                Boolean(previewProblem) ||
                turnLocked ||
                fight.outcome !== 'fighting'
              "
              data-testid="memory-combat-confirm-strike"
              @click="commitStrike"
            >
              Strike
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, reactive, ref, watch } from 'vue'
import {
  hideMissingMemoryCardBack,
  memoryCardBackPath,
} from '~/utils/memoryDungeonCardArt'
import { useMemoryWorldStore } from '~/stores/memoryWorldStore'
import { useMemoryProfileStore } from '~/stores/memoryProfileStore'
import MemoryDungeonHudIcon from '~/components/memory-dungeon/hud-icon.vue'
import { COMPANION_PERKS } from '~/utils/memoryDungeon/profile'
import {
  WEAPONS,
  cellName,
  includesCell,
  index as cellIndex,
  maskAt,
  nextSealColumn,
  strikeBlocked,
  weaponMask,
  type Cell,
  type CombatState,
  type WeaponId,
} from '~/utils/memoryDungeon/combat'
import { COMBAT_ROOMS, isCombatRoom } from '~/utils/memoryDungeon/rooms'
import { memoryCombatArtPaths } from '~/utils/memoryDungeon/combatArt'
import { useMemoryDuelStore } from '~/stores/memoryDuelStore'

type ToolId = 'scout' | WeaponId

const props = defineProps<{ source?: 'briar' | 'duel' }>()
const world = useMemoryWorldStore()
const duel = useMemoryDuelStore()
const isDuel = computed(() => props.source === 'duel')
const profile = useMemoryProfileStore()
const COMPANION_NAMES: Record<string, string> = {
  pip: 'Pip',
  knight: 'The Brass Knight',
  vesper: 'Vesper',
  scylla: 'Scylla',
  char: 'Char',
  oren: 'Oren',
}
/** Shown after the win that raised the ally's level. */
const levelUpNote = computed(() => {
  const up = profile.levelUp
  if (!up || !ally.value || up.companion !== ally.value.id) return ''
  if (fight.value.outcome !== 'victory') return ''
  const perk = COMPANION_PERKS[up.level]
  return `${ally.value.name} reached level ${up.level}!${perk ? ` ${perk}.` : ''}`
})
/** The ally fighting beside Rowan, with the level that tunes this fight. */
const ally = computed(() => {
  const id = world.state.party.active
  if (!id) return null
  return {
    id,
    name: COMPANION_NAMES[id] ?? id,
    level: profile.levelFor(id),
  }
})
const fight = computed(
  () => (isDuel.value ? duel.fight : world.state.combat?.state) as CombatState,
)
const turnLocked = computed(() =>
  isDuel.value ? duel.turnLocked : world.turnLocked,
)
const combatNote = computed(() => (isDuel.value ? duel.note : world.combatNote))
const combatShown = computed(() =>
  isDuel.value ? duel.shown : world.combatShown,
)
const combatPick = computed(() => (isDuel.value ? duel.pick : world.combatPick))
const fightKey = computed(() =>
  isDuel.value ? (duel.active?.key ?? '') : world.state.roomId,
)
const enemyArtPaths = computed(() =>
  isDuel.value
    ? (duel.active?.foe.art ?? [])
    : memoryCombatArtPaths(world.state.roomId),
)
const enemyArtIndex = ref(0)
watch(
  fightKey,
  () => {
    enemyArtIndex.value = 0
  },
  { flush: 'sync' },
)
const enemyArtPath = computed(
  () => enemyArtPaths.value[enemyArtIndex.value] ?? null,
)
function advanceEnemyArt(event: Event): void {
  const failed = event.currentTarget as HTMLImageElement | null
  if (failed?.getAttribute('src') !== enemyArtPath.value) return
  enemyArtIndex.value += 1
}
const nextSeal = computed(() => nextSealColumn(fight.value))
const columnName = (col: number) => cellName({ row: 0, col }).slice(0, -1)
const selected = ref<ToolId>('scout')
const rotation = ref(0)
const focus = ref<Cell>({ row: 0, col: 0 })
const cellRefs = new Map<string, HTMLButtonElement>()
const partyMove = computed(() =>
  isDuel.value ? null : world.planPartyMove(focus.value.row),
)
function confirmPartyMove() {
  if (!partyMove.value) return
  world.usePartyMove(focus.value.row)
  selected.value = 'scout'
  rotation.value = 0
}

const loadout = computed<WeaponId[]>(() => {
  if (isDuel.value) return duel.active?.loadout ?? []
  return isCombatRoom(world.state.roomId)
    ? COMBAT_ROOMS[world.state.roomId].loadout
    : []
})

function shapeIcon(id: ToolId) {
  if (id === 'scout') return { cols: 2, cells: [1, 0, 0, 1] }
  const mask = weaponMask({ rows: 8, cols: 8 }, id, { row: 0, col: 0 }, 0)
  const rows = Math.max(...mask.cells.map((c) => c.row)) + 1
  const cols = Math.max(...mask.cells.map((c) => c.col)) + 1
  const cells: number[] = []
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++) {
      const cell = { row: r, col: c }
      cells.push(
        includesCell(mask.bullseye, cell)
          ? 2
          : includesCell(mask.cells, cell)
            ? 1
            : 0,
      )
    }
  return { cols, cells }
}

const tools = computed(() =>
  (['scout', ...loadout.value] as ToolId[]).map((id) => {
    if (id === 'scout')
      return {
        id,
        label: 'Scout',
        hint: 'Flip two cards, choosing the second after seeing the first.',
        cost: 0,
        cooling: 0,
        blocked: null as string | null,
        icon: shapeIcon(id),
      }
    const weapon = WEAPONS[id]
    const cooling = fight.value.cooldowns[id] ?? 0
    const blocked =
      cooling > 0
        ? 'Still cooling down.'
        : fight.value.focus < weapon.focusCost
          ? 'Not enough Focus.'
          : null
    return {
      id,
      label: weapon.name,
      hint: weapon.matches
        ? 'Reveals its shape at once; pairs inside it hit, a pair on the bullseye hits harder.'
        : 'Reveals its square to scout; it never resolves a pair.',
      cost: weapon.focusCost,
      cooling,
      blocked,
      icon: shapeIcon(id),
    }
  }),
)

const missingWeaponArt = reactive(new Set<ToolId>())
const weaponArt = (id: ToolId) => `/memory-dungeon/weapons/${id}.webp`

const rotations = computed(() =>
  selected.value === 'scout' ? [0] : [...WEAPONS[selected.value].rotations],
)

const preview = computed(() =>
  selected.value === 'scout'
    ? null
    : maskAt(fight.value, selected.value, focus.value, rotation.value),
)

const previewProblem = computed(() => {
  if (!preview.value || selected.value === 'scout') return ''
  return strikeBlocked(fight.value, selected.value, preview.value.mask) ?? ''
})

const hint = computed(() =>
  selected.value === 'scout'
    ? 'Scout: flip a card, then its partner. Every action is one beat of the enemy countdown.'
    : `${WEAPONS[selected.value].name}: aim at ${cellName(focus.value)}, then Strike. Pairs fully inside the shape hit.`,
)

function choose(id: ToolId) {
  selected.value = selected.value === id ? 'scout' : id
  rotation.value = 0
}

function rotate() {
  const list = rotations.value
  const at = list.indexOf(rotation.value)
  rotation.value = list[(at + 1) % list.length] ?? 0
}

const cardAt = (row: number, col: number) =>
  fight.value.cards[cellIndex(fight.value.cols, { row, col })]

function faceUp(row: number, col: number) {
  const i = cellIndex(fight.value.cols, { row, col })
  const card = fight.value.cards[i]
  if (!card || card.pair === null) return false
  return card.matched || combatShown.value.includes(i) || combatPick.value === i
}

function imageAt(row: number, col: number) {
  const pair = cardAt(row, col)?.pair
  return pair === null || pair === undefined
    ? ''
    : ((isDuel.value ? duel.active?.images : world.state.combat?.images)?.[
        pair
      ] ?? '')
}

const inPreview = (row: number, col: number) =>
  !!preview.value && includesCell(preview.value.mask.cells, { row, col })

const bullseyeAt = (row: number, col: number) =>
  !!preview.value && includesCell(preview.value.mask.bullseye, { row, col })

function cellClass(row: number, col: number) {
  const card = cardAt(row, col)
  if (inPreview(row, col))
    return previewProblem.value
      ? 'border-[#e0664f] brightness-75'
      : 'border-[#f2d68f] ring-2 ring-[#f2d68f]'
  if (card?.matched) return 'border-[#b6dc88]'
  return 'border-[#c1a56f] hover:brightness-110'
}

function cellLabel(row: number, col: number) {
  const card = cardAt(row, col)
  const where = cellName({ row, col })
  const state = card?.matched
    ? 'matched'
    : faceUp(row, col)
      ? 'showing its picture'
      : 'face down'
  const aimed = inPreview(row, col)
    ? `, in the ${WEAPONS[selected.value as WeaponId].name} shape${bullseyeAt(row, col) ? ', bullseye' : ''}`
    : ''
  const sealed =
    fight.value.sealedColumn === col
      ? ', sealed against weapon strikes for one action'
      : ''
  return `${where}, ${state}${sealed}${aimed}`
}

const isFocus = (row: number, col: number) =>
  focus.value.row === row && focus.value.col === col

function aim(row: number, col: number) {
  focus.value = { row, col }
}

function act(row: number, col: number) {
  focus.value = { row, col }
  if (selected.value !== 'scout') return
  if (isDuel.value) duel.scoutCell({ row, col })
  else world.combatScout({ row, col })
}

function commitStrike() {
  if (
    selected.value === 'scout' ||
    turnLocked.value ||
    fight.value.outcome !== 'fighting'
  )
    return
  const placed = preview.value
  if (!placed || previewProblem.value) return
  if (isDuel.value)
    duel.strikeWith(selected.value, placed.anchor, rotation.value)
  else world.combatStrike(selected.value, placed.anchor, rotation.value)
  selected.value = 'scout'
  rotation.value = 0
}

function setCellRef(el: unknown, row: number, col: number) {
  if (el instanceof HTMLButtonElement) cellRefs.set(`${row},${col}`, el)
}

function onKey(event: KeyboardEvent) {
  const moves: Record<string, [number, number]> = {
    ArrowUp: [-1, 0],
    ArrowDown: [1, 0],
    ArrowLeft: [0, -1],
    ArrowRight: [0, 1],
  }
  const move = moves[event.key]
  if (move) {
    event.preventDefault()
    const row = Math.min(
      fight.value.rows - 1,
      Math.max(0, focus.value.row + move[0]),
    )
    const col = Math.min(
      fight.value.cols - 1,
      Math.max(0, focus.value.col + move[1]),
    )
    focus.value = { row, col }
    nextTick(() => cellRefs.get(`${row},${col}`)?.focus())
  } else if (event.key === 'r' || event.key === 'R') {
    if (rotations.value.length > 1) rotate()
  } else if (event.key === 'Escape') {
    selected.value = 'scout'
    rotation.value = 0
  }
}

// A weapon that cools down or runs out of Focus drops back to Scout.
watch(tools, (list) => {
  const current = list.find((t) => t.id === selected.value)
  if (current?.blocked) selected.value = 'scout'
})
</script>

<style scoped>
.md-combat {
  container-type: inline-size;
}

.md-combat-layout,
.md-combat-side,
.md-combat-main {
  display: flex;
  min-height: 0;
  flex-direction: column;
  gap: 0.5rem;
}

.md-combat-layout {
  flex: 1 1 0%;
}

.md-combat-side {
  flex: none;
}

.md-combat-main {
  flex: 1 1 0%;
}

/* Beside-the-board controls from 30rem: a rotated phone or a 200%-zoomed
   desktop window keeps the board tall instead of stacking the foe and deck
   above it (Arcade t-164). */
@container (min-width: 30rem) {
  .md-combat-layout {
    display: grid;
    grid-template-columns: clamp(15rem, 30cqw, 21rem) minmax(0, 1fr);
    gap: 0.75rem;
  }

  .md-combat-side {
    overflow-y: auto;
  }

  .md-combat-side .md-foe {
    height: auto;
    aspect-ratio: 16 / 10;
  }

  .md-foe-row {
    flex-direction: column;
  }

  .md-vitals {
    flex-direction: row;
    justify-content: flex-start;
  }

  .md-deck {
    flex-wrap: wrap;
    align-content: flex-start;
    overflow: visible;
  }

  .md-deck .md-weapon {
    width: calc((100% - 1.5rem) / 4);
  }
}

.md-foe {
  height: clamp(5rem, 13dvh, 10rem);
  border: 1px solid rgba(232, 160, 118, 0.55);
  background: #2a1a1f;
  box-shadow:
    inset 0 0 0 1px rgba(0, 0, 0, 0.6),
    0 6px 18px rgba(0, 0, 0, 0.45);
}

.md-foe::after {
  position: absolute;
  z-index: -10;
  inset: 0;
  background: linear-gradient(
    180deg,
    rgba(12, 8, 10, 0) 30%,
    rgba(12, 8, 10, 0.55) 62%,
    rgba(12, 8, 10, 0.92)
  );
  content: '';
}

.md-foe-fallback {
  background: radial-gradient(circle at 50% 40%, #5a3030, #1d1418 75%);
  font-size: 3rem;
  color: rgba(242, 214, 143, 0.55);
}

.md-foe-name {
  min-width: 0;
  font-family:
    'Iowan Old Style', 'Palatino Linotype', Palatino, 'Book Antiqua', Georgia,
    serif;
  font-size: clamp(0.95rem, 2.4vw, 1.3rem);
  font-weight: 900;
  line-height: 1.1;
  color: #ffe9c4;
  text-shadow: 0 2px 6px rgba(0, 0, 0, 0.95);
}

.md-foe-hp {
  flex: none;
  font-size: 0.8rem;
  font-weight: 800;
  font-variant-numeric: tabular-nums;
  color: #ffd2bd;
  text-shadow: 0 1px 4px rgba(0, 0, 0, 0.95);
}

.md-foe-bar {
  height: 0.55rem;
  overflow: hidden;
  border: 1px solid rgba(255, 210, 170, 0.6);
  border-radius: 999px;
  background: rgba(40, 14, 12, 0.85);
}

.md-foe-bar > div {
  background: linear-gradient(180deg, #ff8a6b, #c2382a);
  box-shadow: 0 0 8px rgba(255, 110, 80, 0.7);
}

.md-foe-rule {
  margin-top: 0.25rem;
  font-size: 0.7rem;
  line-height: 1.3;
  color: #f8d3b6;
  text-shadow: 0 1px 4px rgba(0, 0, 0, 0.95);
}

.md-foe-strike {
  width: 3.1rem;
  height: 3.1rem;
  border: 2px solid #f2b27a;
  border-radius: 999px;
  background: radial-gradient(circle at 40% 35%, #a33a2a, #4a1410 80%);
  box-shadow:
    0 0 14px rgba(232, 96, 64, 0.65),
    0 3px 8px rgba(0, 0, 0, 0.7);
  color: #fff1dc;
}

.md-foe-beats {
  font-family: Georgia, serif;
  font-size: 1.35rem;
  font-weight: 900;
  line-height: 1;
}

.md-foe-attack {
  font-size: 0.6rem;
  font-weight: 800;
  line-height: 1.1;
  opacity: 0.9;
}

.md-vital {
  display: flex;
  width: 3.4rem;
  height: 2.05rem;
  align-items: center;
  justify-content: center;
  gap: 0.3rem;
  border: 1px solid rgba(242, 214, 143, 0.7);
  border-radius: 999px;
  background: radial-gradient(circle at 35% 30%, #3b3a36, #15171a 85%);
  box-shadow:
    inset 0 1px 0 rgba(255, 240, 200, 0.25),
    0 3px 8px rgba(0, 0, 0, 0.5);
  font-family: Georgia, serif;
  font-size: 0.95rem;
  font-weight: 900;
  font-variant-numeric: tabular-nums;
  color: #fff3dc;
}

.md-vital > span {
  font-size: 0.85rem;
}

.md-vital-heart > span {
  color: #ff7a6b;
}

.md-vital-focus > span {
  color: #f2d68f;
}

.md-vital-guard > span {
  color: #9fd0e8;
}

.md-levelup {
  margin: 0.4rem 0 0;
  padding: 0.35rem 0.7rem;
  border: 1px solid #f3d48d;
  border-radius: 999px;
  background: radial-gradient(circle at 30% 30%, #4a3c22, #1b160d 85%);
  font-family: Georgia, serif;
  font-size: 0.8rem;
  font-weight: 800;
  color: #f3d48d;
  text-align: center;
  box-shadow: 0 0 18px rgba(255, 196, 102, 0.4);
}

.md-vital-ally {
  position: relative;
  justify-content: flex-start;
  padding: 0 0.3rem 0 0;
  overflow: visible;
}

.md-ally-face {
  width: 2.05rem;
  height: 2.05rem;
  margin-left: -1px;
  border: 1px solid rgba(242, 214, 143, 0.85);
  border-radius: 999px;
  object-fit: cover;
}

.md-vital-ally > .md-ally-lv {
  margin-left: auto;
  font-family: Georgia, serif;
  font-size: 0.8rem;
  font-weight: 900;
  color: #f3d48d;
}

.md-vital-ally > .md-ally-lv::before {
  content: 'Lv ';
  font-size: 0.55rem;
  letter-spacing: 0.05em;
  opacity: 0.8;
}

.md-weapon {
  --md-shape-cell: 0.32rem;
  display: flex;
  width: clamp(3.6rem, 13vw, 5.6rem);
  flex: none;
  flex-direction: column;
  align-items: stretch;
  gap: 0.2rem;
  border-radius: 0.65rem;
  color: #eadcbd;
  transition:
    transform 140ms ease,
    filter 140ms ease;
}

.md-weapon-art {
  position: relative;
  display: block;
  aspect-ratio: 1;
  overflow: hidden;
  border: 2px solid #7f6a45;
  border-radius: 0.6rem;
  background: radial-gradient(circle at 50% 40%, #3a3226, #16140f 80%);
  box-shadow: 0 4px 10px rgba(0, 0, 0, 0.5);
}

.md-weapon-art > img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.md-weapon-shape {
  position: absolute;
  bottom: 0.2rem;
  left: 0.2rem;
  padding: 0.15rem;
  border-radius: 0.25rem;
  background: rgba(10, 8, 6, 0.72);
}

.md-weapon-shape-only {
  --md-shape-cell: 0.55rem;
  top: 50%;
  bottom: auto;
  left: 50%;
  background: transparent;
  transform: translate(-50%, -50%);
}

.md-weapon-cost,
.md-weapon-cooling {
  position: absolute;
  top: 0.2rem;
  right: 0.2rem;
  padding: 0 0.3rem;
  border-radius: 999px;
  background: rgba(10, 8, 6, 0.78);
  font-size: 0.65rem;
  font-weight: 800;
  color: #f2d68f;
}

.md-weapon-cooling {
  top: auto;
  right: 0.2rem;
  bottom: 0.2rem;
  color: #cfe3ff;
}

.md-weapon-name {
  font-family: Georgia, serif;
  font-size: 0.68rem;
  font-weight: 800;
  line-height: 1.1;
  text-align: center;
}

.md-weapon:hover:not(:disabled),
.md-weapon:focus-visible {
  transform: translateY(-2px);
}

.md-weapon-on {
  transform: translateY(-4px);
  color: #fff4da;
}

.md-weapon-on .md-weapon-art {
  border-color: #f2d68f;
  box-shadow:
    0 0 0 2px rgba(242, 214, 143, 0.35),
    0 0 18px rgba(242, 214, 143, 0.55);
}

.md-weapon:disabled {
  filter: grayscale(0.85) brightness(0.6);
}

.md-combat-foot {
  padding: 0.45rem 0.6rem;
  border-top: 1px solid rgba(242, 214, 143, 0.25);
  color: #eadcbd;
}

.md-combat-aside {
  min-height: 2.25rem;
  padding: 0 0.8rem;
  border: 1px solid rgba(242, 214, 143, 0.5);
  border-radius: 999px;
  font-size: 0.75rem;
  font-weight: 700;
  color: #eadcbd;
}

.md-combat-aside:disabled {
  opacity: 0.45;
}

.md-combat-rotate {
  width: 2.6rem;
  height: 2.6rem;
  border: 1px solid #c4aa72;
  border-radius: 999px;
  background: radial-gradient(circle at 35% 30%, #4a4232, #1d1b16 85%);
  font-size: 1.3rem;
  color: #f2d68f;
}

.md-combat-strike {
  min-height: 2.6rem;
  padding: 0 1.3rem;
  border: 1px solid #ffd59a;
  border-radius: 999px;
  background: linear-gradient(180deg, #e9785d, #9c3523);
  box-shadow: 0 0 16px rgba(233, 120, 93, 0.45);
  font-family: Georgia, serif;
  font-size: 1rem;
  font-weight: 900;
  letter-spacing: 0.05em;
  color: #fff4e2;
}

.md-combat-strike:disabled {
  filter: grayscale(0.7);
  opacity: 0.55;
  box-shadow: none;
}

@media (prefers-reduced-motion: reduce) {
  .md-weapon {
    transition: none;
  }
}
</style>
