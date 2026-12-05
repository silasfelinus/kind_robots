import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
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
    const game = ref<Game | null>(null)
    const selected = ref<number | null>(null)
    const pending = ref<Move[]>([])
    const rotate = ref(true)
    const handoff = ref(false)
    const moves = computed(() =>
      game.value && !game.value.result ? legalMoves(game.value.position) : [],
    )
    const targets = computed(() =>
      moves.value.filter((move) => move.from === selected.value),
    )
    const squares = computed(() => {
      const board = Array.from(
        { length: 64 },
        (_, index) => Math.floor(index / 8) * 16 + (index % 8),
      )
      return rotate.value && game.value?.position.t === -1
        ? board.reverse()
        : board
    })

    function start(next: 'classic' | '960') {
      mode.value = next
      game.value = createGame(initialPosition(next, seed.value))
      selected.value = null
      pending.value = []
      handoff.value = false
    }

    function commit(move: Move) {
      if (!game.value || game.value.result || handoff.value) return
      game.value = applyChessCommand(game.value, { kind: 'move', move })
      selected.value = null
      pending.value = []
      handoff.value = !game.value.result
    }

    function select(square: number) {
      if (!game.value || game.value.result || handoff.value) return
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
      if (!game.value || game.value.result || handoff.value) return
      game.value = applyChessCommand(game.value, {
        kind: 'resign',
        color: game.value.position.t === 1 ? 1 : -1,
      })
      pending.value = []
      selected.value = null
    }

    return {
      mode,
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
