import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { existsSync, readFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { createRequire } from 'node:module'
import path from 'node:path'
import { build } from 'esbuild'
import { parse, compileScript } from '@vue/compiler-sfc'
import { createApp, createRouter, toNodeListener } from 'h3'
import { chromium } from 'playwright'

const root = process.cwd()
async function bundle(entry, mocks, browser = false) {
  const [file] = (
    await build({
      stdin: { contents: entry, resolveDir: root },
      bundle: true,
      write: false,
      format: browser ? 'esm' : 'cjs',
      platform: browser ? 'browser' : 'node',
      packages: browser ? 'bundle' : 'external',
      tsconfigRaw: '{}',
      plugins: [
        {
          name: 'forge-gallery-fixture',
          setup(builder) {
            builder.onResolve({ filter: /.*/ }, ({ path, kind }) => {
              if (mocks[path]) return { path, namespace: 'forge-gallery-test' }
              if (/^[~@]\//.test(path))
                return builder.resolve('./' + path.slice(2), {
                  kind,
                  resolveDir: root,
                })
              return undefined
            })
            builder.onLoad(
              { filter: /.*/, namespace: 'forge-gallery-test' },
              ({ path }) => ({
                contents: mocks[path],
                resolveDir: root,
              }),
            )
            builder.onLoad({ filter: /\.vue$/ }, async ({ path: name }) => {
              const { descriptor, errors } = parse(
                await readFile(name, 'utf8'),
                { filename: name },
              )
              assert.deepEqual(errors, [])
              return {
                contents: compileScript(descriptor, {
                  id: path.basename(name),
                  inlineTemplate: true,
                  fs: {
                    fileExists: existsSync,
                    readFile: (f) => readFileSync(f, 'utf8'),
                  },
                }).content,
                loader: 'ts',
                resolveDir: path.dirname(name),
              }
            })
          },
        },
      ],
    })
  ).outputFiles
  return file.text
}

const sample =
  'UklGRjoAAABXRUJQVlA4IC4AAADQAQCdASoIABAAAUAmJaACdLoB+AADsAD+7gpn/uDj2Dj2Dj9k3/4hno9TGAAA'
const auth = [
  "import { createError, getHeader } from 'h3'",
  "export function getOptionalApiUser(event) { const token = getHeader(event, 'authorization'); if (!token) return null; return { kind: token === 'Bearer key' ? 'legacy-key' : 'jwt', isAdmin: token !== 'Bearer member', user: { id: token === 'Bearer other' ? 8 : 7, isActive: true, showMature: true } } }",
  "export function requireChatMeshAdmin(event) { const auth = getOptionalApiUser(event); if (!auth) throw createError({statusCode:401}); if (!auth.isAdmin || auth.kind !== 'jwt') throw createError({statusCode:403}); return auth }",
].join('\n')
const db = [
  'const metadata=(id, options={})=>({ id, isActive:true, isMature:false, isPublic:true, userId:8, ...options })',
  "const character=(id,name,artImageId,o)=>metadata(id,{ name, artImageId, imagePath:'https://unexpected.test/portrait', ...o })",
  "const chars=[character(21,'Synthetic Sister',41),character(22,'Hidden private subject',null,{isPublic:false}),character(23,'Mature subject',83,{isMature:true,userId:7}),character(24,'Inactive subject',81,{isActive:false})]",
  "const bots=[character(31,'Synthetic Bot',null,{isPublic:false,userId:7})]",
  'const link=(entityType,entityId)=>({entityType,entityId})',
  "const image=(id, o={})=>metadata(id,{fileType:'webp',updatedAt:new Date(0),EntityArtLinks:[link('character',21)],...o})",
  "const rows=[image(41,{EntityArtLinks:[]}),image(42,{isPublic:false,userId:7}),...Array.from({length:12},(_,i)=>image(43+i)),image(71,{isPublic:false}),image(72,{isMature:true,userId:7}),image(73,{isActive:false}),image(74,{EntityArtLinks:[]}),image(75,{EntityArtLinks:[],ExpressionMedia:{botId:31,isActive:true}}),image(76,{EntityArtLinks:[],ExpressionMedia:{botId:31,isActive:false}}),image(77,{EntityArtLinks:[link('character',22)]})]",
  'globalThis.revokeForgeFixture = () => { const row=rows.find(({id})=>id===42); row.isPublic=false; row.userId=8 }',
  "function match(row, where) { return !!row && Object.entries(where).every(([key,value]) => { if(key==='OR') return value.some(v=>match(row,v)); if(key==='AND') return value.every(v=>match(row,v)); if (value === null || typeof value !== 'object') return row[key] === value; if ('contains' in value) return row[key]?.includes(value.contains); if ('in' in value) return value.in.includes(row[key]); if ('lt' in value) return row[key] < value.lt; if ('gt' in value) return row[key] > value.gt; if ('some' in value) return row[key]?.some(item=>match(item,value.some)); if ('is' in value) return match(row[key],value.is); throw new Error(key) }) }",
  "const table=(records)=>({ findFirst:async({where})=>records.find(row=>match(row,where)), findMany:async({where,take,orderBy})=>records.filter(row=>match(row,where)).sort((a,b)=>orderBy.id==='asc'?a.id-b.id:b.id-a.id).slice(0,take) })",
  'export default {character:table(chars),bot:table(bots),artImage:table(rows)}',
].join('\n')

const backend = { exports: {} }
new Function(
  'require',
  'module',
  'exports',
  await bundle(
    [
      "export { default as catalog } from '~/server/api/art/fixed-references.get.ts'",
      "export { default as gallery } from '~/server/api/art/entities/[entityType]/[id]/figure-references.get.ts'",
    ].join('\n'),
    {
      'test-auth': auth,
      'test-db': db,
      '~/server/utils/authGuard':
        "export {getOptionalApiUser} from 'test-auth'",
      '~/server/utils/chatMeshAvailability':
        "export {requireChatMeshAdmin} from 'test-auth'",
      '~/server/utils/prisma': "export {default} from 'test-db'",
      './prisma': "export {default} from 'test-db'",
      '~/server/utils/error':
        'export const errorHandler = (error) => ({success:false,message:error.message,statusCode:error.statusCode || 500})',
      '~/prisma/generated/prisma/client':
        "export const GrantSubject = { PROJECT: 'PROJECT' }",
      './contentAccess':
        'export const viewerShowsMature = () => true; export const visibilityWhere = async () => ({})',
      '~/server/utils/artImageBytes':
        'export const readArtImageBytes = async (id) => { if (id===42 && globalThis.revokeOnByteRead) globalThis.revokeForgeFixture(); return { base64: ' +
        JSON.stringify(sample) +
        ' } }',
      sharp:
        'export default (raw) => ({ metadata: async () => ({width:8,height:16}), rotate(){return this}, resize(){return this}, webp(){return this}, toBuffer: async()=>raw })',
    },
  ),
)(createRequire(import.meta.url), backend, backend.exports)

const client = await bundle(
  [
    "import { createApp, h } from 'vue'",
    "import { createPinia } from 'pinia'",
    "import Panel from '@/components/animator/figure-forge-panel.vue'",
    "import Picker from '@/components/animator/figure-forge-gallery-picker.vue'",
    "import { useUserStore } from '@/stores/userStore'",
    "import { useFigureForgeStore } from '@/stores/figureForgeStore'",
    "const app = createApp({ setup() { const user=useUserStore(), forge=useFigureForgeStore(); return () => [h('button',{onClick:()=>{forge.activeSheetId='two'}},'Switch sheet'),h('button',{ onClick:()=>{ user.userId=8; user.token='other'; user.user={id:8,token:'other'} } },'Switch account'),h(Panel,{phase:'references'})] } })",
    "app.use(createPinia()); app.component('figure-forge-gallery-picker', Picker); app.mount('#app')",
  ].join('\n'),
  {
    '@/stores/userStore':
      "import { reactive } from 'vue'; const user=reactive({userId:7, token:'owner', user:{id:7,token:'owner'}, isAdmin:true, showMature:true}); export const useUserStore=()=>user",
    '@/stores/utils':
      "import { useUserStore } from '@/stores/userStore'; export const performFetch=async (url,options)=> (await fetch(url,{...options,headers:{Authorization:'Bearer '+useUserStore().token}})).json()",
    '@/stores/figureForgeStore':
      "import { reactive } from 'vue'; const forge=reactive({ spec:{variant:'clothed',details:''}, stage:'idle', activeSheetId:'one',referenceSources:[], viewOrder:['front'],activeView:'front',clearReferenceFiles(){},setReferenceFiles(files){window.selectedForgeReferences=files.map(f=>({name:f.name,type:f.type}))} }); export const useFigureForgeStore=()=>forge",
  },
  true,
)

const app = createApp()
const router = createRouter()
router.get('/api/art/fixed-references', backend.exports.catalog)
router.get(
  '/api/art/entities/:entityType/:id/figure-references',
  backend.exports.gallery,
)
router.get('/fixture.js', (event) => {
  event.node.res.setHeader('Content-Type', 'text/javascript')
  return client
})
router.get('/admin/animator-studio', (event) => {
  event.node.res.setHeader('Content-Type', 'text/html')
  return '<div id="app"></div><script type="module" src="/fixture.js"></script>'
})
app.use(router)
const server = createServer(toNodeListener(app))
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
const base = 'http://127.0.0.1:' + server.address().port
const authGet = (p, token = 'owner') =>
  fetch(base + p, {
    headers: token ? { Authorization: 'Bearer ' + token } : {},
  })
const searchPath = '/api/art/fixed-references?type=character&scope=figure'
const galleryPath = '/api/art/entities/character/21/figure-references'
const botPath = '/api/art/entities/bot/31/figure-references'

try {
  const search = await (await authGet(searchPath + '&showMature=true')).json()
  assert.deepEqual(
    search.data.items.map(({ id, imageUrl }) => ({ id, imageUrl })),
    [{ id: 21, imageUrl: null }],
  )
  assert.equal((await authGet(searchPath, 'member')).status, 403)
  assert.equal((await authGet(galleryPath, '')).status, 401)
  assert.equal((await authGet(galleryPath, 'key')).status, 403)
  assert.equal(
    (await authGet('/api/art/entities/character/22/figure-references')).status,
    404,
  )
  assert.equal(
    (await authGet('/api/art/entities/character/23/figure-references')).status,
    404,
  )
  const first = await (await authGet(galleryPath)).json()
  assert.equal(first.data.images.length, 12)
  const second = await (
    await authGet(galleryPath + '?before=' + first.data.nextBefore)
  ).json()
  assert.deepEqual(
    second.data.images.map(({ id }) => id),
    [42, 41],
  )
  assert.deepEqual((await (await authGet(botPath)).json()).data.images, [
    { id: 75, label: 'Image #75' },
  ])
  for (const id of [71, 72, 73, 74, 75, 76, 77])
    assert.equal((await authGet(galleryPath + '?imageId=' + id)).status, 404)
  assert.equal(
    (await authGet(galleryPath + '?imageId=42&imageId=43')).status,
    400,
  )
  assert.equal(
    (await authGet(galleryPath + '?imageId=42', 'other')).status,
    404,
  )
  const original = await authGet(galleryPath + '?imageId=42')
  assert.equal(original.status, 200)
  assert.equal(original.headers.get('cache-control'), 'private, no-store')
  assert.equal(original.headers.get('content-type'), 'image/webp')
  assert.equal(
    Buffer.from(await original.arrayBuffer()).toString('base64'),
    sample,
  )

  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH || undefined,
    args: ['--no-sandbox'],
  })
  try {
    for (const width of [390, 768, 1440]) {
      const page = await browser.newPage({ viewport: { width, height: 900 } })
      try {
        await page.route('https://unexpected.test/**', () => {
          throw new Error('Raw artwork URL used')
        })
        await page.route('**/figure-references?imageId=52&preview=1', (route) =>
          route.fulfill({ status: 503, body: 'Synthetic preview failure' }),
        )
        await page.goto(base + '/admin/animator-studio')
        await page
          .getByText('Use character or bot gallery', { exact: true })
          .click()
        await page
          .getByRole('searchbox', { name: 'Character or bot name' })
          .fill('Synthetic')
        await page.getByRole('button', { name: 'Find', exact: true }).click()
        await page
          .getByRole('button', { name: 'Synthetic Sister', exact: true })
          .click()
        for (const id of [54, 53, 52, 51])
          await page
            .getByRole('button', { name: 'Image #' + id + ' as a reference' })
            .click()
        assert.equal(
          await page
            .getByRole('button', { name: 'Image #50 as a reference' })
            .isDisabled(),
          true,
        )
        await page
          .getByRole('button', { name: 'Use as references (4/4)' })
          .click()
        await page.waitForFunction(
          () => window.selectedForgeReferences?.length === 4,
        )
        assert.deepEqual(
          await page.evaluate(() =>
            window.selectedForgeReferences.map((i) => i.name),
          ),
          [
            'reference-54.webp',
            'reference-53.webp',
            'reference-52.webp',
            'reference-51.webp',
          ],
        )
        await page.getByRole('button', { name: 'Switch sheet' }).click()
        await page
          .getByText('Synthetic Sister’s gallery', { exact: true })
          .waitFor({ state: 'hidden' })
        await page
          .getByText('Use character or bot gallery', { exact: true })
          .click()
        await page
          .getByRole('combobox', { name: 'Gallery subject type' })
          .selectOption('bot')
        await page.getByRole('button', { name: 'Find', exact: true }).click()
        await page
          .getByRole('button', { name: 'Synthetic Bot', exact: true })
          .click()
        await page
          .getByRole('button', { name: 'Image #75 as a reference' })
          .click()
        await page
          .getByRole('button', { name: 'Use as references (1/4)' })
          .click()
        await page.waitForFunction(
          () =>
            window.selectedForgeReferences?.[0]?.name === 'reference-75.webp',
        )
        await page.getByRole('button', { name: 'Switch account' }).click()
        await page
          .getByText('Synthetic Bot’s gallery', { exact: true })
          .waitFor({ state: 'hidden' })
        assert.equal(
          await page
            .getByRole('button', { name: 'Image #75 as a reference' })
            .count(),
          0,
        )
      } finally {
        await page.close()
      }
    }
  } finally {
    await browser.close()
  }
  globalThis.revokeOnByteRead = true
  assert.equal((await authGet(galleryPath + '?imageId=42')).status, 404)
  console.log(
    'Character/Bot art references passed real route guards and 390/768/1440 Chromium.',
  )
} finally {
  server.close()
}
