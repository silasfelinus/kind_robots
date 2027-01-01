import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { existsSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { build } from 'esbuild'
import { parse, compileScript } from '@vue/compiler-sfc'
import { chromium } from 'playwright'

const pictureOnly = process.argv.includes('--picture-attachment')
const replyLengthOnly = process.argv.includes('--reply-length')
const mediaDefaultsOnly = process.argv.includes('--media-defaults')
const meshOnly = process.argv.includes('--confirmed-mesh')

const fixtures = {
  '@/stores/userStore':
    "import { reactive } from 'vue'; const user = reactive({ user: { id: 7 }, isLoggedIn: true, isAdmin: REPLY_LENGTH_ADMIN, isFamily: true, showMature: false }); export const useUserStore = () => user".replace(
      'REPLY_LENGTH_ADMIN',
      String(replyLengthOnly || pictureOnly || meshOnly),
    ),
  '@/stores/utils':
    "export const performFetch = async (url, options) => (await fetch(url, { ...options, headers: options?.body instanceof FormData ? {} : { 'content-type': 'application/json' } })).json()",
  '@/stores/chatFriendCallStore':
    "export const useChatFriendCallStore = () => ({ live: false, phase: 'idle', dismiss() {} })",
  '@/stores/chatFriendMemoryStore':
    'export const useChatFriendMemoryStore = () => ({ open: false, forThread() {} })',
  '@/stores/creativeProfileStore':
    "import { reactive } from 'vue'; const state = reactive({ threadId: null }); export const useCreativeProfileStore = () => state",
  '@/stores/serendipityNotebookStore':
    'export const useSerendipityNotebookStore = () => ({})',
  entry: [
    "import { createApp, h, ref } from 'vue'",
    "import { createPinia } from 'pinia'",
    "import Conversation from '/components/chat-friend/chat-friend-conversation.vue'",
    "import Message from '/components/chat-friend/chat-friend-message.vue'",
    "import Picture from '/components/chat-friend/chat-friend-picture.vue'",
    "import FileCard from '/components/chat-friend/chat-friend-file.vue'",
    "import ArtSettings from '/components/chat-friend/chat-friend-art-settings.vue'",
    "import VideoWorkbench from '/components/serendipity/serendipity-video-workbench.vue'",
    "import { useChatFriendStore } from '@/stores/chatFriendStore'",
    "import { useUserStore } from '@/stores/userStore'",
    'const app = createApp({ setup() {',
    '  const chat = window.chat = useChatFriendStore()',
    '  const user = useUserStore()',
    '  const videoDraft = ref(false)',
    '  void chat.openThread(1)',
    '  return () => h("main", [h("button", { onClick() { user.user = { id: 8 }; void chat.openThread(2) } }, "Switch test account and partner"), h("button", { onClick() { videoDraft.value = !videoDraft.value } }, "Toggle test video draft"), videoDraft.value ? h(VideoWorkbench, { initialPrompt: "Slow tide" }) : h(Conversation, { portalLayout: true })])',
    '} })',
    'app.use(createPinia())',
    'app.component("chat-friend-message", Message)',
    'app.component("chat-friend-picture", Picture)',
    'app.component("chat-friend-file", FileCard)',
    'app.component("chat-friend-art-settings", ArtSettings)',
    'app.component("icon", { render: () => h("i") })',
    'app.mount("#app")',
  ].join('\n'),
}
const root = process.cwd()
const [script] = (
  await build({
    stdin: {
      contents: fixtures.entry,
      resolveDir: root,
      sourcefile: 'texting-fixture.js',
    },
    write: false,
    bundle: true,
    format: 'esm',
    platform: 'browser',
    tsconfigRaw: '{}',
    define: { 'import.meta.client': 'true', 'process.env.NODE_ENV': '"test"' },
    plugins: [
      {
        name: 'companion-texting-test-fixtures',
        setup(builder) {
          builder.onResolve({ filter: /^@\// }, (args) =>
            fixtures[args.path]
              ? { path: args.path, namespace: 'test-fixture' }
              : builder.resolve('./' + args.path.slice(2), {
                  resolveDir: root,
                  kind: args.kind,
                }),
          )
          builder.onResolve({ filter: /^\/components\// }, (args) => ({
            path: path.join(root, args.path.slice(1)),
          }))
          builder.onLoad(
            { filter: /.*/, namespace: 'test-fixture' },
            (args) => ({
              contents: fixtures[args.path],
              resolveDir: root,
            }),
          )
          builder.onLoad({ filter: /\.vue$/ }, async (args) => {
            const { descriptor, errors } = parse(
              await readFile(args.path, 'utf8'),
              { filename: args.path },
            )
            if (errors.length) throw new Error(String(errors[0]))
            return {
              contents: compileScript(descriptor, {
                id: path.basename(args.path),
                inlineTemplate: true,
                fs: {
                  fileExists: existsSync,
                  readFile: (name) => readFileSync(name, 'utf8'),
                },
              }).content,
              loader: 'ts',
              resolveDir: path.dirname(args.path),
            }
          })
        },
      },
    ],
  })
).outputFiles
const base = 'http://localhost:41271'
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  args: ['--no-sandbox'],
})

