import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'

const userStore = `
  import { reactive } from 'vue'
  export const user = reactive({ user: { id: 7 }, isAdmin: true })
  export const useUserStore = () => user
`
const entry = `
  export { createPinia, setActivePinia } from 'pinia'
  export { user } from '@/stores/userStore'
  export { useAnimatorSceneStore } from '@/stores/animatorSceneStore'
`

async function openStore() {
  const root = process.cwd()
  const bundle = await build({
    stdin: { contents: entry, resolveDir: root },
    bundle: true,
    write: false,
    format: 'esm',
    platform: 'node',
    tsconfigRaw: '{}',
    banner: {
      js: "import { createRequire } from 'node:module'; const require = createRequire(import.meta.url)",
    },
    absWorkingDir: root,
    alias: { '@': root },
    plugins: [
      {
        name: 'signed-in-admin',
        setup(b) {
          b.onResolve({ filter: /stores\/userStore$/ }, (args) => ({
            path: args.path,
            namespace: 'fixture',
          }))
          b.onLoad({ filter: /.*/, namespace: 'fixture' }, () => ({
            contents: userStore,
            resolveDir: root,
          }))
        },
      },
    ],
  })
  const url = `data:text/javascript;base64,${Buffer.from(
    bundle.outputFiles[0]!.text.replace(
      'createRequire(import.meta.url)',
      `createRequire(${JSON.stringify(`file://${root}/`)})`,
    ),
  ).toString('base64')}#${Math.random()}`
  const loaded = await import(url)
  loaded.setActivePinia(loaded.createPinia())
  return { store: loaded.useAnimatorSceneStore(), user: loaded.user }
}

test('new characters get their own spot and are posed one at a time', async () => {
  const { store } = await openStore()
  store.add('serendipity')
  store.add('sabrina')
  store.add('theater-seat')
  const [a, b, seat] = store.scene.instances
  const spots = [a, b, seat].map((item) => item.transform.position.join())
  assert.equal(new Set(spots).size, 3)
  store.select(a.id, 'LeftArm')
  store.turnJoint(a.id, 'LeftArm', [0, 0, 60])
  assert.deepEqual(store.selectedState.pose, { LeftArm: [0, 0, 60] })
  assert.deepEqual(store.scene.instances[1].pose, {})
  assert.deepEqual(store.scene.instances[2].pose, {})
})

test('undo steps back through edits, treating one drag as one step', async () => {
  const { store } = await openStore()
  store.add('sabrina')
  const { id } = store.selected
  for (const angle of [10, 20, 30]) store.turnJoint(id, 'Head', [0, angle, 0])
  store.addKey(id)
  store.undo()
  assert.equal(store.selected.keys.length, 0)
  assert.deepEqual(store.selectedState.pose, { Head: [0, 30, 0] })
  store.undo()
  assert.deepEqual(store.selectedState.pose, {})
  store.redo()
  assert.deepEqual(store.selectedState.pose, { Head: [0, 30, 0] })
  store.undo()
  store.undo()
  assert.equal(store.scene.instances.length, 0)
  assert.equal(store.canUndo, false)
})

test('saving and reopening keeps the scene, and a bad file changes nothing', async () => {
  const { store } = await openStore()
  store.add('male-base')
  const { id } = store.selected
  store.addKey(id)
  store.scrub(24)
  store.turnJoint(id, 'RightArm', [0, 0, -40])
  const saved = store.serialize()
  store.clear()
  assert.equal(store.scene.instances.length, 0)
  assert.equal(store.restore('{"version":9}'), false)
  assert.equal(store.restore(saved), true)
  assert.equal(store.serialize(), saved)
  assert.equal(store.canUndo, false)
})

test('another account, or losing admin, empties the scene at once', async () => {
  const { store, user } = await openStore()
  store.add('sabrina')
  store.turnJoint(store.selected.id, 'Head', [0, 20, 0])
  store.copyPose()
  user.user = { id: 8 }
  assert.equal(store.scene.instances.length, 0)
  assert.equal(store.canUndo, false)
  assert.equal(store.copiedPose, null)
  store.add('sabrina')
  const saved = store.serialize()
  user.isAdmin = false
  assert.equal(store.scene.instances.length, 0)
  store.add('sabrina')
  assert.equal(store.scene.instances.length, 0)
  assert.equal(store.restore(saved), false)
})
