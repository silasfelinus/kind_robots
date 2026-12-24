<template>
  <section
    class="sb-board"
    :class="{ 'sb-calm': lab.reducedMotion }"
    aria-label="Slime Board: bounties, missions and the pack shop"
    data-testid="slime-progression"
  >
    <div class="sb-top">
      <div
        ref="wallet"
        class="sb-wallet"
        :class="{ 'is-paid': walletBump }"
        data-testid="slime-board-wallet"
        :aria-label="lab.progress.meat + ' Meat'"
      >
        <SlimeCityMeatIcon class="sb-wallet-icon" />
        <b>{{ lab.progressLoaded ? lab.progress.meat : '—' }}</b>
      </div>
      <div
        class="sb-level"
        :aria-label="
          'Level ' +
          lab.level +
          ', ' +
          (lab.nextLevel - lab.progress.earned) +
          ' lifetime Meat to the next level'
        "
        data-testid="slime-board-level"
      >
        <span>LV {{ lab.level }}</span>
        <i><em :style="{ width: levelPercent + '%' }"></em></i>
      </div>
      <nav class="sb-tabs" role="tablist" aria-label="Slime Board">
        <button
          v-for="tab in tabs"
          :key="tab.id"
          type="button"
          role="tab"
          :aria-selected="lab.boardTab === tab.id"
          :class="['sb-tab', 'sb-tab-' + tab.id]"
          :data-testid="'slime-board-tab-' + tab.id"
          @click="selectTab(tab.id)"
          @keydown.right.prevent="stepTab(1)"
          @keydown.left.prevent="stepTab(-1)"
        >
          {{ tab.label }}
          <span
            v-if="tab.id !== 'packs' || tab.ready"
            class="sb-tab-badge"
            :class="{ 'is-empty': !tab.ready }"
            :data-testid="'slime-board-count-' + tab.id"
            :aria-label="
              tab.id === 'packs'
                ? 'Pack affordable'
                : tab.ready + ' ready to claim'
            "
            >{{ tab.ready }}</span
          >
        </button>
      </nav>
      <button
        type="button"
        class="sb-fight"
        data-testid="slime-fight-for-meat"
        :disabled="lab.progressBusy || !lab.progressLoaded"
        :title="
          'CPU fights pay Meat for the first 10 bouts each Pacific day. ' +
          lab.progress.daily.paidBattles +
          '/10 paid today.'
        "
        @click="lab.playClashFormat()"
      >
        FIGHT FOR MEAT
        <small>{{ lab.progress.daily.paidBattles }}/10</small>
      </button>
    </div>

    <p
      v-if="lab.unlockMode !== 'trickle'"
      class="sb-status"
      data-testid="slime-pack-open"
    >
      Every card is already open in your Armory, so packs are off. Meat still
      raises your level.
    </p>
    <p
      v-if="statusLine"
      class="sb-status"
      :class="{ 'is-error': !!lab.progressError }"
      :role="lab.progressError ? 'alert' : 'status'"
    >
      {{ statusLine }}
    </p>

    <div
      v-if="lab.boardTab !== 'packs'"
      class="sb-stage kr-scroll"
      role="tabpanel"
      :aria-label="activeTab.label + ' bounties'"
    >
      <div class="sb-reset" data-testid="slime-board-reset">
        <span>{{ activeTab.overline }}</span>
        <b>{{ resetLabel }}</b>
      </div>
      <div
        v-if="!visibleQuests.length"
        class="sb-all-paid"
        data-testid="slime-board-all-paid"
      >
        <SlimeCityMeatIcon class="sb-all-paid-meat" />
        <strong>ALL PAID</strong>
        <p>
          {{
            lab.boardTab === 'evergreen'
              ? 'Every mission is done. The Pit salutes you.'
              : 'Fresh bounties at reset.'
          }}
        </p>
      </div>
      <TransitionGroup
        v-else
        tag="ul"
        name="sb-tile"
        class="sb-grid"
        :class="'sb-grid-' + lab.boardTab"
      >
        <li
          v-for="quest in visibleQuests"
          :key="quest.id"
          class="sb-tile"
          :class="{
            'is-ready': quest.ready,
            'is-claimed': quest.claimed || quest.cancelled,
            'is-just-claimed': justClaimed === quest.id,
          }"
          :style="{ '--sb-hue': tileHue(quest.id) }"
          :data-testid="'slime-bounty-' + quest.id"
          :data-state="
            quest.claimed
              ? 'claimed'
              : quest.cancelled
                ? 'cancelled'
                : quest.ready
                  ? 'ready'
                  : 'progress'
          "
        >
          <div class="sb-icon">
            <SlimeCityArtwork
              :image-id="slimeBountyArtId(quest.id)"
              :alt="quest.title + ' bounty icon'"
              :fallback="quest.title.slice(0, 1)"
              compact
            />
            <span
              v-if="quest.claimed || quest.cancelled"
              class="sb-stamp"
              aria-hidden="true"
            >
              {{ quest.claimed ? 'PAID' : 'DROPPED' }}
            </span>
            <button
              v-else-if="lab.boardTab !== 'evergreen'"
              type="button"
              class="sb-drop"
              :disabled="lab.progressBusy || !lab.progressLoaded"
              :aria-label="
                'Cancel ' + quest.title + ' (replacement at next reset)'
              "
              :data-testid="'slime-cancel-' + quest.id"
              @click="dropQuest(quest.id)"
            >
              {{ dropConfirm === quest.id ? 'DROP?' : '×' }}
            </button>
          </div>
          <div class="sb-body">
            <strong>{{ quest.title }}</strong>
            <p>{{ quest.description }}</p>
            <div
              class="sb-progress"
              role="progressbar"
              :aria-label="
                quest.title +
                ': ' +
                Math.min(quest.value, quest.target) +
                ' of ' +
                quest.target +
                ' ' +
                bountyUnit(quest.metric, quest.target).toLowerCase()
              "
              :aria-valuenow="Math.min(quest.value, quest.target)"
              aria-valuemin="0"
              :aria-valuemax="quest.target"
              :data-testid="'slime-bounty-count-' + quest.id"
            >
              <p class="sb-count">
                <b>{{ Math.min(quest.value, quest.target) }}</b
                ><small>/{{ quest.target }}</small>
                <span>{{ bountyUnit(quest.metric, quest.target) }}</span>
              </p>
              <span
                v-if="quest.target <= PIP_LIMIT"
                class="sb-pips"
                aria-hidden="true"
              >
                <i
                  v-for="pip in quest.target"
                  :key="pip"
                  :class="{ on: pip <= quest.value }"
                ></i>
              </span>
              <i v-else class="sb-bar" aria-hidden="true"
                ><em
                  :style="{
                    width:
                      (Math.min(quest.value, quest.target) / quest.target) *
                        100 +
                      '%',
                  }"
                ></em
              ></i>
            </div>
          </div>
          <button
            v-if="quest.ready"
            type="button"
            class="sb-claim"
            :disabled="
              lab.progressBusy ||
              (towerStarterMissionTeam(quest.id)
                ? !lab.storyLoaded
                : !lab.progressLoaded)
            "
            :data-testid="'slime-claim-' + quest.id"
            :aria-label="'Claim ' + rewardLabel(quest) + ' for ' + quest.title"
            @click="claim(quest.id, $event)"
          >
            <span>CLAIM</span>
            <b v-if="towerStarterMissionTeam(quest.id)"
              >{{ TOWER_STARTER_CINDERS }} CINDERS</b
            >
            <b v-else
              ><SlimeCityMeatIcon class="sb-claim-meat" />{{ quest.meat }}</b
            >
          </button>
          <span v-else-if="quest.cancelled" class="sb-reward">NEXT RESET</span>
          <span
            v-else
            class="sb-reward"
            :aria-label="
              (quest.claimed ? 'Claimed: ' : 'Pays ') + rewardLabel(quest)
            "
          >
            <template v-if="towerStarterMissionTeam(quest.id)"
              >{{ TOWER_STARTER_CINDERS }} CINDERS</template
            >
            <template v-else
              ><SlimeCityMeatIcon class="sb-reward-meat" />{{
                quest.meat
              }}</template
            >
          </span>
        </li>
      </TransitionGroup>
    </div>

    <div
      v-else
      class="sb-stage sb-shop kr-scroll"
      :class="{ 'sb-shop-revealed': lab.progress.lastPack.length > 0 }"
      role="tabpanel"
      aria-label="Pack shop"
      data-testid="slime-pack-shop"
    >
      <div
        v-if="lab.packGate"
        class="sb-pack-gate"
        role="status"
        data-testid="slime-pack-gate"
      >
        <span class="sb-gate-lock" aria-hidden="true">🔒</span>
        <div>
          <strong>THE BACK ROOM IS SHUT</strong>
          <p>{{ lab.packGate }}.</p>
          <ol class="sb-gate-pips" aria-label="Wins toward the pack shop">
            <li
              v-for="n in PACK_UNLOCK_WINS"
              :key="n"
              :class="{ done: n <= PACK_UNLOCK_WINS - lab.packWinsToGo }"
            >
              {{ n }}
            </li>
          </ol>
          <small
            >Every win also opens a new crew. Keep your Meat: packs cost
            {{ lab.packPrice }} each once the door opens.</small
          >
        </div>
      </div>
      <div class="sb-pack" :class="{ 'is-gated': !!lab.packGate }">
        <button
          type="button"
          class="sb-pack-art"
          :class="{ 'is-affordable': lab.packAffordable }"
          data-testid="slime-buy-pack"
          :disabled="!lab.packAffordable || lab.progressBusy"
          :aria-label="
            lab.progress.wizPackVouchers
              ? 'Open a WizBattle reward pack: three cards'
              : 'Buy a Street Pack for ' + lab.packPrice + ' Meat: three cards'
          "
          @click="buyPack"
        >
          <SlimeCityArtwork
            :image-id="slimeArtId('rewards', 'street-pack')"
            alt="Street Pack booster"
            fallback="PACK"
            compact
          />
        </button>
        <div class="sb-pack-copy">
          <strong>STREET PACK</strong>
          <p>
            3 cards · 1 rare (sometimes mythic) · 1+ fighter · duplicates refund
            <SlimeCityMeatIcon class="sb-inline-meat" />{{
              PACK_DUPLICATE_REFUND
            }}
          </p>
          <p class="sb-pack-count">
            {{ lab.progress.cards.length }}/{{ lab.collectionSize }} CARDS ·
            {{ lab.progress.opened }} OPENED
          </p>
          <button
            type="button"
            class="sb-buy"
            :disabled="!lab.packAffordable || lab.progressBusy"
            @click="buyPack"
          >
            <template v-if="lab.progress.wizPackVouchers">OPEN REWARD</template>
            <template v-else
              >BUY · <SlimeCityMeatIcon class="sb-inline-meat" />{{
                lab.packPrice
              }}</template
            >
          </button>
          <small v-if="lab.packGate">{{ lab.packGate }}.</small>
          <small v-else-if="!lab.packAffordable"
            >{{ Math.max(0, lab.packPrice - lab.progress.meat) }} more Meat from
            fights and bounties.</small
          >
          <small v-if="lab.progress.wizPackVouchers"
            >WizBattle packs saved: {{ lab.progress.wizPackVouchers }}</small
          >
          <details class="sb-odds" data-testid="slime-pack-odds">
            <summary>PACK ODDS</summary>
            <ol class="sb-odds-slots">
              <li v-for="slot in odds.slots" :key="slot">{{ slot }}</li>
            </ol>
            <table class="sb-odds-table">
              <thead>
                <tr>
                  <th scope="col">Tier</th>
                  <th scope="col">Cards</th>
                  <th scope="col">In a pack</th>
                  <th scope="col">Each card</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="tier in odds.tiers" :key="tier.id">
                  <th scope="row">{{ tier.label }}</th>
                  <td>{{ tier.cards }}</td>
                  <td>{{ formatOdds(tier.packChance) }}</td>
                  <td>
                    {{ formatOdds(tier.perCard[0]) }}–{{
                      formatOdds(tier.perCard[1])
                    }}
                  </td>
                </tr>
              </tbody>
            </table>
            <small
              >Odds are the same for every player and never change with your
              collection. Duplicates refund
              <SlimeCityMeatIcon class="sb-inline-meat" />{{
                odds.duplicateRefund
              }}
              each. Meat cannot be cashed out.</small
            >
          </details>
        </div>
      </div>
      <div
        v-if="lab.progress.lastPack.length"
        class="sb-reveal"
        data-testid="slime-pack-reveal"
      >
        <p data-testid="slime-pack-result">
          {{ lastPackSummary(lab.progress) }}
        </p>
        <div class="sb-reveal-cards">
          <div
            v-for="id in lab.progress.lastPack"
            :key="lab.progress.opened + ':' + id"
            class="sb-reveal-card"
          >
            <div class="sb-pack-tags">
              <span
                class="sb-pack-tag"
                :class="'rarity-' + rarityOf(cardById(id))"
                :data-testid="'slime-pack-rarity-' + id"
                >{{ rarityOf(cardById(id)) }}</span
              >
              <span
                v-if="lab.progress.lastPackDuplicates"
                class="sb-pack-tag"
                :class="
                  lab.progress.lastPackDuplicates.includes(id)
                    ? 'is-duplicate'
                    : 'is-new'
                "
                :data-testid="'slime-pack-status-' + id"
              >
                <template v-if="lab.progress.lastPackDuplicates.includes(id)">
                  DUPLICATE · <SlimeCityMeatIcon class="sb-inline-meat" />+{{
                    PACK_DUPLICATE_REFUND
                  }}
                </template>
                <template v-else>NEW</template>
              </span>
            </div>
            <!--
              The art tab is a button of its own, so the card face sits over
              the inspect button (which takes the click through it) instead
              of inside it: no button within a button.
            -->
            <div class="sb-pack-inspect">
              <button
                type="button"
                class="sb-pack-inspect-hit"
                :data-testid="'slime-pack-inspect-' + id"
                :aria-label="'Inspect all evolutions of ' + cardById(id).name"
                @click="emit('inspect', id)"
              />
              <SlimeCityClashCardFace :card-id="id" art-toggle />
            </div>
            <div
              class="sb-pack-faction"
              :class="'sb-faction-' + (packFaction(id)?.color ?? 'neutral')"
              :data-testid="'slime-pack-faction-' + id"
            >
              <SlimeCityArtwork
                v-if="packFaction(id)"
                class="sb-pack-crew-art"
                :image-id="slimeArtId('crews', cardById(id).team)"
                :fallback="packFaction(id)?.insignia"
                alt=""
                compact
              />
              <span v-else aria-hidden="true">◇</span>
              <span>{{ packFaction(id)?.name ?? 'MERCENARY · ANY CREW' }}</span>
            </div>
          </div>
        </div>
      </div>
    </div>

    <div
      v-if="burst"
      :key="burst.at"
      class="sb-burst"
      aria-hidden="true"
      :style="{
        left: burst.x + 'px',
        top: burst.y + 'px',
        '--sb-dx': burst.dx + 'px',
        '--sb-dy': burst.dy + 'px',
      }"
    >
      <SlimeCityMeatIcon class="sb-burst-meat" />
      <b>+{{ burst.meat }}</b>
    </div>
    <p class="sr-only" aria-live="polite">{{ claimAnnouncement }}</p>
  </section>
