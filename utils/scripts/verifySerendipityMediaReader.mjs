import assert from 'node:assert/strict'
import { deflateRawSync } from 'node:zlib'
import {
  comicPages,
  epubChapters,
  epubRootfile,
  mediaCommand,
  readZipDirectory,
  readZipEntry,
  resolveMemberPath,
} from '../serendipityMediaReader.ts'
import {
  parseGalleryPage,
  parseMediaLibraries,
} from '../serendipityMediaDiscovery.ts'

function zip(entries) {
  const locals = []
  const centrals = []
  let offset = 0
  for (const entry of entries) {
    const name = Buffer.from(entry.name, 'utf8')
    const raw = Buffer.from(entry.data ?? '')
    const data = entry.deflate ? deflateRawSync(raw) : raw
    const local = Buffer.alloc(30)
    local.writeUInt32LE(0x04034b50, 0)
    local.writeUInt16LE(0x800, 6)
    local.writeUInt16LE(entry.deflate ? 8 : 0, 8)
    local.writeUInt32LE(data.length, 18)
    local.writeUInt32LE(raw.length, 22)
    local.writeUInt16LE(name.length, 26)
    const central = Buffer.alloc(46)
    central.writeUInt32LE(0x02014b50, 0)
    central.writeUInt16LE(0x800 | (entry.flags ?? 0), 8)
    central.writeUInt16LE(entry.deflate ? 8 : 0, 10)
    central.writeUInt32LE(data.length, 20)
    central.writeUInt32LE(raw.length, 24)
    central.writeUInt16LE(name.length, 28)
    central.writeUInt32LE(offset, 42)
    locals.push(local, name, data)
    centrals.push(central, name)
    offset += 30 + name.length + data.length
  }
  const directory = Buffer.concat(centrals)
  const end = Buffer.alloc(22)
  end.writeUInt32LE(0x06054b50, 0)
  end.writeUInt16LE(entries.length, 8)
  end.writeUInt16LE(entries.length, 10)
  end.writeUInt32LE(directory.length, 12)
  end.writeUInt32LE(offset, 16)
  return Buffer.concat([...locals, directory, end])
}

const reads = []
const reader = (bytes) => async (start, end) => {
  reads.push([start, end])
  return new Uint8Array(bytes.subarray(start, end + 1))
}
const inflate = async (data, size) => {
  const { inflateRawSync } = await import('node:zlib')
  const out = inflateRawSync(Buffer.from(data))
  assert.ok(out.length <= size)
  return new Uint8Array(out)
}

const comic = zip([
  { name: 'ComicInfo.xml', data: '<ComicInfo/>' },
  { name: 'pages/', data: '' },
  { name: 'pages/page10.jpg', data: 'ten' },
  { name: 'pages/page2.png', data: 'two', deflate: true },
  { name: 'pages/page1.jpg', data: 'one' },
  { name: '__MACOSX/pages/._page1.jpg', data: 'junk' },
])
const entries = await readZipDirectory(comic.length, reader(comic))
const pages = comicPages(entries)
assert.deepEqual(
  pages.map((page) => page.name),
  ['pages/page1.jpg', 'pages/page2.png', 'pages/page10.jpg'],
)
assert.equal(
  new TextDecoder().decode(
    await readZipEntry(pages[1], reader(comic), inflate),
  ),
  'two',
)
assert.ok(reads.every(([start, end]) => end - start < 4 * 1024 * 1024))
await assert.rejects(
  readZipDirectory(5, reader(Buffer.from('MZexe'))),
  /Not a readable archive/,
)
for (const name of ['../evil.jpg', '/abs.jpg', 'c:/x.jpg', 'a\\b.jpg']) {
  const bad = zip([{ name, data: 'x' }])
  await assert.rejects(readZipDirectory(bad.length, reader(bad)), /unsupported/)
}
const encrypted = zip([{ name: 'a.jpg', data: 'x', flags: 1 }])
await assert.rejects(
  readZipDirectory(encrypted.length, reader(encrypted)),
  /unsupported/,
)
await assert.rejects(
  readZipEntry(pages[0], reader(comic), inflate, 1),
  /too large/,
)

