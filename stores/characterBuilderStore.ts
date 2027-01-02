import { defineStore } from 'pinia'
import { computed, ref, shallowRef, watch } from 'vue'
import { performFetch } from '@/stores/utils'
import { useUserStore } from '@/stores/userStore'
import type { PartGroup, PartSlot } from '@/utils/characterParts'
import {
  defaultCharacter,
  randomCharacter,
  removePart,
  wearPart,
  type CharacterRecipe,
  type CharacterShape,
} from '@/utils/characterRecipe'

export type CharacterCard = { id: string; name: string; readable: boolean }
type SavedCharacter = {
  id: string
  name: string
  revision: number
  recipe: CharacterRecipe
}

const API = '/api/animator-characters'
const HISTORY = 60
const MERGE_MS = 700
const SEEDS = 1_000_000
const FAILED = 'Saved characters are unavailable right now.'

export const useCharacterBuilderStore = defineStore('characterBuilder', () => {
  const userStore = useUserStore()
  const owner = computed(() =>
    userStore.isAdmin ? (userStore.user?.id ?? null) : null,
  )
  const name = ref('')
  const recipe = shallowRef<CharacterRecipe>(defaultCharacter())
  const past = shallowRef<CharacterRecipe[]>([])
  const future = shallowRef<CharacterRecipe[]>([])
  const characters = ref<CharacterCard[]>([])
  const current = ref<Omit<SavedCharacter, 'recipe'> | null>(null)
  const savedContents = ref(JSON.stringify(recipe.value))
  const busy = ref(false)
  const notice = ref('')
  const error = ref('')
  let lastEdit = { tag: '', at: 0 }
  let session = 0

  const dirty = computed(
    () =>
      JSON.stringify(recipe.value) !== savedContents.value ||
      name.value.trim() !== (current.value?.name ?? ''),
  )
  const canUndo = computed(() => past.value.length > 0)
  const canRedo = computed(() => future.value.length > 0)
  const canSave = computed(
    () => !busy.value && owner.value !== null && Boolean(name.value.trim()),
  )

  function show(next: CharacterRecipe, saved: typeof current.value) {
    recipe.value = next
    savedContents.value = JSON.stringify(next)
    current.value = saved
    name.value = saved?.name ?? ''
    past.value = []
    future.value = []
    lastEdit = { tag: '', at: 0 }
  }

  function startNew() {
    show(defaultCharacter(), null)
    notice.value = ''
    error.value = ''
  }

  function clear() {
    session++
    characters.value = []
    busy.value = false
    startNew()
  }

  watch(owner, clear, { flush: 'sync' })

  /** Edits with the same tag, close together, undo as one step. */
  function commit(next: CharacterRecipe, tag = '') {
    if (next === recipe.value) return
    const now = Date.now()
    const merges =
      tag !== '' && tag === lastEdit.tag && now - lastEdit.at < MERGE_MS
    if (!merges) past.value = [...past.value, recipe.value].slice(-HISTORY)
    future.value = []
    lastEdit = { tag, at: now }
    recipe.value = next
    notice.value = ''
  }

  function edit(change: Partial<CharacterRecipe>, tag = '') {
    commit({ ...recipe.value, ...change, seed: null }, tag)
  }

  function step(source: typeof past, target: typeof past) {
    const next = source.value.at(-1)
    if (!next) return
    source.value = source.value.slice(0, -1)
    target.value = [...target.value, recipe.value]
    lastEdit = { tag: '', at: 0 }
    recipe.value = next
  }

  function wear(id: string) {
    const { parts } = wearPart(recipe.value, id)
    edit({ parts })
  }

  function takeOff(slot: PartSlot) {
    const { parts } = removePart(recipe.value, slot)
    edit({ parts })
  }

  function setShape(id: CharacterShape, amount: number) {
    edit({ shape: { ...recipe.value.shape, [id]: amount } }, `shape:${id}`)
  }

  function setColor(id: string, color: string) {
    const colors = { ...recipe.value.colors, [id]: color.toLowerCase() }
    edit({ colors }, `color:${id}`)
  }

  function setMakeup(makeup: number) {
    edit({ makeup }, 'makeup')
  }

  function surprise(
    family: PartGroup,
    seed = Math.floor(Math.random() * SEEDS),
  ) {
    commit(randomCharacter(seed, family))
  }

  async function request<T>(url: string, options: RequestInit = {}) {
    if (owner.value === null || busy.value) return null
    const started = session
    busy.value = true
    notice.value = ''
    error.value = ''
    const result = await performFetch<T>(url, { cache: 'no-store', ...options })
    if (started !== session) return null
    busy.value = false
    if (result.success && result.data) return result.data
    error.value = result.message || FAILED
    return null
  }

  async function load() {
    const found = await request<CharacterCard[]>(API)
    if (found) characters.value = found
  }

  async function save(asCopy = false) {
    const target = asCopy ? null : current.value
    const sent = recipe.value
    const saved = await request<SavedCharacter>(
      target ? `${API}/${target.id}` : API,
      {
        method: target ? 'PUT' : 'POST',
        body: JSON.stringify({
          name: name.value,
          recipe: sent,
          ...(target && { expectedRevision: target.revision }),
        }),
      },
    )
    if (!saved) return null
    current.value = {
      id: saved.id,
      name: saved.name,
      revision: saved.revision,
    }
    name.value = saved.name
    savedContents.value = JSON.stringify(sent)
    characters.value = [
      { id: saved.id, name: saved.name, readable: true },
      ...characters.value.filter(({ id }) => id !== saved.id),
    ]
    notice.value = `Saved “${saved.name}”.`
    return current.value
  }

  async function open(id: string) {
    const opened = await request<SavedCharacter>(`${API}/${id}`)
    if (!opened) return false
    const { recipe: found, ...saved } = opened
    show(found, saved)
    return true
  }

  async function remove(id: string) {
    const removed = await request<{ id: string }>(`${API}/${id}`, {
      method: 'DELETE',
    })
    if (!removed) return false
    characters.value = characters.value.filter((card) => card.id !== id)
    if (current.value?.id === id) {
      current.value = null
      savedContents.value = ''
    }
    return true
  }

  /** The saved recipe alone, for a stage that casts this character. */
  async function savedRecipe(id: string): Promise<CharacterRecipe> {
    const started = session
    const result = await performFetch<SavedCharacter>(`${API}/${id}`, {
      cache: 'no-store',
    })
    if (started !== session || !result.success || !result.data)
      throw new Error('This character cannot be opened.')
    return result.data.recipe
  }

  return {
    owner,
    name,
    recipe,
    characters,
    current,
    busy,
    notice,
    error,
    dirty,
    canUndo,
    canRedo,
    canSave,
    startNew,
    undo: () => step(past, future),
    redo: () => step(future, past),
    wear,
    takeOff,
    setShape,
    setColor,
    setMakeup,
    surprise,
    load,
    save,
    open,
    remove,
    savedRecipe,
  }
})