</template>

<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { useSlimeCityStore } from '~/stores/slimeCity'
import { useSlimeCitySoundStore } from '~/stores/slimeCitySound'
import { slimeArtId, slimeBountyArtId } from '~/utils/slimeCity/artManifest'
import { cardById } from '~/utils/slimeCity/prototypes'
import {
  bountyUnit,
  currentChallenges,
  lastPackSummary,
  rarityOf,
  msUntilReset,
  PACK_DUPLICATE_REFUND,
  TOWER_STARTER_CINDERS,
  towerStarterMissionTeam,
} from '~/utils/slimeCity/progression'
import { PACK_UNLOCK_WINS } from '~/utils/slimeCity/factionUnlocks'
import { formatOdds, packOdds } from '~/utils/slimeCity/packOdds'

const odds = packOdds()

const PIP_LIMIT = 6

type BoardTab = 'daily' | 'weekly' | 'evergreen' | 'packs'

const emit = defineEmits<{ inspect: [id: string] }>()
const lab = useSlimeCityStore()
const sound = useSlimeCitySoundStore()
const packFaction = (id: string) =>
  lab.teams.find((team) => team.id === cardById(id).team)

const wallet = ref<HTMLElement | null>(null)
const walletBump = ref(false)
const justClaimed = ref('')
const dropConfirm = ref('')
const claimAnnouncement = ref('')
const burst = ref<{
  at: number
  x: number
  y: number
  dx: number
  dy: number
  meat: number
} | null>(null)
const now = ref(new Date())
let clock: ReturnType<typeof setInterval> | null = null
let timers: ReturnType<typeof setTimeout>[] = []

