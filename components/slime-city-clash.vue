<!-- Canonical Clash: two card plays, then an animated automatic alley-by-alley strike sweep. -->
<template>
  <section
    ref="clashRoot"
    class="clash"
    :class="{ 'log-open': logOpen, 'sc-large-combat': lab.largeCombatNumbers }"
    data-testid="slime-clash"
    aria-label="Slime City Clash"
  >
    <div class="clash-layout" :class="{ 'is-over': !!game.victor }">
      <div class="clash-stage">
        <button
          type="button"
          class="clash-exit"
          data-testid="clash-exit"
          :title="exitLabel"
          :aria-label="exitLabel"
          @click="leave"
        >
          ◀
        </button>
        <div
          class="clash-board"
          role="grid"
          aria-label="Five parallel combat lanes"
        >
          <SlimeCityArtwork
            class="clash-map-art"
            :image-id="slimeArtId('boards', 'pitworks-blackout')"
            alt="Overhead painting of the Pitworks arena floor"
            fallback="⚡"
            compact
          />
          <SlimeCityClashMoment :moment="spectacle" />
          <div class="clash-lane-numbers">
            <span v-for="lane in lanes" :key="lane">ALLEY {{ lane + 1 }}</span>
          </div>
          <template v-for="side in sides" :key="side">
            <div
              class="clash-row"
              :class="'is-' + side"
              role="row"
              :aria-label="
                side === 'enemy' ? 'Enemy fighters' : 'Your fighters'
              "
            >
              <button
                v-for="lane in lanes"
                :key="side + '-' + lane"
                type="button"
                class="clash-slot"
                :class="{
                  filled: !!unit(side, lane),
                  'forecast-danger':
                    forecast[unit(side, lane)?.uid ?? -1] === 'danger',
                  'forecast-advantage':
                    forecast[unit(side, lane)?.uid ?? -1] === 'advantage',
                  target: targetable(side, lane),
                  selected: selectedUnit === unit(side, lane)?.uid,
                  lunge: lunge?.side === side && lunge.lane === lane,
                  hit: floater(side, lane) !== null,
                  'tap-ready': tapReady(side, lane),
                }"
                :disabled="!targetable(side, lane) && !unit(side, lane)"
                :aria-label="
                  [
                    slotLabel(side, lane),
                    clashForecastLabel(forecast[unit(side, lane)?.uid ?? -1]),
                  ]
                    .filter(Boolean)
                    .join('. ')
                "
                :data-testid="'clash-' + side + '-' + lane"
                :data-clash-side="side"
                :data-clash-lane="lane"
                @click="clickSlot(side, lane)"
                @pointerenter="hoverSlot($event, side, lane)"
                @pointerleave="hoverUnit = null"
              >
                <SlimeCityTrapSlice :trap="trapAt(side, lane)" />
                <template v-if="unit(side, lane)">
                  <SlimeCityArtwork
                    :image-id="artFor(unit(side, lane)!)"
                    :alt="cardById(unit(side, lane)!.cardId).name"
                    :fallback="cardById(unit(side, lane)!.cardId).symbol"
                    compact
                  />
                  <span class="clash-numbers">
                    <b
                      :key="'atk-' + clashPower(game, unit(side, lane)!)"
                      class="clash-stat is-attack"
                      :aria-label="
                        clashPower(game, unit(side, lane)!) + ' attack'
                      "
                      ><i aria-hidden="true">⚔</i
                      >{{ clashPower(game, unit(side, lane)!) }}</b
                    >
                    <i
                      class="clash-stars"
                      :class="[
                        'lv-' + unit(side, lane)!.level,
                        { max: unit(side, lane)!.level >= 3 },
                      ]"
                      :aria-label="'Level ' + unit(side, lane)!.level"
                      >{{ '◆'.repeat(unit(side, lane)!.level) }}</i
                    >
                    <span class="clash-defense">
                      <b
                        :key="'hp-' + unit(side, lane)!.hp"
                        class="clash-stat is-life"
                        :class="{
                          low:
                            unit(side, lane)!.hp * 3 <= unit(side, lane)!.maxHp,
                        }"
                        :aria-label="unit(side, lane)!.hp + ' life'"
                        ><svg viewBox="0 0 24 22" aria-hidden="true">
                          <path
                            d="M12 21.2S1.6 14.9.4 8.4C-.5 3.8 2.6.5 6.3.5c2.4 0 4.3 1.3 5.7 3.3C13.4 1.8 15.3.5 17.7.5c3.7 0 6.8 3.3 5.9 7.9C22.4 14.9 12 21.2 12 21.2z"
                          /></svg
                        ><span>{{ unit(side, lane)!.hp }}</span></b
                      >
                      <SlimeCityArmorStat
                        :armor="unit(side, lane)!.armor"
                        :guard="unit(side, lane)!.guard"
                      />
                    </span>
                  </span>
                  <span class="clash-fighter-label">{{
                    cardById(unit(side, lane)!.cardId).name
                  }}</span>
                  <span class="clash-tags">
                    <SlimeCityAbilityIcon
                      v-for="keyword in unit(side, lane)!.keywords"
                      :key="keyword"
                      :term="keyword"
                      class="clash-tag"
                    />
                    <span
                      v-if="status(unit(side, lane)!)"
                      class="clash-status"
                      >{{ status(unit(side, lane)!) }}</span
                    >
                    <span
                      v-if="unit(side, lane)!.gear.length"
                      class="clash-gear"
                      >✦ {{ unit(side, lane)!.gear.length }}</span
                    >
                    <span
                      v-if="tapStage(unit(side, lane)!)"
                      class="clash-tag is-tap"
                      :class="{ ready: tapReady(side, lane) }"
                      :title="evoTapText(tapStage(unit(side, lane)!)!)"
                      :data-testid="
                        tapReady(side, lane) ? 'clash-tap-ready' : undefined
                      "
                      >{{
                        tapReady(side, lane)
                          ? '↷ TAP READY'
                          : unit(side, lane)!.attacked
                            ? '↷ USED'
                            : '↷ TAP'
                      }}</span
                    >
                  </span>
                  <SlimeCityLevelFrame :level="unit(side, lane)!.level" />
                  <SlimeCitySummoningSickness
                    v-if="!game.victor && clashSummoningSick(unit(side, lane)!)"
                  />
                </template>
                <span v-else class="clash-empty">{{
                  targetable(side, lane)
                    ? side === 'player'
                      ? 'PLAY HERE'
                      : 'TARGET'
                    : 'OPEN'
                }}</span>
                <span
                  v-if="floater(side, lane) !== null"
                  :key="'float-' + impactKey + side + lane"
                  class="clash-float"
                  >{{ floater(side, lane) }}</span
                >
              </button>
            </div>
          </template>
        </div>
        <div class="clash-hand-zone">
          <p class="clash-ticker" aria-live="polite">{{ ticker }}</p>
          <p
            v-if="rewardNote"
            class="clash-reward-note"
            aria-live="polite"
            data-testid="clash-reward-note"
          >
            {{ rewardNote }}
          </p>
        </div>
        <div
          v-if="choiceStages && selectedCard"
          class="clash-choice"
          role="radiogroup"
          aria-label="Choose this card's level three"
          data-testid="clash-choice"
        >
          <span class="clash-choice-label">CHOOSE ONE · LV 3</span>
          <button
            v-for="(st, i) in choiceStages"
            :key="st.title"
            type="button"
            role="radio"
            :aria-checked="evoPick === i"
            :class="{ on: evoPick === i }"
            :data-testid="'clash-choice-' + i"
            @click="evoPick = i === 1 ? 1 : 0"
          >
            <b>{{ st.title }}</b>
            <small>{{ clashCardText(selectedCard, 3, i === 1 ? 1 : 0) }}</small>
          </button>
        </div>
        <div class="clash-tray" aria-hidden="true" />
        <SlimeCityClashHand
          persistent
          :game="game"
          :held="heldIndex"
          :choice-pick="evoPick"
          :inspect="inspect"
          :back-frame="lab.cardBackFrame"
          @pick="onPick"
          @drop="onDrop"
        />
      </div>

      <aside class="clash-vs" aria-label="Versus">
        <div
          v-for="side in sides"
          :key="'boss-' + side"
          class="clash-boss"
          :class="[
            'is-' + side,
            'mood-' + mood(side),
            { hit: bossHit === side },
          ]"
          :data-testid="'clash-boss-' + side"
        >
          <button
            type="button"
            class="clash-portrait"
            :aria-label="'Inspect ' + teamOf(side).name + ' faction powers'"
            aria-haspopup="dialog"
            :data-testid="'clash-power-portrait-' + side"
            @click="powerSide = side"
          >
            <SlimeCityArtwork
              :key="side + mood(side)"
              :image-id="
                slimeArtId('bosses', teamOf(side).id + '/' + mood(side))
              "
              :fallback-image-id="slimeArtId('crews', teamOf(side).id)"
              :alt="teamOf(side).name + ' boss, ' + mood(side)"
              :fallback="teamOf(side).insignia"
              compact
            />
            <Transition name="clash-quip">
              <span
                v-if="quip(side)"
                :key="reactions[side].key"
                class="clash-quip"
                aria-live="polite"
                >{{ quip(side) }}</span
              >
            </Transition>
            <span
              v-if="bossHit === side"
              :key="'boss-' + side + '-' + impactKey"
              class="clash-float is-boss"
              >-{{ impact!.dealt }}</span
            >
          </button>
          <div class="clash-boss-info">
            <small
              >{{ side === 'enemy' ? 'RIVAL BOSS' : 'YOUR BOSS'
              }}<template v-if="allyOf(side)">
                · ALLY {{ allyOf(side)!.name }}</template
              ></small
            >
            <strong>{{ teamOf(side).name }}</strong>
            <span class="clash-health"
              ><i :style="{ width: healthWidth(side) }"
            /></span>
            <span class="clash-boss-line">
              <b class="clash-hp"
                >{{ Math.max(0, game.boss[side])
                }}<small>/ {{ clashBossCap(game, side) }}</small></b
              >
              <span
                class="clash-bank"
                :aria-label="
                  game.plays[side] +
                  ' of ' +
                  clashPlayLimit(game, side) +
                  ' card plays used'
                "
                ><i
                  v-for="n in clashPlayLimit(game, side)"
                  :key="n"
                  :class="{ used: n <= game.plays[side] }"
                />PLAYS</span
              >
            </span>
          </div>
        </div>

        <SlimeCityFactionPowerPopup
          v-if="powerSide !== null"
          :game="game"
          :side="powerSide"
          :own="powerSide === 'player'"
          :ready="powerReady"
          @close="powerSide = null"
          @activate="activatePortraitPower"
        />

        <div class="clash-vs-mid">
          <span class="clash-vs-badge" aria-hidden="true">VS</span>
          <span class="clash-phase">
            <small>ROUND {{ game.round }}</small>
            <strong>{{ phaseLabel }}</strong>
          </span>
          <button
            type="button"
            class="clash-log-toggle"
            :aria-expanded="logOpen"
            data-testid="clash-log-toggle"
            @click="logOpen = !logOpen"
          >
            LOG
          </button>
          <span
            v-if="tutorial || lab.clashLaunch.kind !== 'reward'"
            class="clash-kind"
            :class="'is-' + lab.clashLaunch.kind"
            data-testid="clash-kind"
            >{{ kindLabel }}</span
          >
        </div>

        <section
          v-if="logOpen"
          class="clash-log"
          aria-label="Battle log"
          data-testid="clash-log"
        >
          <h3>BATTLE LOG</h3>

          <ol ref="logList" class="kr-scroll">
            <li
              v-for="(entry, i) in logEntries"
              :key="i"
              :class="['is-' + entry.kind, { round: entry.newRound }]"
            >
              <small v-if="entry.newRound">ROUND {{ entry.round }}</small>
              <span>{{ entry.text }}</span>
            </li>
            <li v-if="!logEntries.length" class="is-empty">
              <span>Play a card to start the fight.</span>
            </li>
          </ol>
        </section>

        <div class="clash-console">
          <div class="clash-console-main">
            <div
              class="clash-console-row"
              :class="{ 'is-over': !!game.victor }"
            >
              <SlimeCityFactionPowerButton
                v-if="!game.victor"
                :game="game"
                side="player"
                @open="powerSide = 'player'"
              />
              <button
                v-if="backTarget"
                type="button"
                class="clash-reset clash-back"
                data-testid="clash-back"
                @click="goBack"
              >
                {{ backTarget }}
              </button>
              <button
                v-if="game.victor && !reportOpen && !tutorial"
                type="button"
                class="clash-reset"
                data-testid="clash-show-report"
                title="Meat earned and notes on this match"
                @click="reportOpen = true"
              >
                ★ REWARDS
              </button>
              <button
                v-if="
                  game.victor && lab.clashLaunch.kind !== 'tower' && !tutorial
                "
                type="button"
                class="clash-reset"
                data-testid="clash-restart"
                :title="
                  rewarded
                    ? 'A new CPU match for Meat'
                    : 'Start a new practice match'
                "
                :disabled="lab.progressBusy"
                @click="lab.playClashFormat(lab.clashLaunch.format)"
              >
                ↻ {{ rewarded ? 'PLAY FOR REWARDS' : 'REMATCH' }}
              </button>
              <template v-if="selectedTap?.lanes.length">
                <button
                  v-for="lane in selectedTap.lanes"
                  :key="'tap-lane-' + lane"
                  type="button"
                  class="clash-reset clash-tap"
                  :data-testid="'clash-tap-lane-' + lane"
                  :title="selectedTap.title + ' Alley ' + (lane + 1) + '.'"
                  @click="tapSelected(lane)"
                >
                  ↷{{ lane + 1 }}
                </button>
              </template>
              <button
                v-else-if="selectedTap"
                type="button"
                class="clash-reset clash-tap"
                data-testid="clash-tap"
                :title="selectedTap.title"
                :disabled="!canClashActivate(game, 'player', selectedTap.uid)"
                @click="tapSelected()"
              >
                ↷ TAP
              </button>
              <button
                v-else-if="readyTaps.length"
                type="button"
                class="clash-reset clash-tap"
                data-testid="clash-tap-hint"
                title="Fighters that can tap instead of striking this turn"
                @click="showReadyTap"
              >
                ↷ {{ readyTaps.length }} READY
              </button>
              <button
                v-for="step in selectedProwl"
                :key="'prowl-' + step.lane"
                type="button"
                class="clash-reset clash-tap clash-prowl"
                :data-testid="'clash-prowl-' + step.lane"
                :title="'Prowl into alley ' + (step.lane + 1)"
                @click="prowlSelected(step.lane)"
              >
                {{ step.label }}
              </button>
              <button
                v-if="!game.victor && !tutorial"
                type="button"
                class="clash-reset clash-undo"
                data-testid="clash-undo"
                title="Take back your last card or power this turn"
                :disabled="undoAt < 0"
                @click="undo"
              >
                ↶<span class="clash-undo-word"> UNDO</span>
              </button>
              <button
                v-if="!game.victor"
                type="button"
                class="clash-pass"
                data-testid="clash-pass"
                :title="
                  noLegalPlay
                    ? 'No playable card in this hand. Pass to continue the round.'
                    : 'Skip remaining card plays and send your crew in'
                "
                :class="{ ready: readyToFight }"
                :disabled="
                  (tutorial && !coach.allowsFight) ||
                  (!readyToFight &&
                    (busy ||
                      game.active !== 'player' ||
                      game.phase !== 'play' ||
                      !!game.victor))
                "
                @click="pass"
              >
                {{ noLegalPlay && !tutorial ? 'PASS' : 'FIGHT' }}
                <span aria-hidden="true">›</span>
              </button>
            </div>
          </div>
        </div>
      </aside>
    </div>
    <SlimeCityMatchReport
      v-if="game.victor && reportOpen"
      :state="game"
      :kind-label="kindLabel"
      :back-label="backTarget || 'BACK TO VS ›'"
      :can-rematch="lab.clashLaunch.kind !== 'tower'"
      @close="reportOpen = false"
      @rematch="rematchFromReport"
      @back="backFromReport"
    />
  </section>