assert.equal(
  epubRootfile(
    '<container><rootfiles><rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/></rootfiles></container>',
  ),
  'OEBPS/content.opf',
)
assert.equal(epubRootfile('<rootfile full-path="../escape.opf"/>'), null)
const opf = `<package><manifest>
  <item id="c1" href="text/one.xhtml" media-type="application/xhtml+xml"/>
  <item id="c2" href="text/Two%20Part.xhtml" media-type="application/xhtml+xml"/>
  <item id="css" href="style.css" media-type="text/css"/>
  <item id="far" href="../../outside.xhtml" media-type="application/xhtml+xml"/>
  <item id="note" href="text/note.xhtml" media-type="application/xhtml+xml"/>
</manifest><spine>
  <itemref idref="c1"/><itemref idref="css"/><itemref idref="far"/>
  <itemref idref="note" linear="no"/><itemref idref="c2"/><itemref idref="c1"/>
</spine></package>`
assert.deepEqual(
  epubChapters(opf, 'OEBPS/content.opf').map((chapter) => chapter.path),
  ['OEBPS/text/one.xhtml', 'OEBPS/text/Two Part.xhtml'],
)
assert.equal(
  resolveMemberPath('OEBPS/text/one.xhtml', '../images/a.png'),
  'OEBPS/images/a.png',
)
assert.equal(resolveMemberPath('OEBPS/one.xhtml', 'https://x.test/a.png'), null)
assert.equal(resolveMemberPath('OEBPS/one.xhtml', 'data:image/png,xx'), null)
assert.equal(resolveMemberPath('a.xhtml', '../../etc/passwd'), null)

assert.deepEqual(mediaCommand('play music Fireflies'), {
  action: 'play',
  query: 'Fireflies',
  kind: 'audio',
})
assert.deepEqual(mediaCommand('Serendipity, play the album by Owl City'), {
  action: 'play',
  query: 'Owl City',
  kind: 'audio',
})
assert.deepEqual(mediaCommand('read comic Saga'), {
  action: 'play',
  query: 'Saga',
  kind: 'document',
})
assert.deepEqual(mediaCommand('show photos Beach Trip'), {
  action: 'play',
  query: 'Beach Trip',
  kind: 'image',
})
assert.deepEqual(mediaCommand('open movie Arrival'), {
  action: 'play',
  query: 'Arrival',
  kind: 'video',
})
assert.deepEqual(mediaCommand('Pause the music.'), { action: 'pause' })
assert.deepEqual(mediaCommand('skip'), { action: 'next' })
assert.deepEqual(mediaCommand('stop media'), { action: 'close' })
for (const phrase of [
  'play a game with me',
  'play musical chairs',
  'read music Fireflies',
  'open the pod bay doors',
  'pause for a moment and think',
  'play music ',
]) {
  assert.equal(mediaCommand(phrase), null, phrase)
}
const id = (n) => String(n).repeat(64).slice(0, 64)
const libraryRow = {
  id: 'models',
  label: '3D assets',
  kinds: ['model', 'image'],
  layout: 'files',
  posters: false,
  category: 'models',
}
const [models] = parseMediaLibraries({ actorId: 1, libraries: [libraryRow] }, 1)
assert.equal(models.category, 'models')
assert.equal(
  parseMediaLibraries(
    { actorId: 1, libraries: [{ ...libraryRow, mature: true }] },
    1,
  )[0].category,
  'mature',
)
const page = parseGalleryPage(
  {
    library: libraryRow,
    revision: id('a'),
    folder: { id: id('b'), name: '3D assets' },
    trail: [{ id: id('b'), name: '3D assets' }],
    total: 3,
    tiles: [
      {
        type: 'item',
        item: {
          id: id(1),
          kind: 'model',
          name: 'fern_02.glb',
          folder: id(2),
          bytes: 900,
        },
        art: { source: 'model', id: id(1), name: 'fern_02.glb', bytes: 900 },
      },
      {
        type: 'folder',
        id: id(3),
        name: 'Chairs',
        count: 4,
        art: { source: 'poster', of: 'folders', id: id(3) },
      },
    ],
  },
  models,
  0,
)
assert.equal(page.shape, 'square')
assert.equal(page.tiles[0].title, 'fern 02')
assert.equal(page.tiles[0].art.source, 'model')
assert.equal(page.tiles[1].type, 'folder')
assert.throws(() =>
  parseGalleryPage(
    {
      library: libraryRow,
      revision: id('a'),
      folder: { id: id('b'), name: 'x' },
      trail: [],
      total: 1,
      tiles: [
        {
          type: 'item',
          item: {
            id: id(4),
            kind: 'video',
            name: 'a.mp4',
            folder: id(2),
            bytes: 9,
          },
        },
      ],
    },
    models,
    0,
  ),
)
console.log('serendipity media reader: ok')