function deferred() {
  let resolve
  const promise = new Promise((finish) => (resolve = finish))
  return { promise, resolve }
}
async function reached(signal, label) {
  let timer
  try {
    return await Promise.race([
      signal.promise,
      new Promise((_, reject) => {
        timer = setTimeout(
          () => reject(new Error('Timed out: ' + label)),
          12000,
        )
      }),
    ])
  } finally {
    clearTimeout(timer)
  }
}
function gate() {
  return { entered: deferred(), release: deferred(), done: deferred() }
}
function row(id, sender, status, content, sendReceipt) {
  return {
    id,
    sender,
    status,
    content,
    sendReceipt,
    kind: 'TEXT',
    createdAt: '2026-12-28T00:00:00.000Z',
    error: null,
    expression: null,
  }
}
async function readForm(request) {
  const form = await new Response(request.postDataBuffer(), {
    headers: { 'content-type': await request.headerValue('content-type') },
  }).formData()
  const file = form.get('file')
  return {
    content: form.get('content'),
    requestId: form.get('requestId'),
    isMature: form.get('isMature'),
    file: { name: file.name, text: await file.text() },
  }
}
function snapshot(id, activity, messages, previewText) {
  const name = id === 1 ? 'Serendipity' : 'Sabrina'
  return {
    enabled: true,
    thread: {
      id,
      title: name,
      isFavorite: false,
      favoriteOrder: null,
      origin: 'DIRECT',
    },
    partner: {
      id,
      kind: 'BOT',
      key: 'bot:' + id,
      name,
      isMature: false,
      companion: id === 1 ? 'serendipity' : 'sabrina',
    },
    messages,
    activity,
    previewText,
    expressionArt: {},
    awayLine: null,
    canEditAwayLines: false,
    awayLines: [],
    calls: { available: false },
  }
}

