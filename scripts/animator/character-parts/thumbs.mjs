/** Draws one picture per character part, with the studio's own assembler. */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { build } from 'esbuild'
import { chromium } from 'playwright'

const ROOT = fileURLToPath(new URL('../../..', import.meta.url))
const OUT = `${ROOT}/public/holodeck/sets/character-parts/thumbs`
const SITE = 'http://parts.test'

const page = `
import * as THREE from 'three'
import { assembleCharacter } from './utils/characterAssembler'
import { loadCharacterPart } from './utils/characterPartLoader'
import { CHARACTER_PARTS } from './utils/characterParts'
import { defaultCharacter, wearPart } from './utils/characterRecipe'

/** Where each slot is looked at: middle height, and height of the picture. */
const VIEWS = {
  body: [0.9, 1.95], head: [1.53, 0.56], hair: [1.5, 0.66],
  headwear: [1.66, 0.6], eyewear: [1.56, 0.36], onepiece: [0.8, 1.65],
  top: [1.18, 0.95], bottom: [0.62, 1.3], outer: [1.18, 1], belt: [1.02, 0.62],
  gloves: [0.93, 1.25], shoes: [0.19, 0.62], tail: [1, 1.35], wings: [1.25, 1.25],
}
const OWN_VIEWS = { 'rabbit-head': [1.64, 0.8], cape: [1.02, 1.9] }
const FUR = {
  'cat-head': '#5d5a66', 'fox-head': '#c9732d', 'rabbit-head': '#d8c6ae',
  'bear-head': '#8a6b57', 'frog-head': '#5f9b52',
}
const canvas = document.createElement('canvas')
const small = document.createElement('canvas')
small.width = small.height = 192
const renderer = new THREE.WebGLRenderer({
  canvas, antialias: true, alpha: true, preserveDrawingBuffer: true,
})
renderer.setSize(384, 384, false)

function model(part) {
  let recipe = {
    ...defaultCharacter(),
    parts: { body: 'human-body', head: 'human-head', hair: 'buzz' },
    shape: { figure: 0.4 },
    makeup: 0.5,
  }
  const colors = { ...recipe.colors }
  if (part.group === 'robot') {
    recipe = wearPart(wearPart(recipe, 'robot-body'), 'robot-box-head')
    Object.assign(colors, { skin: '#b9c2cc', eyes: '#f0b84a' })
  }
  if (FUR[part.id]) colors.skin = FUR[part.id]
  if (part.slot === 'tail') colors.tail = '#c9732d'
  if (part.slot === 'hair') colors.hair = '#8a4526'
  return wearPart({ ...recipe, colors }, part.id)
}

window.parts = CHARACTER_PARTS.map(({ id }) => id)
window.draw = async (id) => {
  const part = CHARACTER_PARTS.find((item) => item.id === id)
  const [middle, tall] = OWN_VIEWS[id] ?? VIEWS[part.slot]
  const behind = ['tail', 'wings'].includes(part.slot) || id === 'cape'
  const face = ['body', 'head', 'hair', 'headwear', 'eyewear', 'shoes']
  const scene = new THREE.Scene()
  const key = new THREE.DirectionalLight(0xffffff, 2)
  key.position.set(2, 4, 4)
  const character = await assembleCharacter(model(part), loadCharacterPart)
  character.rotation.y = THREE.MathUtils.degToRad(
    behind ? 150 : face.includes(part.slot) ? 24 : 12,
  )
  scene.add(new THREE.HemisphereLight(0xffffff, 0x4a3a66, 2), key, character)
  const fov = THREE.MathUtils.radToDeg(2 * Math.atan(tall / 16))
  const camera = new THREE.PerspectiveCamera(fov, 1, 0.01, 50)
  camera.position.set(0, middle + tall * 0.08, 8)
  camera.lookAt(0, middle, 0)
  renderer.render(scene, camera)
  const context = small.getContext('2d')
  context.clearRect(0, 0, 192, 192)
  context.drawImage(canvas, 0, 0, 192, 192)
  return small.toDataURL('image/webp', 0.82).split(',')[1]
}
`

const bundle = await build({
  stdin: { contents: page, resolveDir: ROOT },
  bundle: true,
  write: false,
  format: 'iife',
  tsconfigRaw: '{}',
})
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH,
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
})
const tab = await browser.newPage()
await tab.route(`${SITE}/**`, (route) => {
  const { pathname } = new URL(route.request().url())
  const file = `${ROOT}/public${pathname}`
  if (pathname === '/')
    return route.fulfill({ contentType: 'text/html', body: '<body>' })
  return existsSync(file)
    ? route.fulfill({ body: readFileSync(file) })
    : route.fulfill({ status: 404 })
})
await tab.goto(SITE)
await tab.addScriptTag({ content: bundle.outputFiles[0].text })
mkdirSync(OUT, { recursive: true })
const ids = await tab.evaluate('parts')
for (const id of ids) {
  const picture = await tab.evaluate((part) => window.draw(part), id)
  writeFileSync(`${OUT}/${id}.webp`, Buffer.from(picture, 'base64'))
}
await browser.close()
console.log(`${ids.length} pictures`)
