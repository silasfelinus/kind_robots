import { defineStore } from 'pinia'
import { computed, ref, shallowRef } from 'vue'
import { requestCpuTurn } from '~/utils/checkmateChaos/cpuWorkerClient'
import type { CpuDifficulty } from '~/utils/checkmateChaos/cpu'
import {
  applyChessCommand,
  createGame,
  initialPosition,
  legalMoves,
  type Game,
  type Move,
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
      selected.value = null
      pending.value = []
      handoff.value = false
    }

    function commit(move: Move) {
      if (!game.value || game.value.result || handoff.value || cpuTurn.value)
        return
      game.value = applyChessCommand(game.value, { kind: 'move', move })
      selected.value = null
      pending.value = []
      handoff.value = activeOpponent.value === 'local' && !game.value.result
    }

    function select(square: number) {
      if (!game.value || game.value.result || handoff.value || cpuTurn.value)
        return
      const choices = targets.value.filter((move) => move.to === square)
      if (choices.length === 1) commit(choices[0]!)
      else if (choices.length > 1) pending.value = choices
      else {
        selected.value = moves.value.some((move) => move.from === square)
          ? square
          : null
        pending.value = []
      }
    }

    function resign() {
      if (!game.value || game.value.result || handoff.value || cpuTurn.value)
        return
      game.value = applyChessCommand(game.value, {
        kind: 'resign',
        color: game.value.position.t === 1 ? 1 : -1,
      })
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
    }
  },
)