async function exercise(viewport) {
  const context = await browser.newContext({ viewport })
  await context.route('**/*', (route) => route.abort())
  const page = await context.newPage()
  page.setDefaultTimeout(12000)
  const pageErrors = []
  page.on('pageerror', (err) => {
    pageErrors.push(err.message)
    console.error(err.message)
  })
  const states = new Map([
    [1, snapshot(1, 'idle', [])],
    [2, snapshot(2, 'idle', [])],
  ])
  const replyChoices = []
  let rejectFirstDetailed = true
  if (replyLengthOnly) {
    Object.assign(states.get(1).thread, { replyTokens: 337 })
    Object.assign(states.get(2).thread, { origin: 'VOICE_NOTE' })
  }
  const requests = { get: null, post: null }
  const sends = []
  const pictures = new Map()
  const downloads = []
  let refuseDownload = false
  const retries = []
  const holds = []
  function hold(method) {
    const wait = gate()
    holds.push(wait)
    requests[method] = wait
    return wait
  }
  await page.route(base + '/test-chat', (route) =>
    route.fulfill({
      contentType: 'text/html',
      body: '<!doctype html><meta name="viewport" content="width=device-width"><div id="app"></div><script type="module" src="/fixture.js"></script>',
    }),
  )
  await page.route(base + '/fixture.js', (route) =>
    route.fulfill({ contentType: 'text/javascript', body: script.text }),
  )
  const artSaves = []
  const videoPosts = []
  const videoDefaults = []
  const meshPosts = []
  let meshStatus = 'closed'
  let denyMesh = true
  let loseMeshReceipt = true
  const artReference = {
    jobId: 31,
    artImageId: 91,
    finishedAt: '2026-12-29T00:00:00Z',
    promptString: 'Private test pebble',
    isMature: false,
    isPublic: false,
    fileType: 'png',
    imagePath: '/fixture-art.png',
  }
  if (meshOnly) {
    await page.route(base + '/api/art/queue/recent-images?*', (route) =>
      route.fulfill({
        json: {
          success: true,
          data: [
            artReference,
            {
              ...artReference,
              artImageId: 92,
              isMature: true,
              promptString: 'Hidden reference',
            },
          ],
        },
      }),
    )
    await page.route(base + '/api/art/image/91?*', (route) =>
      route.fulfill({
        json: {
          success: true,
          data: {
            ...artReference,
            id: 91,
            imageData:
              'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+kvL8AAAAASUVORK5CYII=',
          },
        },
      }),
    )
  }
  await page.route(base + '/api/video/jobs?*', (route) =>
    route.fulfill({ json: { success: true, data: { jobs: [], total: 0 } } }),
  )
  await page.route(base + '/api/serendipity/video', (route) => {
    videoPosts.push(route.request().postDataJSON())
    return route.fulfill({
      json: {
        success: true,
        data: { jobId: 70 + videoPosts.length, status: 'PENDING' },
      },
    })
  })
  await page.route(base + '/api/art/queue/7*', (route) =>
    route.fulfill({
      json: {
        success: true,
        data: {
          job: { status: 'FAILED', error: 'Synthetic video interception' },
        },
      },
    }),
  )
  await page.route(base + '/api/chat-threads/**', async (route) => {
    if (new URL(route.request().url()).pathname === '/api/chat-threads/mesh') {
      if (route.request().method() === 'POST') {
        meshPosts.push(route.request().postDataJSON())
        if (denyMesh) {
          denyMesh = false
          await route.fulfill({
            status: 404,
            json: {
              success: false,
              statusCode: 404,
              message: 'Mesh reference unavailable.',
            },
          })
        } else if (loseMeshReceipt) {
          loseMeshReceipt = false
          await route.fulfill({
            status: 500,
            json: { success: false, statusCode: 500 },
          })
        } else
          await route.fulfill({
            status: 201,
            json: { success: true, data: { jobId: 712, status: 'PENDING' } },
          })
      } else
        await route.fulfill({
          json: {
            success: true,
            data: {
              state: meshStatus,
              profiles: meshStatus === 'ready' ? ['mv-turbo', 'trellis2'] : [],
            },
          },
        })
      return
    }

    if (
      new URL(route.request().url()).pathname ===
      '/api/chat-threads/art-settings'
    ) {
      if (
        new URL(route.request().url()).searchParams.get('section') === 'video'
      ) {
        const receipt = videoDefaults.shift()
        receipt?.entered.resolve()
        if (receipt) await receipt.release.promise
        await route.fulfill({
          json: {
            success: true,
            data: { presetId: artSaves.at(-1)?.videoPresetId ?? null },
          },
        })
        return
      }
      if (route.request().method() === 'PUT') {
        const settings = route.request().postDataJSON()
        artSaves.push(settings)
        await route.fulfill({ json: { success: true, data: { settings } } })
        return
      }
      await route.fulfill({
        json: {
          success: true,
          data: {
            settings: {
              enabled: false,
              checkpointId: null,
              phrases: [],
              loras: [],
            },
            checkpoints: [{ id: 37, label: 'Forest Draft' }],
            loras: [{ id: 51, label: 'Ink Edge', checkpointIds: [37] }],
          },
        },
      })
      return
    }
    const [, , , thread, operation] = new URL(
      route.request().url(),
    ).pathname.split('/')
    const id = Number(thread)
    if (operation === 'files') {
      downloads.push(await route.request().headerValue('authorization'))
      await route.fulfill(
        refuseDownload
          ? {
              status: 503,
              json: { success: false, message: 'The folder is away.' },
            }
          : { contentType: 'application/octet-stream', body: 'pdf bytes' },
      )
      return
    }
    if (operation === 'pictures') {
      const messageId = Number(
        new URL(route.request().url()).pathname.split('/').at(-1),
      )
      const jpeg = pictures.get(id + ':' + messageId)
      await route.fulfill(
        jpeg
          ? { json: { success: true, data: { jpeg } } }
          : { status: 404, json: { success: false } },
      )
      return
    }
    if (route.request().method() === 'PATCH' && operation === 'responder') {
      const patch = route.request().postDataJSON()
      replyChoices.push({ id, ...patch })
      if (patch.replyTokens === 512 && rejectFirstDetailed) {
        rejectFirstDetailed = false
        await route.fulfill({ json: { success: false, message: 'Try again' } })
        return
      }
      Object.assign(states.get(id).thread, patch)
      await route.fulfill({
        json: { success: true, data: states.get(id).thread },
      })
      return
    }
    if (route.request().method() === 'POST' && operation === 'messages') {
      const form = (
        (await route.request().headerValue('content-type')) ?? ''
      ).startsWith('multipart/form-data')
      const sent = form
        ? await readForm(route.request())
        : route.request().postDataJSON()
      sends.push({ id, sent })
      const held = requests.post
      requests.post = null
      held?.entered.resolve(sent)
      if (held && !(await held.release.promise)) {
        await route.fulfill({
          json: { success: false, message: 'Old visit send rejected' },
        })
        held.done.resolve()
        return
      }
      const message = row(
        id * 10 + sends.length,
        'USER',
        'DELIVERED',
        sent.content,
        sent.requestId,
      )
      if (sent.picture) {
        message.picture = { isMature: sent.picture.isMature }
        pictures.set(id + ':' + message.id, sent.picture.jpeg)
      }
      if (sent.file)
        message.file = {
          kind: 'PDF',
          name: sent.file.name,
          sizeBytes: sent.file.text.length,
          hidden: false,
        }
      states.set(
        id,
        snapshot(id, 'delivered', [...states.get(id).messages, message]),
      )
      await route.fulfill({
        json: { success: true, data: { message, issue: null } },
      })
      held?.done.resolve()
      return
    }
    if (route.request().method() === 'POST' && operation === 'retry') {
      retries.push(id)
      const messages = states
        .get(id)
        .messages.map((message) =>
          message.status === 'FAILED'
            ? { ...message, status: 'DELIVERED' }
            : message,
        )
      states.set(id, snapshot(id, 'delivered', messages))
      await route.fulfill({
        json: { success: true, data: { queued: true, issue: null } },
      })
      return
    }
    if (route.request().method() === 'GET' && states.has(id) && !operation) {
      const data = structuredClone(states.get(id))
      const held = requests.get
      requests.get = null
      if (held) {
        held.entered.resolve(id)
        await held.release.promise
      }
      await route.fulfill({ json: { success: true, data } })
      held?.done.resolve()
      return
    }
    await route.fulfill({ status: 404, json: { success: false } })
  })
  const sending = () => page.evaluate(() => window.chat.sending)
  const refresh = () =>
    page.evaluate(async () => {
      await window.chat.refreshActive()
      window.chat.stopPolling()
    })
  const compose = page.getByRole('textbox', { name: 'Message' })
  const preview = page.getByTestId('chat-friend-streaming-reply')
  const typing = page.getByTestId('chat-friend-typing')
  const texts = page.getByTestId('chat-friend-text')
  const seen = page.getByTestId('chat-friend-reaction')
  try {
    await page.goto(base + '/test-chat', {
      waitUntil: 'domcontentloaded',
      timeout: 15000,
    })
    await compose.waitFor()
    if (pictureOnly) {
      const attach = page.getByRole('button', {
        name: 'Attach a picture or file',
      })
      const input = page.locator('input[aria-label="Choose a picture or file"]')
      const send = page.getByRole('button', { name: 'Send' })
      const prepared = page.getByTestId('chat-friend-attachment-draft')
      const dataUrl = await page.evaluate(() =>
        document.createElement('canvas').toDataURL('image/png'),
      )
      const image = {
        name: 'test.png',
        mimeType: 'image/png',
        buffer: Buffer.from(dataUrl.split(',')[1], 'base64'),
      }
      await input.setInputFiles({
        name: 'no.exe',
        mimeType: 'application/octet-stream',
        buffer: Buffer.from('invalid'),
      })
      await page
        .getByRole('alert')
        .getByText('Choose a JPG, PNG or WebP picture, or a PDF', {
          exact: false,
        })
        .waitFor()
      await input.setInputFiles({
        ...image,
        buffer: Buffer.alloc(12 * 1024 * 1024 + 1),
      })
      await page
        .getByText('Choose a picture smaller than 12 MB.', { exact: true })
        .waitFor()
      const chooser = page.waitForEvent('filechooser')
      await attach.click()
      await (await chooser).setFiles(image)
      await prepared.getByText('test.png').waitFor()
      await prepared
        .getByRole('button', { name: 'Remove attached picture' })
        .click()
      await prepared.waitFor({ state: 'hidden' })
      assert.equal(await send.isDisabled(), true)
      assert.equal(sends.length, 0)
      await input.setInputFiles(image)
      await prepared.waitFor()
      await send.click()
      await prepared.waitFor({ state: 'hidden' })
      assert.equal(sends[0]?.sent.content, 'Please look at this picture.')
      assert.match(sends[0]?.sent.picture.jpeg, /^\/9j\//)
      assert.equal(sends[0]?.sent.picture.isMature, false)
      await page
        .getByRole('button', { name: 'Open the picture full size' })
        .waitFor()
      await page.reload({ waitUntil: 'domcontentloaded' })
      await page
        .getByRole('button', { name: 'Open the picture full size' })
        .waitFor()
      await input.setInputFiles(image)
      await prepared.waitFor()
      await compose.fill('Look at the colors')
      await send.click()
      await prepared.waitFor({ state: 'hidden' })
      assert.equal(sends[1]?.sent.content, 'Look at the colors')
      await input.setInputFiles(image)
      await prepared.waitFor()
      await page
        .getByRole('button', { name: 'Switch test account and partner' })
        .click()
      await prepared.waitFor({ state: 'hidden' })
      await page.getByRole('textbox', { name: 'Message' }).waitFor()
      assert.equal(
        await page
          .getByRole('button', { name: 'Open the picture full size' })
          .count(),
        0,
      )
      const paper = {
        name: 'plan & notes.pdf',
        mimeType: 'application/pdf',
        buffer: Buffer.from('%PDF-1.7 made up %%EOF'),
      }
      await input.setInputFiles({
        ...paper,
        buffer: Buffer.alloc(25 * 1024 * 1024 + 1),
      })
      await page.getByText('Choose a file of 25.0 MB or less.').waitFor()
      await input.setInputFiles(paper)
      await prepared.getByText(paper.name).waitFor()
      await prepared
        .getByRole('button', { name: 'Remove attached file' })
        .click()
      await prepared.waitFor({ state: 'hidden' })
      await input.setInputFiles(image)
      await prepared.getByText('test.png').waitFor()
      await input.setInputFiles(paper)
      await prepared.getByText(paper.name).waitFor()
      const before = sends.length
      await send.click()
      await prepared.waitFor({ state: 'hidden' })
      const { sent } = sends.at(-1)
      assert.equal(sends.length, before + 1)
      assert.equal(sent.content, 'Please keep this file for me.')
      assert.deepEqual(sent.file, {
        name: paper.name,
        text: paper.buffer.toString(),
      })
      assert.equal(sent.isMature, 'false')
      const card = page.getByTestId('chat-friend-file')
      await card.getByText('saved but not read', { exact: false }).waitFor()
      const saving = page.waitForEvent('download')
      await card.getByRole('button', { name: /^Download/ }).click()
      assert.equal((await saving).suggestedFilename(), 'plan & notes.pdf')
      refuseDownload = true
      await card.getByRole('button', { name: /^Download/ }).click()
      await card.getByText('The folder is away.').waitFor()
      assert.equal(downloads.length, 2)
      assert.ok(
        await page.evaluate(
          () =>
            document.documentElement.scrollWidth <=
            document.documentElement.clientWidth,
        ),
      )
      if (process.env.SHOT)
        await page.screenshot({
          path: `${process.env.SHOT}-${viewport.width}.png`,
        })
      assert.deepEqual(pageErrors, [])
      console.log(
        'Private picture and file attach, remove, image-only and caption send, reload and account switch passed at',
        viewport.width,
      )
      return
    }
    await page.getByText('Art settings', { exact: true }).click()
    await page.getByText('Image', { exact: true }).click()
    await page.getByText('Use these settings for requested pictures').click()
    await page.getByLabel('Default checkpoint').selectOption('37')
    await page.getByRole('button', { name: 'Add phrase' }).click()
    await page.getByRole('textbox', { name: 'Phrase 1' }).fill('fog')
    await page.getByLabel('Add compatible LoRA').selectOption('51')
    await page.getByRole('button', { name: 'Save art settings' }).click()
    await page.getByText('Art settings saved.', { exact: true }).waitFor()
    assert.equal(artSaves[0]?.checkpointId, 37)
    assert.equal(artSaves[0]?.phrases[0]?.text, 'fog')
    assert.equal(artSaves[0]?.loras[0]?.id, 51)
    if (meshOnly) {
      await page.getByText('3D', { exact: true }).click()
      const check = page.getByRole('button', { name: 'Check 3D models' })
      await check.click()
      await page.getByText('3D rendering is not enabled here.').waitFor()
      assert.deepEqual(meshPosts, [])
      meshStatus = 'waiting'
      await check.click()
      await page.getByText(/Waiting for a compatible 3D worker/).waitFor()
      meshStatus = 'ready'
      await check.click()
      const defaultModel = page.getByLabel('Default 3D model')
      await defaultModel.selectOption('trellis2')
      await page.getByRole('button', { name: 'Save art settings' }).click()
      await page.getByText('Art settings saved.', { exact: true }).waitFor()
      assert.equal(artSaves.at(-1).meshProfile, 'trellis2')
      assert.deepEqual(meshPosts, [])
      assert.equal(
        await page.getByRole('option', { name: /Hidden reference/ }).count(),
        0,
      )
      const ref = page.getByLabel('Reference image')
      const request = page.getByRole('button', { name: 'Review 3D request' })
      const confirm = page.getByRole('button', {
        name: 'Confirm and queue 3D model',
      })
      await ref.selectOption('91')
      await page.getByAltText('Selected 3D model reference').waitFor()
      await request.click()
      await page.getByText(/Queue TRELLIS.2/).waitFor()
      assert.deepEqual(meshPosts, [])
      await confirm.click()
      await page.getByText('Mesh reference unavailable.').waitFor()
      assert.equal(meshPosts[0].profile, 'trellis2')
      await page.getByLabel('Model for this request').selectOption('mv-turbo')
      await request.click()
      await page.getByText(/Queue Hunyuan MV Turbo/).waitFor()
      await confirm.click()
      await page.getByText(/No receipt yet/).waitFor()
      await page.getByRole('button', { name: 'Retry same request' }).click()
      await page.getByText('Private model queued (#712).').waitFor()
      assert.equal(meshPosts.length, 3)
      assert.deepEqual(meshPosts[2], meshPosts[1])
      assert.equal(meshPosts[1].referenceArtImageId, 91)
      assert.equal(meshPosts[1].profile, 'mv-turbo')
      assert.match(meshPosts[1].requestKey, /^chat-mesh:/)
      assert.deepEqual(Object.keys(meshPosts[1]).sort(), [
        'profile',
        'referenceArtImageId',
        'requestKey',
      ])
      assert.deepEqual(pageErrors, [])
      console.log(
        'Confirmed 3D own-image preview, safety gates, default and override passed at',
        viewport.width,
      )
      return
    }
    if (mediaDefaultsOnly) {
      await page.getByText('3D', { exact: true }).click()
      await page.getByText(/requires administrator access/).waitFor()
      await page.getByText('Video', { exact: true }).click()
      await page
        .getByLabel('Default clip format')
        .selectOption('wan-startup-webp')
      await page.getByRole('button', { name: 'Save art settings' }).click()
      await page.getByText('Art settings saved.', { exact: true }).waitFor()
      assert.equal(artSaves.at(-1).videoPresetId, 'wan-startup-webp')
      assert.equal(artSaves.at(-1).checkpointId, 37)
      assert.deepEqual(videoPosts, [])
      const draft = page.getByRole('button', {
        name: 'Toggle test video draft',
      })
      const format = page.locator('#private-video-preset')
      const send = page.getByRole('button', { name: 'Queue private clip' })
      await draft.click()
      await page.waitForFunction(
        () =>
          document.querySelector('#private-video-preset')?.value ===
          'wan-startup-webp',
      )
      const posted = page.waitForResponse((res) =>
        /\/api\/art\/queue\/7\d$/.test(res.url()),
      )
      await send.click()
      await posted
      assert.equal(videoPosts.at(-1).presetId, 'wan-startup-webp')
      assert.equal(videoPosts.at(-1).promptString, 'Slow tide')
      assert.equal(videoPosts.at(-1).isMature, false)
      await draft.click()
      const delayed = gate()
      videoDefaults.push(delayed)
      await draft.click()
      await reached(delayed.entered, 'loading video default')
      await format.selectOption('wan-startup-webp')
      await format.selectOption('wan-startup-webm')
      const settled = page.waitForResponse((res) =>
        res.url().endsWith('?section=video'),
      )
      delayed.release.resolve(true)
      await settled
      const secondPost = page.waitForResponse((res) =>
        res.url().endsWith('/api/serendipity/video'),
      )
      await send.click()
      await secondPost
      assert.equal(videoPosts.length, 2)
      assert.equal(videoPosts.at(-1).presetId, 'wan-startup-webm')
      assert.deepEqual(pageErrors, [])
      console.log(
        'Nested art settings and private draft default/override passed at',
        viewport.width,
      )
      return
    }
    await page.getByText('Art settings', { exact: true }).click()
    await page.evaluate(() => window.chat.stopPolling())
    if (replyLengthOnly) {
      const lengths = page.getByRole('combobox', { name: 'Reply length' })
      await lengths.waitFor()
      assert.equal(await lengths.inputValue(), 'saved')
      assert.deepEqual(
        (await lengths.locator('option').allTextContents()).map((text) =>
          text.trim(),
        ),
        ['Saved length', 'Quick', 'Standard', 'Detailed'],
      )
      await lengths.focus()
      await refresh()
      assert.equal(await lengths.inputValue(), 'saved')
      assert.equal(states.get(1).thread.replyTokens, 337)
      assert.deepEqual(replyChoices, [])
      await lengths.selectOption('96')
      await page.waitForFunction(
        () => window.chat.active?.thread.replyTokens === 96,
      )
      assert.equal(states.get(1).thread.replyTokens, 96)
      await lengths.selectOption('512')
      await page.getByText('Could not save the reply limit.').waitFor()
      assert.equal(await lengths.inputValue(), '96')
      await lengths.selectOption('512')
      await page.waitForFunction(
        () => window.chat.active?.thread.replyTokens === 512,
      )
      assert.equal(states.get(1).thread.replyTokens, 512)
      await lengths.selectOption('')
      await page.waitForFunction(
        () => window.chat.active?.thread.replyTokens === null,
      )
      assert.equal(states.get(1).thread.replyTokens, null)
      await page.evaluate(() => window.chat.openThread(2))
      await page.waitForFunction(() => window.chat.active?.thread.id === 2)
      assert.equal(await lengths.inputValue(), '')
      assert.equal(
        await lengths
          .locator('option')
          .filter({ hasText: 'Detailed' })
          .getAttribute('value'),
        '900',
      )
      assert.deepEqual(replyChoices, [
        { id: 1, replyTokens: 96 },
        { id: 1, replyTokens: 512 },
        { id: 1, replyTokens: 512 },
        { id: 1, replyTokens: null },
      ])
      assert.deepEqual(pageErrors, [])
      console.log(
        'Reply length options preserve saved/default limits and send scoped PATCHes at',
        viewport.width,
      )
      return
    }
    const first = hold('post')
    await compose.fill('Hello from the first visit')
    await compose.press('Enter')
    const posted = await reached(first.entered, 'first entered')
    await page.getByText(/^Sending/).waitFor()
    assert.equal(await texts.count(), 1)
    assert.equal(await seen.count(), 0)
    first.release.resolve(true)
    await reached(first.done, 'first done')
    await page.getByText('Delivered', { exact: true }).waitFor()
    await page.waitForFunction(() => !window.chat.sending)
    await page.evaluate(() => window.chat.stopPolling())
    assert.equal(await texts.count(), 1)
    assert.equal(await seen.count(), 0)

    const read = row(11, 'USER', 'READ', posted.content, posted.requestId)
    states.set(1, snapshot(1, 'seen', [read]))
    await refresh()
    await seen.waitFor()
    assert.match(await seen.getAttribute('aria-label'), /^Serendipity /)
    assert.equal(await typing.count(), 0)

    states.set(1, snapshot(1, 'typing', [read], 'First fragment'))
    await refresh()
    await typing.waitFor()
    assert.equal(await preview.innerText(), 'First fragment')
    states.set(1, snapshot(1, 'typing', [read], 'First fragment and the next'))
    await refresh()
    assert.equal(await preview.innerText(), 'First fragment and the next')

    const oldPoll = hold('get')
    await page.evaluate(() => {
      window.previousPoll = window.chat.refreshActive()
    })
    assert.equal(await reached(oldPoll.entered, 'oldPoll entered'), 1)
    states.set(
      1,
      snapshot(1, 'idle', [
        { ...read, status: 'DONE' },
        row(23, 'PARTNER', 'DONE', 'One final reply.'),
      ]),
    )
    await refresh()
    await texts.filter({ hasText: 'One final reply.' }).waitFor()
    oldPoll.release.resolve()
    await reached(oldPoll.done, 'oldPoll done')
    await page.evaluate(() => window.previousPoll)
    assert.equal(await texts.filter({ hasText: 'One final reply.' }).count(), 1)
    assert.equal(await preview.count(), 0)
    assert.equal(await typing.count(), 0)

    const failure = row(31, 'USER', 'FAILED', 'Please retry this')
    states.get(1).messages.push(failure)
    await refresh()
    await page.getByRole('button', { name: 'Ask again' }).click()
    await page.getByText('Delivered', { exact: true }).waitFor()
    await page.evaluate(() => window.chat.stopPolling())
    assert.deepEqual(retries, [1])

    const oldSend = hold('post')
    await compose.fill('Do not copy this old draft')
    await compose.press('Enter')
    await reached(oldSend.entered, 'oldSend entered')
    await page
      .getByRole('button', { name: 'Switch test account and partner' })
      .click()
    await page.getByPlaceholder('Text Sabrina').waitFor()
    await page.evaluate(() => window.chat.stopPolling())
    assert.equal(await compose.inputValue(), '')
    assert.equal(await texts.count(), 0)

    const newSend = hold('post')
    await compose.fill('A new account message')
    await compose.press('Enter')
    await reached(newSend.entered, 'newSend entered')
    oldSend.release.resolve(false)
    await reached(oldSend.done, 'oldSend done')
    await page.waitForFunction(() => window.chat.active?.thread.id === 2)
    assert.equal(await sending(), true)
    assert.equal(await page.getByText('Old visit send rejected').count(), 0)
    assert.equal(await compose.inputValue(), '')
    assert.equal(
      await texts.filter({ hasText: 'A new account message' }).count(),
      1,
    )
    newSend.release.resolve(true)
    await reached(newSend.done, 'newSend done')
    await page.getByText('Delivered', { exact: true }).waitFor()
    await page.waitForFunction(() => !window.chat.sending)
    assert.equal(await texts.count(), 1)
    assert.deepEqual(
      sends.map((x) => x.id),
      [1, 1, 2],
    )
    assert.deepEqual(pageErrors, [])
    console.log(
      'Companion receipt, incremental and final reply, stale polling and account isolation passed at',
      viewport.width,
    )
  } finally {
    for (const held of holds) held.release.resolve(false)
    await page.unrouteAll({ behavior: 'ignoreErrors' })
    await context.close()
  }
}

try {
  await exercise({ width: 390, height: 844 })
  await exercise({ width: 1440, height: 900 })
} finally {
  await browser.close()
}
