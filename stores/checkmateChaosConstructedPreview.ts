import { computed, ref, shallowRef, watch } from 'vue'
import {
  decodeLocal,
  resignLocal,
  guestJournalAllowed,
  encodeLocal,
  localMatchKey,
  type LocalJournal,
} from '~/utils/checkmateChaos/localMatchSave'
import { useUserStore } from '~/stores/userStore'
import { performFetch } from '~/stores/utils'
import {
  SOLO_RUN_SAVE_KEY,
  runDeviceKey,
  encodeRunSave,
  decodeRunSave,
} from '~/utils/checkmateChaos/rogueliteSave'
import { gameSaveBySlug } from '~/utils/gameSaves/registry'
import {
  GAME_SAVE_KIND,
  GAME_SAVE_VERSION,
  parseGameSave,
  type GameSaveEnvelope,
} from '~/utils/gameSaves/envelope'
import { CAMPAIGNS } from '~/utils/checkmateChaos/campaigns'
import {
  RUN_VERSION,
  startSoloRun,
  applySoloRunCommand,
  retrySoloRun,
  runView,
  runDifficulty,
  type SoloRun,
  type SoloRunCommand,
} from '~/utils/checkmateChaos/roguelite'
import { isLegalRunDeck } from '~/utils/checkmateChaos/constructedMatch'
import { defineStore } from 'pinia'
import { useCheckmateChaosCollectionStore } from '~/stores/checkmateChaosCollection'
import {
  createDraft,
  draftView,
  pickDraftCard,
  completeCpuDraft,
  draftedMatchConfig,
  type DraftState,
} from '~/utils/checkmateChaos/draft'
import { savedDeckCards } from '~/utils/checkmateChaos/deckBuilder'
import {
  CATALOG_VERSION,
  STARTER_DECKS,
  cardById,
  type DeckFormat,
} from '~/utils/checkmateChaos/cards'
import {
  CHAOS_SCHEDULE,
  chaosCountdown,
} from '~/utils/checkmateChaos/chaosClock'
import {
  initialPosition,
  moveKey,
  toFen,
  type Move,
} from '~/utils/checkmateChaos/chess'
import {
  applyConstructedTurn,
  createConstructedMatch,
  type ConstructedMatch,
  constructedView,
} from '~/utils/checkmateChaos/constructedMatch'
import {
  applySharedTurn,
  createSharedMatch,
  sharedView,
  SHARED_POOL_VERSION,
  type SharedMatch,
} from '~/utils/checkmateChaos/sharedMatch'
import { requestCpuTurn } from '~/utils/checkmateChaos/cpuWorkerClient'
import type { CpuDifficulty } from '~/utils/checkmateChaos/cpu'
import {
  legalVariantTurns,
  type CardInstance,
} from '~/utils/checkmateChaos/legalTurns'
import { previewCardChoices } from '~/utils/checkmateChaos/previewChoices'
import {
  prepareCard,
  type VariantTurn,
} from '~/utils/checkmateChaos/variantTurns'
import { applyVariantMove } from '~/utils/checkmateChaos/variantMoves'
import type { Color } from '~/utils/checkmateChaos/effectSlots'

