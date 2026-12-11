<!-- One Clash card face, authored at full size: art, plays, badge, name, rules. -->
<template>
  <span
    class="ccf"
    :class="[
      'lv-' + level,
      {
        'is-mythic': mythic,
        'has-mode-toggle': artToggle,
        'is-icon-mode': iconOnly,
      },
    ]"
    :data-rarity="rarity"
  >
    <SlimeCityArtwork
      class="ccf-art"
      :image-id="slimeCardArtId(card.id, level, pick ?? 0)"
      :fallback-image-id="
        slimeArtId(
          'crews',
          card.team === 'mercenary' ? lab.activeTeam : card.team,
        )
      "
      :alt="card.name"
      :fallback="card.symbol"
      compact
    />
    <!--
      Silas, 2026-11-24 PT (iPad): "On the actual cards, some text isn't being
      read." The name and the evolved stage title were pinned at fixed
      heights and clipped to one line ("Catchy H..."). The header now flows
      top to bottom: plays and badge, the full name, the level pips, then the
      full stage title, each wrapping instead of truncating.
    -->
    <span v-if="peekPowers" class="ccf-head ccf-hand-head">
      <span class="ccf-hand-top">
        <b
          v-if="card.kind === 'creature'"
          class="ccf-attack"
          :aria-label="balance.attack + ' power'"
          >⚔ {{ balance.attack }}</b
        >
        <span
          v-else
          class="ccf-power-icon ccf-hand-left"
          :title="powerIcons[0]?.description ?? kind"
          :aria-label="powerIcons[0]?.description ?? kind"
        >
          {{ powerIcons[0]?.glyphs ?? card.symbol }}
        </span>
        <span
          class="ccf-level"
          :aria-label="'Level ' + level + ' of ' + maxLevel"
          ><span class="ccf-pips"
            ><i v-for="n in maxLevel" :key="n" :class="{ on: n <= level }"
          /></span>
          <b>LV {{ level }}</b></span
        >
        <b
          v-if="card.kind === 'creature'"
          class="ccf-toughness"
          :aria-label="balance.hp + ' toughness'"
          >♥ {{ balance.hp }}</b
        >
        <span
          v-else-if="powerIcons[1]"
          class="ccf-power-icon ccf-hand-right"
          :title="powerIcons[1].description"
          :aria-label="powerIcons[1].description"
          >{{ powerIcons[1].glyphs }}</span
        >
      </span>
      <strong class="ccf-name">{{ card.name }}</strong>
      <span class="ccf-hand-overflow">
        <span
          class="ccf-cost"
          :aria-label="plays + (plays === 1 ? ' play' : ' plays')"
          :title="plays + (plays === 1 ? ' play' : ' plays')"
        >
          <i v-if="plays === 2" class="ccf-cost-double" aria-hidden="true" />
          <i v-else aria-hidden="true" />
        </span>
        <SlimeCityArmorStat
          v-if="card.kind === 'creature'"
          :armor="balance.armor"
        />
        <span
          v-if="peekPowers && rules && !iconOnly"
          class="ccf-power-icons ccf-peek-powers"
          data-testid="clash-card-peek-powers"
        >
          <span
            v-for="(power, i) in overflowPowerIcons"
            :key="i"
            class="ccf-power-icon"
            role="img"
            :aria-label="power.description"
            :title="power.description"
            >{{ power.glyphs }}</span
          >
        </span>
      </span>
    </span>
    <span v-else class="ccf-head">
      <span v-if="card.kind === 'creature'" class="ccf-fighter-stats">
        <b class="ccf-attack" :aria-label="balance.attack + ' power'">
          ⚔ {{ balance.attack }}
        </b>
        <b class="ccf-toughness" :aria-label="balance.hp + ' toughness'">
          ♥ {{ balance.hp }}
        </b>
        <span
          class="ccf-cost"
          :aria-label="plays + (plays === 1 ? ' play' : ' plays')"
          :title="plays + (plays === 1 ? ' play' : ' plays')"
        >
          <i v-if="plays === 2" class="ccf-cost-double" aria-hidden="true" />
          <i v-else aria-hidden="true" />
        </span>
        <span
          class="ccf-level"
          :aria-label="'Level ' + level + ' of ' + maxLevel"
          ><span class="ccf-pips"
            ><i v-for="n in maxLevel" :key="n" :class="{ on: n <= level }"
          /></span>
          <b>LV {{ level }}{{ preview ? ' · PREVIEW' : '' }}</b></span
        >
        <SlimeCityArmorStat class="ccf-armor" :armor="balance.armor" />
      </span>
      <span v-else class="ccf-top">
        <span
          class="ccf-cost"
          :aria-label="plays + (plays === 1 ? ' play' : ' plays')"
          :title="plays + (plays === 1 ? ' play' : ' plays')"
        >
          <i v-if="plays === 2" class="ccf-cost-double" aria-hidden="true" />
          <i v-else aria-hidden="true" />
        </span>
        <span
          class="ccf-level"
          :aria-label="'Level ' + level + ' of ' + maxLevel"
          ><span class="ccf-pips"
            ><i v-for="n in maxLevel" :key="n" :class="{ on: n <= level }"
          /></span>
          <b>LV {{ level }}{{ preview ? ' · PREVIEW' : '' }}</b></span
        >
        <em class="ccf-badge">{{
          clashCardBadge(card, level, balanceVersion)
        }}</em>
      </span>
      <strong class="ccf-name" :class="{ 'sr-only': iconOnly }">{{
        card.name
      }}</strong>
      <em v-if="stageTitle && level > 1 && !iconOnly" class="ccf-stage">{{
        stageTitle
      }}</em>
      <em
        v-if="hasTap && !iconOnly"
        class="ccf-tap"
        data-testid="clash-card-tap"
        >↷ TAP ABILITY</em
      >
    </span>
    <!--
      Silas, 2026-11-24 PT: "We need easier to read cards." Rules sit on a
      solid plate edged in the level color, one ability per line with its
      label ("Armor:", "Arrive:") picked out, at a larger size.
    -->
    <!--
      Silas, 2026-12-08 PT, on the evolutions inspector: "when we toggle the
      card on the bottom right, we should be getting a true slimmed down card
      with mostly numbers and items ... the icon mode is so more of the art
      can be seen". Icon mode keeps the numbers (power, toughness, plays,
      armor, level pips) and one small chip per ability over the full
      painting: no name plate, stage title, tap banner, kind line or rules
      plate. The name stays for screen readers.
    -->
    <span class="ccf-rules">
      <small v-if="!iconOnly"
        >{{ kind
        }}<b v-if="mythic" class="ccf-mythic" data-testid="mythic-badge"
          >✦ MYTHIC</b
        ><b v-if="fusionForm" class="ccf-fusion" data-testid="fusion-badge"
          >⧉ FUSES INTO {{ fusionForm }}</b
        ></small
      >
      <span v-if="iconOnly && rules" class="ccf-power-icons">
        <span
          v-if="mythic"
          class="ccf-power-icon ccf-mythic-chip"
          role="img"
          aria-label="Mythic"
          title="Mythic"
          >✦</span
        >
        <span
          v-if="fusionForm"
          class="ccf-power-icon"
          role="img"
          :aria-label="'Fuses into ' + fusionForm"
          :title="'Fuses into ' + fusionForm"
          >⧉</span
        >
        <span
          v-for="(power, i) in powerIcons"
          :key="i"
          class="ccf-power-icon"
          role="img"
          :aria-label="power.description"
          :title="power.description"
          >{{ power.glyphs }}</span
        >
      </span>
      <span v-else-if="rules" class="ccf-text">
        <span
          v-for="(line, i) in ruleLines"
          :key="i"
          class="ccf-line"
          :class="{ 'is-tap': isTapLine(line) }"
        >
          <template v-for="(part, j) in line" :key="j">
            <span
              v-if="part.entry"
              :class="{
                'ccf-label': part.label,
                'ccf-term': glossaryInteractive,
              }"
              :title="part.entry.definition"
              @pointerenter="showTerm(part.entry)"
              @pointerleave="leaveTerm"
              @pointerdown="termPointerDown"
              @click="toggleTerm($event, part.entry)"
            >
              <SlimeCityAbilityIcon :term="part.text.trim()" />
              {{ part.text }}</span
            >
            <span v-else :class="{ 'ccf-label': part.label }">{{
              part.text
            }}</span>
          </template>
        </span>
      </span>
      <span v-if="note && !iconOnly" class="ccf-text ccf-note">{{ note }}</span>
    </span>
    <button
      v-if="artToggle"
      type="button"
      class="ccf-art-toggle"
      :aria-pressed="iconOnly"
      :aria-label="iconOnly ? 'Show card text' : 'Show power icons'"
      :title="iconOnly ? 'Show card text' : 'Show power icons'"
      data-testid="clash-card-art-toggle"
      @pointerdown.stop
      @click.stop="iconOnly = !iconOnly"
    >
      <span aria-hidden="true">{{ iconOnly ? '≡' : '✦' }}</span>
    </button>
    <span
      v-if="glossaryInteractive && activeTerm"
      class="ccf-glossary"
      role="status"
      data-testid="clash-glossary-popup"
      @pointerdown.stop
      @click.stop="clearTerm"
    >
      <b>
        <SlimeCityAbilityIcon :term="activeTerm.aliases[0]!" />
        {{ activeTerm.term }} · GLOSSARY
      </b>
      <span>{{ activeTerm.definition }}</span>
      <small>Tap to close</small>
    </span>
    <SlimeCityLevelFrame :level="level" />
  </span>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import {
  clashGlossaryParts,
  type ClashGlossaryEntry,
} from '~/utils/slimeCity/glossary'
import { slimeArtId, slimeCardArtId } from '~/utils/slimeCity/artManifest'
import { cardById } from '~/utils/slimeCity/prototypes'
import {
  CLASH_MAX_LEVEL,
  clashBalance,
  clashCardBadge,
  clashCardText,
  clashPlayCost,
} from '~/utils/slimeCity/clash'
import { useSlimeCityStore } from '~/stores/slimeCity'
import { rarityOf } from '~/utils/slimeCity/progression'
import { fusionRecipeOf } from '~/utils/slimeCity/fusionCards'
import {
  clashEvolutionChoice,
  clashEvolutionStage,
  clashStageTitle,
  type EvoPick,
} from '~/utils/slimeCity/clashEvolutions'