</template>

<script setup lang="ts">
import { evoTapText } from '~/utils/slimeCity/evolutions/dsl'
import {
  computed,
  nextTick,
  onBeforeUnmount,
  onMounted,
  reactive,
  ref,
  shallowRef,
  watch,
  watchEffect,
} from 'vue'
import { slimeArtId, slimeCardArtId } from '~/utils/slimeCity/artManifest'
import {
  cardById,
  teamById,
  type Card,
  type Side,
  type TeamId,
} from '~/utils/slimeCity/prototypes'
import {
  CLASH_LANES,
  applyClashCommand,
  canClashPower,
  clashAutoPowerDue,
  canClashActivate,
  activateClash,
  clashTapLanes,
  canClashMove,
  moveClash,
  useClashPower,
  clashPlayLimit,
  canClashPlay,
  chooseClashCpu,
  clashBossCap,
  clashEffectivePlayCost,
  clashPower,
  clashLevel,
  clashCardText,
  clashUnitAt,
  createClash,
  replayClash,
  endClashTurn,
  nextClashStrike,
  clashSummoningSick,
  clashTapStage,
  passClash,
  playClash,
  strikeClash,
  type ClashState,
  type ClashStrike,
  type ClashUnit,
} from '~/utils/slimeCity/clash'
import { pvpCardRow, visibleClashTrapAt } from '~/utils/slimeCity/pvp'
import '~/assets/css/slime-city-gutter-glam.css'
import { useSlimeCityStore } from '~/stores/slimeCity'
import { useSlimeCitySoundStore } from '~/stores/slimeCitySound'
import { useSlimeCityTutorialStore } from '~/stores/slimeCityTutorial'
import {
  createTutorialClash,
  tutorialRivalCommand,
} from '~/utils/slimeCity/tutorial'
import {
  clashIsTense,
  clashSoundCues,
  clashSoundView,
} from '~/utils/slimeCity/sound'
import { bossQuip, type BossMood } from '~/utils/slimeCity/bossReactions'
import { factionPower } from '~/utils/slimeCity/factionPowers'
import {
  clashForecastLabel,
  forecastClash,
} from '~/utils/slimeCity/clashForecast'
import {
  clashEvolutionChoice,
  type EvoPick,
} from '~/utils/slimeCity/clashEvolutions'
import {
  clashSpectacle,
  type ClashSpectacle,
} from '~/utils/slimeCity/clashSpectacle'
import { CLASH_SPEED_PACE } from '~/stores/helpers/slimeCityClashPreference'
import { newPadMemory, readPad } from '~/utils/consoleInput'
import { runClashPadCommand } from '~/utils/slimeCity/clashGamepad'

const STRIKE_WINDUP_MS = 320
const STRIKE_SETTLE_MS = 560
const CPU_PLAY_MS = 520

/**
 * `tutorial` deals the rigged first fight (utils/slimeCity/tutorial): a
 * scripted rival, the coach's one allowed move at a time, and no report to
 * the reward store. It never pays and never saves.
 */
const props = defineProps<{ tutorial?: boolean }>()
const lab = useSlimeCityStore()
const sound = useSlimeCitySoundStore()
const coach = useSlimeCityTutorialStore()
const lanes = Array.from({ length: CLASH_LANES }, (_, lane) => lane)
const sides: Side[] = ['enemy', 'player']
/** Deal whatever match the store launched (practice, reward or bout). */
/** The exact setup this match was dealt from, so an undo can replay it. */
let dealtSetup = lab.clashSetup()
function dealt(): ClashState {
  if (props.tutorial) return createTutorialClash()
  dealtSetup = lab.clashSetup()
  // A resumed Tower or VS fight replays its saved moves onto the same deal.
  const resume = lab.clashLaunch.resume
  if (resume?.length) {
    try {
      return replayClash(
        dealtSetup.player,
        dealtSetup.enemy,
        dealtSetup.seed,
        resume,
        dealtSetup.options,
      )
    } catch {
      // A record that no longer replays falls back to a fresh deal.
    }
  }
  return createClash(
    dealtSetup.player,
    dealtSetup.enemy,
    dealtSetup.seed,
    dealtSetup.options,
  )
}
const game = shallowRef<ClashState>(dealt())
const forecast = computed(() => forecastClash(game.value))
let dealtLaunch = lab.clashLaunch.id
function teamOf(side: Side) {
  return teamById(game.value.teams[side])
}
function allyOf(side: Side) {
  const ally = game.value.allies?.[side]
  return ally ? teamById(ally) : null
}
const inBout = computed(() =>
  ['rival', 'contract', 'campaign', 'tower'].includes(lab.clashLaunch.kind),
)
const rewarded = computed(
  () => lab.progressLoaded && lab.clashLaunch.kind === 'reward',
)
const kindLabel = computed(() =>
  props.tutorial
    ? 'TUTORIAL'
    : {
        practice: 'VS CPU',
        reward: '',
        rival: 'JOURNEY BOUT',
        contract: 'JOURNEY CONTRACT',
        campaign: 'JOURNEY CHAPTER BOUT',
        tower: 'TOWER FIGHT',
      }[lab.clashLaunch.kind],
)
/** After a City or Story bout ends, head back to where it started. */
const backTarget = computed(() => {
  if (props.tutorial || !game.value.victor || !lab.clashResult) return ''
  const kind = lab.clashResult.kind
  if (kind === 'campaign') return 'BACK TO JOURNEY ›'
  if (kind === 'tower') return 'BACK TO TOWER ›'
  if (kind === 'rival' || kind === 'contract') return 'BACK TO JOURNEY MAP ›'
  return 'BACK TO VS ›'
})
/** Phones hide the mode tabs during a fight; this leads back out. */
const exitLabel = computed(() =>
  props.tutorial
    ? 'Leave the tutorial'
    : inBout.value
      ? lab.clashLaunch.kind === 'tower'
        ? 'Back to the Tower'
        : 'Back to the Journey'
      : 'Back to VS',
)
function leave(): void {
  if (props.tutorial) return coach.skip()
  const kind = lab.clashLaunch.kind
  if (kind === 'campaign') lab.showCampaign()
  else if (kind === 'tower') lab.showTower()
  else if (kind === 'rival' || kind === 'contract') lab.showCity()
  else lab.showVs()
}
function goBack(): void {
  if (lab.clashResult?.kind === 'campaign') lab.showCampaign()
  else if (lab.clashResult?.kind === 'tower') lab.showTower()
  else if (
    lab.clashResult?.kind === 'rival' ||
    lab.clashResult?.kind === 'contract'
  )
    lab.showCity()
  else lab.showVs()
}
/** Every server-issued match pays: PRACTICE and, signed in, every bout. */
const rewardNote = computed(() =>
  props.tutorial
    ? ''
    : lab.clashLaunch.rewardId && game.value.victor
      ? lab.progressBusy
        ? 'Verifying your match…'
        : lab.progressError || lab.progress.lastReward || ''
      : inBout.value && !game.value.victor
        ? lab.boutUnrewarded
        : '',
)
/** One general power in new matches; legacy duels keep their issued rules. */
const powerArmed = ref<TeamId | null>(null)
const powerSide = ref<Side | null>(null)
const heldIndex = ref<number | null>(null)
const selectedUnit = ref<number | null>(null)
const lunge = ref<{ side: Side; lane: number } | null>(null)
const impact = ref<ClashStrike | null>(null)
const impactKey = ref(0)
const spectacle = shallowRef<(ClashSpectacle & { key: number }) | null>(null)
let spectacleKey = 0
/** The OS asks for reduced motion; read on mount (media query). */
const osReducedMotion = ref(false)
/**
 * Delay multiplier for automatic beats. Read live so the in-play settings
 * gear changes the very next beat; reduced motion never runs slower than
 * the quick pace.
 */
