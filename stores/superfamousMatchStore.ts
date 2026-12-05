import { defineStore } from 'pinia'
import { computed, reactive, ref } from 'vue'
import type { SignaturePowerId } from '~/utils/cometAcademy/specialPowers'
import { sfCpuAct } from '~/utils/superfamous/cpu'
import type { SfPlayRoleId } from '~/utils/superfamous/effects'
import {
  parseSfMatch,
  SF_MIN_SEATS,
  sfBidError,
  sfBidSpent,
  sfCard,
  sfChoose,
  sfEdge,
  sfEmptyBid,
  sfNewMatch,
  sfNextRound,
  sfPickStarter,
  sfResolveRound,
  sfRizzLeft,
  sfRolePoints,
  sfStandings,
  sfSubmitBid,
  sfTokensFor,
  type SfBid,
  type SfMatch,
  type SfSeatConfig,
} from '~/utils/superfamous/match'
import { sfSeatPlayer } from '~/utils/superfamous/matchView'
import { SF_MAX_SEATS } from '~/utils/superfamous/starter'

export const SF_MATCH_KEY = 'kr-superfamous-match-v1'

export const useSuperfamousMatchStore = defineStore('superfamousMatch', () => {
  const match = ref<SfMatch | null>(null)
  const seatCount = ref(3)
  const humanCount = ref(1)
  const cover = ref(false)
  const bid = reactive<SfBid>(sfEmptyBid())
  const storageWarning = ref('')
  const loaded = ref(false)
  const inspect = ref('')
  const hovered = ref('')

  const activeIndex = computed(() => {
    const current = match.value
    if (!current) return -1
    if (current.phase === 'pick')
      return current.seats.findIndex(
        (seat) => seat.kind === 'human' && !seat.signature,
      )
    if (current.phase === 'bid')
      return current.seats.findIndex(
        (seat) => seat.kind === 'human' && !seat.bid,
      )
    return -1
  })
  const active = computed(() => match.value?.seats[activeIndex.value] ?? null)
  const activePlayer = computed(() =>
    match.value && activeIndex.value >= 0
      ? sfSeatPlayer(match.value, activeIndex.value)
      : '',
  )
  const hotseat = computed(
    () =>
      (match.value?.seats.filter((seat) => seat.kind === 'human').length ?? 0) >
      1,
  )
  const cards = computed(() => {
    const current = match.value
    if (!current || current.round < 1) return []
    return current.board.map((id) => sfCard(current, id))
  })
  const bidding = computed(
    () => match.value?.phase === 'bid' && activeIndex.value >= 0,
  )
  const tokens = computed(() =>
    match.value && bidding.value
      ? sfTokensFor(match.value, activeIndex.value)
      : 0,
  )
  const left = computed(() => tokens.value - sfBidSpent(bid))
  const rizzLeft = computed(() =>
    active.value ? sfRizzLeft(active.value, bid) : 0,
  )
  const armorLeft = computed(
    () =>
      (active.value?.armor ?? 0) +
      bid.buyArmor -
      Object.values(bid.armor).reduce((total, value) => total + value, 0),
  )
  const bidError = computed(() =>
    match.value && bidding.value
      ? sfBidError(match.value, activeIndex.value, bid)
      : null,
  )
  const standings = computed(() =>
    match.value ? sfStandings(match.value) : [],
  )
  const looked = computed(() => {
    const id = hovered.value || inspect.value
    return cards.value.find((card) => card.id === id) ?? null
  })

  function without(record: Record<string, number>, id: string) {
    return Object.fromEntries(
      Object.entries(record).filter(([key]) => key !== id),
    )
  }

  function resetBid() {
    Object.assign(bid, sfEmptyBid())
    inspect.value = ''
    hovered.value = ''
  }

  function look(id: string) {
    inspect.value = id
  }

  function peek(id: string) {
    hovered.value = id
  }

  function canPlace(id: string) {
    const card = cards.value.find((entry) => entry.id === id)
    if (!card || !bidding.value) return false
    return left.value >= (bid.tokens[id] ? 1 : card.min)
  }

  function canShield(id: string) {
    return bidding.value && Boolean(bid.tokens[id]) && armorLeft.value > 0
  }

  function tap(id: string) {
    if (inspect.value !== id) {
      inspect.value = id
      return
    }
    if (canPlace(id)) addTokens(id, 1)
  }

  function save() {
    try {
      if (match.value)
        localStorage.setItem(SF_MATCH_KEY, JSON.stringify(match.value))
      else localStorage.removeItem(SF_MATCH_KEY)
      storageWarning.value = ''
    } catch {
      storageWarning.value = 'This match could not be saved on this device.'
    }
  }

  function load(force = false) {
    if (loaded.value && !force) return
    if (force) resetBid()
    loaded.value = true
    try {
      match.value = parseSfMatch(localStorage.getItem(SF_MATCH_KEY))
    } catch {
      storageWarning.value = 'A saved match could not be read on this device.'
    }
    cover.value = hotseat.value && activeIndex.value >= 0
  }

  function setSeats(count: number) {
    seatCount.value = Math.min(SF_MAX_SEATS, Math.max(SF_MIN_SEATS, count))
    humanCount.value = Math.min(humanCount.value, seatCount.value)
  }

  function setHumans(count: number) {
    humanCount.value = Math.min(seatCount.value, Math.max(1, count))
  }

  function start() {
    const humans = Math.min(humanCount.value, seatCount.value)
    const config: SfSeatConfig[] = Array.from(
      { length: seatCount.value },
      (_, index) =>
        index < humans
          ? {
              kind: 'human',
              name: humans === 1 ? 'You' : `Player ${index + 1}`,
            }
          : { kind: 'cpu', name: 'Rival' },
    )
    match.value = sfNewMatch(Date.now() % 2147483647, config)
    resetBid()
    cover.value = humans > 1
    save()
  }

  function pick(signature: SignaturePowerId) {
    const current = match.value
    if (!current || activeIndex.value < 0) return
    if (!sfPickStarter(current, activeIndex.value, signature)) return
    resetBid()
    cover.value = hotseat.value && activeIndex.value >= 0
    save()
  }

  function addTokens(id: string, step: number) {
    const card = cards.value.find((entry) => entry.id === id)
    if (!card) return
    const now = bid.tokens[id] ?? 0
    let next = now + step
    if (step > 0 && now === 0) next = card.min
    if (next < card.min) next = 0
    if (next > 0) bid.tokens[id] = next
    else {
      bid.tokens = without(bid.tokens, id)
      bid.armor = without(bid.armor, id)
    }
  }

  function addArmor(id: string, step: number) {
    const next = Math.max(0, (bid.armor[id] ?? 0) + step)
    if (next > 0) bid.armor[id] = next
    else bid.armor = without(bid.armor, id)
  }

  function buyArmor(step: number) {
    bid.buyArmor = Math.max(0, bid.buyArmor + step)
  }

  function addRolePoint(role: SfPlayRoleId, step: number) {
    const seat = active.value
    if (!bidding.value || !seat?.roles[role]) return
    const next = (bid.rolePoints[role] ?? 0) + step
    if (next < 0 || sfRolePoints(seat, role) + next > 3) return
    if (step > 0 && rizzLeft.value < step) return
    if (next) bid.rolePoints[role] = next
    else
      bid.rolePoints = Object.fromEntries(
        Object.entries(bid.rolePoints).filter(([key]) => key !== role),
      )
  }

  function seal() {
    const current = match.value
    if (!current || !bidding.value) return
    if (sfSubmitBid(current, activeIndex.value, bid)) return
    resetBid()
    if (activeIndex.value >= 0) cover.value = true
    else {
      sfCpuAct(current)
      sfResolveRound(current)
      sfCpuAct(current)
    }
    save()
  }

  function choose(index: number, option: string) {
    if (match.value && sfChoose(match.value, index, option)) save()
  }

  function next() {
    const current = match.value
    if (!current || !sfNextRound(current)) return
    resetBid()
    cover.value = hotseat.value && current.phase === 'bid'
    save()
  }

  function abandon() {
    match.value = null
    resetBid()
    cover.value = false
    save()
  }

  function edge(id: string) {
    return match.value && bidding.value
      ? sfEdge(match.value, activeIndex.value, id)
      : null
  }

  return {
    match,
    seatCount,
    humanCount,
    cover,
    bid,
    storageWarning,
    activeIndex,
    active,
    activePlayer,
    hotseat,
    cards,
    bidding,
    tokens,
    left,
    armorLeft,
    bidError,
    standings,
    inspect,
    looked,
    look,
    peek,
    tap,
    canPlace,
    canShield,
    load,
    setSeats,
    setHumans,
    start,
    pick,
    addTokens,
    addArmor,
    buyArmor,
    rizzLeft,
    addRolePoint,
    seal,
    choose,
    next,
    abandon,
    edge,
  }
})