const props = withDefaults(
  defineProps<{
    cardId: string
    note?: string
    glossaryInteractive?: boolean
    level?: number
    balanceVersion?: 1 | 2
    preview?: boolean
    /** A choose-one level three already played as option 0 or 1. */
    pick?: EvoPick
    /**
     * Show the card's flavor line under its rules. Only reading views ask
     * for it (the collection inspector); cards in play show rules alone.
     */
    flavor?: boolean
    /** Offer a corner switch between rules text and power icons. */
    artToggle?: boolean
    peekPowers?: boolean
  }>(),
  {
    note: '',
    glossaryInteractive: false,
    level: 1,
    balanceVersion: 2,
    preview: false,
    pick: undefined,
    flavor: false,
    artToggle: false,
    peekPowers: false,
  },
)
const iconOnly = ref(false)
const maxLevel = CLASH_MAX_LEVEL
const lab = useSlimeCityStore()
const card = computed(() => cardById(props.cardId))
const rarity = computed(() => rarityOf(card.value))
const mythic = computed(() => rarity.value === 'mythic')
/** A fusion set piece names the giant its set becomes (fusionCards.ts). */
const fusionForm = computed(() => {
  const recipe = fusionRecipeOf(props.cardId)
  return recipe ? cardById(recipe.form).name.toUpperCase() : ''
})
/** Evolved stage name (Solforge-style): what this card becomes at its level. */
const stageTitle = computed(() =>
  clashStageTitle(props.cardId, props.level, props.pick),
)
/**
 * Silas, 2026-12-01 PT: "We still aren't playing well with tap effects." A
 * card whose stage at this level carries a tap ability says so up front.
 */