const pace = computed(() => {
  const chosen = CLASH_SPEED_PACE[lab.clashSpeed] ?? 1
  return lab.reducedMotion || osReducedMotion.value
    ? Math.min(chosen, CLASH_SPEED_PACE.quick)
    : chosen
})
let timer: ReturnType<typeof setTimeout> | null = null

const busy = computed(
  () =>
    !game.value.victor &&
    (game.value.active === 'enemy' || game.value.phase === 'attack'),
)
function stopTimer(): void {
  if (timer) clearTimeout(timer)
  timer = null
}
/**
 * Boss reactions: a boss winces when its life or a fighter falls and the
 * other boss gloats; the match result holds each face until a rematch.
 */
const reactions = reactive<Record<Side, { mood: BossMood; key: number }>>({
  player: { mood: 'ready', key: 0 },
  enemy: { mood: 'ready', key: 0 },
})
const reactionTimers: Partial<Record<Side, ReturnType<typeof setTimeout>>> = {}
function react(side: Side, mood: BossMood): void {
  clearTimeout(reactionTimers[side])
  reactions[side] = { mood, key: reactions[side].key + 1 }
  reactionTimers[side] = setTimeout(() => {
    if (!game.value.victor)
      reactions[side] = { mood: 'ready', key: reactions[side].key }
  }, 1700)
}
function resetReactions(): void {
  for (const side of sides) {
    clearTimeout(reactionTimers[side])
    reactions[side] = { mood: 'ready', key: 0 }
  }
}
function mood(side: Side): BossMood {
  const victor = game.value.victor
  if (victor && victor !== 'draw') return victor === side ? 'gloat' : 'beaten'
  return reactions[side].mood
}
function quip(side: Side): string {
  return reactions[side].key ? bossQuip(teamOf(side).id, mood(side)) : ''
}
function reactTo(prev: ClashState, next: ClashState): void {
  if (next.victor && !prev.victor) {
    if (next.victor !== 'draw') {
      react(next.victor, 'gloat')
      react(next.victor === 'player' ? 'enemy' : 'player', 'beaten')
    }
    return
  }
  const hurt = sides.filter(
    (side) =>
      next.boss[side] < prev.boss[side] ||
      (next.fallen?.[side]?.length ?? 0) > (prev.fallen?.[side]?.length ?? 0),
  )
  for (const side of sides) {
    if (hurt.includes(side)) react(side, 'hit')
    else if (hurt.length) react(side, 'gloat')
  }
}
/** Every flourish is derived from the same committed command as the game. */
function commit(next: ClashState): number {
  const cue = clashSpectacle(game.value, next)
  reactTo(game.value, next)
  sound.cue(
    clashSoundCues(clashSoundView(game.value), clashSoundView(next), 'player'),
  )
  game.value = next
  if (!cue) return 0
  spectacle.value = { ...cue, key: ++spectacleKey }
  return cue.grade === 'legend' ? 1550 : cue.grade === 'feature' ? 1100 : 0
}
function schedule(ms: number): void {
  stopTimer()
  timer = setTimeout(
    () => {
      timer = null
      advance()
    },
    Math.round(ms * pace.value),
  )
}
/** One beat of the automatic flow: rival card plays, then each alley strike. */
function advance(): void {
  const s = game.value
  if (s.victor) {
    lunge.value = null
    return
  }
  if (props.tutorial && coach.hold) return
  if (s.phase === 'attack') {
    const lane = nextClashStrike(s, s.active)
    if (lane < 0) {
      lunge.value = null
      impact.value = null
      commit(endClashTurn(s, s.active))
      if (busy.value) schedule(CPU_PLAY_MS)
      return
    }
    if (lunge.value?.side !== s.active || lunge.value.lane !== lane) {
      impact.value = null
      lunge.value = { side: s.active, lane }
      schedule(STRIKE_WINDUP_MS)
      return
    }
    const flourish = commit(strikeClash(s, s.active))
    impact.value = game.value.strike
    impactKey.value++
    schedule(Math.max(STRIKE_SETTLE_MS, flourish))
    return
  }
  if (s.active !== 'enemy') return
  const move = props.tutorial ? tutorialRivalCommand(s) : chooseClashCpu(s)
  if (!move) return
  const flourish = commit(applyClashCommand(s, move))
  schedule(Math.max(CPU_PLAY_MS, flourish))
}
function kick(delay = 0): void {
  if (busy.value && !timer) schedule(Math.max(CPU_PLAY_MS, delay))
}
function newMatch(): void {
  stopTimer()
  heldIndex.value = null
  selectedUnit.value = null
  lunge.value = null
  impact.value = null
  spectacle.value = null
  powerArmed.value = null
  hoverUnit.value = null
  resetReactions()
  dealtLaunch = lab.clashLaunch.id
  game.value = dealt()
  sound.cue('bell')
  if (game.value.victor) lab.settleClash(dealtLaunch, game.value)
}
watch(
  () => lab.clashLaunch.id,
  () => {
    if (!props.tutorial) newMatch()
  },
)
// Changing crews mid-practice deals a new match for the new crew.
watch(
  () => lab.activeTeam,
  () => {
    if (!inBout.value && !props.tutorial) lab.playClashFormat()
  },
)
// Each Tower move is kept on this device so a reload resumes the fight.
watch(
  () => game.value.commands.length,
  () => {
    if (!props.tutorial)
      lab.recordClashCommands(dealtLaunch, game.value.commands)
  },
)
// Every finished match reports to the store once: City, Story or rewards.
// The tutorial reports to its coach instead, and never to rewards.
watch(
  () => game.value.victor,
  (victor) => {
    if (victor && !props.tutorial) lab.settleClash(dealtLaunch, game.value)
  },
)
if (props.tutorial) {
  watch(game, (s) => coach.observe(s), { immediate: true })
  watch(
    () => coach.hold,
    (held) => {
      if (!held && !readyToFight.value) kick()
    },
  )
}
/**
 * The reward screen rises a beat after the final blow, so the knockout and
 * the bosses' reactions land first. SEE BOARD hides it; ★ REWARDS reopens.
 */
const reportOpen = ref(false)
let reportTimer: ReturnType<typeof setTimeout> | null = null
watch(
  () => game.value.victor,
  (victor) => {
    if (reportTimer) clearTimeout(reportTimer)
    reportTimer = null
    if (!victor || props.tutorial) {
      reportOpen.value = false
      return
    }
    reportTimer = setTimeout(() => {
      if (game.value.victor) reportOpen.value = true
    }, 1400)
  },
)
onBeforeUnmount(() => {
  if (reportTimer) clearTimeout(reportTimer)
})
/**
 * Unlock reveals wait for the match and its report: they play once the
 * report has been closed (or the board is left).
 */
const reportClosed = ref(false)
watch(
  () => game.value.victor,
  () => {
    reportClosed.value = false
  },
)
watch(reportOpen, (open, was) => {
  if (was && !open) reportClosed.value = true
})
watchEffect(() =>
  lab.setRevealHold(
    props.tutorial || !game.value.victor || !reportClosed.value,
  ),
)
onBeforeUnmount(() => lab.setRevealHold(false))
function rematchFromReport(): void {
  reportOpen.value = false
  lab.playClashFormat(lab.clashLaunch.format)
}
function backFromReport(): void {
  reportOpen.value = false
  goBack()
}
onMounted(() => {
  lab.hydrateAutoPower()
  osReducedMotion.value = !!window.matchMedia?.(
    '(prefers-reduced-motion: reduce)',
  ).matches
  sound.cue('bell')
  // A resumed record that already ends the fight settles it at once.
  if (game.value.victor && !props.tutorial)
    lab.settleClash(dealtLaunch, game.value)
})
onBeforeUnmount(() => {
  stopTimer()
  resetReactions()
  sound.setTense(false)
})

// Gamepad: D-pad/stick move focus across Clash's buttons, A presses, Start
// fights, LB/RB step the hand, B closes the report (utils/slimeCity/clashGamepad).
const clashRoot = ref<HTMLElement | null>(null)
const padMemory = newPadMemory()
let padFrame = 0
function pollClashPads(timestamp: number): void {
  padFrame = 0
  const root = clashRoot.value
  if (!root?.isConnected) return
  const pads = navigator.getGamepads?.() ?? []
  const pad = pads.find((p) => !!p)
  if (!pad) return
  for (const command of readPad(pad, padMemory, timestamp))
    runClashPadCommand(root, command)
  padFrame = window.requestAnimationFrame(pollClashPads)
}
function onClashGamepadConnected(): void {
  if (!padFrame) padFrame = window.requestAnimationFrame(pollClashPads)
}
onMounted(() => {
  window.addEventListener('gamepadconnected', onClashGamepadConnected)
  if ((navigator.getGamepads?.() ?? []).some((p) => !!p))
    onClashGamepadConnected()
})
onBeforeUnmount(() => {
  window.removeEventListener('gamepadconnected', onClashGamepadConnected)
  if (padFrame) window.cancelAnimationFrame(padFrame)
  padFrame = 0
})
watch(
  () => clashIsTense(game.value.boss, game.value.victor),
  (tense) => sound.setTense(tense),
  { immediate: true },
)

/** Silas, 2026-11-10 PT: "we should be able to see a log of an active game". */
const logOpen = ref(false)
const logList = ref<HTMLOListElement | null>(null)
const logEntries = computed(() =>
  game.value.log.slice(-80).map((entry, i, all) => ({
    ...entry,
    newRound: i === 0 || all[i - 1]!.round !== entry.round,
  })),
)
watch(
  () => [game.value.log.length, logOpen.value],
  async () => {
    await nextTick()
    const list = logList.value
    if (list) list.scrollTop = list.scrollHeight
  },
)

const selectedCard = computed<Card | null>(() => {
  const id =
    heldIndex.value === null ? null : game.value.hands.player[heldIndex.value]
  return id ? cardById(id) : null
})
/** The selected fighter's real on-demand ability, not a passive combat trigger. */
function tapStage(u: ClashUnit) {
  return clashTapStage(u)
}
/**
 * Silas, 2026-12-01 PT: "We still aren't playing well with tap effects." A
 * fighter that can tap right now glows on the board, so the choice between
 * its strike and its ability is visible without selecting it first.
 */
