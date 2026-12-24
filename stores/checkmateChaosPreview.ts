import { defineStore } from 'pinia'
import { computed, ref, shallowRef, watch } from 'vue'
import { useUserStore } from '~/stores/userStore'
import {
  decodeLocal,
  encodeLocal,
  localMatchKey,
  type LocalJournal,
} from '~/utils/checkmateChaos/localMatchSave'
import { requestCpuTurn } from '~/utils/checkmateChaos/cpuWorkerClient'
import type { CpuDifficulty } from '~/utils/checkmateChaos/cpu'
import {
  applyChessCommand,
  createGame,
  initialPosition,
  legalMoves,
  type Game,
  type Move,
  toFen,
  type ChessCommand,
} from '~/utils/checkmateChaos/chess'

export const useCheckmateChaosPreviewStore = defineStore(
  'checkmate-chaos-preview',
  () => {
    const mode = ref<'classic' | '960'>('classic')
    const seed = ref(518)
    const game = shallowRef<Game | null>(null)
    const opponent = ref<'local' | 'cpu'>('local')
    const activeOpponent = ref<'local' | 'cpu'>('local')
    const difficulty = ref<CpuDifficulty>('normal')
    const cpuBusy = ref(false)
    const cpuError = ref('')
    let activeSearch: ReturnType<typeof requestCpuTurn> | null = null
    const cpuTurn = computed(() =>
      Boolean(
        game.value &&
        !game.value.result &&
        activeOpponent.value === 'cpu' &&
        game.value.position.t === -1,
      ),
    )
    const selected = ref<number | null>(null)
    const pending = ref<Move[]>([])
    const rotate = ref(true)
    const handoff = ref(false)
    const user = useUserStore()
    let journal: Extract<LocalJournal, { replay: unknown }> | null = null
    let restoring = false
    function saveLocal() {
      if (
        !import.meta.client ||
        restoring ||
        activeOpponent.value !== 'local' ||
        !journal
      )
        return
      try {
        localStorage.setItem(
          localMatchKey(user.authenticatedUserId, 'chess'),
          encodeLocal({
            journal,
            handoff: handoff.value,
            rotate: rotate.value,
          }),
        )
      } catch {
        cpuError.value = 'Local checkpoint unavailable.'
      }
    }
    function restoreLocal() {
      if (!import.meta.client) return
      restoring = true
      try {
        const raw = localStorage.getItem(
          localMatchKey(user.authenticatedUserId, 'chess'),
        )
        if (!raw) return
        const saved = decodeLocal(raw)
        if (!('replay' in saved.journal) || !('position' in saved.game)) return
        journal = saved.journal
        mode.value = saved.journal.mode
        activeOpponent.value = 'local'
        opponent.value = 'local'
        game.value = saved.game
        handoff.value = saved.handoff && !saved.game.result
        rotate.value = saved.rotate
        selected.value = null
        pending.value = []
      } catch {
        cpuError.value = 'Local checkpoint incompatible.'
      } finally {
        restoring = false
      }
    }
    function recordLocal(command: ChessCommand) {
      if (journal)
        journal = {
          ...journal,
          replay: {
            ...journal.replay,
            commands: [...journal.replay.commands, command],
          },
        }
      saveLocal()
    }
    watch([handoff, rotate], saveLocal, { flush: 'post' })
    watch(
      () => user.authenticatedUserId,
      () => {
        cancelCpu()
        journal = null
        game.value = null
        selected.value = null
        pending.value = []
        handoff.value = false
        restoreLocal()
      },
      { flush: 'sync' },
    )
    const moves = computed(() =>
      game.value && !game.value.result && !cpuTurn.value
        ? legalMoves(game.value.position)
        : [],
    )
    const targets = computed(() =>
      moves.value.filter((move) => move.from === selected.value),
    )
    const squares = computed(() => {
      const board = Array.from(
        { length: 64 },
        (_, index) => Math.floor(index / 8) * 16 + (index % 8),
      )
      return activeOpponent.value === 'local' &&
        rotate.value &&
        game.value?.position.t === -1
        ? board.reverse()
        : board
    })

    function cancelCpu() {
      const search = activeSearch
      activeSearch = null
      cpuBusy.value = false
      search?.cancel()
    }

    async function runCpu() {
      const current = game.value
      if (!import.meta.client || !current || !cpuTurn.value || activeSearch)
        return
      cpuBusy.value = true
      cpuError.value = ''
      try {
        const search = requestCpuTurn({
          kind: 'chess',
          view: { position: current.position, result: current.result },
          difficulty: difficulty.value,
        })
        activeSearch = search
        const reply = await search.promise
        if (activeSearch !== search || game.value !== current) return
        activeSearch = null
        if (reply.kind !== 'chess' || !reply.command) {
          cpuError.value =
            reply.kind === 'error'
              ? reply.message
              : 'CPU turn unavailable. Retry.'
          return
        }
        game.value = applyChessCommand(current, {
          kind: 'move',
          move: reply.command,
        })
      } catch {
        cpuError.value = 'CPU turn rejected or unavailable. Retry.'
      } finally {
        if (!activeSearch) cpuBusy.value = false
      }
    }

    function start(next: 'classic' | '960') {
      cancelCpu()
      cpuError.value = ''
      activeOpponent.value = opponent.value
      mode.value = next
      game.value = createGame(initialPosition(next, seed.value))
      journal =
        activeOpponent.value === 'local'
          ? {
              version: 1,
              mode: next,
              replay: {
                version: 1,
                initialFen: toFen(game.value.position),
                commands: [],
              },
            }
          : null
      selected.value = null
      pending.value = []
      handoff.value = false
      saveLocal()
    }

    function commit(move: Move) {
      if (!game.value || game.value.result || handoff.value || cpuTurn.value)
        return
      game.value = applyChessCommand(game.value, { kind: 'move', move })
      selected.value = null
      pending.value = []
      handoff.value = activeOpponent.value === 'local' && !game.value.result
      recordLocal({ kind: 'move', move })
    }

    function select(square: number) {
      if (!game.value || game.value.result || handoff.value || cpuTurn.value)
        return
      if (square === selected.value) {
        selected.value = null
        pending.value = []
        return
      }
      const choices = targets.value.filter((move) => move.to === square)
      if (choices.length === 1) commit(choices[0]!)
      else if (choices.length > 1) pending.value = choices
      else {
        selected.value = moves.value.some((move) => move.from === square)
          ? square
          : null
        pending.value =
          selected.value === null
            ? []
            : targets.value.filter(
                (move) => move.castle && move.to === selected.value,
              )
      }
    }

    function resign() {
      if (!game.value || game.value.result || handoff.value || cpuTurn.value)
        return
      const command = {
        kind: 'resign' as const,
        color: game.value.position.t === 1 ? (1 as const) : (-1 as const),
      }
      game.value = applyChessCommand(game.value, command)
      recordLocal(command)
      pending.value = []
      selected.value = null
    }

    return {
      mode,
      opponent,
      activeOpponent,
      difficulty,
      cpuTurn,
      cpuBusy,
      cpuError,
      runCpu,
      cancelCpu,
      seed,
      game,
      selected,
      pending,
      rotate,
      handoff,
      moves,
      targets,
      squares,
      start,
      commit,
      select,
      resign,
      restoreLocal,
    }
  },
)