onMounted(() => {
  clock = setInterval(() => (now.value = new Date()), 30_000)
})
onUnmounted(() => {
  if (clock) clearInterval(clock)
  timers.forEach(clearTimeout)
})

const challenges = computed(() => currentChallenges(lab.progress, now.value))
const daily = computed(() =>
  challenges.value.filter((quest) => quest.period === 'daily'),
)
const weekly = computed(() =>
  challenges.value.filter((quest) => quest.period === 'weekly'),
)
const readyCount = (list: { ready: boolean; claimed: boolean }[]) =>
  lab.progressLoaded
    ? list.filter((quest) => quest.ready && !quest.claimed).length
    : 0

const tabs = computed(() => {
  const list: {
    id: BoardTab
    label: string
    overline: string
    ready: number
  }[] = [
    {
      id: 'daily',
      label: 'DAILY',
      overline: 'DAILY BOUNTIES',
      ready: readyCount(daily.value),
    },
    {
      id: 'weekly',
      label: 'WEEKLY',
      overline: 'WEEKLY BOUNTIES',
      ready: readyCount(weekly.value),
    },
    {
      id: 'evergreen',
      label: 'EVERGREEN',
      overline: 'EVERGREEN MISSIONS',
      ready: readyCount(lab.evergreenList),
    },
  ]
  if (lab.unlockMode === 'trickle')
    list.push({
      id: 'packs',
      label: 'PACKS',
      overline: 'PACK SHOP',
      ready: lab.packAffordable ? 1 : 0,
    })
  return list
})
const activeTab = computed(
  () => tabs.value.find((tab) => tab.id === lab.boardTab) ?? tabs.value[0]!,
)
watch(
  () => tabs.value.map((tab) => tab.id).join(),
  () => {
    if (!tabs.value.some((tab) => tab.id === lab.boardTab))
      lab.boardTab = 'daily'
  },
  { immediate: true },
)
const activeQuests = computed(() =>
  lab.boardTab === 'weekly'
    ? weekly.value
    : lab.boardTab === 'evergreen'
      ? lab.evergreenList
      : daily.value,
)
/** Claimable first, then outstanding bounties, then paid receipts. */
const visibleQuests = computed(() =>
  activeQuests.value
    .map((quest, order) => ({ quest, order }))
    .sort(
      (a, b) =>
        Number(b.quest.ready) - Number(a.quest.ready) ||
        Number(a.quest.claimed || a.quest.cancelled) -
          Number(b.quest.claimed || b.quest.cancelled) ||
        a.order - b.order,
    )
    .map(({ quest }) => quest),
)