function tapReady(side: Side, lane: number): boolean {
  const fighter = unit(side, lane)
  return (
    side === 'player' &&
    !!fighter &&
    canClashActivate(game.value, 'player', fighter.uid)
  )
}
const readyTaps = computed(() =>
  game.value.units
    .filter(
      (u) =>
        u.side === 'player' && canClashActivate(game.value, 'player', u.uid),
    )
    .sort((a, b) => a.lane - b.lane),
)
function showReadyTap(): void {
  const first = readyTaps.value[0]
  if (!first) return
  heldIndex.value = null
  selectedUnit.value = first.uid
}
const selectedTap = computed(() => {
  const fighter = game.value.units.find(
    (u) => u.uid === selectedUnit.value && u.side === 'player',
  )
  const stage = fighter && tapStage(fighter)
  return fighter && stage
    ? {
        uid: fighter.uid,
        title: evoTapText(stage),
        lanes: clashTapLanes(game.value, 'player', fighter.uid),
      }
    : null
})
const selectedProwl = computed(() => {
  const fighter = game.value.units.find(
    (u) => u.uid === selectedUnit.value && u.side === 'player',
  )
  if (!fighter) return []
  return [fighter.lane - 1, fighter.lane + 1]
    .filter((lane) => canClashMove(game.value, 'player', fighter.uid, lane))
    .map((lane) => ({
      lane,
      label: lane < fighter.lane ? '◀ PROWL' : 'PROWL ▶',
    }))
})
function prowlSelected(lane: number): void {
  if (selectedUnit.value === null) return
  const next = moveClash(game.value, 'player', selectedUnit.value, lane)
  if (next === game.value) return
  commit(next)
}
function tapSelected(lane?: number): void {
  if (!selectedTap.value) return
  const next = activateClash(game.value, 'player', selectedTap.value.uid, lane)
  if (next === game.value) return
  commit(next)
}
/** A held choose-one level three: its two options, and the one picked. */
const evoPick = ref<EvoPick>(0)
const choiceStages = computed(() =>
  selectedCard.value
    ? clashEvolutionChoice(
        selectedCard.value.id,
        clashLevel(game.value, 'player', selectedCard.value.id),
      )
    : undefined,
)
watch(heldIndex, () => {
  evoPick.value = 0
})
const resultText = computed(() =>
  game.value.victor === 'player'
    ? 'YOU WIN!'
    : game.value.victor === 'enemy'
      ? 'RIVAL WINS'
      : 'DRAW',
)
const noLegalPlay = computed(
  () =>
    game.value.active === 'player' &&
    game.value.phase === 'play' &&
    !game.value.hands.player.some((id) =>
      lanes.some((lane) => canClashPlay(game.value, 'player', id, lane)),
    ),
)
const phaseLabel = computed(() => {
  const s = game.value
  if (s.victor) return resultText.value
  if (s.phase === 'attack')
    return s.active === 'player' ? 'YOUR CREW STRIKES' : 'RIVAL STRIKES'
  if (s.active === 'enemy') return 'RIVAL PLAYING'
  if (powerArmed.value)
    return factionPower(powerArmed.value).name.toUpperCase() + ': PICK AN ALLEY'
  if (noLegalPlay.value) return 'NO LEGAL PLAY · PASS TO CONTINUE'
  return s.plays.player === 0
    ? s.round === 1
      ? 'OPENING TURN: PLAY ONE CARD'
      : 'PLAY UP TO TWO CARDS'
    : 'ONE MORE PLAY, THEN FIGHT'
})
const bossHit = computed<Side | null>(() =>
  impact.value?.target === 'boss' && impact.value.dealt > 0
    ? impact.value.side === 'player'
      ? 'enemy'
      : 'player'
    : null,
)
/** A mouse over a fighter previews its full card, docked away from it. */
const hoverUnit = ref<number | null>(null)
function hoverSlot(event: PointerEvent, side: Side, lane: number): void {
  if (event.pointerType !== 'mouse') return
  hoverUnit.value = unit(side, lane)?.uid ?? null
}
const inspect = computed<{
  id: string
  liveStats: { attack: number; hp: number; maxHp: number }
  level: number
  pick?: EvoPick
  hover?: boolean
  dock?: 'left' | 'right'
} | null>(() => {
  // A clicked fighter stays pinned with its level tabs; hover previews
  // only while nothing is pinned (Silas, 2026-11-10 PT: "if a user clicks on
  // the card rather than hovers, we should get the evolution").
  const pinned = game.value.units.find((v) => v.uid === selectedUnit.value)
  const hovered =
    pinned || heldIndex.value !== null
      ? undefined
      : game.value.units.find((v) => v.uid === hoverUnit.value)
  const u = pinned ?? hovered
  if (!u) return null
  return {
    id: u.cardId,
    level: u.level,
    pick: u.evoChoice ?? 0,
    hover: !pinned && !!hovered,
    dock: u.lane >= 2 ? 'left' : 'right',
    liveStats: {
      attack: clashPower(game.value, u),
      hp: u.hp,
      maxHp: u.maxHp,
    },
  }
})
const ticker = computed(() =>
  busy.value || game.value.victor
    ? (game.value.log[game.value.log.length - 1]?.text ?? '')
    : '',
)

function unit(side: Side, lane: number): ClashUnit | undefined {
  return clashUnitAt(game.value, side, lane)
}
function artFor(u: ClashUnit): number | null {
  // A deployed fighter IS its card. Show the full card painting (or its
  // curated evolution painting), not the old cropped reaction-face token.
  // This also avoids a level-two fighter silently showing level-one token art.
  return slimeCardArtId(u.cardId, u.level, u.evoChoice ?? 0)
}
function healthWidth(side: Side): string {
  return (
    Math.max(
      0,
      (game.value.boss[side] / clashBossCap(game.value, side)) * 100,
    ) + '%'
  )
}
function status(u: ClashUnit): string {
  if (u.rooted) return 'STUN'
  return ''
}
function playableNow(id: string): boolean {
  const s = game.value
  return (
    !busy.value &&
    !s.victor &&
    s.active === 'player' &&
    s.phase === 'play' &&
    clashEffectivePlayCost(s, 'player', cardById(id)) + s.plays.player <=
      clashPlayLimit(s, 'player')
  )
}
function allowedSide(card: Card, side: Side): boolean {
  return side === (pvpCardRow(card) === 'own' ? 'player' : 'enemy')
}
function trapAt(side: Side, lane: number) {
  return visibleClashTrapAt(game.value.traps, 'player', side, lane)
}
/** A power can fire now (for a targeted power: at some fighter). */
function powerReady(team: TeamId): boolean {
  return (
    !props.tutorial &&
    !busy.value &&
    lanes.some((lane) => canClashPower(game.value, 'player', lane, team))
  )
}
function activatePortraitPower(team: TeamId): void {
  if (!powerReady(team)) return
  powerSide.value = null
  firePower(team)
}
function firePower(team: TeamId): void {
  if (!powerReady(team)) return
  heldIndex.value = null
  selectedUnit.value = null
  if (factionPower(team).target === 'none') {
    commit(useClashPower(game.value, 'player', 0, team))
    powerArmed.value = null
    return
  }
  powerArmed.value = powerArmed.value === team ? null : team
}
watch(
  () => clashAutoPowerDue(game.value, 'player', lab.autoPowerTeams, powerReady),
  (team) => {
    if (!team) return
    powerSide.value = null
    firePower(team)
  },
)
function targetable(side: Side, lane: number): boolean {
  const armed = powerArmed.value
  if (armed)
    return (
      side === (factionPower(armed).target === 'own' ? 'player' : 'enemy') &&
      canClashPower(game.value, 'player', lane, armed)
    )
  const card = selectedCard.value
  if (!card || !playableNow(card.id)) return false
  if (props.tutorial && !coach.allowsPlay(card.id, side, lane)) return false
  return (
    allowedSide(card, side) && canClashPlay(game.value, 'player', card.id, lane)
  )
}
function floater(side: Side, lane: number): string | null {
  const hit = impact.value
  if (!hit || hit.lane !== lane) return null
  if (side === hit.side)
    return hit.returned > 0 || hit.attackerFell
      ? (hit.trap ? 'TRAP -' : '-') + hit.returned
      : null
  if (hit.target !== 'unit') return null
  return hit.dealt > 0 ? '-' + hit.dealt : 'BLOCK'
}
function onPick(index: number | null): void {
  powerArmed.value = null
  selectedUnit.value = null
  heldIndex.value = index
}
function onDrop(index: number, side: Side, lane: number): void {
  heldIndex.value = index
  if (targetable(side, lane)) clickSlot(side, lane)
}
function slotLabel(side: Side, lane: number): string {
  const u = unit(side, lane)
  return (
    (side === 'player' ? 'Your ' : 'Enemy ') +
    'alley ' +
    (lane + 1) +
    (u ? ': ' + cardById(u.cardId).name + ', ' + u.hp + ' health' : ': empty') +
    (trapAt(side, lane)
      ? ', your armed trap: ' + cardById(trapAt(side, lane)!.cardId).name
      : '') +
    (u && !game.value.victor && clashSummoningSick(u)
      ? ', does not attack on its first turn'
      : '') +
    (targetable(side, lane) ? ', playable target' : '')
  )
}
function clickSlot(side: Side, lane: number): void {
  if (powerArmed.value) {
    if (targetable(side, lane)) {
      commit(useClashPower(game.value, 'player', lane, powerArmed.value))
      powerArmed.value = null
      selectedUnit.value = null
    }
    return
  }
  const card = selectedCard.value
  if (card && targetable(side, lane)) {
    const next = playClash(game.value, 'player', card.id, lane, evoPick.value)
    if (next === game.value) return
    const flourish = commit(next)
    heldIndex.value = null
    selectedUnit.value = null
    // Your last play holds here until FIGHT, so it can still be undone.
    if (!readyToFight.value) kick(flourish)
    return
  }
  const targetUnit = unit(side, lane)
  if (targetUnit) {
    heldIndex.value = null
    selectedUnit.value =
      selectedUnit.value === targetUnit.uid ? null : targetUnit.uid
  }
}
/**
 * Silas, 2026-11-10 PT: "there should be an undo button if you are still on
 * the same round". Your last card or power this turn, while you are still
 * choosing plays: the match replays from its deal without it, so the same
 * seed gives the same draws, and a reward transcript never sees it.
 */
/**
 * Your last allowed play ends the play phase in the engine; the sweep waits
 * for FIGHT instead of starting at once, so that play can still be undone.
 */
const readyToFight = computed(() => {
  const s = game.value
  if (s.victor || s.active !== 'player' || s.phase !== 'attack') return false
  const last = s.commands.at(-1)
  return last?.t === 'play' && last.side === 'player'
})
const undoAt = computed(() => {
  const s = game.value
  if (
    s.victor ||
    s.active !== 'player' ||
    !(readyToFight.value || (s.phase === 'play' && !busy.value))
  )
    return -1
  for (let i = s.commands.length - 1; i >= 0; i--) {
    const c = s.commands[i]!
    if (c.t === 'end' || c.t === 'pass' || c.t === 'strike') return -1
    if (
      c.side === 'player' &&
      (c.t === 'play' ||
        c.t === 'power' ||
        c.t === 'activate' ||
        c.t === 'move')
    )
      return i
  }
  return -1
})
function undo(): void {
  const at = undoAt.value
  if (at < 0) return
  stopTimer()
  game.value = replayClash(
    dealtSetup.player,
    dealtSetup.enemy,
    dealtSetup.seed,
    game.value.commands.slice(0, at),
    dealtSetup.options,
  )
  heldIndex.value = null
  selectedUnit.value = null
  hoverUnit.value = null
  powerArmed.value = null
  lunge.value = null
  impact.value = null
  spectacle.value = null
}
function pass(): void {
  if (props.tutorial && !coach.allowsFight) return
  if (readyToFight.value) {
    heldIndex.value = null
    kick()
    return
  }
  if (busy.value || game.value.active !== 'player' || game.value.victor) return
  commit(passClash(game.value, 'player'))
  heldIndex.value = null
  kick()
}
</script>

