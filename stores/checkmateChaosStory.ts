import { computed, ref, shallowRef, watch } from 'vue'
import { defineStore } from 'pinia'
import { useUserStore } from '~/stores/userStore'
import { useCheckmateChaosCollectionStore } from '~/stores/checkmateChaosCollection'
import {
  decodeStoryCheckpoint,
  encodeStoryCheckpoint,
  storyDeviceKey,
} from '~/utils/checkmateChaos/storySave'
import { CAMPAIGNS } from '~/utils/checkmateChaos/campaigns'
import { cardById } from '~/utils/checkmateChaos/cards'
import { moveKey, type Move } from '~/utils/checkmateChaos/chess'
import {
  advanceStory,
  applyChallengeTurn,
  challengeAdvice,
  challengeTurns,
  endStory,
  playStoryTurn,
  retryStory,
  startCardPuzzle,
  startEncounter,
  startStory,
  storyEnding,
  type ChallengeState,
  type StoryRun,
} from '~/utils/checkmateChaos/challengePlay'
import { previewCardChoices } from '~/utils/checkmateChaos/previewChoices'
import {
  prepareCard,
  type VariantTurn,
} from '~/utils/checkmateChaos/variantTurns'
import { applyVariantMove } from '~/utils/checkmateChaos/variantMoves'
import { requestCpuTurn } from '~/utils/checkmateChaos/cpuWorkerClient'
import { squareName } from '~/utils/chessweeper/chessEngine'

