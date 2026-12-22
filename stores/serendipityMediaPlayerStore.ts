import { computed, ref, watch } from 'vue'
import { defineStore } from 'pinia'
import { useUserStore } from '@/stores/userStore'
import { useSerendipityMouthStore } from '@/stores/serendipityMouthStore'
import { useSerendipityListenerStore } from '@/stores/serendipityListenerStore'
import {
  trustedMediaOrigin,
  type MediaItem,
} from '@/utils/serendipityMediaDiscovery'
import {
  comicPages,
  epubChapters,
  epubRootfile,
  imageType,
  readZipDirectory,
  readZipEntry,
  resolveMemberPath,
  MEDIA_CHUNK,
  type EpubChapter,
  type MediaCommand,
  type ZipEntry,
} from '@/utils/serendipityMediaReader'

export type MediaPlayerView =
  | 'audio'
  | 'video'
  | 'image'
  | 'pdf'
  | 'comic'
  | 'epub'
  | 'text'
  | 'model'
  | 'unsupported'
type QueueEntry = { libraryId: string; item: MediaItem }
type Grant = { path: string; renewAt: number }
type Turn = {
  token: string
  signal: AbortSignal
  current: () => boolean
}

const grantPath = /^\/media\/playback\/[0-9a-f]{32}$/
const LOCAL_MEDIA_LIMIT = 96 * 1024 * 1024
const IMAGE_LIMIT = 64 * 1024 * 1024
const PDF_LIMIT = 192 * 1024 * 1024
const TEXT_LIMIT = 16 * 1024 * 1024
const CHAPTER_LIMIT = 8 * 1024 * 1024
const CHAPTER_IMAGES_LIMIT = 32 * 1024 * 1024
const SLIDE_MS = 6000
const contentTypes: Record<string, RegExp> = {
  audio: /^audio\//,
  video: /^video\//,
  image: /^image\//,
  pdf: /^application\/pdf$/,
  comic: /^application\/vnd\.comicbook\+zip$/,
  epub: /^application\/epub\+zip$/,
  text: /^text\/(?:plain|markdown)(?:;|$)/,
  model: /^model\/gltf-binary$/,
}
const MODEL_LIMIT = 64 * 1024 * 1024

class PlayerError extends Error {}

export function mediaPlayerView(item: MediaItem): MediaPlayerView {
  if (item.kind === 'audio' || item.kind === 'video' || item.kind === 'image')
    return item.kind
  if (item.kind === 'model') return 'model'
  if (item.kind !== 'document' || !item.document) return 'unsupported'
  if (item.document.format === 'pdf') return 'pdf'
  if (item.document.format === 'cbz') return 'comic'
  if (item.document.format === 'epub') return 'epub'
  if (item.document.format === 'text') return 'text'
  return 'unsupported'
}

async function inflateRaw(data: Uint8Array, size: number) {
  const stream = new Blob([data as BlobPart])
    .stream()
    .pipeThrough(new DecompressionStream('deflate-raw'))
  const reader = stream.getReader()
  const out = new Uint8Array(size)
  let at = 0
  try {
    while (true) {
      const chunk = await reader.read()
      if (chunk.done) break
      if (at + chunk.value.byteLength > size)
        throw new PlayerError('This archive page is damaged.')
      out.set(chunk.value, at)
      at += chunk.value.byteLength
    }
  } finally {
    await reader.cancel().catch(() => {})
  }
  return at === size ? out : out.subarray(0, at)
}

function base64(data: Uint8Array) {
  let binary = ''
  for (let at = 0; at < data.length; at += 0x8000)
    binary += String.fromCharCode(...data.subarray(at, at + 0x8000))
  return btoa(binary)
}

const blockedElements =
  'script,iframe,frame,frameset,object,embed,applet,form,input,button,select,textarea,link,meta,base,audio,video,source,track,portal,noscript,template,math,foreignObject'