async function dropQuest(id: string): Promise<void> {
  if (dropConfirm.value !== id) {
    dropConfirm.value = id
    return
  }
  dropConfirm.value = ''
  await lab.cancelReward(id)
}

function selectTab(id: BoardTab): void {
  dropConfirm.value = ''
  if (lab.boardTab !== id) sound.cue('select')
  lab.boardTab = id
}
function stepTab(step: number): void {
  const ids = tabs.value.map((tab) => tab.id)
  const at = ids.indexOf(lab.boardTab)
  selectTab(ids[(at + step + ids.length) % ids.length]!)
}

const levelPercent = computed(() => {
  const span = lab.nextLevel - lab.levelFloor
  if (span <= 0) return 0
  return Math.min(100, ((lab.progress.earned - lab.levelFloor) / span) * 100)
})

const resetLabel = computed(() => {
  if (lab.boardTab === 'evergreen') return 'NEVER RESET · PAY ONCE'
  const ms = msUntilReset(
    lab.boardTab === 'weekly' ? 'weekly' : 'daily',
    now.value,
  )
  if (ms === null) return ''
  const minutes = Math.max(1, Math.round(ms / 60_000))
  const days = Math.floor(minutes / 1440)
  const hours = Math.floor((minutes % 1440) / 60)
  const mins = minutes % 60
  const left = days
    ? `${days}D ${hours}H`
    : hours
      ? `${hours}H ${mins}M`
      : `${mins}M`
  return `RESETS IN ${left}`
})

const statusLine = computed(() => {
  if (lab.progressError) return lab.progressError
  if (lab.progressNotice) return lab.progressNotice
  if (lab.progressBusy && !lab.progressLoaded)
    return 'Syncing with your Kind Robots account…'
  return ''
})

const HUES = [96, 280, 190, 30, 330, 150, 220, 50]
/** Each bounty keeps its colour wherever sorting puts its tile. */
function tileHue(id: string): number {
  const at = activeQuests.value.findIndex((quest) => quest.id === id)
  return HUES[Math.max(0, at) % HUES.length]!
}

function rewardLabel(quest: { id: string; meat: number }): string {
  return towerStarterMissionTeam(quest.id)
    ? TOWER_STARTER_CINDERS + ' Cinders'
    : quest.meat + ' Meat'
}

async function claim(id: string, event: MouseEvent): Promise<void> {
  if (towerStarterMissionTeam(id)) {
    await lab.claimReward(id)
    if (lab.evergreenList.find((quest) => quest.id === id)?.claimed) {
      claimAnnouncement.value =
        'Tower mission claimed: +' + TOWER_STARTER_CINDERS + ' Cinders.'
      sound.cue('bell')
    }
    return
  }
  const origin = (event.currentTarget as HTMLElement | null)
    ?.closest('.sb-tile')
    ?.getBoundingClientRect()
  const before = lab.lastClaim?.at ?? 0
  await lab.claimReward(id)
  const paid = lab.lastClaim
  if (!paid || paid.at === before || paid.id !== id) return
  const quest = [...lab.challengeList, ...lab.evergreenList].find(
    (item) => item.id === id,
  )
  claimAnnouncement.value = `${quest?.title ?? 'Bounty'} claimed: +${paid.meat} Meat.`
  sound.cue('bell')
  justClaimed.value = id
  const target = wallet.value?.getBoundingClientRect()
  const host = wallet.value?.closest('.sb-board')?.getBoundingClientRect()
  if (origin && target && host) {
    const x = origin.left + origin.width / 2 - host.left
    const y = origin.top + origin.height / 2 - host.top
    burst.value = {
      at: paid.at,
      x,
      y,
      dx: target.left + target.width / 2 - host.left - x,
      dy: target.top + target.height / 2 - host.top - y,
      meat: paid.meat,
    }
  }
  timers.push(
    setTimeout(() => (walletBump.value = true), lab.reducedMotion ? 0 : 650),
    setTimeout(() => (walletBump.value = false), 1100),
    setTimeout(() => (burst.value = null), 1000),
    setTimeout(() => (justClaimed.value = ''), 1700),
  )
  timers = timers.slice(-8)
}

async function buyPack(): Promise<void> {
  const opened = lab.progress.opened
  await lab.purchasePack()
  if (lab.progress.opened > opened) sound.cue('pack')
}
</script>