export const useCheckmateChaosStoryStore = defineStore(
  'checkmate-chaos-story',
  () => {
    const user = useUserStore()
    const collection = useCheckmateChaosCollectionStore()
    const mode = ref<'story' | 'puzzles'>('story')
    const stage = ref<'worlds' | 'pacts' | 'puzzles' | 'play'>('worlds')
    const worldId = ref('')
    const story = shallowRef<StoryRun | null>(null)
    const puzzle = shallowRef<ChallengeState | null>(null)
    const choiceIndex = ref<number | null>(null)
    const origin = ref<number | null>(null)
    const moveChoices = ref<Move[]>([])
    const placementMove = shallowRef<Move | null>(null)
    const hintText = ref('')
    const message = ref('')
    const cpuBusy = ref(false)
    let activeSearch: ReturnType<typeof requestCpuTurn> | null = null

    const current = computed(() =>
      mode.value === 'story' ? (story.value?.encounter ?? null) : puzzle.value,
    )
    const world = computed(() =>
      CAMPAIGNS.find((item) => item.id === worldId.value),
    )
    const ending = computed(() =>
      mode.value === 'story' && story.value ? storyEnding(story.value) : null,
    )
    const cpuTurn = computed(() => {
      const state = current.value
      return Boolean(
        stage.value === 'play' &&
        state &&
        !state.result &&
        state.board.position.t !== state.player,
      )
    })
    const card = computed(() => current.value?.cards[0])
    const definition = computed(() =>
      card.value ? cardById(card.value.cardId) : undefined,
    )
    const choices = computed(() =>
      current.value && card.value && !current.value.result
        ? previewCardChoices(current.value.board, card.value)
        : [],
    )
    const chosen = computed(() =>
      choiceIndex.value === null ? undefined : choices.value[choiceIndex.value],
    )
    const turns = computed<VariantTurn[]>(() => {
      const state = current.value
      if (!state || state.result || cpuTurn.value) return []
      return (
        chosen.value?.turns ??
        [...challengeTurns(state)].filter((turn) => !turn.card)
      )
    })
    const prepared = computed(() =>
      current.value
        ? prepareCard(current.value.board, chosen.value?.play).state
        : null,
    )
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
      return current.value?.player === -1 ? list.reverse() : list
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

    function clearSelection() {
      choiceIndex.value = null
      origin.value = null
      moveChoices.value = []
      placementMove.value = null
      hintText.value = ''
      message.value = ''
    }

    function cancelCpu() {
      const search = activeSearch
      activeSearch = null
      cpuBusy.value = false
      search?.cancel()
    }

    let restoring = false
    function loadCheckpoint() {
      if (!import.meta.client) return
      restoring = true
      cancelCpu()
      clearSelection()
      stage.value = mode.value === 'story' ? 'worlds' : 'puzzles'
      worldId.value = ''
      story.value = null
      puzzle.value = null
      try {
        const raw = localStorage.getItem(
          storyDeviceKey(user.authenticatedUserId),
        )
        if (raw) {
          const saved = decodeStoryCheckpoint(raw)
          story.value = saved.story
          puzzle.value = saved.puzzle
        }
      } catch {
        message.value = 'Saved adventure unavailable. Start a new one.'
      } finally {
        restoring = false
      }
    }

    function creditWin() {
      try {
        if (story.value?.encounter.result?.outcome === 'success')
          collection.creditPlay(
            'story',
            encodeStoryCheckpoint({ story: story.value, puzzle: null }),
          )
        if (puzzle.value?.result?.outcome === 'success')
          collection.creditPlay(
            'puzzle',
            encodeStoryCheckpoint({ story: null, puzzle: puzzle.value }),
          )
      } catch {
        /* An oversized journal earns no reward; play continues. */
      }
    }

    function saveCheckpoint() {
      if (!import.meta.client || restoring) return
      try {
        localStorage.setItem(
          storyDeviceKey(user.authenticatedUserId),
          encodeStoryCheckpoint({ story: story.value, puzzle: puzzle.value }),
        )
      } catch {
        message.value = 'Unable to save this adventure on this device.'
      }
    }

    watch([story, puzzle], saveCheckpoint, { flush: 'sync' })
    watch([story, puzzle], creditWin)
    watch(() => user.authenticatedUserId, loadCheckpoint, { flush: 'sync' })
    loadCheckpoint()

    function open(next: 'story' | 'puzzles', resume = false) {
      cancelCpu()
      clearSelection()
      mode.value = next
      if (next === 'story' && resume && story.value)
        worldId.value = story.value.world
      stage.value =
        resume && current.value
          ? 'play'
          : next === 'story'
            ? 'worlds'
            : 'puzzles'
    }

    function pickWorld(id: string) {
      if (!CAMPAIGNS.some((item) => item.id === id)) return
      worldId.value = id
      stage.value = 'pacts'
    }

    function pickPact(id: string) {
      if (!world.value?.pacts.some((pact) => pact.id === id)) return
      cancelCpu()
      clearSelection()
      story.value = startStory(worldId.value, id)
      stage.value = 'play'
    }

    function pickPuzzle(id: string, kind: 'story' | 'card-puzzle') {
      cancelCpu()
      clearSelection()
      puzzle.value = kind === 'story' ? startEncounter(id) : startCardPuzzle(id)
      stage.value = 'play'
    }

    function selectCardTarget(index: number) {
      if (!choices.value[index] || cpuTurn.value) return
      choiceIndex.value = index
      origin.value = null
      moveChoices.value = []
      placementMove.value = null
    }

    function commit(turn: VariantTurn) {
      const state = current.value
      if (!state || state.result) return
      if (mode.value === 'story' && story.value)
        story.value = playStoryTurn(story.value, turn)
      else if (mode.value === 'puzzles')
        puzzle.value = applyChallengeTurn(state, turn)
      clearSelection()
    }

    function commitHuman(turn: VariantTurn) {
      if (cpuTurn.value || stage.value !== 'play') return
      try {
        commit(turn)
      } catch {
        clearSelection()
        message.value = 'That turn was rejected. Choose again.'
      }
    }

    function chooseMove(move: Move) {
      const candidates = turns.value.filter(
        (turn) => moveKey(turn.move) === moveKey(move),
      )
      if (!candidates.length) return
      moveChoices.value = []
      if (candidates.some((turn) => turn.pawnSquare !== undefined)) {
        placementMove.value = move
        return
      }
      commitHuman(candidates[0]!)
    }

    function selectSquare(square: number) {
      if (!current.value || current.value.result || cpuTurn.value) return
      if (placementMove.value) {
        const turn = placements.value.find((item) => item.pawnSquare === square)
        if (turn) commitHuman(turn)
        return
      }
      if (square === origin.value) {
        origin.value = null
        moveChoices.value = []
        return
      }
      const candidates = turns.value.filter(
        (turn) => turn.move.from === origin.value && turn.move.to === square,
      )
      const unique = [
        ...new Map(
          candidates.map((turn) => [moveKey(turn.move), turn.move]),
        ).values(),
      ]
      if (unique.length === 1) chooseMove(unique[0]!)
      else if (unique.length > 1) moveChoices.value = unique
      else {
        moveChoices.value = []
        origin.value = origins.value.includes(square) ? square : null
      }
    }

    function showHint() {
      if (!current.value || cpuTurn.value) return
      const state = current.value
      const battle =
        state.challenge.kind === 'story' &&
        state.challenge.encounter.objective.kind === 'checkmate'
      const hint = challengeAdvice(state)
      if (!hint) {
        hintText.value = 'No single-turn solution hint for this battle.'
        return
      }
      clearSelection()
      if (hint.card) {
        const index = choices.value.findIndex(
          (choice) => JSON.stringify(choice.play) === JSON.stringify(hint.card),
        )
        if (index >= 0) choiceIndex.value = index
      }
      origin.value = hint.move.from
      hintText.value =
        (battle ? 'Suggested move (not a guaranteed win): ' : 'Try ') +
        squareName(hint.move.from) +
        ' → ' +
        squareName(hint.move.to) +
        (hint.move.promotion
          ? ' · promote to ' + hint.move.promotion.toUpperCase()
          : '') +
        (hint.pawnSquare === undefined
          ? ''
          : ' · place pawn on ' + squareName(hint.pawnSquare))
    }

    async function runCpu() {
      const state = current.value
      if (!import.meta.client || !state || !cpuTurn.value || activeSearch)
        return
      cpuBusy.value = true
      message.value = ''
      try {
        const difficulty =
          state.challenge.kind === 'story'
            ? state.challenge.encounter.difficulty
            : 1
        const search = requestCpuTurn({
          kind: 'challenge',
          board: state.board,
          difficulty:
            difficulty <= 1 ? 'easy' : difficulty === 2 ? 'normal' : 'hard',
        })
        activeSearch = search
        const reply = await search.promise
        if (activeSearch !== search || current.value !== state) return
        activeSearch = null
        if (reply.kind !== 'challenge' || !reply.command) {
          message.value =
            reply.kind === 'error'
              ? reply.message
              : 'CPU turn unavailable. Retry.'
          return
        }
        commit(reply.command)
      } catch {
        message.value = 'CPU turn rejected or unavailable. Retry.'
      } finally {
        if (!activeSearch) cpuBusy.value = false
      }
    }

    function advance() {
      if (!story.value || mode.value !== 'story') return
      story.value = advanceStory(story.value)
      clearSelection()
    }

    function retry() {
      cancelCpu()
      clearSelection()
      if (mode.value === 'story' && story.value)
        story.value = retryStory(story.value)
      else if (puzzle.value) {
        const challenge = puzzle.value.challenge
        puzzle.value =
          challenge.kind === 'story'
            ? startEncounter(challenge.encounter.id)
            : startCardPuzzle(challenge.puzzle.id)
      }
    }

    function finish() {
      if (mode.value === 'story' && story.value)
        story.value = endStory(story.value)
    }

    return {
      mode,
      stage,
      world,
      story,
      puzzle,
      current,
      ending,
      cpuTurn,
      cpuBusy,
      card,
      definition,
      choices,
      choiceIndex,
      origin,
      moveChoices,
      placementMove,
      position,
      squares,
      targets,
      hintText,
      message,
      open,
      pickWorld,
      pickPact,
      pickPuzzle,
      selectCardTarget,
      selectSquare,
      chooseMove,
      clearSelection,
      showHint,
      runCpu,
      cancelCpu,
      advance,
      retry,
      finish,
    }
  },
)
