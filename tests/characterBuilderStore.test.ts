import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { test } from 'node:test'
import { defaultCharacter } from '../utils/characterRecipe'
import { loadModule } from './helpers/animatorSceneServer'

const require = createRequire(import.meta.url)
const { createPinia, setActivePinia } =
  require('pinia') as typeof import('pinia')
const { reactive } = require('vue') as typeof import('vue')

type Reply = { success: boolean; data?: unknown; message?: string }
type Call = {
  url: string
  method: string
  body: Record<string, unknown> | null
  reply: (value: Reply) => void
}

async function openBuilder() {
  const calls: Call[] = []
  const user = reactive({ user: { id: 7 } as { id: number }, isAdmin: true })
  Object.assign(globalThis, {
    builderFixture: {
      user,
      fetch: (url: string, options: RequestInit) =>
        new Promise<Reply>((reply) => {
          calls.push({
            url,
            method: options.method ?? 'GET',
            body: options.body ? JSON.parse(String(options.body)) : null,
            reply,
          })
        }),
    },
  })
  setActivePinia(createPinia())
  const { useCharacterBuilderStore } = await loadModule<
    typeof import('../stores/characterBuilderStore')
  >('stores/characterBuilderStore.ts', {
    userStore:
      'export const useUserStore = () => globalThis.builderFixture.user',
    utils:
      'export const performFetch = (...args) => globalThis.builderFixture.fetch(...args)',
  })
  return { user, calls, store: useCharacterBuilderStore() }
}

test('a dragged slider undoes as one step, and a surprise undoes whole', async () => {
  const { store } = await openBuilder()
  const first = store.recipe
  for (const amount of [0.1, 0.4, 0.9]) store.setShape('height', amount)
  store.surprise('robot', 12)
  assert.equal(store.recipe.seed, 12)
  store.undo()
  assert.equal(store.recipe.shape.height, 0.9)
  assert.equal(store.recipe.seed, null)
  store.undo()
  assert.deepEqual(store.recipe, first)
  assert.equal(store.canUndo, false)
  store.redo()
  assert.equal(store.recipe.shape.height, 0.9)
})

test('saving twice updates one character, and a copy makes another', async () => {
  const { store, calls } = await openBuilder()
  assert.equal(store.canSave, false)
  store.name = 'Dot'
  const saving = store.save()
  assert.deepEqual([calls[0]!.method, calls[0]!.body!.name], ['POST', 'Dot'])
  store.wear('fox-head')
  calls[0]!.reply({
    success: true,
    data: { id: 'a1', name: 'Dot', revision: 0, recipe: defaultCharacter() },
  })
  await saving
  assert.equal(store.dirty, true)
  assert.equal(store.recipe.parts.head, 'fox-head')

  void store.save()
  assert.equal(calls[1]!.method, 'PUT')
  assert.ok(calls[1]!.url.endsWith('/a1'))
  assert.equal(calls[1]!.body!.expectedRevision, 0)
  calls[1]!.reply({ success: false, message: 'Changed somewhere else.' })
  await new Promise(setImmediate)
  assert.equal(store.error, 'Changed somewhere else.')
  assert.equal(store.dirty, true)

  void store.save(true)
  assert.equal(calls[2]!.method, 'POST')
})

test('changing accounts drops the character and any late answer', async () => {
  const { store, calls, user } = await openBuilder()
  const opening = store.open('a1')
  user.user = { id: 8 }
  calls[0]!.reply({
    success: true,
    data: {
      id: 'a1',
      name: 'Private',
      revision: 3,
      recipe: { ...defaultCharacter(), makeup: 0 },
    },
  })
  assert.equal(await opening, false)
  assert.equal(store.name, '')
  assert.equal(store.current, null)
  assert.deepEqual(store.recipe, defaultCharacter())
})