export const useSerendipityMediaPlayerStore = defineStore(
  'serendipityMediaPlayer',
  () => {
    const user = useUserStore()
    const mouth = useSerendipityMouthStore()
    const listener = useSerendipityListenerStore()
    const origin = trustedMediaOrigin(
      useRuntimeConfig().public.holodeckMediaOrigin,
    )
    const queue = ref<QueueEntry[]>([])
    const order = ref<number[]>([])
    const position = ref(0)
    const shuffled = ref(false)
    const view = ref<MediaPlayerView | null>(null)
    const status = ref<'idle' | 'opening' | 'ready' | 'error'>('idle')
    const message = ref('')
    const collapsed = ref(false)
    const sourceUrl = ref('')
    const sourceMode = ref<'' | 'stream' | 'local' | 'converted' | 'picture'>(
      '',
    )
    let picture = ''
    const compatibleOffer = ref<'' | 'compatible' | 'converted'>('')
    const convertedDuration = ref(0)
    const convertedStart = ref(0)
    const volume = ref(0.8)
    const muted = ref(false)
    const paused = ref(true)
    const slideshow = ref(false)
    const pages = ref<ZipEntry[]>([])
    const page = ref(0)
    const chapters = ref<EpubChapter[]>([])
    const chapter = ref(0)
    const chapterDocument = ref('')
    const text = ref('')
    const current = computed(() => {
      const index = order.value[position.value]
      return index === undefined ? null : (queue.value[index] ?? null)
    })
    const active = computed(() => !!current.value)
    const ducked = computed(
      () => mouth.speaking || listener.activity === 'speech',
    )
    const outputVolume = computed(() =>
      muted.value ? 0 : volume.value * (ducked.value ? 0.2 : 1),
    )
    const hasNext = computed(() => {
      if (view.value === 'comic') return page.value < pages.value.length - 1
      if (view.value === 'epub')
        return chapter.value < chapters.value.length - 1
      return position.value < order.value.length - 1
    })
    const hasPrevious = computed(() => {
      if (view.value === 'comic') return page.value > 0
      if (view.value === 'epub') return chapter.value > 0
      return position.value > 0
    })

    let element: HTMLMediaElement | null = null
    let grant: Grant | null = null
    let grantFallback = { compatible: false, convertible: false }
    let renewTimer: ReturnType<typeof setTimeout> | null = null
    let slideTimer: ReturnType<typeof setTimeout> | null = null
    let controller: AbortController | null = null
    let generation = 0
    let account: { id: number; token: string } | null = null
    const objectUrls = new Set<string>()
    const pageUrls = new Map<number, string>()

    function actor() {
      const id = user.user?.id
      const token = user.token || user.user?.token
      return user.isLoggedIn &&
        (user.isAdmin || user.isFamily) &&
        id &&
        token &&
        token.split('.').length === 3
        ? { id, token }
        : null
    }

    function begin(): Turn | null {
      controller?.abort()
      const abort = new AbortController()
      controller = abort
      const version = ++generation
      const expected = actor()
      if (!expected || !origin) return null
      account = expected
      return {
        token: expected.token,
        signal: abort.signal,
        current: () => {
          const now = actor()
          return (
            version === generation &&
            !abort.signal.aborted &&
            now?.id === expected.id &&
            now.token === expected.token
          )
        },
      }
    }

    function remember(blob: Blob) {
      const url = URL.createObjectURL(blob)
      objectUrls.add(url)
      return url
    }

    function forget(url: string) {
      if (!objectUrls.delete(url)) return
      URL.revokeObjectURL(url)
    }

    function itemPath(entry: QueueEntry, suffix: string) {
      return (
        '/media/libraries/' +
        entry.libraryId +
        '/items/' +
        entry.item.id +
        suffix
      )
    }

    async function postControl(
      path: string,
      token: string,
      signal?: AbortSignal,
    ) {
      if (!origin) throw new PlayerError('Media service not configured.')
      const response = await fetch(new URL(path, origin), {
        method: 'POST',
        headers: {
          Authorization: 'Bearer ' + token,
          Accept: 'application/json',
        },
        credentials: 'include',
        cache: 'no-store',
        redirect: 'error',
        signal: AbortSignal.any([
          ...(signal ? [signal] : []),
          AbortSignal.timeout(30_000),
        ]),
      })
      if (response.status === 503)
        throw new PlayerError('The media service is busy. Try again shortly.')
      if (!response.ok)
        throw new PlayerError('Access to this file was denied or has ended.')
      if (
        !response.headers
          .get('content-type')
          ?.toLowerCase()
          .startsWith('application/json')
      )
        throw new PlayerError('Invalid media service response.')
      const body = (await response.json()) as unknown
      if (!body || typeof body !== 'object' || Array.isArray(body))
        throw new PlayerError('Invalid media service response.')
      return body as Record<string, unknown>
    }

    function contentReader(entry: QueueEntry, turn: Turn, type: RegExp) {
      return async (start: number, end: number) => {
        if (!origin) throw new PlayerError('Media service not configured.')
        if (!turn.current()) throw new PlayerError('Playback was closed.')
        const response = await fetch(
          new URL(itemPath(entry, '/content'), origin),
          {
            headers: {
              Authorization: 'Bearer ' + turn.token,
              Range: 'bytes=' + start + '-' + end,
            },
            credentials: 'omit',
            cache: 'no-store',
            redirect: 'error',
            signal: AbortSignal.any([turn.signal, AbortSignal.timeout(30_000)]),
          },
        )
        const contentType = response.headers.get('content-type') ?? ''
        const range = response.headers.get('content-range')
        const whole =
          response.status === 200 && start === 0 && end === entry.item.bytes - 1
        if (
          (response.status !== 206 && !whole) ||
          !type.test(contentType.toLowerCase()) ||
          (response.status === 206 &&
            range !== 'bytes ' + start + '-' + end + '/' + entry.item.bytes)
        )
          throw new PlayerError('Access to this file was denied or has ended.')
        const data = new Uint8Array(await response.arrayBuffer())
        if (data.byteLength !== end - start + 1)
          throw new PlayerError('The file changed while it was being read.')
        return data
      }
    }

    async function download(
      entry: QueueEntry,
      turn: Turn,
      type: RegExp,
      limit: number,
      mime: string,
    ) {
      if (entry.item.bytes > limit)
        throw new PlayerError(
          'This file is too large to open privately in the browser.',
        )
      const read = contentReader(entry, turn, type)
      const parts: Uint8Array[] = []
      for (let start = 0; start < entry.item.bytes; start += MEDIA_CHUNK) {
        const end = Math.min(entry.item.bytes, start + MEDIA_CHUNK) - 1
        parts.push(await read(start, end))
      }
      return new Blob(parts as BlobPart[], { type: mime })
    }

    function clearRenewal() {
      if (renewTimer) clearTimeout(renewTimer)
      renewTimer = null
    }

    function scheduleRenewal() {
      clearRenewal()
      if (!grant) return
      const active = grant
      renewTimer = setTimeout(
        () => {
          const current = actor()
          if (grant !== active || !current || current.id !== account?.id) return
          void postControl(active.path + '/renew', current.token)
            .then((body) => {
              if (grant !== active) return
              if (!Number.isSafeInteger(body.expiresAt))
                throw new PlayerError('Invalid media renewal.')
              grant.renewAt = 4 * 60_000
              scheduleRenewal()
            })
            .catch(() => {
              if (grant !== active) return
              stopWith('Access to this file ended.')
            })
        },
        Math.max(15_000, active.renewAt),
      )
    }

    function releaseGrant() {
      clearRenewal()
      const ended = grant
      grant = null
      const current = account
      if (ended && current && origin)
        void postControl(ended.path + '/revoke', current.token).catch(() => {})
    }

    function releaseSources() {
      releaseGrant()
      if (slideTimer) clearTimeout(slideTimer)
      slideTimer = null
      if (element) {
        element.pause()
        element.removeAttribute('src')
        element.load()
      }
      for (const url of objectUrls) URL.revokeObjectURL(url)
      objectUrls.clear()
      pageUrls.clear()
      sourceUrl.value = ''
      sourceMode.value = ''
      compatibleOffer.value = ''
      convertedDuration.value = 0
      convertedStart.value = 0
      pages.value = []
      page.value = 0
      chapters.value = []
      chapter.value = 0
      chapterDocument.value = ''
      text.value = ''
      paused.value = true
    }

    function issuedGrant(body: Record<string, unknown>, kind: RegExp) {
      if (
        typeof body.path !== 'string' ||
        !grantPath.test(body.path) ||
        typeof body.mime !== 'string' ||
        !kind.test(body.mime) ||
        !/^[a-z]+\/[a-z0-9.+-]+$/.test(body.mime) ||
        !Number.isSafeInteger(body.expiresAt)
      )
        throw new PlayerError('Invalid media session.')
      return body.path
    }

    async function openStream(entry: QueueEntry, turn: Turn) {
      const kind = entry.item.kind === 'audio' ? /^audio\// : /^video\//
      const body = await postControl(
        itemPath(entry, '/playback'),
        turn.token,
        turn.signal,
      )
      const path = issuedGrant(body, kind)
      if (!turn.current()) return
      grant = { path, renewAt: 4 * 60_000 }
      grantFallback = {
        compatible: body.fallbackAvailable === true,
        convertible: body.convertible === true,
      }
      const url = new URL(path, origin!).href
      const probe = await fetch(url, {
        method: 'HEAD',
        credentials: 'include',
        cache: 'no-store',
        redirect: 'error',
        signal: AbortSignal.any([turn.signal, AbortSignal.timeout(15_000)]),
      }).catch(() => null)
      if (!turn.current()) return
      if (probe?.ok) {
        sourceMode.value = 'stream'
        sourceUrl.value = url
        scheduleRenewal()
        return
      }
      releaseGrant()
      const blob = await download(
        entry,
        turn,
        kind,
        LOCAL_MEDIA_LIMIT,
        entry.item.kind === 'audio' ? 'audio/*' : 'video/*',
      ).catch((error) => {
        if (
          error instanceof PlayerError &&
          error.message.startsWith('This file is too large')
        )
          throw new PlayerError(
            'Streaming needs the media service on the same site as Kind Robots, and this file is too large to load without streaming.',
          )
        throw error
      })
      if (!turn.current()) return
      sourceMode.value = 'local'
      sourceUrl.value = remember(blob)
    }

    async function showPage(index: number, entry: QueueEntry, turn: Turn) {
      const target = pages.value[index]
      if (!target) return
      const cached = pageUrls.get(index)
      if (cached) {
        page.value = index
        sourceUrl.value = cached
        return
      }
      const data = await readZipEntry(
        target,
        contentReader(entry, turn, contentTypes.comic!),
        inflateRaw,
      )
      if (!turn.current()) return
      const url = remember(
        new Blob([data as BlobPart], { type: imageType(target.name) ?? '' }),
      )
      pageUrls.set(index, url)
      if (pageUrls.size > 4) {
        const [oldest, stale] = pageUrls.entries().next().value as [
          number,
          string,
        ]
        if (oldest !== index) {
          pageUrls.delete(oldest)
          forget(stale)
        }
      }
      page.value = index
      sourceUrl.value = url
    }

    async function epubText(
      entries: Map<string, ZipEntry>,
      path: string,
      read: ReturnType<typeof contentReader>,
      limit: number,
    ) {
      const target = entries.get(path)
      if (!target) throw new PlayerError('This book is missing a chapter.')
      return new TextDecoder().decode(
        await readZipEntry(target, read, inflateRaw, limit),
      )
    }

    let epubEntries = new Map<string, ZipEntry>()

    async function showChapter(index: number, entry: QueueEntry, turn: Turn) {
      const target = chapters.value[index]
      if (!target) return
      const read = contentReader(entry, turn, contentTypes.epub!)
      const source = await epubText(
        epubEntries,
        target.path,
        read,
        CHAPTER_LIMIT,
      )
      if (!turn.current()) return
      const parsed = new DOMParser().parseFromString(source, 'text/html')
      for (const node of parsed.querySelectorAll(blockedElements)) node.remove()
      for (const node of parsed.querySelectorAll('svg')) {
        const image = node.querySelector('image')
        const href =
          image?.getAttribute('href') ?? image?.getAttribute('xlink:href')
        if (href) {
          const img = parsed.createElement('img')
          img.setAttribute('src', href)
          node.replaceWith(img)
        } else node.remove()
      }
      let budget = CHAPTER_IMAGES_LIMIT
      for (const node of parsed.querySelectorAll('*')) {
        for (const attribute of [...node.attributes]) {
          const name = attribute.name.toLowerCase()
          if (
            name.startsWith('on') ||
            name === 'href' ||
            name === 'xlink:href' ||
            name === 'srcset' ||
            name === 'action' ||
            name === 'formaction' ||
            name === 'background' ||
            name === 'poster' ||
            (name === 'src' && node.tagName.toLowerCase() !== 'img') ||
            (name === 'style' && /url\s*\(|expression/i.test(attribute.value))
          )
            node.removeAttribute(attribute.name)
        }
      }
      for (const img of parsed.querySelectorAll('img')) {
        const path = resolveMemberPath(
          target.path,
          img.getAttribute('src') ?? '',
        )
        const member = path ? epubEntries.get(path) : undefined
        const type = member ? imageType(member.name) : undefined
        if (!member || !type || member.size > budget) {
          img.removeAttribute('src')
          continue
        }
        const data = await readZipEntry(member, read, inflateRaw, budget)
        if (!turn.current()) return
        budget -= data.byteLength
        img.setAttribute('src', 'data:' + type + ';base64,' + base64(data))
      }
      for (const style of parsed.querySelectorAll('style'))
        style.textContent = (style.textContent ?? '').replace(
          /@import[^;]*;|url\s*\([^)]*\)/gi,
          '',
        )
      chapter.value = index
      chapterDocument.value =
        '<!doctype html><html><head><meta charset="utf-8">' +
        '<meta http-equiv="Content-Security-Policy" content="default-src \'none\'; img-src data:; style-src \'unsafe-inline\'">' +
        '<style>body{font-family:Georgia,serif;line-height:1.6;max-width:42rem;margin:1.5rem auto;padding:0 1rem;color:#222;background:#fdfbf6}img{max-width:100%;height:auto}</style>' +
        '</head><body>' +
        parsed.body.innerHTML +
        '</body></html>'
    }

    async function openCurrent() {
      const entry = current.value
      releaseSources()
      if (!entry) return
      const turn = begin()
      view.value = mediaPlayerView(entry.item)
      message.value = ''
      collapsed.value = false
      if (!turn) {
        status.value = 'error'
        message.value = 'Sign in with a family account to open private media.'
        return
      }
      status.value = 'opening'
      try {
        if (view.value === 'audio' || view.value === 'video')
          await openStream(entry, turn)
        else if (view.value === 'image') {
          const blob = await download(
            entry,
            turn,
            contentTypes.image!,
            IMAGE_LIMIT,
            'image/*',
          )
          if (!turn.current()) return
          sourceMode.value = 'local'
          sourceUrl.value = remember(blob)
        } else if (view.value === 'pdf') {
          const blob = await download(
            entry,
            turn,
            contentTypes.pdf!,
            PDF_LIMIT,
            'application/pdf',
          )
          if (!turn.current()) return
          sourceMode.value = 'local'
          sourceUrl.value = remember(blob)
        } else if (view.value === 'model') {
          if (
            /\.glb$/i.test(entry.item.name) &&
            entry.item.bytes <= MODEL_LIMIT
          ) {
            const blob = await download(
              entry,
              turn,
              contentTypes.model!,
              MODEL_LIMIT,
              'model/gltf-binary',
            )
            if (!turn.current()) return
            sourceMode.value = 'local'
            sourceUrl.value = remember(blob)
          } else {
            if (picture) {
              const blob = await fetch(picture).then((response) =>
                response.blob(),
              )
              if (!turn.current()) return
              sourceMode.value = 'picture'
              sourceUrl.value = remember(blob)
            }
            message.value = 'Place it in a room from the Holodeck tablet.'
          }
        } else if (view.value === 'text') {
          const blob = await download(
            entry,
            turn,
            contentTypes.text!,
            TEXT_LIMIT,
            'text/plain',
          )
          if (!turn.current()) return
          text.value = new TextDecoder().decode(await blob.arrayBuffer())
        } else if (view.value === 'comic') {
          const read = contentReader(entry, turn, contentTypes.comic!)
          const list = comicPages(
            await readZipDirectory(entry.item.bytes, read),
          )
          if (!turn.current()) return
          if (!list.length) throw new PlayerError('This comic has no pages.')
          pages.value = list
          await showPage(0, entry, turn)
        } else if (view.value === 'epub') {
          const read = contentReader(entry, turn, contentTypes.epub!)
          const list = await readZipDirectory(entry.item.bytes, read)
          if (!turn.current()) return
          epubEntries = new Map(list.map((member) => [member.name, member]))
          const container = await epubText(
            epubEntries,
            'META-INF/container.xml',
            read,
            1024 * 1024,
          )
          const opfPath = epubRootfile(container)
          if (!opfPath) throw new PlayerError('This book has no contents.')
          const opf = await epubText(
            epubEntries,
            opfPath,
            read,
            4 * 1024 * 1024,
          )
          if (!turn.current()) return
          chapters.value = epubChapters(opf, opfPath)
          if (!chapters.value.length)
            throw new PlayerError('This book has no readable chapters.')
          await showChapter(0, entry, turn)
        } else {
          message.value =
            entry.item.document?.format === 'cbr'
              ? "CBR comics can't open in the browser yet. CBZ, PDF and EPUB can."
              : "This file can't open here."
        }
        if (!turn.current()) return
        status.value = 'ready'
        if (view.value === 'image' && slideshow.value) scheduleSlide()
      } catch (error) {
        if (!turn.current()) return
        releaseSources()
        status.value = 'error'
        message.value =
          error instanceof PlayerError
            ? error.message
            : 'This file could not be opened. Access may have changed.'
      }
    }

    function play(
      libraryId: string,
      items: MediaItem[],
      itemId: string,
      pictureUrl = '',
    ) {
      const chosen = items.find((item) => item.id === itemId)
      if (!chosen || !actor()) return false
      picture = pictureUrl.startsWith('blob:') ? pictureUrl : ''
      const family = mediaPlayerView(chosen)
      const peers =
        family === 'audio' || family === 'video' || family === 'image'
          ? items.filter((item) => item.kind === chosen.kind)
          : [chosen]
      queue.value = peers.map((item) => ({ libraryId, item }))
      order.value = peers.map((_, index) => index)
      position.value = peers.findIndex((item) => item.id === itemId)
      slideshow.value = false
      if (shuffled.value) applyShuffle()
      void openCurrent()
      return true
    }

    function applyShuffle() {
      const currentIndex = order.value[position.value] ?? 0
      const rest = queue.value
        .map((_, index) => index)
        .filter((index) => index !== currentIndex)
      for (let at = rest.length - 1; at > 0; at--) {
        const swap = Math.floor(Math.random() * (at + 1))
        ;[rest[at], rest[swap]] = [rest[swap]!, rest[at]!]
      }
      order.value = [currentIndex, ...rest]
      position.value = 0
    }

    function toggleShuffle() {
      shuffled.value = !shuffled.value
      if (!queue.value.length) return
      if (shuffled.value) applyShuffle()
      else {
        const currentIndex = order.value[position.value] ?? 0
        order.value = queue.value.map((_, index) => index)
        position.value = currentIndex
      }
    }

    function move(step: 1 | -1) {
      const entry = current.value
      if (!entry) return
      if (view.value === 'comic') {
        const target = page.value + step
        if (target < 0 || target >= pages.value.length) return
        const turn = begin()
        if (!turn) return
        status.value = 'opening'
        void showPage(target, entry, turn)
          .then(() => {
            if (turn.current()) status.value = 'ready'
          })
          .catch(() => {
            if (turn.current()) stopWith('This page could not be read.')
          })
        return
      }
      if (view.value === 'epub') {
        const target = chapter.value + step
        if (target < 0 || target >= chapters.value.length) return
        const turn = begin()
        if (!turn) return
        status.value = 'opening'
        void showChapter(target, entry, turn)
          .then(() => {
            if (turn.current()) status.value = 'ready'
          })
          .catch(() => {
            if (turn.current()) stopWith('This chapter could not be read.')
          })
        return
      }
      const target = position.value + step
      if (target < 0 || target >= order.value.length) {
        if (slideshow.value && step === 1) slideshow.value = false
        return
      }
      position.value = target
      void openCurrent()
    }

    function scheduleSlide() {
      if (slideTimer) clearTimeout(slideTimer)
      slideTimer = null
      if (!slideshow.value || view.value !== 'image') return
      slideTimer = setTimeout(() => {
        slideTimer = null
        if (slideshow.value && status.value === 'ready') move(1)
      }, SLIDE_MS)
    }

    function toggleSlideshow() {
      if (view.value !== 'image') return
      slideshow.value = !slideshow.value
      scheduleSlide()
    }

    async function useCompatible() {
      const entry = current.value
      const offer = compatibleOffer.value
      if (!entry || !offer) return
      releaseSources()
      const turn = begin()
      if (!turn) return
      status.value = 'opening'
      try {
        if (offer === 'compatible') {
          const body = await postControl(
            itemPath(entry, '/playback-compatible'),
            turn.token,
            turn.signal,
          )
          const path = issuedGrant(body, /^audio\//)
          if (!turn.current()) return
          grant = { path, renewAt: 4 * 60_000 }
          sourceMode.value = 'stream'
          sourceUrl.value = new URL(path, origin!).href
        } else {
          const body = await postControl(
            itemPath(entry, '/playback-converted'),
            turn.token,
            turn.signal,
          )
          const path = issuedGrant(body, /^video\/mp4$/)
          if (
            body.converted !== true ||
            typeof body.duration !== 'number' ||
            !(body.duration > 0) ||
            body.duration > 86_400
          )
            throw new PlayerError('Invalid media session.')
          if (!turn.current()) return
          grant = { path, renewAt: 4 * 60_000 }
          convertedDuration.value = body.duration
          sourceMode.value = 'converted'
          sourceUrl.value = new URL(path, origin!).href + '/stream?t=0'
        }
        scheduleRenewal()
        status.value = 'ready'
      } catch (error) {
        if (!turn.current()) return
        releaseSources()
        status.value = 'error'
        message.value =
          error instanceof PlayerError
            ? error.message
            : 'A compatible version is not available right now.'
      }
    }

    function seekConverted(seconds: number) {
      if (sourceMode.value !== 'converted' || !grant || !origin) return
      const start =
        Math.floor(
          Math.max(0, Math.min(seconds, convertedDuration.value - 1)) * 1000,
        ) / 1000
      convertedStart.value = start
      sourceUrl.value = new URL(grant.path, origin).href + '/stream?t=' + start
    }

    function stopWith(reason: string) {
      generation++
      controller?.abort()
      controller = null
      releaseSources()
      status.value = 'error'
      message.value = reason
    }

    function close() {
      generation++
      controller?.abort()
      controller = null
      releaseSources()
      queue.value = []
      order.value = []
      position.value = 0
      view.value = null
      status.value = 'idle'
      message.value = ''
      slideshow.value = false
      account = null
    }

    function bindElement(next: HTMLMediaElement | null) {
      element = next
      if (next) {
        next.volume = outputVolume.value
        next.muted = false
      }
    }

    function onPlaying(isPaused: boolean) {
      paused.value = isPaused
    }

    function onEnded() {
      paused.value = true
      if (view.value === 'audio' && hasNext.value) move(1)
    }

    function onMediaError() {
      if (!current.value || status.value !== 'ready') return
      const kind = current.value.item.kind
      if (
        sourceMode.value === 'stream' &&
        kind === 'audio' &&
        grantFallback.compatible
      )
        compatibleOffer.value = 'compatible'
      else if (
        sourceMode.value === 'stream' &&
        kind === 'video' &&
        grantFallback.convertible
      )
        compatibleOffer.value = 'converted'
      if (compatibleOffer.value) {
        message.value =
          "This browser can't play this file's format directly. A compatible version can be made on the media server."
        return
      }
      stopWith("This browser can't play this file's format.")
    }

    function pause() {
      if (element) element.pause()
      if (slideshow.value) {
        slideshow.value = false
        scheduleSlide()
      }
    }

    function resume() {
      if (element) void element.play().catch(() => {})
      else if (view.value === 'image' && !slideshow.value) toggleSlideshow()
    }

    function setVolume(value: number) {
      volume.value = Math.min(1, Math.max(0, value))
    }

    function command(action: Exclude<MediaCommand['action'], 'play'>) {
      if (!active.value) return false
      if (action === 'pause') pause()
      else if (action === 'resume') resume()
      else if (action === 'next') move(1)
      else if (action === 'previous') move(-1)
      else if (action === 'close') close()
      else if (action === 'shuffle') toggleShuffle()
      else if (action === 'mute') muted.value = true
      else if (action === 'unmute') muted.value = false
      return true
    }

    watch(outputVolume, (value) => {
      if (element) element.volume = value
    })
    watch(
      () => [
        user.user?.id,
        user.token || user.user?.token,
        user.isLoggedIn,
        user.isAdmin,
        user.isFamily,
        user.isMaturityRestricted,
      ],
      close,
      { flush: 'sync' },
    )

    return {
      available: computed(() => !!origin),
      queue,
      position,
      order,
      current,
      active,
      view,
      status,
      message,
      collapsed,
      sourceUrl,
      sourceMode,
      compatibleOffer,
      convertedDuration,
      convertedStart,
      volume,
      muted,
      paused,
      ducked,
      outputVolume,
      shuffled,
      slideshow,
      pages,
      page,
      chapters,
      chapter,
      chapterDocument,
      text,
      hasNext,
      hasPrevious,
      play,
      next: () => move(1),
      previous: () => move(-1),
      toggleShuffle,
      toggleSlideshow,
      scheduleSlide,
      useCompatible,
      seekConverted,
      pause,
      resume,
      setVolume,
      command,
      close,
      bindElement,
      onPlaying,
      onEnded,
      onMediaError,
    }
  },
)