const hasTap = computed(() => {
  if (card.value.kind !== 'creature') return false
  const stages =
    props.pick === undefined
      ? (clashEvolutionChoice(props.cardId, props.level) ?? [
          clashEvolutionStage(props.cardId, props.level),
        ])
      : [clashEvolutionStage(props.cardId, props.level, props.pick)]
  return stages.some((stage) =>
    stage?.abilities.some((ability) => ability.when === 'tap'),
  )
})
function isTapLine(line: { label: boolean; text: string }[]): boolean {
  return line.some((part) => part.label && /^Tap\b/.test(part.text))
}
const balance = computed(() =>
  clashBalance(card.value, props.level, props.balanceVersion),
)
const rules = computed(() =>
  clashCardText(card.value, props.level, props.pick, props.balanceVersion),
)
/**
 * The rules as one line per sentence, with a leading "Label:" (Armor, Regen,
 * Arrive, Tap (skip strike), Cast...) split out so it can be picked out.
 */
const ruleLines = computed(() =>
  rules.value
    .split(/(?<=[.!])\s+(?=[A-Z0-9])/)
    .filter(Boolean)
    .map((sentence) => {
      const m = /^([A-Z][A-Za-z' -]{0,22}(?: \([^)]{1,24}\))?):\s+(.+)$/.exec(
        sentence,
      )
      return [
        ...clashGlossaryParts(m ? m[1] + ': ' : '').map((part) => ({
          ...part,
          label: true,
        })),
        ...clashGlossaryParts(m ? (m[2] ?? '') : sentence).map((part) => ({
          ...part,
          label: false,
        })),
      ]
    }),
)
const powerIcons = computed(() =>
  ruleLines.value.map((line) => ({
    description: line.map((part) => part.text).join(''),
    glyphs:
      [...new Set(line.map((part) => part.entry?.icon).filter(Boolean))].join(
        ' ',
      ) || '✦',
  })),
)
const overflowPowerIcons = computed(() =>
  card.value.kind === 'creature'
    ? powerIcons.value
    : powerIcons.value.slice(2),
)
const activeTerm = ref<ClashGlossaryEntry | null>(null)
const lockedTerm = ref(false)
function clearTerm() {
  activeTerm.value = null
  lockedTerm.value = false
}
function showTerm(entry: ClashGlossaryEntry) {
  if (props.glossaryInteractive && !lockedTerm.value) activeTerm.value = entry
}
function leaveTerm() {
  if (!lockedTerm.value) clearTerm()
}
function termPointerDown(event: PointerEvent) {
  if (props.glossaryInteractive) event.stopPropagation()
}
function toggleTerm(event: MouseEvent, entry: ClashGlossaryEntry) {
  if (!props.glossaryInteractive) return
  event.stopPropagation()
  if (lockedTerm.value && activeTerm.value === entry) clearTerm()
  else {
    activeTerm.value = entry
    lockedTerm.value = true
  }
}
watch(
  () => [props.cardId, props.level, props.pick, props.glossaryInteractive],
  clearTerm,
)
watch(
  () => [props.cardId, props.artToggle],
  () => {
    iconOnly.value = false
  },
)
watch(iconOnly, (hidden) => {
  if (hidden) clearTerm()
})
const plays = computed(() => clashPlayCost(card.value))
const kind = computed(() =>
  card.value.kind === 'creature'
    ? 'FIGHTER'
    : card.value.kind === 'equipment'
      ? 'GEAR'
      : card.value.kind.toUpperCase(),
)
</script>

<style scoped>
.ccf {
  position: absolute;
  inset: 0;
  overflow: hidden;
  border-radius: inherit;
  border: 2px solid #0b2a26;
  background: #16323a;
  box-shadow:
    0 10px 22px #000a,
    0 0 0 1px #00000066;
  container-type: inline-size;
  transition:
    border-color 0.3s,
    box-shadow 0.3s;
}
.ccf {
  --lv: #8af2c2;
}
.ccf.lv-2 {
  --lv: #a996ff;
  border-color: #3a2f7a;
  box-shadow:
    0 0 18px #8f7bff55,
    0 10px 22px #000a;
}
.ccf.lv-3 {
  --lv: #ffd34d;
  border-color: #7a4a12;
  box-shadow:
    0 0 26px #ffb80066,
    0 10px 22px #000a;
}
/*
  Mythic frame (t-080): a gilded double edge and a slow shimmer in the
  theme's warning and accent tokens, distinct from every level glow.
*/
.ccf.is-mythic {
  border: 3px solid var(--color-warning);
  box-shadow:
    inset 0 0 0 2px var(--color-accent),
    0 0 26px color-mix(in oklab, var(--color-warning) 55%, transparent),
    0 10px 22px #000a;
}
.ccf.is-mythic::after {
  content: '';
  position: absolute;
  inset: 0;
  z-index: 2;
  pointer-events: none;
  border-radius: inherit;
  background: linear-gradient(
    115deg,
    transparent 35%,
    color-mix(in oklab, var(--color-warning) 30%, transparent) 50%,
    transparent 65%
  );
  background-size: 250% 100%;
  animation: ccf-mythic-shimmer 4.5s linear infinite;
}
@keyframes ccf-mythic-shimmer {
  from {
    background-position: 125% 0;
  }
  to {
    background-position: -125% 0;
  }
}
@media (prefers-reduced-motion: reduce) {
  .ccf.is-mythic::after {
    animation: none;
  }
}
.ccf-mythic {
  margin-left: 2cqw;
  padding: 0.4cqw 2cqw;
  border-radius: 2cqw;
  background: var(--color-warning);
  color: var(--color-warning-content);
  font-weight: 950;
  letter-spacing: 0.06em;
}
.ccf-fusion {
  margin-left: 2cqw;
  padding: 0.4cqw 2cqw;
  border-radius: 2cqw;
  background: var(--color-info);
  color: var(--color-info-content);
  font-weight: 950;
  letter-spacing: 0.06em;
}
.ccf-art {
  position: absolute;
  inset: 0;
}
.ccf-head {
  transition:
    opacity 0.25s ease,
    transform 0.3s ease;
  position: absolute;
  top: 3.5cqw;
  left: 3.5cqw;
  right: 3.5cqw;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 1.6cqw;
  min-width: 0;
}
.ccf-stage {
  max-width: 100%;
  padding: 1cqw 2.6cqw;
  border-radius: 2.4cqw;
  background: #071a20d9;
  font-size: 6cqw;
  font-style: normal;
  font-weight: 900;
  line-height: 1.15;
  letter-spacing: 0.02em;
  color: var(--lv);
  overflow-wrap: anywhere;
}
.lv-3 .ccf-stage {
  color: #fff3c4;
  text-shadow: 0 0 2cqw #ffd76a;
}
/*
  Silas, 2026-12-08 PT: "Level should be on one or two rows between the play
  and dmg stat at top." Pips over "LV n", centred between the play icon and
  the stat beside it (armor on a fighter, the badge on a spell or trap).
*/
.ccf-level {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.6cqw;
  padding: 1cqw 2cqw;
  border-radius: 2.4cqw;
  background: #071a20d9;
  line-height: 1;
}
.ccf-pips {
  display: flex;
  gap: 1.4cqw;
}
.ccf-level i {
  width: 3.4cqw;
  height: 3.4cqw;
  transform: rotate(45deg);
  border: 0.6cqw solid #ffe6a6aa;
  background: transparent;
}
.ccf-level i.on {
  background: var(--lv);
  border-color: var(--lv);
  box-shadow: 0 0 2cqw var(--lv);
}
.ccf-level b {
  font-size: 4.6cqw;
  white-space: nowrap;
  font-weight: 900;
  letter-spacing: 0.08em;
  color: var(--lv);
}
.ccf-art :deep(img) {
  width: 100%;
  height: 100%;
  object-fit: cover;
}
.ccf-top {
  align-self: stretch;
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 2cqw;
}
.ccf-fighter-stats {
  --sc-armor-size: 14cqw;
  align-self: stretch;
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  align-items: center;
  gap: 1cqw;
}
.ccf-attack,
.ccf-toughness {
  padding: 1cqw 2cqw;
  border-radius: 2.4cqw;
  background: #071a20ee;
  font-size: 12cqw;
  font-weight: 950;
  line-height: 1.05;
  white-space: nowrap;
  font-variant-numeric: tabular-nums;
}
.ccf-attack {
  grid-area: 1 / 1;
  justify-self: start;
  color: #ffe6a6;
}
.ccf-toughness {
  grid-area: 1 / 2;
  justify-self: end;
  color: #ff9ea4;
}
.ccf-fighter-stats .ccf-cost {
  grid-area: 2 / 1;
  justify-self: start;
}
.ccf-fighter-stats .ccf-level {
  grid-area: 2 / 1 / 3 / 3;
  justify-self: center;
}
.ccf-armor {
  grid-area: 2 / 2;
  justify-self: end;
}
.ccf-badge {
  border-radius: 4cqw;
  padding: 1.6cqw 3.4cqw;
  font-size: 7.4cqw;
  font-weight: 950;
  font-style: normal;
  line-height: 1.1;
  white-space: nowrap;
  box-shadow: 0 2px 6px #0009;
  max-width: 100%;
}
.ccf-cost {
  display: inline-flex;
  align-items: center;
  gap: 2cqw;
  padding: 1.2cqw 2cqw;
  border-radius: 2.4cqw;
  background: #071a20ee;
}
.ccf-cost i {
  display: block;
  width: 8cqw;
  height: 12cqw;
  border: 0.8cqw solid #c9ee5a;
  border-radius: 2cqw;
  background: linear-gradient(160deg, #e8ff9a, #8fc23a);
  box-shadow: 0 0 2cqw #c9ee5a99;
}
/*
  Silas, 2026-12-08 PT: "The two play cards should have a different
  two-stacked card single icon in a different color." One icon, two cards
  fanned, in ember orange instead of two green pills.
*/
.ccf-cost i.ccf-cost-double {
  position: relative;
  margin-left: 2.4cqw;
  border-color: #ffb347;
  background: linear-gradient(160deg, #ffe0a3, #ff7a2f);
  box-shadow: 0 0 2cqw #ff9a3c99;
}
.ccf-cost i.ccf-cost-double::before {
  content: '';
  position: absolute;
  inset: -0.8cqw;
  border: 0.8cqw solid #ffb347;
  border-radius: 2cqw;
  background: linear-gradient(160deg, #ffc46b, #d9541a);
  transform: translate(-2.6cqw, -1.6cqw) rotate(-12deg);
  z-index: -1;
}
.ccf-cost:has(.ccf-cost-double) {
  isolation: isolate;
}
.ccf-badge {
  white-space: normal;
  background: #071a20ee;
  color: #ffe6a6;
}
.ccf-name {
  max-width: 100%;
  margin-top: 1cqw;
  padding: 0.6cqw 2.4cqw 1cqw;
  border-radius: 2.4cqw;
  background: #04141ac4;
  font-size: 8.8cqw;
  line-height: 1.08;
  font-weight: 900;
  text-align: left;
  color: #f7fdf9;
  text-shadow: 0 1px 2px #000;
}
.ccf-rules {
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  display: flex;
  flex-direction: column;
  gap: 1.8cqw;
  padding: 3.4cqw 5cqw 5cqw;
  border-top: 0.8cqw solid var(--lv);
  text-align: left;
  background: #04141af2;
  opacity: var(--rules-open, 0);
  transform: translateY(calc((1 - var(--rules-open, 0)) * 1.5rem));
  transition:
    opacity 0.3s ease 0.08s,
    transform 0.4s cubic-bezier(0.2, 0.9, 0.25, 1.12) 0.08s;
}
.ccf-rules small {
  font-size: 4.4cqw;
  font-weight: 850;
  letter-spacing: 0.12em;
  color: #b9f151;
}
.ccf-text {
  display: flex;
  flex-direction: column;
  gap: 1.2cqw;
  font-size: 6.4cqw;
  font-weight: 600;
  line-height: 1.28;
  color: #f2faf6;
}
.ccf-line {
  display: block;
}
.ccf-line.is-tap {
  margin: 0.6cqw -1.2cqw;
  padding: 0.6cqw 1.2cqw;
  border-radius: 1.6cqw;
  background: #d7ff8924;
  box-shadow: inset 0.8cqw 0 0 #d7ff89;
}
.ccf-line.is-tap .ccf-label {
  color: #d7ff89;
}
.ccf-tap {
  padding: 0.8cqw 2.4cqw;
  border-radius: 2.4cqw;
  border: 1px solid #d7ff89;
  background: #071a20e6;
  color: #d7ff89;
  font-size: 5.4cqw;
  font-style: normal;
  font-weight: 900;
  letter-spacing: 0.06em;
  line-height: 1.15;
}
.ccf-label {
  font-weight: 900;
  color: var(--lv);
}
.ccf-term {
  pointer-events: auto;
  cursor: help;
  text-decoration: underline dotted;
  text-underline-offset: 0.15em;
}
.ccf-glossary {
  position: absolute;
  z-index: 5;
  top: 4%;
  left: 4%;
  right: 4%;
  display: flex;
  flex-direction: column;
  gap: 0.35rem;
  padding: 0.55rem;
  border: 1px solid var(--lv);
  border-radius: 0.6rem;
  background: #071a20;
  color: #f2faf6;
  font-size: clamp(0.75rem, 6cqw, 1rem);
  line-height: 1.3;
  text-align: left;
  pointer-events: auto;
}
.ccf-glossary b {
  color: var(--lv);
}
.ccf-glossary small {
  font-size: 0.7em;
  opacity: 0.75;
}
.ccf-note {
  color: #ffe6a6;
  font-weight: 750;
}
.ccf-flavor {
  display: block;
  margin-top: 0.6cqw;
  padding-top: 1.8cqw;
  border-top: 1px solid #b9f15133;
  font-size: 5cqw;
  font-style: italic;
  line-height: 1.3;
  color: #a9c4ba;
}
.ccf.has-mode-toggle .ccf-rules {
  padding-bottom: max(10cqw, 2rem);
}
.ccf-power-icons {
  display: flex;
  flex-wrap: wrap;
  gap: 1.8cqw;
}
.ccf-power-icon {
  display: inline-grid;
  place-items: center;
  min-width: 12cqw;
  padding: 1cqw 2cqw;
  border: 1px solid var(--lv);
  border-radius: 2cqw;
  background: #071a20;
  color: var(--lv);
  font-size: 9cqw;
  font-weight: 900;
  line-height: 1.1;
}
.ccf-hand-head {
  align-items: stretch;
  gap: 1cqw;
}
.ccf-hand-top {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr);
  align-items: center;
  gap: 0.8cqw;
}
.ccf-hand-top .ccf-level {
  grid-area: 1 / 2;
  justify-self: center;
}
.ccf-hand-top .ccf-attack,
.ccf-hand-top .ccf-toughness {
  font-size: 10cqw;
  padding: 1cqw;
}
.ccf-hand-top .ccf-toughness,
.ccf-hand-right {
  grid-area: 1 / 3;
  justify-self: end;
}
.ccf-hand-left {
  grid-area: 1 / 1;
  justify-self: start;
}
.ccf-hand-top .ccf-power-icon {
  min-width: 0;
  max-width: 100%;
  padding: 0.6cqw 1cqw;
  font-size: 7cqw;
  white-space: nowrap;
}
.ccf-hand-head .ccf-name {
  margin-top: 0;
}
.ccf-hand-overflow {
  --sc-armor-size: 12cqw;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 1cqw;
}
.ccf-hand-overflow .ccf-peek-powers {
  flex: 1 1 0;
  min-width: 0;
}
.ccf-peek-powers {
  max-width: 100%;
  gap: 1cqw;
}
.ccf-peek-powers .ccf-power-icon {
  min-width: 0;
  padding: 0.6cqw 1.4cqw;
  font-size: 7cqw;
}
.ccf.is-icon-mode .ccf-head {
  gap: 1cqw;
}
.ccf.is-icon-mode .ccf-level {
  padding: 0.8cqw 1.8cqw;
}
.ccf.is-icon-mode .ccf-level b {
  display: none;
}
.ccf.is-icon-mode .ccf-rules {
  padding: 0 16cqw 3cqw 3.5cqw;
  border-top: 0;
  background: none;
  pointer-events: none;
}
.ccf.is-icon-mode .ccf-power-icons {
  gap: 1.4cqw;
}
.ccf.is-icon-mode .ccf-power-icon {
  min-width: 10cqw;
  padding: 0.8cqw 1.6cqw;
  background: #071a20c7;
  font-size: 7cqw;
  box-shadow: 0 2px 6px #0009;
  pointer-events: auto;
}
.ccf.is-icon-mode .ccf-mythic-chip {
  border-color: var(--color-warning);
  color: var(--color-warning);
}
.ccf.is-icon-mode .ccf-art-toggle {
  background: #04141ac7;
}
.ccf-art-toggle {
  position: absolute;
  right: 2cqw;
  bottom: 2cqw;
  z-index: 4;
  display: grid;
  place-items: center;
  width: max(1.75rem, 10cqw);
  height: max(1.75rem, 10cqw);
  padding: 0;
  border: 1px solid var(--lv);
  border-radius: 2cqw;
  background: #04141af2;
  color: var(--lv);
  font-size: max(1rem, 7cqw);
  font-weight: 900;
  cursor: pointer;
  pointer-events: auto;
}
.ccf-art-toggle:focus-visible {
  outline: 2px solid #fff;
  outline-offset: 2px;
}
@media (prefers-reduced-motion: reduce) {
  .ccf,
  .ccf-rules {
    transition-duration: 0.12s;
    transition-delay: 0ms;
  }
}
</style>