<style scoped>
.sb-board {
  position: relative;
  display: flex;
  flex-direction: column;
  min-width: 0;
  min-height: 0;
  height: 100%;
  overflow: hidden;
  background:
    radial-gradient(ellipse at 15% 0%, #5cff2f26, transparent 55%),
    radial-gradient(ellipse at 90% 100%, #ff2f9a26, transparent 50%),
    linear-gradient(180deg, #14102a, #0b0d18 75%);
}
.sb-top {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem 0.75rem;
  padding: 0.6rem clamp(0.6rem, 2cqw, 1.2rem);
}
.sb-wallet {
  display: flex;
  align-items: center;
  gap: 0.35rem;
  padding: 0.2rem 0.75rem 0.2rem 0.25rem;
  border: 2px solid #ffd257;
  border-radius: 999px;
  background: #2a1a10;
  box-shadow: 0 0 0 3px #00000055;
  transition: transform 0.25s cubic-bezier(0.3, 1.8, 0.5, 1);
}
.sb-wallet.is-paid {
  transform: scale(1.18) rotate(-3deg);
}
.sb-wallet b {
  font-size: 1.25rem;
  font-weight: 1000;
  color: #ffe08a;
  font-variant-numeric: tabular-nums;
}
.sb-wallet-icon {
  width: 2.1rem;
  height: 2.1rem;
}
.sb-level {
  display: grid;
  gap: 0.2rem;
  min-width: 5.5rem;
}
.sb-level span {
  font-size: 0.7rem;
  font-weight: 950;
  letter-spacing: 0.14em;
  color: #c8ff78;
}
.sb-level i,
.sb-bar {
  display: block;
  height: 0.45rem;
  border-radius: 999px;
  background: #ffffff1c;
  overflow: hidden;
}
.sb-level em,
.sb-bar em {
  display: block;
  height: 100%;
  border-radius: inherit;
  background: linear-gradient(90deg, #7dff3c, #e6ff6e);
  transition: width 0.6s ease;
}
.sb-tabs {
  display: flex;
  gap: 0.3rem;
  margin-inline: auto;
  padding: 0.25rem;
  border-radius: 0.9rem;
  background: #00000066;
  border: 1px solid #ffffff22;
}
.sb-tab {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.25rem;
  min-height: 2.5rem;
  padding: 0.35rem 0.9rem;
  border-radius: 0.65rem;
  font-size: 0.74rem;
  font-weight: 1000;
  letter-spacing: 0.12em;
  color: #c9c3e6;
  transition:
    background 0.2s,
    color 0.2s,
    transform 0.2s;
}
.sb-tab:hover {
  color: #fff;
}
.sb-tab[aria-selected='true'] {
  color: #120a1e;
  background: var(--sb-tab-color, #c8ff78);
  transform: translateY(-1px);
  box-shadow: 0 4px 0 #00000066;
}
.sb-tab-daily {
  --sb-tab-color: #c8ff78;
}
.sb-tab-weekly {
  --sb-tab-color: #64e8ff;
}
.sb-tab-evergreen {
  --sb-tab-color: #ffcf4d;
}
.sb-tab-packs {
  --sb-tab-color: #ff7ad9;
}
.sb-tab-badge {
  flex: none;
  min-width: 1.25rem;
  height: 1.25rem;
  padding: 0 0.25rem;
  border-radius: 999px;
  background: #ff3b6b;
  color: #fff;
  font-size: 0.75rem;
  line-height: 1.25rem;
  letter-spacing: 0;
  box-shadow: 0 0 0 1px #14102a;
}
.sb-tab-badge.is-empty {
  background: #14102a;
  color: #c9c3e6;
}
.sb-fight {
  display: flex;
  align-items: center;
  gap: 0.45rem;
  min-height: 2.5rem;
  padding: 0.35rem 0.9rem;
  border-radius: 0.7rem;
  border: 2px solid #ff4fa3;
  background: linear-gradient(180deg, #ff4fa3, #c71f6b);
  color: #fff;
  font-size: 0.72rem;
  font-weight: 1000;
  letter-spacing: 0.1em;
  box-shadow: 0 4px 0 #6d0d38;
}
.sb-fight small {
  padding: 0.05rem 0.4rem;
  border-radius: 999px;
  background: #00000040;
  font-size: 0.66rem;
}
.sb-fight:disabled {
  opacity: 0.55;
  cursor: not-allowed;
}
.sb-status {
  margin: 0 clamp(0.6rem, 2cqw, 1.2rem) 0.4rem;
  padding: 0.35rem 0.6rem;
  border-radius: 0.5rem;
  background: #ffffff12;
  font-size: 0.74rem;
  color: #e7e2f6;
}
.sb-status.is-error {
  background: #5c1027;
  color: #ffd9e2;
}
.sb-stage {
  flex: 1 1 auto;
  min-height: 0;
  overflow: auto;
  padding: 0 clamp(0.6rem, 2cqw, 1.2rem) 1rem;
}
.sb-reset {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 0.5rem;
  margin: 0 0 0.55rem;
  font-size: 0.66rem;
  font-weight: 950;
  letter-spacing: 0.18em;
  color: #a9a3c7;
}
.sb-reset b {
  margin-left: auto;
  color: #ffe08a;
}
.sb-all-paid {
  display: grid;
  justify-items: center;
  align-content: center;
  gap: 0.4rem;
  min-height: 60%;
  text-align: center;
}
.sb-all-paid-meat {
  width: 5rem;
  height: 5rem;
  animation: sb-stamp 0.5s cubic-bezier(0.2, 1.6, 0.4, 1) both;
}
.sb-all-paid strong {
  font-size: clamp(1.6rem, 5cqw, 3rem);
  font-weight: 1000;
  font-style: italic;
  color: #c8ff78;
  letter-spacing: -0.02em;
}
.sb-all-paid p {
  margin: 0;
  color: #cfc9e8;
  font-size: 0.85rem;
}
.sb-tile-move {
  transition: transform 0.35s ease;
}
.sb-tile-leave-active {
  position: absolute;
  transition:
    opacity 0.35s ease,
    transform 0.35s ease;
}
.sb-tile-leave-to {
  opacity: 0;
  transform: scale(0.85) translateY(-12px);
}
.sb-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(100%, 15.5rem), 1fr));
  gap: 0.7rem;
  margin: 0;
  padding: 0;
  list-style: none;
}
.sb-tile {
  --sb-hue: 96;
  position: relative;
  display: grid;
  grid-template-columns: 5.4rem minmax(0, 1fr);
  grid-template-rows: 1fr auto;
  gap: 0.35rem 0.7rem;
  padding: 0.6rem;
  border-radius: 1rem;
  border: 2px solid hsl(var(--sb-hue) 70% 55% / 0.55);
  background:
    radial-gradient(
      circle at 0% 0%,
      hsl(var(--sb-hue) 90% 55% / 0.28),
      transparent 60%
    ),
    #1a1630;
  box-shadow: 0 5px 0 #00000055;
  animation: sb-deal 0.35s ease-out both;
}
.sb-tile:nth-child(2) {
  animation-delay: 0.04s;
}
.sb-tile:nth-child(3) {
  animation-delay: 0.08s;
}
.sb-tile:nth-child(4) {
  animation-delay: 0.12s;
}
.sb-tile:nth-child(n + 5) {
  animation-delay: 0.16s;
}
.sb-icon {
  position: relative;
  grid-row: span 2;
  width: 5.4rem;
  aspect-ratio: 1;
  border-radius: 0.8rem;
  overflow: hidden;
  border: 2px solid #00000088;
  background: hsl(var(--sb-hue) 60% 22%);
}
.sb-icon :deep(.slime-art) {
  width: 100%;
  height: 100%;
}
.sb-icon :deep(img) {
  width: 100%;
  height: 100%;
  object-fit: cover;
}
.sb-icon :deep(.slime-art-fallback) {
  display: grid;
  place-items: center;
  width: 100%;
  height: 100%;
  font-size: 2.2rem;
  font-weight: 1000;
  color: hsl(var(--sb-hue) 90% 70%);
  background: radial-gradient(
    circle,
    hsl(var(--sb-hue) 70% 30%),
    hsl(var(--sb-hue) 60% 14%)
  );
}
.sb-body {
  display: grid;
  align-content: start;
  gap: 0.25rem;
  min-width: 0;
}
.sb-body strong {
  font-size: 0.98rem;
  font-weight: 1000;
  line-height: 1.1;
  color: #fff;
}
.sb-body p {
  margin: 0;
  font-size: 0.72rem;
  line-height: 1.3;
  color: #cfc9e8;
}
.sb-progress {
  display: grid;
  gap: 0.3rem;
}
.sb-count {
  display: flex;
  align-items: baseline;
  flex-wrap: wrap;
  gap: 0 0.1rem;
  margin: 0;
  line-height: 1;
  font-variant-numeric: tabular-nums;
}
.sb-count b {
  font-size: 1.6rem;
  font-weight: 1000;
  color: #fff;
}
.sb-count small {
  font-size: 1rem;
  font-weight: 900;
  color: #a9a3c7;
}
.sb-count span {
  margin-left: 0.35rem;
  font-size: 0.62rem;
  font-weight: 950;
  letter-spacing: 0.12em;
  color: hsl(var(--sb-hue) 85% 72%);
}
.sb-tile.is-ready .sb-count b {
  color: #c8ff78;
}
.sb-pips {
  display: flex;
  gap: 0.25rem;
}
.sb-pips i {
  flex: 1;
  max-width: 2.4rem;
  height: 0.55rem;
  border-radius: 999px;
  background: #ffffff1c;
  box-shadow: inset 0 0 0 1px #ffffff22;
  transition: background 0.4s;
}
.sb-pips i.on {
  background: linear-gradient(90deg, #7dff3c, #e6ff6e);
  box-shadow: 0 0 6px #7dff3c88;
}
.sb-tile.is-ready .sb-pips i.on {
  background: linear-gradient(90deg, #ffe45c, #c8ff78);
}
.sb-reward,
.sb-claim {
  align-self: end;
  justify-self: end;
  grid-column: 2;
}
.sb-reward {
  display: inline-flex;
  align-items: center;
  gap: 0.2rem;
  font-size: 0.9rem;
  font-weight: 1000;
  color: #ffe08a;
}
.sb-reward-meat,
.sb-claim-meat,
.sb-inline-meat {
  width: 1.35rem;
  height: 1.35rem;
}
.sb-inline-meat {
  display: inline-block;
  vertical-align: middle;
  width: 1.1rem;
  height: 1.1rem;
  margin: 0 0.1rem;
}
.sb-claim {
  display: inline-flex;
  align-items: center;
  gap: 0.45rem;
  min-height: 2.6rem;
  padding: 0.3rem 0.85rem;
  border-radius: 0.75rem;
  border: 2px solid #1b2d06;
  background: linear-gradient(180deg, #d8ff6a, #7ddb22);
  color: #16240a;
  font-weight: 1000;
  letter-spacing: 0.08em;
  box-shadow: 0 4px 0 #3c6a0d;
  transition: transform 0.12s;
}
.sb-claim b {
  display: inline-flex;
  align-items: center;
  gap: 0.15rem;
  font-size: 0.95rem;
}
.sb-claim:hover:not(:disabled) {
  transform: translateY(-2px);
}
.sb-claim:active:not(:disabled) {
  transform: translateY(2px);
  box-shadow: 0 1px 0 #3c6a0d;
}
.sb-claim:disabled {
  opacity: 0.6;
}
.sb-tile.is-ready {
  border-color: #c8ff78;
  animation:
    sb-deal 0.35s ease-out both,
    sb-ready 1.6s ease-in-out 0.4s 3;
}
.sb-tile.is-ready .sb-icon {
  border-color: #c8ff78;
}
.sb-tile.is-ready .sb-bar em {
  background: linear-gradient(90deg, #ffe45c, #c8ff78);
}
.sb-tile.is-claimed {
  border-style: dashed;
  border-color: #ffffff40;
  background: #1a1a22;
  box-shadow: none;
}
.sb-tile.is-claimed .sb-icon :deep(img) {
  filter: grayscale(1) brightness(0.65);
}
.sb-tile.is-claimed .sb-body p {
  color: #9f99bd;
}
.sb-tile.is-claimed .sb-reward {
  color: #b8b2d4;
}
.sb-drop {
  position: absolute;
  top: 0.15rem;
  right: 0.15rem;
  z-index: 2;
  min-width: 1.6rem;
  min-height: 1.6rem;
  padding: 0 0.3rem;
  border: 1px solid #ffffff66;
  border-radius: 0.4rem;
  background: #14102aee;
  color: #ff9ab2;
  font-size: 0.8rem;
  font-weight: 900;
}
.sb-drop:focus-visible,
.sb-drop:hover {
  outline: 2px solid #ff9ab2;
}
.sb-stamp {
  position: absolute;
  inset: auto 0.15rem 0.6rem;
  padding: 0.1rem 0;
  border: 3px solid #ff3b6b;
  border-radius: 0.35rem;
  color: #ff3b6b;
  background: #14102acc;
  font-size: 0.95rem;
  font-weight: 1000;
  letter-spacing: 0.22em;
  text-align: center;
  transform: rotate(-14deg);
}
.sb-tile.is-just-claimed .sb-stamp {
  animation: sb-stamp 0.45s cubic-bezier(0.2, 1.6, 0.4, 1) both;
}
.sb-tile.is-just-claimed {
  animation: sb-pop 0.5s ease-out;
}
.sb-burst {
  position: absolute;
  z-index: 30;
  display: flex;
  align-items: center;
  gap: 0.2rem;
  pointer-events: none;
  transform: translate(-50%, -50%);
  animation: sb-fly 0.8s cubic-bezier(0.5, -0.4, 0.7, 1) forwards;
}
.sb-burst b {
  font-size: 1.3rem;
  font-weight: 1000;
  color: #ffe08a;
  text-shadow:
    0 2px 0 #4a2a00,
    0 0 12px #ffbf2f;
}
.sb-burst-meat {
  width: 3rem;
  height: 3rem;
  filter: drop-shadow(0 0 10px #ffbf2f);
}
.sb-shop {
  display: grid;
  align-content: start;
  gap: 1rem;
}
.sb-pack-gate {
  display: flex;
  gap: 0.9rem;
  align-items: center;
  padding: 0.85rem 1rem;
  border: 2px dashed #ffd56b;
  border-radius: 1rem;
  background:
    radial-gradient(circle at 10% 50%, #ffd56b22, transparent 55%), #1a1407;
  color: #fff3d0;
}
.sb-gate-lock {
  flex: none;
  font-size: clamp(1.8rem, 5cqw, 2.8rem);
  filter: drop-shadow(0 0 10px #ffd56b88);
}
.sb-pack-gate strong {
  display: block;
  color: #ffd56b;
  font-size: clamp(1rem, 3cqw, 1.4rem);
  font-weight: 1000;
  font-style: italic;
  letter-spacing: -0.01em;
}
.sb-pack-gate p {
  margin: 0.15rem 0 0.4rem;
  font-weight: 800;
}
.sb-pack-gate small {
  color: #e8dcb8;
  font-size: 0.72rem;
}
.sb-gate-pips {
  display: flex;
  gap: 0.3rem;
  margin: 0 0 0.4rem;
  padding: 0;
  list-style: none;
}
.sb-gate-pips li {
  display: grid;
  place-items: center;
  width: 1.6rem;
  height: 1.6rem;
  border: 2px solid #ffd56b77;
  border-radius: 50%;
  color: #ffd56b99;
  font-size: 0.7rem;
  font-weight: 950;
}
.sb-gate-pips li.done {
  border-color: #c5ff59;
  background: #c5ff59;
  color: #10200a;
}
.sb-pack.is-gated .sb-pack-art {
  filter: grayscale(0.8) brightness(0.6);
}
.sb-pack {
  display: grid;
  grid-template-columns: minmax(8rem, 15rem) minmax(0, 1fr);
  gap: 1rem;
  align-items: center;
}
.sb-pack-art {
  width: 100%;
  aspect-ratio: 3 / 4;
  border-radius: 1rem;
  overflow: hidden;
  border: 3px solid #ff7ad9;
  box-shadow: 0 6px 0 #00000077;
  transition: transform 0.2s;
}
.sb-pack-art :deep(.slime-art),
.sb-pack-art :deep(img) {
  width: 100%;
  height: 100%;
  object-fit: cover;
}
.sb-pack-art.is-affordable {
  animation: sb-wiggle 2.4s ease-in-out 0.5s 2;
}
.sb-pack-art.is-affordable:hover {
  transform: rotate(-3deg) scale(1.03);
}
.sb-pack-art:disabled {
  cursor: not-allowed;
  filter: saturate(0.7);
}
.sb-odds {
  margin-top: 0.35rem;
  font-size: 0.72rem;
}
.sb-odds summary {
  cursor: pointer;
  font-weight: 800;
  letter-spacing: 0.08em;
}
.sb-odds-slots {
  margin: 0.35rem 0;
  padding-left: 1.1rem;
  list-style: decimal;
}
.sb-odds-table {
  width: 100%;
  border-collapse: collapse;
  margin-bottom: 0.35rem;
}
.sb-odds-table th,
.sb-odds-table td {
  padding: 0.15rem 0.3rem;
  text-align: left;
  border-bottom: 1px solid color-mix(in oklab, currentColor 20%, transparent);
}
.sb-pack-copy {
  display: grid;
  gap: 0.45rem;
  justify-items: start;
}
.sb-pack-copy strong {
  font-size: clamp(1.4rem, 4cqw, 2.4rem);
  font-weight: 1000;
  font-style: italic;
  letter-spacing: -0.03em;
  color: #ff9be3;
}
.sb-pack-copy p {
  margin: 0;
  font-size: 0.8rem;
  color: #e7e2f6;
}
.sb-pack-count {
  font-size: 0.68rem !important;
  letter-spacing: 0.14em;
  color: #a9a3c7 !important;
}
.sb-pack-copy small {
  font-size: 0.72rem;
  color: #cfc9e8;
}
.sb-buy {
  min-height: 2.75rem;
  padding: 0.4rem 1.2rem;
  border-radius: 0.8rem;
  border: 2px solid #4c0b38;
  background: linear-gradient(180deg, #ff9be3, #e0359f);
  color: #22041a;
  font-weight: 1000;
  letter-spacing: 0.1em;
  box-shadow: 0 4px 0 #6d0d4f;
}
.sb-buy:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}
.sb-reveal {
  display: grid;
  gap: 0.5rem;
}
.sb-reveal p {
  margin: 0;
  font-size: 0.76rem;
  color: #e7e2f6;
}
.sb-shop-revealed .sb-pack {
  grid-template-columns: minmax(4rem, 7rem) minmax(0, 1fr);
}
.sb-reveal-cards {
  display: grid;
  grid-template-columns: repeat(3, minmax(11rem, 16rem));
  gap: 0.75rem;
  overflow-x: auto;
  overscroll-behavior-x: contain;
  scroll-snap-type: x proximity;
  padding: 0.25rem 0.25rem 0.75rem;
}
.sb-reveal-card {
  min-width: 0;
  display: grid;
  gap: 0.4rem;
  align-content: start;
  scroll-snap-align: start;
  animation: sb-deal 0.4s ease-out both;
}
.sb-pack-inspect {
  --rules-open: 1;
  position: relative;
  display: block;
  min-width: 0;
  width: 100%;
  aspect-ratio: 2 / 3;
  padding: 0;
  border: 0;
  border-radius: 0.8rem;
  overflow: hidden;
  background: transparent;
}
.sb-pack-inspect-hit {
  position: absolute;
  inset: 0;
  padding: 0;
  border: 0;
  background: transparent;
  cursor: pointer;
}
/* Clicks fall through the face to the inspect button, except on the tab. */
.sb-pack-inspect :deep(.ccf) {
  pointer-events: none;
}
.sb-pack-inspect :deep(.ccf-art-toggle) {
  pointer-events: auto;
}
.sb-pack-inspect:has(.sb-pack-inspect-hit:focus-visible) {
  outline: 2px solid #fff;
  outline-offset: 2px;
}
.sb-pack-tags {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.2rem;
}
.sb-pack-tag {
  display: inline-flex;
  align-items: center;
  gap: 0.1rem;
  padding: 0.2rem 0.3rem;
  border: 1px solid currentColor;
  border-radius: 0.3rem;
  font-size: 0.74rem;
  font-weight: 900;
  line-height: 1.15;
  text-transform: uppercase;
  color: #e2e8f0;
  background: #141c2b;
}
.sb-pack-tag.rarity-common {
  color: #e2e8f0;
  background: #253346;
}
.sb-pack-tag.rarity-uncommon {
  color: #8ce8ff;
  background: #10394c;
}
.sb-pack-tag.rarity-rare {
  color: #ffdc79;
  background: #503316;
  font-weight: 1000;
  letter-spacing: 0.08em;
  text-shadow: 0 0 0.4rem #ffc44b88;
  box-shadow: 0 0 0.55rem #ffc44b55;
}
.sb-pack-tag.rarity-mythic {
  color: var(--color-warning-content);
  background: var(--color-warning);
  border-color: var(--color-accent);
  font-weight: 1000;
  letter-spacing: 0.1em;
  box-shadow:
    0 0 0 1px var(--color-accent),
    0 0 0.8rem color-mix(in oklab, var(--color-warning) 70%, transparent);
}
.sb-pack-tag.is-new {
  color: #152510;
  background: #baff72;
}
.sb-pack-tag.is-duplicate {
  color: #482409;
  background: #ffcf91;
}
.sb-pack-faction {
  display: flex;
  align-items: center;
  gap: 0.3rem;
  padding: 0.25rem;
  border: 1px solid currentColor;
  border-radius: 0.4rem;
  background: #141c2b;
  color: #c9e3dc;
  font-size: 0.65rem;
  font-weight: 900;
  line-height: 1.2;
}
.sb-pack-crew-art {
  flex: 0 0 1.6rem;
  width: 1.6rem;
  height: 1.6rem;
  border-radius: 0.25rem;
}
.sb-faction-red {
  color: #fe6657;
}
.sb-faction-blue {
  color: #6fc8ff;
}
.sb-faction-purple {
  color: #d38cff;
}
.sb-faction-green {
  color: #c7fa62;
}
.sb-faction-gold {
  color: #f7c968;
}
.sb-reveal-card:nth-child(2) {
  animation-delay: 0.12s;
}
.sb-reveal-card:nth-child(3) {
  animation-delay: 0.24s;
}
.sb-board button:focus-visible {
  outline: 3px solid #ffe08a;
  outline-offset: 2px;
}
.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip: rect(0 0 0 0);
  white-space: nowrap;
}
@keyframes sb-deal {
  from {
    opacity: 0;
    transform: translateY(10px) scale(0.97);
  }
}
@keyframes sb-ready {
  50% {
    box-shadow:
      0 5px 0 #00000055,
      0 0 0 4px #c8ff7855,
      0 0 26px #c8ff78aa;
  }
}
@keyframes sb-pop {
  40% {
    transform: scale(1.04);
  }
}
@keyframes sb-stamp {
  from {
    opacity: 0;
    transform: rotate(-14deg) scale(2.4);
  }
}
@keyframes sb-fly {
  0% {
    transform: translate(-50%, -50%) scale(0.6);
    opacity: 0;
  }
  20% {
    transform: translate(-50%, -80%) scale(1.15);
    opacity: 1;
  }
  100% {
    transform: translate(calc(-50% + var(--sb-dx)), calc(-50% + var(--sb-dy)))
      scale(0.45);
    opacity: 0.2;
  }
}
@keyframes sb-wiggle {
  45%,
  55% {
    transform: rotate(0);
  }
  48% {
    transform: rotate(-3deg);
  }
  52% {
    transform: rotate(3deg);
  }
}
.sb-calm .sb-burst {
  display: none;
}
.sb-stage {
  container: sb-stage / size;
}
@container sb-stage (min-width: 40rem) {
  .sb-grid {
    --sb-cols: 3;
    --sb-rows: 2;
    grid-template-columns: repeat(var(--sb-cols), minmax(0, 1fr));
  }
  .sb-grid-evergreen {
    --sb-cols: 4;
    --sb-rows: 2;
  }
  .sb-tile {
    grid-template-columns: minmax(0, 1fr);
    grid-template-rows: auto 1fr auto;
    justify-items: center;
    gap: 0.5rem;
    padding: 0.7rem;
    text-align: center;
  }
  .sb-icon {
    grid-row: auto;
    width: min(100%, calc((100cqh - 2.6rem) / var(--sb-rows) - 12.5rem));
    min-width: 5.5rem;
    border-radius: 1rem;
  }
  .sb-body {
    justify-items: center;
    width: 100%;
  }
  .sb-body strong {
    font-size: 1.1rem;
  }
  .sb-progress {
    width: 100%;
  }
  .sb-count,
  .sb-pips {
    justify-content: center;
  }
  .sb-reward,
  .sb-claim {
    grid-column: 1;
    justify-self: center;
  }
  .sb-stamp {
    inset: auto 8% 12%;
    font-size: clamp(0.95rem, 3cqh, 1.6rem);
    border-width: 4px;
  }
}
@container sb-stage (min-width: 62rem) {
  .sb-grid-daily,
  .sb-grid-weekly {
    --sb-cols: 6;
    --sb-rows: 1;
  }
}
@media (prefers-reduced-motion: reduce) {
  .sb-board *,
  .sb-board *::before,
  .sb-board *::after {
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.01ms !important;
  }
  .sb-burst {
    display: none;
  }
}
@media (max-width: 640px) {
  .sb-top {
    gap: 0.4rem;
  }
  .sb-tabs {
    order: 5;
    width: 100%;
    justify-content: space-between;
  }
  .sb-tab {
    flex: 1;
    min-width: 0;
    gap: 0.15rem;
    padding-inline: 0.15rem;
    font-size: 0.62rem;
    letter-spacing: 0;
  }
  .sb-fight {
    margin-left: auto;
  }
  .sb-tile {
    grid-template-columns: 4.4rem minmax(0, 1fr);
  }
  .sb-icon {
    width: 4.4rem;
  }
  .sb-pack {
    grid-template-columns: 8rem minmax(0, 1fr);
  }
  .sb-shop-revealed .sb-pack {
    grid-template-columns: 4.5rem minmax(0, 1fr);
  }
  .sb-reveal-cards {
    grid-template-columns: repeat(3, minmax(12rem, 68%));
  }
}
</style>
