import {
  listStereoMedia,
  stereoFilesFrom,
} from '../stores/helpers/stereoMediaSource'
import {
  saveStereoResult,
  type StereoDirectory,
} from '../stores/helpers/stereoCollection'
import assert from 'node:assert/strict'
import test from 'node:test'
import {
  stereoKind,
  stereoName,
  stereoPair,
  stereoSize,
  stereoVideoBitrate,
  stereoVideoShape,
  validStereoDuration,
} from './stereoVideo'

test('a folder can mix common video and image types, but not executables or archives', () => {
  assert.deepEqual(
    ['a.JPG', 'b.mov', 'c.webm', 'd.zip', 'e.png.exe'].map(stereoKind),
    ['image', 'video', 'video', null, null],
  )
  assert.equal(stereoName('frame.JPG', 'image'), 'frame.Full-SBS.png')
  assert.deepEqual(stereoSize(1920, 1080), { width: 720, height: 404 })
  assert.deepEqual(stereoSize(1080, 1920), { width: 404, height: 720 })
  assert.deepEqual(stereoVideoShape(1080, 1920), {
    width: 226,
    height: 404,
    eyeWidth: 720,
  })
})

test('accepts ten minutes and budgets a long stereo export', () => {
  for (const duration of [60, 60.1, 599.9, 600, 600.005])
    assert.equal(validStereoDuration(duration), true)
  for (const duration of [0, -1, NaN, Infinity, 600.1, 601])
    assert.equal(validStereoDuration(duration), false)
  const long = stereoVideoBitrate(600, 1440, 720)
  assert((long * 600) / 8 <= 96 * 1024 * 1024)
  assert(long < stereoVideoBitrate(60, 1440, 720))
})

test('estimated foreground moves in opposite directions and holes stay filled', () => {
  const width = 240,
    height = 2
  const rgba = new Uint8ClampedArray(width * height * 4)
  const depth = new Uint8ClampedArray(width * height).fill(32)
  for (let i = 0; i < depth.length; i++) {
    const x = i % width
    rgba[i * 4 + 3] = 255
    if (x >= 100 && x <= 110) {
      depth[i] = 255
      rgba[i * 4] = 255
    }
  }
  const paired = stereoPair(rgba, depth, width, height, 0.02)
  const firstRed = (offset: number) =>
    Array.from({ length: width }, (_, x) => paired[(offset + x) * 4]).indexOf(
      255,
    )
  assert.equal(firstRed(0), 102)
  assert.equal(firstRed(width), 98)
  for (let i = 3; i < paired.length; i += 4) assert.equal(paired[i], 255)
  assert.throws(() => stereoPair(rgba, depth.subarray(1), width, height, 0.02))
})

test('a locked collection cannot create directories; approved saves split by type', async () => {
  let granted = false
  const created: string[] = []
  const writes: Blob[] = []
  const collection = {
    queryPermission: async () => (granted ? 'granted' : 'denied'),
    getDirectoryHandle: async (directory: string) => {
      created.push(directory)
      return {
        getFileHandle: async (file: string) => {
          assert.match(file, /\.Full-SBS\.(mp4|png)$/)
          return {
            createWritable: async () => ({
              write: async (blob: Blob) => {
                writes.push(blob)
              },
              close: async () => {},
            }),
          }
        },
      }
    },
  } as unknown as StereoDirectory
  const controller = new AbortController()
  const blob = new Blob(['synthetic local output'])
  await assert.rejects(
    saveStereoResult(
      collection,
      blob,
      'photo.Full-SBS.png',
      'image',
      controller.signal,
    ),
    /Reconnect/,
  )
  assert.deepEqual(created, [])
  granted = true
  for (const [input, kind, folder] of [
    ['photo.Full-SBS.png', 'image', 'Converted Images'],
    ['clip.Full-SBS.mp4', 'video', 'Converted Videos'],
  ] as const) {
    const path = await saveStereoResult(
      collection,
      blob,
      input,
      kind,
      controller.signal,
    )
    assert.equal(path.split('/')[0], folder)
  }
  assert.deepEqual(created, ['Converted Images', 'Converted Videos'])
  assert.deepEqual(writes, [blob, blob])
})

test('media folders can be browsed without reading files and selected recursively', async () => {
  let reads = 0
  const file = (name: string) => ({
    kind: 'file',
    name,
    getFile: async () => {
      reads++
      return new File(['fixture'], name)
    },
  })
  const dir = (name: string, items: unknown[]) => ({
    kind: 'directory',
    name,
    async *values() {
      yield* items
    },
  })
  const root = dir('Media', [
    file('export.Full-SBS.mp4'),
    file('movie.mp4'),
    file('notes.txt'),
    dir('Photos', [file('still.jpg'), file('already.Full-SBS.png')]),
  ]) as unknown as FileSystemDirectoryHandle
  const { entries, limited } = await listStereoMedia(root, 'Media')
  assert.deepEqual(
    entries.map((e) => [e.kind, e.key]),
    [
      ['folder', 'Media/Photos'],
      ['video', 'Media/movie.mp4'],
    ],
  )
  assert.equal(limited, false)
  assert.equal(reads, 0)
  const batch = await stereoFilesFrom(entries)
  assert.deepEqual(
    batch.files.map((f) => f.name),
    ['still.jpg', 'movie.mp4'],
  )
  assert.equal(reads, 2)
})