export const useCheckmateChaosConstructedPreviewStore = defineStore(
  'checkmate-chaos-constructed-preview',
  () => {
    const match = shallowRef<ConstructedMatch | SharedMatch | null>(null)
    const mode = ref<'constructed' | 'shared' | 'roguelite'>('constructed')
    const run = shallowRef<SoloRun | null>(null)
    const runWorld = ref(CAMPAIGNS[0]!.id)
    const runSeed = ref(843)
    const runProjection = computed(() =>
      run.value ? runView(run.value) : null,
    )
    const runBattle = computed(
      () => mode.value !== 'roguelite' || run.value?.stage === 'battle',
    )
    const user = useUserStore()
    const runAccount = computed(() => {
      const id = user.authenticatedUserId
      return typeof id === 'number' && id > 0 && id !== 10 ? id : null
    })
    const runSaveBusy = ref(false)
    const runSaveRead = ref(false)
    const runSaveMessage = ref('')
    const remoteRun = shallowRef<SoloRun | null>(null)
    const runRevision = ref<number | null>(null)
    let runSaveEnvelope: GameSaveEnvelope | null = null
    let runSaveGeneration = 0
    watch(
      () => user.authenticatedUserId,
      () => {
        runSaveGeneration++
        const wasRun = mode.value === 'roguelite'
        savedWhiteDeck.value = ''
        savedBlackDeck.value = ''
        useDraft.value = false
        reset()
        if (!wasRun) restoreLocal()
        run.value = null
        remoteRun.value = null
        runSaveEnvelope = null
        runRevision.value = null
        runSaveRead.value = false
        runSaveBusy.value = false
        runSaveMessage.value = ''
        if (mode.value === 'roguelite' && import.meta.client) restoreDeviceRun()
      },
      { flush: 'sync' },
    )
    const opponent = ref<'local' | 'cpu'>('local')
    const difficulty = ref<CpuDifficulty>('normal')
    const cpuBusy = ref(false)
    let activeSearch: ReturnType<typeof requestCpuTurn> | null = null
    const cpuTurn = computed(() =>
      Boolean(
        match.value &&
        runBattle.value &&
        !match.value.result &&
        opponent.value === 'cpu' &&
        match.value.board.position.t === -1,
      ),
    )
    const chaosClock = computed(() =>
      chaosCountdown(match.value?.chaos, match.value?.board.ply ?? 0),
    )
    const handoff = ref(false)
    const localResigned = ref<Color | undefined>(undefined)
    let localJournal: Extract<LocalJournal, { config: unknown }> | null = null
    let restoringLocal = false
    function saveLocal() {
      if (
        !import.meta.client ||
        restoringLocal ||
        opponent.value !== 'local' ||
        !localJournal ||
        mode.value === 'roguelite'
      )
        return
      try {
        localStorage.setItem(
          localMatchKey(user.authenticatedUserId, 'cards'),
          encodeLocal({
            journal: localJournal,
            handoff: handoff.value,
            rotate: rotate.value,
            resigned: localResigned.value,
          }),
        )
      } catch {
        message.value = 'Local checkpoint unavailable.'
      }
    }
    function restoreLocal(next?: 'constructed' | 'shared') {
      if (!import.meta.client) return
      restoringLocal = true
      try {
        const raw = localStorage.getItem(
          localMatchKey(user.authenticatedUserId, 'cards'),
        )
        if (!raw) return
        const saved = decodeLocal(raw)
        if (
          !('config' in saved.journal) ||
          !('board' in saved.game) ||
          (next && saved.journal.mode !== next)
        )
          return
        if (runAccount.value === null && !guestJournalAllowed(saved.journal))
          throw Error('Guest checkpoint must use starter decks')
        localJournal = saved.journal
        localResigned.value = saved.resigned
        mode.value = saved.journal.mode
        opponent.value = 'local'
        match.value = saved.game
        handoff.value = saved.handoff && !saved.game.result
        rotate.value = saved.rotate
        clearSelection()
      } catch {
        message.value = 'Local checkpoint incompatible.'
      } finally {
        restoringLocal = false
      }
    }
    const rotate = ref(true)
    watch([handoff, rotate], saveLocal, { flush: 'post' })
    const collection = useCheckmateChaosCollectionStore()
    const savedWhiteDeck = ref('')
    const savedBlackDeck = ref('')
    const useDraft = ref(false)
    const draftSeed = ref(12345)
    const draftFormat = ref<DeckFormat>('standard')
    const draft = shallowRef<DraftState | null>(null)
    const draftSeat = ref<Color>(1)
    const draftHandoff = ref(false)
    const draftProjection = computed(() =>
      draft.value && !draftHandoff.value
        ? draftView(draft.value, draftSeat.value)
        : null,
    )
    const whiteDeck = ref(0)
    const blackDeck = ref(1)
    const selectedCard = ref<string | null>(null)
    const choiceIndex = ref<number | null>(null)
    const discarded = ref<string[]>([])
    const origin = ref<number | null>(null)
    const promotionChoices = ref<Move[]>([])
    const placementMove = shallowRef<Move | null>(null)
    const message = ref('')
    const side = computed<Color>(() =>
      match.value?.board.position.t === -1 ? -1 : 1,
    )
    const handSlots = computed<readonly (CardInstance | null)[]>(() => {
      const current = match.value
      if (!current || handoff.value || !runBattle.value) return []
      if ('row' in current) return current.row
      return cpuTurn.value ? [] : current.zones[side.value].hand
    })
    const hand = computed<CardInstance[]>(() =>
      handSlots.value.filter((item): item is CardInstance => item !== null),
    )
    const card = computed(() =>
      hand.value.find((item) => item.instanceId === selectedCard.value),
    )
    const definition = computed(() =>
      card.value ? cardById(card.value.cardId) : undefined,
    )
    const choices = computed(() =>
      match.value && card.value && !match.value.result
        ? previewCardChoices(match.value.board, card.value)
        : [],
    )
    const choice = computed(() =>
      choiceIndex.value === null ? undefined : choices.value[choiceIndex.value],
    )
    const turns = computed<VariantTurn[]>(() => {
      if (
        !match.value ||
        !runBattle.value ||
        match.value.result ||
        handoff.value ||
        cpuTurn.value
      )
        return []
      return (
        choice.value?.turns ?? [...legalVariantTurns(match.value.board, [])]
      )
    })
    const prepared = computed(() => {
      if (!match.value || handoff.value) return null
      return prepareCard(match.value.board, choice.value?.play).state
    })
    const position = computed(() => {
      const board = prepared.value
      if (!board) return null
      return placementMove.value
        ? applyVariantMove(board, board, placementMove.value).position
        : board.position
    })
    const squares = computed(() => {
      const list = Array.from(
        { length: 64 },
        (_, i) => Math.floor(i / 8) * 16 + (i % 8),
      )
      return opponent.value === 'local' && rotate.value && side.value === -1
        ? list.reverse()
        : list
    })
    const placements = computed(() =>
      placementMove.value
        ? turns.value.filter(
            (turn) =>
              moveKey(turn.move) === moveKey(placementMove.value!) &&
              turn.pawnSquare !== undefined,
          )
        : [],
    )
    const targets = computed(() =>
      placementMove.value
        ? placements.value.map((turn) => turn.pawnSquare!)
        : [
            ...new Set(
              turns.value
                .filter((turn) => turn.move.from === origin.value)
                .map((turn) => turn.move.to),
            ),
          ],
    )
    const origins = computed(() => [
      ...new Set(turns.value.map((turn) => turn.move.from)),
    ])

    function clearMove() {
      origin.value = null
      promotionChoices.value = []
      placementMove.value = null
    }

    function clearSelection() {
      selectedCard.value = null
      choiceIndex.value = null
      discarded.value = []
      clearMove()
      message.value = ''
    }

    function cancelCpu() {
      const search = activeSearch
      activeSearch = null
      cpuBusy.value = false
      search?.cancel()
    }

    async function runCpu() {
      const current = match.value
      if (!import.meta.client || !current || !cpuTurn.value || activeSearch)
        return
      message.value = ''
      cpuBusy.value = true
      try {
        const search = requestCpuTurn(
          'row' in current
            ? {
                kind: 'shared',
                view: sharedView(current),
                difficulty: difficulty.value,
              }
            : {
                kind: 'constructed',
                view: constructedView(current, -1),
                difficulty: difficulty.value,
              },
        )
        activeSearch = search
        const reply = await search.promise
        if (activeSearch !== search || match.value !== current) return
        activeSearch = null
        if (reply.kind === 'shared' && 'row' in current && reply.command) {
          match.value = applySharedTurn(current, reply.command)
        } else if (
          reply.kind === 'constructed' &&
          'zones' in current &&
          reply.command
        ) {
          if (mode.value === 'roguelite')
            applyRun({ kind: 'turn', turn: reply.command })
          else match.value = applyConstructedTurn(current, reply.command)
        } else {
          message.value =
            reply.kind === 'error'
              ? reply.message
              : 'CPU turn unavailable. Retry.'
          return
        }
        clearSelection()
      } catch {
        message.value = 'CPU turn rejected or unavailable. Retry.'
      } finally {
        if (!activeSearch) cpuBusy.value = false
      }
    }

    function reset() {
      cancelCpu()
      clearSelection()
      match.value = null
      localJournal = null
      localResigned.value = undefined
      draft.value = null
      draftHandoff.value = false
      draftSeat.value = 1
      handoff.value = false
    }

    function resignLocalMatch() {
      const current = match.value
      if (
        !current ||
        current.result ||
        handoff.value ||
        opponent.value !== 'local' ||
        !localJournal ||
        mode.value === 'roguelite'
      )
        return
      const actor = side.value
      match.value = resignLocal(current, actor)
      localResigned.value = actor
      clearSelection()
      saveLocal()
    }

    function rematchLocal() {
      const current = match.value
      const journal = localJournal
      if (
        !current?.result ||
        !journal ||
        opponent.value !== 'local' ||
        mode.value === 'roguelite'
      )
        return
      const seed = Math.floor(Math.random() * 0x100000000)
      reset()
      if (journal.mode === 'constructed') {
        const config = { ...journal.config, seed, chaos: CHAOS_SCHEDULE }
        match.value = createConstructedMatch(config)
        localJournal = { ...journal, config, commands: [] }
      } else {
        const config = { ...journal.config, seed, chaos: CHAOS_SCHEDULE }
        match.value = createSharedMatch(config)
        localJournal = { ...journal, config, commands: [] }
      }
      saveLocal()
    }

    function forgetLocal() {
      if (mode.value !== 'roguelite' && import.meta.client) {
        try {
          localStorage.removeItem(
            localMatchKey(user.authenticatedUserId, 'cards'),
          )
        } catch {
          message.value = 'Unable to remove checkpoint.'
          return
        }
      }
      reset()
    }

    function persistDeviceRun() {
      if (!import.meta.client || runAccount.value === null) return
      try {
        const key = runDeviceKey(runAccount.value)
        if (run.value) localStorage.setItem(key, encodeRunSave(run.value))
        else localStorage.removeItem(key)
      } catch {
        runSaveMessage.value =
          'Device checkpoint unavailable. Save to your account.'
      }
    }

    function restoreDeviceRun() {
      if (!import.meta.client || run.value || runAccount.value === null) return
      try {
        const text = localStorage.getItem(runDeviceKey(runAccount.value))
        if (text) adoptRun(decodeRunSave(text))
      } catch {
        runSaveMessage.value =
          'Device checkpoint is incompatible. Check your account copy.'
      }
    }

    async function readRunSave() {
      if (!import.meta.client || runAccount.value === null || runSaveBusy.value)
        return
      const generation = runSaveGeneration
      const spec = gameSaveBySlug('checkmate-chaos')!
      runSaveBusy.value = true
      runSaveRead.value = false
      remoteRun.value = null
      runSaveEnvelope = null
      try {
        const reply = await performFetch<{
          save: unknown
          revision: number | null
        }>('/api/game-saves/checkmate-chaos', { cache: 'no-store' })
        if (generation !== runSaveGeneration) return
        if (!reply.success || !reply.data)
          throw new Error('Account save unavailable')
        const envelope = reply.data.save
          ? parseGameSave(spec, reply.data.save)
          : null
        const revision = reply.data.revision
        if (
          !(
            revision === null ||
            (Number.isSafeInteger(revision) && revision >= 0)
          ) ||
          Boolean(envelope) !== (revision !== null)
        )
          throw new Error('Invalid account revision')
        const text = envelope?.data[SOLO_RUN_SAVE_KEY]
        const restored = text ? decodeRunSave(text) : null
        runSaveEnvelope = envelope
        runRevision.value = revision
        remoteRun.value = restored
        runSaveRead.value = true
        runSaveMessage.value = restored
          ? 'Account run available. Choose which copy to keep.'
          : 'No account run yet.'
        if (restored && !run.value && mode.value === 'roguelite') {
          adoptRun(restored)
          runSaveMessage.value = 'Account run restored.'
        }
      } catch {
        if (generation === runSaveGeneration)
          runSaveMessage.value =
            'Account run unavailable or incompatible. Device progress unchanged.'
      } finally {
        if (generation === runSaveGeneration) runSaveBusy.value = false
      }
    }

    async function saveRunNow() {
      const current = run.value
      if (
        !current ||
        !runSaveRead.value ||
        runSaveBusy.value ||
        runAccount.value === null
      )
        return
      const generation = runSaveGeneration
      runSaveBusy.value = true
      try {
        const save = parseGameSave(gameSaveBySlug('checkmate-chaos')!, {
          kind: GAME_SAVE_KIND,
          version: GAME_SAVE_VERSION,
          game: 'checkmate-chaos',
          savedAt: new Date().toISOString(),
          data: {
            ...runSaveEnvelope?.data,
            [SOLO_RUN_SAVE_KEY]: encodeRunSave(current),
          },
        })
        const reply = await performFetch<{ revision: number }>(
          '/api/game-saves/checkmate-chaos',
          {
            method: 'PUT',
            body: JSON.stringify({ save, expectedRevision: runRevision.value }),
          },
        )
        if (generation !== runSaveGeneration) return
        if (reply.status === 409) {
          runSaveRead.value = false
          remoteRun.value = null
          runSaveMessage.value =
            'Another device saved first. Check the account copy before replacing it.'
          return
        }
        if (!reply.success || !Number.isSafeInteger(reply.data?.revision))
          throw new Error('Account save unavailable')
        runSaveEnvelope = save
        runRevision.value = reply.data!.revision
        remoteRun.value = current
        runSaveMessage.value = 'Run saved to your account.'
      } catch {
        if (generation === runSaveGeneration) {
          runSaveRead.value = false
          runSaveMessage.value =
            'Save not confirmed. Device progress unchanged; check the account again.'
        }
      } finally {
        if (generation === runSaveGeneration) runSaveBusy.value = false
      }
    }

    function useAccountRun() {
      if (
        !remoteRun.value ||
        !runSaveRead.value ||
        runSaveBusy.value ||
        mode.value !== 'roguelite'
      )
        return
      cancelCpu()
      adoptRun(remoteRun.value)
      runSaveMessage.value = 'Account run restored.'
    }

    function adoptRun(next: SoloRun) {
      run.value = next
      match.value = next.match
      opponent.value = 'cpu'
      difficulty.value = runDifficulty(next)
      handoff.value = false
      runWorld.value = next.config.worldId
      runSeed.value = next.config.seed
      clearSelection()
      persistDeviceRun()
      const last = next.commands.at(-1)
      if (
        last?.kind === 'turn' &&
        (next.stage === 'reward' || next.stage === 'victory')
      ) {
        try {
          collection.creditPlay('run', encodeRunSave(next))
        } catch {
          /* An oversized journal earns no reward; the run continues. */
        }
      }
    }

    function startRun() {
      cancelCpu()
      try {
        adoptRun(
          startSoloRun({
            version: RUN_VERSION,
            catalogVersion: CATALOG_VERSION,
            worldId: runWorld.value,
            seed: runSeed.value,
          }),
        )
      } catch {
        message.value = 'Choose a valid world and integer seed.'
      }
    }

    function applyRun(command: SoloRunCommand) {
      if (!run.value || mode.value !== 'roguelite') return
      adoptRun(applySoloRunCommand(run.value, command))
    }

    function runAction(command: SoloRunCommand) {
      if (command.kind === 'turn') return
      try {
        cancelCpu()
        applyRun(command)
      } catch {
        message.value = 'That run choice is unavailable.'
      }
    }

    function retryRun() {
      if (!run.value) return
      cancelCpu()
      try {
        adoptRun(retrySoloRun(run.value))
      } catch {
        message.value = 'Finish or abandon this run first.'
      }
    }

    function newRunSetup() {
      if (
        run.value &&
        run.value.stage !== 'victory' &&
        run.value.stage !== 'defeat'
      )
        return
      reset()
      run.value = null
      persistDeviceRun()
    }

    function canRunReward(command: SoloRunCommand) {
      const current = run.value
      if (!current || current.stage !== 'reward') return false
      if (command.kind === 'add')
        return isLegalRunDeck([...current.deck, command.cardId])
      if (command.kind === 'remove')
        return (
          current.deck.length > 6 &&
          command.index >= 0 &&
          command.index < current.deck.length
        )
      if (command.kind === 'upgrade') {
        const old = current.deck[command.index]
        return Boolean(
          old &&
          (cardById(command.cardId)?.points ?? 0) >
            (cardById(old)?.points ?? Infinity) &&
          isLegalRunDeck(
            current.deck.map((id, i) =>
              i === command.index ? command.cardId : id,
            ),
          ),
        )
      }
      return false
    }

    function start() {
      if (mode.value === 'roguelite') {
        startRun()
        return
      }
      if (runAccount.value === null) {
        savedWhiteDeck.value = ''
        savedBlackDeck.value = ''
        useDraft.value = false
      }
      if (mode.value === 'constructed' && useDraft.value) {
        if (
          !Number.isSafeInteger(draftSeed.value) ||
          draftSeed.value < 0 ||
          draftSeed.value > 0xffffffff
        ) {
          message.value = 'Choose a draft seed between 0 and 4294967295.'
          return
        }
        reset()
        try {
          draft.value = createDraft(draftSeed.value, draftFormat.value)
        } catch {
          message.value = 'Draft format unavailable. Choose another format.'
        }
        return
      }
      const white = STARTER_DECKS[whiteDeck.value]
      const black = STARTER_DECKS[blackDeck.value]
      if (!white || !black) return
      const account = collection.snapshot
      const custom =
        mode.value === 'constructed' && savedWhiteDeck.value
          ? account && !collection.pending && !collection.busy
            ? savedDeckCards(account.state, account.decks, savedWhiteDeck.value)
            : null
          : null
      if (mode.value === 'constructed' && savedWhiteDeck.value && !custom) {
        message.value =
          'Saved deck unavailable. Refresh or select a starter deck.'
        return
      }
      const blackCustom =
        mode.value === 'constructed' &&
        opponent.value === 'local' &&
        savedBlackDeck.value
          ? account && !collection.pending && !collection.busy
            ? savedDeckCards(account.state, account.decks, savedBlackDeck.value)
            : null
          : null
      if (
        mode.value === 'constructed' &&
        opponent.value === 'local' &&
        savedBlackDeck.value &&
        !blackCustom
      ) {
        message.value =
          'Black saved deck unavailable. Refresh or select a starter.'
        return
      }
      reset()
      const config = {
        version: 1 as const,
        catalogVersion: CATALOG_VERSION as typeof CATALOG_VERSION,
        initialFen: toFen(initialPosition('classic')),
        seed: Math.floor(Math.random() * 0x100000000),
        scenario: null,
        chaos: CHAOS_SCHEDULE,
      }
      if (mode.value === 'shared') {
        const sharedConfig = {
          ...config,
          poolVersion: SHARED_POOL_VERSION as typeof SHARED_POOL_VERSION,
        }
        match.value = createSharedMatch(sharedConfig)
        if (opponent.value === 'local')
          localJournal = {
            version: 1,
            mode: 'shared',
            config: sharedConfig,
            commands: [],
          }
      } else {
        const constructedConfig = {
          ...config,
          decks: { 1: custom ?? white.cards, [-1]: blackCustom ?? black.cards },
        }
        match.value = createConstructedMatch(constructedConfig)
        if (opponent.value === 'local')
          localJournal = {
            version: 1,
            mode: 'constructed',
            config: constructedConfig,
            commands: [],
          }
      }
      saveLocal()
    }

    function pickDraft(instanceId: string) {
      if (!draft.value || draftHandoff.value || !draftProjection.value) return
      const color = draftSeat.value
      try {
        let next = pickDraftCard(
          draft.value,
          color,
          instanceId,
          draftProjection.value.picks.length,
        )
        if (draftView(next, color).ready) {
          if (color === 1 && opponent.value === 'cpu')
            next = completeCpuDraft(next, -1)
          if (draftView(next, 1).ready && draftView(next, -1).ready) {
            const config = draftedMatchConfig(
              next,
              toFen(initialPosition('classic')),
              Math.floor(Math.random() * 0x100000000),
            )
            match.value = createConstructedMatch(config)
            if (opponent.value === 'local')
              localJournal = {
                version: 1,
                mode: 'constructed',
                config,
                commands: [],
              }
            draft.value = null
            draftHandoff.value = false
            clearSelection()
            handoff.value = opponent.value === 'local'
            saveLocal()
            return
          }
          draftSeat.value = -1
          draftHandoff.value = true
        }
        draft.value = next
        message.value = ''
      } catch {
        message.value = 'That pick is unavailable. Choose another card.'
      }
    }

    function openMode(next: 'constructed' | 'shared' | 'roguelite') {
      if (mode.value !== next) reset()
      mode.value = next
      if (next !== 'roguelite' && !match.value && !draft.value)
        restoreLocal(next)
      if (next === 'roguelite') {
        if (run.value) adoptRun(run.value)
        else restoreDeviceRun()
        if (!runSaveRead.value) void readRunSave()
      }
    }

    function chooseCard(id: string) {
      if (
        handoff.value ||
        cpuTurn.value ||
        match.value?.result ||
        !hand.value.some((item) => item.instanceId === id)
      )
        return
      clearSelection()
      selectedCard.value = id
      if (choices.value.length === 1) choiceIndex.value = 0
      else if (!choices.value.length)
        message.value = 'No legal complete turn with this card.'
    }

    function chooseOption(index: number) {
      if (!choices.value[index] || handoff.value || cpuTurn.value) return
      clearMove()
      choiceIndex.value = index
    }

    function toggleDiscard(id: string) {
      if (mode.value === 'shared') return
      if (
        handoff.value ||
        cpuTurn.value ||
        match.value?.result ||
        !hand.value.some((item) => item.instanceId === id)
      )
        return
      selectedCard.value = null
      choiceIndex.value = null
      clearMove()
      message.value = ''
      discarded.value = discarded.value.includes(id)
        ? discarded.value.filter((item) => item !== id)
        : [...discarded.value, id]
    }

    function commit(turn: VariantTurn) {
      if (
        !match.value ||
        !runBattle.value ||
        handoff.value ||
        match.value.result ||
        cpuTurn.value
      )
        return
      try {
        const current = match.value
        if (mode.value === 'roguelite') {
          applyRun({
            kind: 'turn',
            turn: { ...turn, discardIds: [...discarded.value] },
          })
          return
        }
        match.value =
          'row' in current
            ? applySharedTurn(current, {
                ...turn,
                expectedPly: current.board.ply,
              })
            : applyConstructedTurn(current, {
                ...turn,
                discardIds: discarded.value,
              })
        if (localJournal?.mode === 'shared' && 'row' in current)
          localJournal = {
            ...localJournal,
            commands: [
              ...localJournal.commands,
              { ...turn, expectedPly: current.board.ply },
            ],
          }
        else if (localJournal?.mode === 'constructed' && 'zones' in current)
          localJournal = {
            ...localJournal,
            commands: [
              ...localJournal.commands,
              { ...turn, discardIds: [...discarded.value] },
            ],
          }
        clearSelection()
        handoff.value =
          mode.value === 'constructed' &&
          opponent.value === 'local' &&
          !match.value.result
        saveLocal()
      } catch {
        message.value = 'That complete turn was rejected. Choose again.'
        clearMove()
      }
    }

    function chooseMove(move: Move) {
      const candidates = turns.value.filter(
        (turn) => moveKey(turn.move) === moveKey(move),
      )
      if (!candidates.length) return
      promotionChoices.value = []
      if (candidates.some((turn) => turn.pawnSquare !== undefined)) {
        placementMove.value = move
        return
      }
      commit(candidates[0]!)
    }

    function selectSquare(square: number) {
      if (
        !match.value ||
        !runBattle.value ||
        handoff.value ||
        match.value.result ||
        cpuTurn.value
      )
        return
      if (placementMove.value) {
        const turn = placements.value.find((item) => item.pawnSquare === square)
        if (turn) commit(turn)
        return
      }
      if (square === origin.value) {
        clearMove()
        return
      }
      const choices = turns.value.filter(
        (turn) => turn.move.from === origin.value && turn.move.to === square,
      )
      const unique = [
        ...new Map(
          choices.map((turn) => [moveKey(turn.move), turn.move]),
        ).values(),
      ]
      if (unique.length === 1) chooseMove(unique[0]!)
      else if (unique.length > 1) promotionChoices.value = unique
      else {
        promotionChoices.value = []
        origin.value = origins.value.includes(square) ? square : null
      }
    }

    return {
      match,
      mode,
      run,
      runWorld,
      runSeed,
      runProjection,
      runAccount,
      runSaveBusy,
      runSaveRead,
      runSaveMessage,
      remoteRun,
      readRunSave,
      saveRunNow,
      useAccountRun,
      runAction,
      retryRun,
      newRunSetup,
      canRunReward,
      opponent,
      difficulty,
      cpuTurn,
      chaosClock,
      cpuBusy,
      handSlots,
      runCpu,
      cancelCpu,
      openMode,
      handoff,
      rotate,
      whiteDeck,
      savedWhiteDeck,
      savedBlackDeck,
      useDraft,
      draftSeed,
      draftFormat,
      draft,
      draftSeat,
      draftHandoff,
      draftProjection,
      pickDraft,
      blackDeck,
      selectedCard,
      choiceIndex,
      discarded,
      origin,
      promotionChoices,
      placementMove,
      message,
      side,
      hand,
      definition,
      choices,
      position,
      squares,
      targets,
      origins,
      reset,
      forgetLocal,
      resignLocalMatch,
      rematchLocal,
      restoreLocal,
      start,
      clearSelection,
      chooseCard,
      chooseOption,
      toggleDiscard,
      chooseMove,
      selectSquare,
    }
  },
)