<style scoped>
/*
  Silas, 2026-11-10 PT: the board owns the screen; the boss portraits, life,
  card plays, hand button, controls and battle log form ONE versus console
  beside it (a rail on wide screens, top and bottom strips on narrow ones).
*/
.clash {
  --ink: #ecf9fc;
  --neon: #b9f151;
  position: relative;
  width: 100%;
  height: 100%;
  min-height: 0;
  overflow: clip;
  box-sizing: border-box;
  color: var(--ink);
  background:
    radial-gradient(ellipse at 50% 5%, #265049bb, transparent 60%), #071115;
  font-family: inherit;
  container: clash / size;
}
.clash-layout {
  --rail: clamp(15rem, 24cqw, 21rem);
  position: relative;
  height: 100%;
  display: grid;
  grid-template-columns: minmax(0, 1fr) var(--rail);
  gap: 0.35rem;
  padding: 0.3rem;
  box-sizing: border-box;
}
.clash button {
  cursor: pointer;
  color: inherit;
  font: inherit;
}
.clash button:disabled {
  cursor: default;
  opacity: 0.58;
}

/* ---------- Board ---------- */
.clash-stage {
  position: relative;
  min-width: 0;
  min-height: 0;
  display: flex;
  flex-direction: column;
}
.clash-board {
  position: relative;
  isolation: isolate;
  flex: 1 1 auto;
  min-height: 0;
  display: flex;
  flex-direction: column;
  gap: 0.18rem;
  padding: clamp(0.2rem, 0.6vw, 0.45rem);
  border-radius: 0.8rem;
  border: 1px solid #38877a77;
  background: #101e23;
}
.clash-map-art {
  position: absolute;
  inset: 0;
  z-index: 0;
  margin: 0;
  opacity: 0.86;
  pointer-events: none;
}
.clash-map-art :deep(img) {
  width: 100%;
  height: 100%;
  object-fit: cover;
  border-radius: 0.8rem;
}
.clash-lane-numbers,
.clash-row {
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: clamp(0.12rem, 0.5vw, 0.3rem);
}
.clash-lane-numbers {
  flex: none;
  position: relative;
  z-index: 1;
}
.clash-lane-numbers span {
  text-align: center;
  font-size: 0.59rem;
  letter-spacing: 0.08em;
  color: #fff0c7;
  text-shadow: 0 1px 4px #06121d;
}
.clash-row {
  position: relative;
  z-index: 1;
  flex: 1;
  min-height: 0;
}
.clash-row:has(.lunge) {
  z-index: 3;
}
/* ---------- Fighter tokens ---------- */
.clash-slot {
  position: relative;
  min-width: 0;
  min-height: 0;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  border: 1px dashed #d6e8d266;
  border-radius: 0.45rem;
  background: #06171f31;
  backdrop-filter: brightness(0.94);
  container-type: size;
  transition:
    border-color 0.15s,
    box-shadow 0.15s;
}
.clash-row.is-enemy .clash-slot {
  background: #301a2a46;
}
.clash-slot.filled {
  background-image: radial-gradient(ellipse at 50% 40%, #31545b, #081a25 80%);
  border-style: solid;
  border-color: #83c4ae88;
}
.clash-row.is-enemy .clash-slot.filled {
  border-color: #dc9cb088;
}
.clash-slot.filled:hover {
  border-color: #fff;
}
.clash-slot.target {
  border: 2px solid var(--neon);
  box-shadow:
    inset 0 0 18px #b9f13c40,
    0 0 11px #b9f13c40;
}
.clash-slot.selected {
  border-color: #fff;
  box-shadow: 0 0 0 2px #ffffff88;
}
.clash-slot > :deep(.slime-art) {
  position: absolute;
  inset: 0;
  margin: 0;
}
.clash-slot :deep(img) {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: contain;
  object-position: center;
  opacity: 1;
}
.clash-numbers {
  --stat: clamp(1.7rem, 36cqmin, 4.8rem);
  position: absolute;
  top: 0.2rem;
  left: 0.2rem;
  right: 0.2rem;
  z-index: 2;
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  pointer-events: none;
}
.clash-defense {
  --sc-armor-size: calc(var(--stat) * 0.63);
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.12rem;
}
.clash-stat {
  position: relative;
  display: grid;
  place-items: center;
  width: var(--stat);
  height: var(--stat);
  font-size: calc(var(--stat) * 0.65);
  font-weight: 1000;
  font-style: italic;
  line-height: 1;
  font-variant-numeric: tabular-nums;
  color: #fff;
  -webkit-text-stroke: calc(var(--stat) * 0.03) #1b0b04;
  paint-order: stroke fill;
  text-shadow:
    0 2px 0 #0009,
    0 0 6px #000a;
  animation: clash-stat-pop 0.42s cubic-bezier(0.2, 1.6, 0.4, 1);
}
.clash-stat.is-attack {
  clip-path: polygon(50% 0, 100% 18%, 100% 66%, 50% 100%, 0 66%, 0 18%);
  background:
    radial-gradient(circle at 35% 25%, #fff7c9 0 12%, transparent 40%),
    linear-gradient(160deg, #ffe07a, #f59a1b 55%, #9c4a06);
}
.clash-stat.is-attack::before {
  content: '';
  position: absolute;
  inset: 8%;
  clip-path: inherit;
  border: 0;
  background: linear-gradient(160deg, #ffcf4d00, #6b2f0055);
}
.clash-stat.is-attack i {
  position: absolute;
  right: 6%;
  bottom: 14%;
  font-size: 0.34em;
  font-style: normal;
  -webkit-text-stroke: 0;
  opacity: 0.8;
}
.clash-stat.is-life svg {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  overflow: visible;
  filter: drop-shadow(0 2px 2px #000a);
}
.clash-stat.is-life path {
  fill: #ff4f6d;
  stroke: #3a0612;
  stroke-width: 1.1;
}
.clash-stat.is-life span {
  position: relative;
  margin-top: -8%;
}
.clash-stat.is-life.low path {
  fill: #a8203c;
  animation: clash-heartbeat 0.9s ease-in-out infinite;
  transform-origin: 50% 55%;
}
.clash-fighter-label {
  position: absolute;
  bottom: 0;
  left: 0;
  right: 0;
  z-index: 1;
  padding: 0.6rem 0.25rem 0.25rem;
  font-size: clamp(0.5rem, 11cqmin, 0.85rem);
  line-height: 1.05;
  font-weight: 850;
  text-align: center;
  color: #fff;
  background: linear-gradient(transparent, #030e14ec 55%);
  text-shadow: 0 1px 2px #000;
  pointer-events: none;
}
.clash-stars {
  display: block;
  font-style: normal;
  font-size: 0.85em;
  letter-spacing: 0.1em;
  color: #8af2c2;
}
.clash-stars.lv-2 {
  color: #b9adff;
  text-shadow: 0 0 6px #3fd6ff;
}
.clash-stars.max {
  color: #ffd34d;
  text-shadow: 0 0 6px #ff5fa2;
}
.clash-tags {
  position: absolute;
  left: 0.2rem;
  right: 0.2rem;
  bottom: calc(clamp(0.5rem, 11cqmin, 0.85rem) * 2.4 + 0.6rem);
  z-index: 1;
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 0.15rem;
  pointer-events: none;
}
.clash-status,
.clash-gear,
.clash-tag {
  font-size: clamp(0.5rem, 8cqmin, 0.68rem);
  font-weight: 900;
  letter-spacing: 0.05em;
  padding: 0.1rem 0.3rem;
  border-radius: 0.25rem;
  background: #03141af0;
  color: #d7ff89;
}
.clash-tag.is-tap.ready {
  background: #d7ff89;
  color: #03141a;
  box-shadow: 0 0 0.6rem #d7ff89aa;
}
.clash-slot.tap-ready {
  box-shadow:
    0 0 0 2px #d7ff89,
    0 0 1rem #d7ff8988;
  animation: clash-tap-ready 1.6s ease-in-out infinite;
}
@keyframes clash-tap-ready {
  50% {
    box-shadow:
      0 0 0 2px #d7ff89,
      0 0 0.3rem #d7ff8944;
  }
}
@media (prefers-reduced-motion: reduce) {
  .clash-slot.tap-ready {
    animation: none;
  }
}
.clash-empty {
  color: #c6dcd4;
  font-size: clamp(0.5rem, 0.85vw, 0.72rem);
  letter-spacing: 0.06em;
  font-weight: 750;
  text-shadow: 0 1px 3px #000;
}
.clash-row.is-player .clash-empty {
  position: absolute;
  top: 14%;
}

/* ---------- Hand zone: the ticker floats over the board ---------- */
.clash-hand-zone {
  position: relative;
  height: 0;
  pointer-events: none;
}
.clash-ticker,
.clash-reward-note {
  position: absolute;
  bottom: 0.6rem;
  left: 50%;
  z-index: 5;
  width: max-content;
  max-width: min(80%, 30rem);
  margin: 0;
  padding: 0.3rem 0.65rem;
  border-radius: 0.5rem;
  background: #06151de8;
  transform: translateX(-50%);
  text-align: center;
  font-size: clamp(0.7rem, 1.6vw, 0.9rem);
  font-weight: 750;
  line-height: 1.3;
  color: #c9e3dc;
}
.clash-ticker:empty {
  display: none;
}
.clash-reward-note {
  bottom: 2.6rem;
  font-size: 0.7rem;
  font-weight: 800;
  color: #ffe9a8;
}

/* ---------- Versus console ---------- */
.clash-vs {
  min-width: 0;
  min-height: 0;
  display: flex;
  flex-direction: column;
  gap: 0.35rem;
}
.clash-boss {
  position: relative;
  flex: 1 1 0;
  /*
    Never shorter than its own life line and crew powers. With min-height: 0
    a laptop-height rail squeezed the panel under its content, and your crew
    power buttons slid beneath the control strip where no click reached them.
  */
  min-height: auto;
  display: flex;
  flex-direction: column;
  overflow: visible;
  border-radius: 0.8rem;
  border: 1px solid #76b5a448;
  background: #0d2831ee;
  transition:
    border-color 0.2s,
    box-shadow 0.2s;
}
.clash-boss.is-enemy {
  order: 0;
  border-color: #ee819655;
  background: #2e1b2aee;
}
.clash-boss.is-player {
  order: 4;
}
.clash-vs-mid {
  order: 1;
}
.clash-console {
  order: 5;
}
.clash-portrait {
  cursor: pointer;
  padding: 0;
  border: 0;
  background: transparent;
  position: relative;
  flex: 1 1 auto;
  min-height: 3rem;
  border-radius: 0.8rem 0.8rem 0 0;
  overflow: hidden;
  background: #071115;
}
.clash-portrait :deep(.slime-art) {
  position: absolute;
  inset: 0;
  margin: 0;
}
.clash-portrait :deep(img) {
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: 50% 25%;
  transition:
    filter 0.3s,
    transform 0.3s;
}
.clash-portrait :deep(.slime-art-fallback) {
  height: 100%;
  display: grid;
  place-items: center;
  font-size: 2rem;
}
.clash-boss.mood-hit .clash-portrait :deep(img) {
  filter: sepia(0.5) saturate(2.4) hue-rotate(-30deg) brightness(1.1);
  transform: scale(1.06);
}
.clash-boss.mood-gloat .clash-portrait :deep(img) {
  transform: scale(1.08);
  filter: saturate(1.3) brightness(1.08);
}
.clash-boss.mood-beaten .clash-portrait :deep(img) {
  filter: grayscale(0.85) brightness(0.6);
  transform: scale(0.98) rotate(-2deg);
}
.clash-boss.mood-gloat .clash-portrait {
  animation: clash-gloat 0.7s ease-in-out 2;
}
.clash-quip {
  position: absolute;
  top: 0.5rem;
  left: 50%;
  z-index: 3;
  max-width: 90%;
  padding: 0.3rem 0.7rem;
  border-radius: 1rem;
  border: 2px solid #111;
  background: #fffbe8;
  color: #111;
  font-size: clamp(0.75rem, 1.4cqw, 1rem);
  font-weight: 1000;
  font-style: italic;
  white-space: nowrap;
  transform: translateX(-50%) rotate(-3deg);
  box-shadow: 0 4px 0 #0007;
}
.clash-quip::after {
  content: '';
  position: absolute;
  left: 30%;
  bottom: -0.55rem;
  border: 0.3rem solid transparent;
  border-top: 0.45rem solid #111;
}
.mood-hit .clash-quip {
  background: #ff5f7a;
  color: #fff;
}
.mood-beaten .clash-quip {
  background: #c6c9d2;
}
.clash-quip-enter-active {
  animation: clash-quip-in 0.35s cubic-bezier(0.2, 1.6, 0.4, 1);
}
.clash-quip-leave-active {
  transition: opacity 0.25s;
}
.clash-quip-leave-to {
  opacity: 0;
}
.clash-boss-info {
  flex: none;
  display: flex;
  flex-direction: column;
  gap: 0.2rem;
  padding: 0.35rem 0.55rem 0.45rem;
  min-width: 0;
}
.clash-boss-info small {
  font-size: 0.55rem;
  color: #a3c2b9;
  letter-spacing: 0.09em;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.clash-boss-info strong {
  font-size: 0.82rem;
  letter-spacing: 0.03em;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.clash-health {
  display: block;
  height: 0.4rem;
  width: 100%;
  border-radius: 999px;
  background: #102026;
  overflow: hidden;
}
.clash-health i {
  display: block;
  height: 100%;
  background: linear-gradient(90deg, #b6ef63, #57cfb1);
  transition: width 0.25s;
}
.is-enemy .clash-health i {
  background: linear-gradient(90deg, #f3908c, #d95882);
}
.clash-boss-line {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem;
}
.clash-hp {
  font-size: clamp(1.2rem, 2.4cqw, 1.8rem);
  font-weight: 1000;
  font-style: italic;
  line-height: 1;
  color: #d7ffe7;
  font-variant-numeric: tabular-nums;
}
.is-enemy .clash-hp {
  color: #ffd6dc;
}
.clash-hp small {
  margin-left: 0.2rem;
  font-size: 0.42em;
  font-style: normal;
  font-weight: 700;
  color: #a3c2b9;
}
.clash-bank {
  display: flex;
  align-items: center;
  gap: 0.25rem;
  font-size: 0.55rem;
  font-weight: 850;
  letter-spacing: 0.08em;
  color: #a3c2b9;
}
.clash-bank i {
  width: 0.7rem;
  height: 0.7rem;
  border-radius: 0.2rem;
  border: 1px solid #d7ff89;
  background: #d7ff89;
  transform: rotate(45deg);
}
.clash-bank i.used {
  background: transparent;
  opacity: 0.45;
}
.clash-boss.hit {
  border-color: #ff9ea4;
  box-shadow: 0 0 16px #ff6f7a88;
  animation: clash-shake 0.36s ease-in-out;
}
.clash-power {
  margin-top: 0.15rem;
  padding: 0.3rem 0.55rem;
  border: 1px solid #ffd76a99;
  border-radius: 0.55rem;
  background: linear-gradient(110deg, #4a3510, #2a1b08);
  color: #ffe9a8 !important;
  font-size: 0.62rem !important;
  font-weight: 900;
  letter-spacing: 0.05em;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.clash-power:hover:not(:disabled),
.clash-power.armed {
  border-color: #ffd76a;
  box-shadow: 0 0 12px #ffd76a66;
}
.clash-power.spent {
  text-decoration: line-through;
  filter: grayscale(0.7);
}
.clash-power-chip {
  font-size: 0.62rem;
  font-weight: 850;
  color: #ffd76a;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.clash-powers {
  display: flex;
  flex-wrap: wrap;
  gap: 0.25rem 0.5rem;
  min-width: 0;
}
.clash-powers .clash-power {
  flex: 0 1 auto;
  min-width: 0;
}
.clash-power.charged {
  border-color: #fff27a;
  color: #fffbe0 !important;
  background: linear-gradient(110deg, #8a5a08, #3d2604);
  box-shadow:
    0 0 14px #ffd76acc,
    inset 0 0 10px #ffe9a866;
  animation: clash-charge 1.4s ease-in-out infinite;
}
.clash-power-chip.charged:not(.spent) {
  color: #fff27a;
  text-shadow: 0 0 6px #ffd76a;
}
@keyframes clash-charge {
  0%,
  100% {
    box-shadow:
      0 0 10px #ffd76a99,
      inset 0 0 8px #ffe9a844;
  }
  50% {
    box-shadow:
      0 0 20px #ffd76a,
      inset 0 0 12px #ffe9a888;
  }
}
.clash-power-chip.spent {
  opacity: 0.5;
  text-decoration: line-through;
}
.clash-vs-mid {
  flex: none;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem;
  padding: 0 0.2rem;
}
.clash-vs-badge {
  flex: none;
  display: grid;
  place-items: center;
  width: clamp(2.4rem, 3.5cqw, 3.3rem);
  height: clamp(2.4rem, 3.5cqw, 3.3rem);
  border-radius: 50%;
  background: radial-gradient(
    circle at 35% 30%,
    #f6ffcf,
    var(--neon) 55%,
    #5d8f1b
  );
  color: #142016;
  font-weight: 1000;
  font-style: italic;
  font-size: 1.1rem;
  box-shadow: 0 0 14px #b9f15177;
}
.clash-phase {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
}
.clash-phase small {
  font-size: 0.55rem;
  letter-spacing: 0.14em;
  color: #9ad9cb;
}
.clash-phase strong {
  font-size: 0.72rem;
  color: var(--neon);
  line-height: 1.15;
}
.clash-log-toggle {
  flex: none;
  padding: 0.25rem 0.55rem;
  border: 1px solid #5c99917a;
  border-radius: 0.45rem;
  background: #10231f;
  font-size: 0.6rem;
  font-weight: 900;
  letter-spacing: 0.1em;
}
.clash-log-toggle[aria-expanded='true'] {
  border-color: var(--neon);
  color: var(--neon);
}
.clash-exit {
  position: absolute;
  top: 0.35rem;
  left: 0.35rem;
  z-index: 10;
  display: grid;
  place-items: center;
  width: 2rem;
  height: 2rem;
  padding: 0;
  border: 1px solid #5c99917a;
  border-radius: 0.45rem;
  background: #10231fdd;
  color: #b9f151;
  font-size: 0.9rem;
  line-height: 1;
  cursor: pointer;
}
.clash-exit:focus-visible {
  outline: 2px solid #b9f151;
  outline-offset: 2px;
}
.clash-log {
  position: absolute;
  top: 0.5rem;
  right: calc(var(--rail) + 0.7rem);
  z-index: 12;
  width: min(22rem, calc(100% - 1rem));
  height: min(22rem, 65cqh);
  box-shadow: 0 12px 30px #000c;
  min-height: 0;
  display: flex;
  flex-direction: column;
  border-radius: 0.7rem;
  border: 1px solid #38877a77;
  background: #061418e6;
  overflow: hidden;
}
.clash-log h3 {
  margin: 0;
  padding: 0.3rem 0.55rem;
  font-size: 0.55rem;
  letter-spacing: 0.16em;
  color: #9ad9cb;
  border-bottom: 1px solid #38877a44;
}
.clash-log ol {
  flex: 1;
  min-height: 0;
  margin: 0;
  padding: 0.3rem 0.5rem 0.5rem;
  list-style: none;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 0.2rem;
}
.clash-log li {
  font-size: 0.68rem;
  line-height: 1.3;
  color: #c9e3dc;
  padding-left: 0.4rem;
  border-left: 2px solid #38877a77;
}
.clash-log li small {
  display: block;
  margin: 0.25rem 0 0.1rem -0.4rem;
  font-size: 0.52rem;
  letter-spacing: 0.14em;
  color: var(--neon);
}
.clash-log li.is-death {
  border-color: #ff6f7a;
  color: #ffc9cf;
}
.clash-log li.is-boss {
  border-color: #ffd34d;
  color: #ffe9a8;
}
.clash-log li.is-trap {
  border-color: #6fc8ff;
}
.clash-log li.is-play {
  border-color: #b9f151aa;
}
.clash-log li.is-empty {
  border: 0;
  color: #7f9c95;
}
.clash-console {
  position: relative;
  z-index: 25;
  flex: none;
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  grid-template-areas: 'main';
  align-items: center;
  gap: 0.35rem 0.5rem;
  padding: 0.45rem 0.5rem 0.4rem;
  border-radius: 0.8rem;
  border: 1px solid #76b5a448;
  background: #0b1f24f0;
}
.clash-console-main {
  grid-area: main;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 0.3rem;
}
.clash-console-row {
  display: flex;
  min-width: 0;
  gap: 0.25rem;
}
.clash-console-row .clash-reset,
.clash-console-row .clash-pass {
  min-width: 0;
}
/*
  A selected fighter's TAP makes three controls on the rail. UNDO keeps its
  arrow and the padding
  tightens, so no label clips, even on the narrowest rail.
*/
@container clash not ((max-width: 46rem) or (max-aspect-ratio: 1 / 1)) {
  .clash-console-row:has(.clash-tap) .clash-undo-word {
    display: none;
  }
  .clash-console-row:has(.clash-tap) .clash-reset,
  .clash-console-row:has(.clash-tap) .clash-pass {
    padding-inline: 0.3rem;
  }
  .clash-console-row:has(.clash-tap) .clash-undo {
    flex: 0 0 2.25rem;
  }
}
/*
  Short wide screens (a laptop with browser chrome leaves 600 to 780px): the
  boss panels keep their text and powers, so the portraits and the battle log
  give up height first, and on the shortest ones step aside entirely.
*/
@container clash (max-height: 38rem) and (not ((max-width: 46rem) or (max-aspect-ratio: 1 / 1))) {
  .clash-portrait {
    min-height: 1.75rem;
  }
  .clash-log {
    min-height: 3rem;
  }
}
@container clash (max-height: 32rem) and (not ((max-width: 46rem) or (max-aspect-ratio: 1 / 1))) {
  .clash-portrait {
    min-height: 0;
  }
  .clash-log {
    min-height: 0;
  }
}
/*
  Match over: BACK, REWARDS and REMATCH replace UNDO and FIGHT. Three labels
  never fit one line of the rail, so the row wraps (BACK beside the sound
  toggle, then REWARDS and REMATCH) and a long label such as PLAY FOR REWARDS
  takes a second line instead of spilling out of its button.
*/
.clash-console-row.is-over {
  flex-wrap: wrap;
}
.clash-console-row.is-over .clash-reset {
  flex: 1 1 4.6rem;
  white-space: normal;
  line-height: 1.15;
  text-align: center;
}
.clash-console-row.is-over .clash-back {
  order: -2;
  flex-basis: 100%;
}
.clash-reset,
.clash-pass {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.3rem;
  padding: 0.5rem 0.55rem;
  border: 1px solid #5c99917a;
  border-radius: 0.55rem;
  background: #19332f;
  font-size: 0.7rem;
  font-weight: 900;
  white-space: nowrap;
}
.clash-pass {
  flex: 1.3;
  border-color: var(--neon);
  background: var(--neon);
  color: #142016 !important;
  letter-spacing: 0.06em;
}
.clash-pass.ready {
  animation: clash-charge 1.4s ease-in-out infinite;
}
.clash-pass:disabled {
  background: #19332f;
  color: var(--ink) !important;
  border-color: #5c99917a;
}
.clash-reset:hover,
.clash-pass:hover:not(:disabled) {
  border-color: #fff;
}
.clash-back {
  border-color: var(--neon);
  color: #e9ffd0;
}
.clash-undo {
  flex: 0.8;
}
.clash-format {
  display: flex;
  flex: none;
  overflow: hidden;
  border: 1px solid #5c99917a;
  border-radius: 0.55rem;
}
.clash-format button {
  padding: 0.3rem 0.5rem;
  border: 0;
  background: #10231f;
  font-size: 0.58rem;
  font-weight: 850;
  letter-spacing: 0.06em;
}
.clash-format button[aria-pressed='true'] {
  background: #b9f15126;
  color: #e9ffd0;
}
.clash-kind {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  padding: 0.2rem 0.45rem;
  border-radius: 999px;
  border: 1px solid #5c99917a;
  color: #b8e3d8;
  font-size: 0.55rem;
  font-weight: 900;
  letter-spacing: 0.08em;
  white-space: nowrap;
}
.clash-kind.is-rival,
.clash-kind.is-contract,
.clash-kind.is-campaign {
  border-color: #f08ad699;
  color: #ffc4ef;
}

/* ---------- Narrow or tall: rival strip on top, your console below ---------- */
@container clash (max-width: 46rem) or (max-aspect-ratio: 1 / 1) {
  .clash-layout {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    grid-template-rows: auto auto minmax(0, 1fr) auto;
    grid-template-areas:
      'rival rival'
      'mid mid'
      'stage stage'
      'me console';
    gap: 0.25rem;
    padding: 0.25rem;
  }
  .clash-vs {
    display: contents;
  }
  .clash-boss.is-enemy {
    grid-area: rival;
  }
  .clash-vs-mid {
    grid-area: mid;
  }
  .clash-stage {
    grid-area: stage;
    min-height: 0;
  }
  .clash-boss.is-player {
    grid-area: me;
  }
  .clash-console {
    grid-area: console;
  }
  .clash-boss {
    flex: none;
    flex-direction: row;
    align-items: stretch;
    min-height: clamp(3.4rem, 9cqh, 5rem);
  }
  .clash-portrait {
    flex: 0 0 clamp(3.4rem, 9cqh, 5rem);
    min-height: 0;
    border-radius: 0.8rem 0 0 0.8rem;
  }
  .clash-power {
    margin-top: 0;
    padding: 0.3rem 0.45rem;
    font-size: 0.62rem !important;
  }
  .clash-boss-info {
    flex: 1;
    justify-content: center;
    padding: 0.2rem 0.5rem;
  }
  .clash-boss-info > small {
    display: none;
  }
  .clash-hp {
    font-size: 1.15rem;
  }
  .clash-quip {
    top: auto;
    bottom: -0.2rem;
    left: 100%;
    transform: translateX(0.4rem) rotate(-3deg);
    font-size: 0.72rem;
  }
  .clash-quip::after {
    display: none;
  }
  .clash-vs-mid {
    padding: 0 0.15rem;
  }
  .clash-vs-badge {
    width: 1.6rem;
    height: 1.6rem;
    font-size: 0.65rem;
  }
  .clash-phase {
    flex-direction: row;
    align-items: baseline;
    gap: 0.45rem;
  }
  .clash-log-toggle {
    display: block;
    padding: 0.25rem 0.55rem;
    border: 1px solid #5c99917a;
    border-radius: 0.45rem;
    background: #10231f;
    font-size: 0.6rem;
    font-weight: 900;
    letter-spacing: 0.1em;
  }
  .clash-log-toggle[aria-expanded='true'] {
    border-color: var(--neon);
    color: var(--neon);
  }
  .clash-log {
    display: none;
    position: absolute;
    top: calc(clamp(3.4rem, 9cqh, 5rem) + 2.4rem);
    right: 0.4rem;
    z-index: 12;
    width: min(22rem, calc(100% - 0.8rem));
    height: 45cqh;
    box-shadow: 0 12px 30px #000c;
  }
  .log-open .clash-log {
    display: flex;
  }
  .clash-console {
    display: flex;
    align-items: center;
    gap: 0.4rem;
    padding: 0.3rem 0.45rem;
  }
  .clash-console-row .clash-reset,
  .clash-console-row .clash-pass {
    flex: none;
    padding: 0.5rem 0.75rem;
  }
  .clash-console-row .clash-pass {
    min-width: 5.5rem;
  }
}
@container clash (max-width: 30rem) {
  .clash-lane-numbers span {
    font-size: 0.48rem;
  }
  .clash-phase small {
    display: none;
  }
}

/*
  Silas, 2026-11-11 PT, on an iPhone: "If we are in battle mode, the battle
  mat should be the majority of that screen ... the cards should start at the
  very screen bottom, and replace most of the versus section. We need that
  info much larger." Narrow or tall: a slim rival strip, a slim round line,
  one slim strip for your boss and controls, the board, and the hand dealt
  up from the bottom edge in its own row (the hand overlay spans the layout).
*/
@container clash (max-width: 46rem) or (max-aspect-ratio: 1 / 1) {
  .clash-layout {
    --clash-hand-row: clamp(28cqh, calc(100cqh - 40cqw - 12rem), 58cqh);
    grid-template-columns: minmax(0, 1fr) auto;
    grid-template-rows: auto auto auto minmax(0, 1fr) var(--clash-hand-row);
    grid-template-areas:
      'rival rival'
      'mid mid'
      'me console'
      'stage stage'
      'hand hand';
    gap: 0.25rem;
    padding: 0.25rem 0.25rem 0;
  }
  /*
    Match over: the console column is sized to its content, so three result
    buttons used to push the whole grid wider than a phone. Your boss and the
    result controls each take a full-width strip instead, and the spent hand
    gives its row back to the board.
  */
  .clash-layout.is-over {
    grid-template-rows: auto auto minmax(0, 1fr) auto auto 0;
    grid-template-areas:
      'rival rival'
      'mid mid'
      'stage stage'
      'me me'
      'console console'
      'hand hand';
  }
  .clash-layout.is-over .clash-console-main {
    flex: 1;
  }
  .clash-console-row.is-over {
    flex-wrap: nowrap;
  }
  .clash-console-row.is-over .clash-reset,
  .clash-console-row.is-over .clash-back {
    order: 0;
    flex: 1 1 0;
    min-width: 0;
    padding: 0.5rem 0.3rem;
  }
  .clash-stage {
    display: contents;
  }
  .clash-board {
    grid-area: stage;
  }
  /*
    Silas, 2026-12-07 PT (iPad, Tower): "we should just show most or all of
    the card. No point cutting off the bottom info." The hand has its own row
    here, so each card stands whole inside it instead of peeking 62% over the
    screen edge: a card is never taller than the row.
  */
  .clash-layout :deep(.cxh) {
    --peek: 1;
    --fan-max-W: calc((var(--clash-hand-row) - 0.3rem) / (1.5 * var(--rest)));
    /*
      The enlarged card, its level tabs and Back fit between the top strips
      (about 7.75rem) and the hand row: cap its width on short screens, then
      raise it just enough that Back clears the hand.
    */
    --selected-max-W: calc((100cqh - var(--clash-hand-row) - 14rem) / 1.5);
    --dock-lift: max(
      0rem,
      calc(var(--selected-W) * 0.75 + var(--clash-hand-row) + 2.9rem - 50cqh)
    );
  }
  .clash-hand-zone {
    grid-area: stage;
    align-self: end;
    z-index: 5;
  }
  .clash-reward-note {
    bottom: 0.4rem;
    max-width: 94%;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    font-size: 0.6rem;
  }
  .clash-ticker {
    bottom: 2rem;
    font-size: 0.65rem;
  }
  .clash-boss {
    min-height: 0;
    border-radius: 0.6rem;
  }
  .clash-portrait {
    flex: 0 0 2.9rem;
    border-radius: 0.6rem 0 0 0.6rem;
  }
  .clash-boss-info {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    grid-template-areas:
      'name line'
      'bar powers';
    align-items: center;
    gap: 0.15rem 0.45rem;
    padding: 0.2rem 0.45rem;
  }
  .clash-boss-info strong {
    grid-area: name;
    font-size: 0.7rem;
  }
  .clash-health {
    grid-area: bar;
    height: 0.35rem;
  }
  .clash-boss-line {
    grid-area: line;
    gap: 0.4rem;
  }
  .clash-hp {
    font-size: 1.05rem;
  }
  .clash-bank {
    font-size: 0;
    gap: 0.2rem;
  }
  .clash-bank i {
    width: 0.55rem;
    height: 0.55rem;
  }
  .clash-powers {
    grid-area: powers;
    flex-wrap: nowrap;
    gap: 0.25rem;
  }
  .clash-power-name {
    display: none;
  }
  .clash-power,
  .clash-power-chip {
    display: grid;
    place-items: center;
    min-width: 1.7rem;
    height: 1.5rem;
    margin: 0;
    padding: 0 0.3rem;
    font-size: 0.85rem !important;
  }
  .clash-power-chip {
    border: 1px solid #ffd76a55;
    border-radius: 0.45rem;
  }
  .clash-vs-mid {
    gap: 0.4rem;
    min-height: 1.6rem;
  }
  .clash-vs-badge {
    width: 1.6rem;
    height: 1.6rem;
    font-size: 0.65rem;
  }
  .clash-phase small {
    font-size: 0.5rem;
  }
  .clash-phase strong {
    font-size: 0.66rem;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .clash .clash-log-toggle {
    padding: 0.25rem 0.55rem;
    font-size: 0.6rem;
    font-weight: 900;
    letter-spacing: 0.1em;
  }
  .clash-log {
    top: 4.6rem;
  }
  .clash-boss.is-player .clash-boss-info strong {
    display: none;
  }
  .clash-boss.is-player .clash-boss-info {
    grid-template-areas:
      'line line'
      'bar powers';
  }
  .clash-console {
    grid-template-columns: minmax(0, 1fr);
    gap: 0.3rem;
    padding: 0.2rem 0.3rem;
    border-radius: 0.6rem;
  }
  .clash-stage :deep(.cxh) {
    z-index: 20;
  }
  .clash-console-row .clash-reset,
  .clash-console-row .clash-pass {
    padding: 0.45rem 0.6rem;
  }
  .clash-undo-word {
    display: none;
  }
  .clash-console-row .clash-pass {
    min-width: 4.8rem;
  }
}

/*
  Silas, 2026-12-07 PT (iPad portrait): "we could move the vs screen info to
  the bottom right corner, then take the extra height for the cards and
  battle arena. Cards to the left of the vs window. Full height and 1/5 of
  the width as makes sense." Wide enough portrait screens (tablets, tall
  desktop windows) give the board the full height down to the hand row; the
  rival, the round line, your boss and the controls stack into a VS panel
  about a fifth of the width in the bottom-right corner, and the hand fans
  out to its left. Phones keep the strips above: a fifth of a phone is too
  narrow for the panel.
*/
@container clash (min-width: 36rem) and (max-aspect-ratio: 1 / 1) {
  .clash-layout:not(.is-over) {
    --vs-w: max(11rem, 22cqw);
    --clash-hand-row: clamp(32cqh, calc(100cqh - 40cqw - 3rem), 58cqh);
    grid-template-columns: minmax(0, 1fr) var(--vs-w);
    grid-template-rows: minmax(0, 1fr) var(--clash-hand-row);
    grid-template-areas:
      'stage stage'
      'hand vs';
  }
  .clash-layout:not(.is-over) .clash-vs {
    grid-area: vs;
    display: flex;
    flex-direction: column;
    justify-content: center;
    gap: 0.2rem;
    min-height: 0;
    padding-bottom: 0.25rem;
  }
  .clash-layout:not(.is-over) .clash-boss {
    flex: 1 1 auto;
    min-height: 2.4rem;
  }
  .clash-layout:not(.is-over) .clash-portrait {
    flex-basis: 2.4rem;
  }
  .clash-layout:not(.is-over) .clash-boss-info {
    flex: 1;
    grid-template-columns: minmax(0, 1fr);
    grid-template-areas:
      'name'
      'line'
      'bar';
    gap: 0.1rem;
    padding: 0.2rem 0.4rem;
  }
  .clash-layout:not(.is-over) .clash-boss.is-player .clash-boss-info {
    grid-template-areas:
      'line'
      'bar';
  }
  .clash-layout:not(.is-over) .clash-boss-info strong {
    font-size: 0.62rem;
  }
  .clash-layout:not(.is-over) .clash-boss-line {
    justify-content: space-between;
  }
  /* The round line keeps its phase readable: two lines, no badges. */
  .clash-layout:not(.is-over) .clash-vs-badge,
  .clash-layout:not(.is-over) .clash-kind {
    display: none;
  }
  .clash-layout:not(.is-over) .clash-vs-mid {
    flex-wrap: nowrap;
    gap: 0.3rem;
  }
  .clash-layout:not(.is-over) .clash-phase {
    flex-direction: column;
    align-items: flex-start;
    gap: 0;
  }
  .clash-layout:not(.is-over) .clash-phase small {
    white-space: nowrap;
  }
  .clash-layout:not(.is-over) .clash-phase strong {
    white-space: normal;
    display: -webkit-box;
    -webkit-line-clamp: 2;
    -webkit-box-orient: vertical;
    font-size: 0.6rem;
    line-height: 1.15;
  }
  .clash-layout:not(.is-over) .clash-console-row .clash-pass {
    min-width: 0;
    padding-inline: 0.3rem;
  }
  .clash-layout:not(.is-over) .clash-boss.is-enemy {
    order: 1;
  }
  .clash-layout:not(.is-over) .clash-vs-mid {
    order: 2;
    flex: none;
  }
  .clash-layout:not(.is-over) .clash-boss.is-player {
    order: 3;
  }
  .clash-layout:not(.is-over) .clash-console {
    order: 4;
    flex: none;
  }
  .clash-layout:not(.is-over) :deep(.cxh) {
    /* The fan centres in the space left of the panel and stays out of it. */
    --shift: calc(var(--vs-w) / 2 + 0.15rem);
    --fan-max-W: min(
      calc((var(--clash-hand-row) - 0.3rem) / (1.5 * var(--rest))),
      calc(
        (
            100cqw - var(--vs-w) - 1.5rem - (var(--fan-count) - 1) *
              var(--hand-gap)
          ) /
          (var(--rest) * var(--fan-count))
      )
    );
    /* No strips above the board now: the big card may use that height. */
    --selected-max-W: calc((100cqh - var(--clash-hand-row) - 6.5rem) / 1.5);
  }
}

/* ---------- Strike sweep ---------- */
.clash-slot.lunge {
  z-index: 3;
  border-color: #fff3b0;
  box-shadow: 0 0 18px #ffe07a99;
}
.clash-row.is-player .clash-slot.lunge {
  animation: clash-lunge-up 0.6s ease-in-out;
}
.clash-row.is-enemy .clash-slot.lunge {
  animation: clash-lunge-down 0.6s ease-in-out;
}
.clash-slot.hit:not(.lunge) {
  animation: clash-shake 0.36s ease-in-out;
}
.clash-float {
  position: absolute;
  z-index: 4;
  left: 50%;
  top: 38%;
  transform: translate(-50%, 0);
  pointer-events: none;
  font-size: clamp(1rem, 2.4vw, 1.9rem);
  font-weight: 950;
  color: #ffe2e4;
  text-shadow:
    0 0 6px #ff3b5c,
    0 2px 3px #000;
  white-space: nowrap;
  animation: clash-float 0.9s ease-out forwards;
}
.clash-float.is-boss {
  top: 40%;
  font-size: clamp(1.6rem, 3cqw, 2.6rem);
}
@keyframes clash-lunge-up {
  0%,
  100% {
    transform: translateY(0) scale(1);
  }
  55% {
    transform: translateY(-34%) scale(1.06);
  }
}
@keyframes clash-lunge-down {
  0%,
  100% {
    transform: translateY(0) scale(1);
  }
  55% {
    transform: translateY(34%) scale(1.06);
  }
}
@keyframes clash-shake {
  0%,
  100% {
    transform: translateX(0);
  }
  20% {
    transform: translateX(-6%);
  }
  45% {
    transform: translateX(5%);
  }
  70% {
    transform: translateX(-3%);
  }
}
@keyframes clash-float {
  0% {
    opacity: 0;
    transform: translate(-50%, 20%) scale(0.7);
  }
  20% {
    opacity: 1;
    transform: translate(-50%, 0) scale(1.15);
  }
  100% {
    opacity: 0;
    transform: translate(-50%, -70%) scale(1);
  }
}
@keyframes clash-stat-pop {
  from {
    transform: scale(1.5);
  }
}
@keyframes clash-heartbeat {
  0%,
  100% {
    transform: scale(1);
  }
  40% {
    transform: scale(1.12);
  }
}
@keyframes clash-gloat {
  0%,
  100% {
    transform: translateY(0);
  }
  40% {
    transform: translateY(-4%);
  }
}
@keyframes clash-quip-in {
  from {
    opacity: 0;
    transform: translateX(-50%) scale(0.4) rotate(-12deg);
  }
}

/* ---------- Choose-one level three ---------- */
.clash-choice {
  position: absolute;
  top: 0.75rem;
  left: 50%;
  transform: translateX(-50%);
  z-index: 7;
  display: flex;
  flex-wrap: wrap;
  align-items: stretch;
  gap: 0.4rem;
  width: min(34rem, calc(100% - 2rem));
  padding: 0.45rem;
  border: 2px solid var(--neon);
  border-radius: 0.8rem;
  background: #071115;
  box-shadow: 0 0.4rem 1.4rem #000a;
}
.clash-choice-label {
  flex: 1 0 100%;
  text-align: center;
  font-size: 0.6rem;
  font-weight: 900;
  letter-spacing: 0.1em;
  color: var(--neon);
}
.clash-choice button {
  flex: 1 1 0;
  display: flex;
  flex-direction: column;
  gap: 0.15rem;
  padding: 0.35rem 0.55rem;
  border: 2px solid #ffffff33;
  border-radius: 0.6rem;
  background: #0b2026;
  color: var(--ink);
  text-align: left;
}
.clash-choice button.on {
  border-color: var(--neon);
  box-shadow: 0 0 0.8rem #b9f15166;
}
.clash-choice b {
  font-size: 0.75rem;
}
.clash-choice small {
  font-size: 0.65rem;
  line-height: 1.25;
  opacity: 0.85;
}

@media (prefers-reduced-motion: reduce) {
  .clash-slot,
  .clash-health i,
  .clash-portrait :deep(img) {
    transition: none;
  }
  .clash-slot.lunge,
  .clash-slot.hit,
  .clash-boss.hit,
  .clash-boss .clash-portrait,
  .clash-stat,
  .clash-power.charged,
  .clash-stat.is-life.low path,
  .clash-quip-enter-active {
    animation: none;
  }
  .clash-float {
    animation-duration: 0.5s;
  }
}

.clash-tray {
  flex: 0 0 42%;
  min-height: 0;
  border-top: 2px solid #b9f15188;
  border-radius: 0.6rem;
  background: #071a20dc;
  box-shadow: inset 0 0.25rem 1rem #0008;
}
.clash-layout.is-over .clash-tray {
  display: none;
}
.clash-layout.is-over :deep(.cxh-slot) {
  visibility: hidden;
}
.clash-layout :deep(.cxh.persistent) {
  overflow: visible;
  --selected-max-W: min(10.5rem, calc((100cqh - 7rem) / 1.5));
  --preview-offset: calc(50cqw + var(--selected-W) / 2 + 0.6rem);
  --preview-center: calc(100% + var(--selected-W) / 2 + 0.6rem);
}
.clash-layout :deep(.cxh .cxh-card.big.held-dock:not(.dragging)) {
  --x: var(--preview-offset);
  --y: calc(var(--selected-W) * 0.75 - 50cqh);
}
.clash-layout :deep(.cxh .cxh-card.cxh-inspect) {
  left: var(--preview-center);
  right: auto;
  transform: translate(-50%, -50%);
}
.clash-layout :deep(.cxh .cxh-levels.docked),
.clash-layout :deep(.cxh .cxh-deselect) {
  left: var(--preview-center);
  right: auto;
  transform: translateX(-50%);
}
.clash-layout :deep(.cxh .cxh-cycle.prev) {
  left: calc(
    var(--preview-center) - var(--selected-W) / 2 - var(--cycle-width)
  );
  right: auto;
}
.clash-layout :deep(.cxh .cxh-cycle.next) {
  left: calc(var(--preview-center) + var(--selected-W) / 2);
  right: auto;
}
@container clash (max-width: 46rem) or (max-aspect-ratio: 1 / 1) {
  .clash-tray {
    grid-area: hand;
  }
  .clash-layout :deep(.cxh.persistent) {
    --hand-h: calc(var(--clash-hand-row) - 0.75rem);
    --selected-max-W: min(62cqw, 15rem);
    --dock-lift: 0rem;
    --preview-center: calc(50% - var(--shift, 0rem) + var(--preview-offset));
    --preview-offset: clamp(
      calc(
        -50cqw + var(--shift, 0rem) + var(--selected-W) / 2 +
          var(--cycle-reserve, 0.5rem)
      ),
      calc(var(--held-offset, 0) * (var(--fan-W) + var(--hand-gap))),
      calc(
        50cqw + var(--shift, 0rem) - var(--selected-W) / 2 -
          var(--cycle-reserve, 0.5rem)
      )
    );
  }
  .clash-layout :deep(.cxh .cxh-card.big.held-dock:not(.dragging)) {
    --y: -1.9rem;
  }
  .clash-layout :deep(.cxh .cxh-card.cxh-inspect) {
    top: auto;
    bottom: 2.25rem;
    transform: translateX(-50%);
  }
  .clash-layout :deep(.cxh .cxh-levels.docked) {
    bottom: calc(var(--selected-W) * 1.5 + 2.5rem);
  }
  .clash-layout :deep(.cxh .cxh-levels.docked.with-live-stats) {
    bottom: calc(var(--selected-W) * 1.5 + 4.25rem);
  }
  .clash-layout :deep(.cxh .cxh-deselect) {
    top: auto;
    bottom: 0.25rem;
  }
  .clash-layout :deep(.cxh .cxh-cycle) {
    top: auto;
    bottom: calc(var(--selected-W) * 0.75 + 2rem);
    transform: translateY(50%);
  }
  .clash-layout :deep(.cxh .cxh-cycle.prev) {
    left: max(
      0rem,
      calc(var(--preview-center) - var(--selected-W) / 2 - var(--cycle-width))
    );
  }
  .clash-layout :deep(.cxh .cxh-cycle.next) {
    left: auto;
    right: max(
      0rem,
      calc(
        100% - var(--preview-center) - var(--selected-W) / 2 -
          var(--cycle-width)
      )
    );
  }
}
@container clash (min-width: 36rem) and (max-aspect-ratio: 1 / 1) {
  .clash-layout:not(.is-over) :deep(.cxh.persistent) {
    --fan-W: min(
      15rem,
      calc(
        (
            100cqw - var(--vs-w) - 1.5rem - (var(--fan-count) - 1) *
              var(--hand-gap)
          ) /
          var(--fan-count)
      )
    );
  }
}
</style>
