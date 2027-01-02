import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { test } from 'node:test'
import { emptyAnimatorScene } from '../utils/animatorScene'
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

async function openStudio() {
  const calls: Call[] = []
  const user = reactive({ user: { id: 7 } as { id: number }, isAdmin: true })
  Object.assign(globalThis, {
    savedSceneFixture: {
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
  const stubs = {
    userStore:
      'export const useUserStore = () => globalThis.savedSceneFixture.user',
    utils:
      'export const performFetch = (...args) => globalThis.savedSceneFixture.fetch(...args)',
  }
  setActivePinia(createPinia())
  const [scenes, saves] = await Promise.all([
    loadModule<typeof import('../stores/animatorSceneStore')>(
      'stores/animatorSceneStore.ts',
      stubs,
    ),
    loadModule<typeof import('../stores/animatorSavedSceneStore')>(
      'stores/animatorSavedSceneStore.ts',
      stubs,
    ),
  ])
  return {
    user,
    calls,
    stage: scenes.useAnimatorSceneStore(),
    saved: saves.useAnimatorSavedSceneStore(),
  }
}

const head = {
  id: 'a1',
  name: 'Duet',
  revision: 0,
  hasPrevious: false,
  blockers: [],
  share: null,
}

test('saving, editing and copying track what is stored', async () => {
  const { stage, saved, calls } = await openStudio()
  assert.equal(saved.dirty, false)
  stage.add('male-base')
  assert.equal(saved.dirty, true)
  const first = saved.save('Duet')
  assert.equal(calls[0]!.method, 'POST')
  calls[0]!.reply({ success: true, data: head })
  await new Promise(setImmediate)
  calls[1]!.reply({ success: true, data: [] })
  await new Promise(setImmediate)
  calls[2]!.reply({ success: true, data: [] })
  assert.equal(await first, true)
  assert.equal(saved.dirty, false)
  stage.select(null)
  assert.equal(saved.dirty, false)
  stage.add('top-hat')
  assert.equal(saved.dirty, true)
  const second = saved.save('Duet')
  assert.equal(calls[3]!.method, 'PUT')
  assert.equal(calls[3]!.body!.expectedRevision, 0)
  calls[3]!.reply({ success: false, message: 'Changed somewhere else.' })
  assert.equal(await second, false)
  assert.equal(saved.error, 'Changed somewhere else.')
  assert.equal(saved.dirty, true)
  void saved.save('Copy', true)
  assert.equal(calls[4]!.method, 'POST')
})

test('a scene with withheld models can only be saved as a copy', async () => {
  const { saved, calls } = await openStudio()
  const opening = saved.open('a1')
  calls[0]!.reply({
    success: true,
    data: {
      ...head,
      scene: emptyAnimatorScene(),
      withheld: [{ ref: 'mesh:4', reason: 'unavailable' }],
    },
  })
  assert.equal(await opening, true)
  assert.equal(saved.canSave, false)
  assert.equal(await saved.save('Duet'), false)
  assert.equal(calls.length, 1)
  void saved.save('Duet copy', true)
  assert.equal(calls[1]!.method, 'POST')
})

test('switching accounts empties the studio and drops late replies', async () => {
  const { user, stage, saved, calls } = await openStudio()
  stage.add('male-base')
  const opening = saved.open('a1')
  user.user = { id: 8 }
  assert.equal(stage.scene.instances.length, 0)
  const scene = emptyAnimatorScene()
  calls[0]!.reply({
    success: true,
    data: { ...head, scene, withheld: [] },
  })
  assert.equal(await opening, false)
  assert.equal(saved.current, null)
  assert.equal(saved.busy, false)
  user.isAdmin = false
  await saved.load()
  assert.equal(calls.length, 1)
})
