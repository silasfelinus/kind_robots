import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { mkdtemp, readdir, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { after, before, test } from 'node:test'
import {
  acceptChatFile,
  readChatFile,
  removeChatFiles,
  writeChatFile,
} from '../server/utils/chatFileFolder'
import {
  CHAT_FILE_MAX_BYTES,
  chatFileName,
  chatFileProblem,
} from '../utils/chatFile'

const admin = { isAdmin: true, eligible: false }
const pdf = Buffer.from('%PDF-1.7\n1 0 obj\nendobj\n%%EOF\n')
const upload = (name: string, bytes: Buffer | string, isMature = false) => ({
  name,
  bytes: Buffer.from(bytes),
  isMature,
})
const status = (statusCode: number) => (error: { statusCode?: number }) =>
  error.statusCode === statusCode

test('a file is checked by what is in it, not by its name', () => {
  assert.equal(acceptChatFile(upload('a.PDF', pdf), admin)?.kind, 'PDF')
  assert.equal(acceptChatFile(upload('a.txt', 'héllo\n'), admin)?.kind, 'TEXT')
  assert.equal(acceptChatFile(upload('a.md', '# Hi'), admin)?.kind, 'MARKDOWN')
  for (const [name, bytes] of [
    ['a.pdf', 'just words'],
    ['a.pdf', '%PDF-1.7 cut off'],
    ['a.txt', pdf.toString() + '\0'],
    ['a.txt', Buffer.from([0xff, 0xfe, 0x41, 0x00])],
    ['a.html', '<script>1</script>'],
    ['a.txt', ''],
  ] as const)
    assert.throws(
      () => acceptChatFile(upload(name, Buffer.from(bytes)), admin),
      status(400),
    )
})

test('only an administrator sends one, and not past their own limits', () => {
  const sent = upload('a.txt', 'hi')
  assert.equal(acceptChatFile(null, { ...admin, isAdmin: false }), null)
  assert.throws(
    () => acceptChatFile(sent, { ...admin, isAdmin: false }),
    status(403),
  )
  assert.throws(
    () => acceptChatFile({ ...sent, isMature: true }, admin),
    status(403),
  )
  assert.ok(chatFileProblem({ name: 'a.pdf', size: CHAT_FILE_MAX_BYTES + 1 }))
  assert.equal(chatFileProblem({ name: 'a.pdf', size: 10 }), null)
})

test('a name never brings a folder, a control character or another type', () => {
  assert.equal(chatFileName('../../etc/passwd.txt', 'TEXT'), 'passwd.txt')
  assert.equal(chatFileName('C:\\Users\\me\\plan.pdf', 'PDF'), 'plan.pdf')
  assert.equal(
    chatFileName('a\u202Efdp.exe\r\nX: 1.txt', 'TEXT'),
    'a fdp.exe X 1.txt',
  )
  assert.equal(chatFileName('.txt', 'TEXT'), 'file.txt')
  assert.equal(
    chatFileName('Café – übersicht.md', 'MARKDOWN'),
    'Café – übersicht.md',
  )
})

const key = '7/3f2b8c1e-5d4a-4f6b-9a7c-0123456789ab.txt'
let folder = ''
const saved = process.env.PRIVATE_PATH
before(async () => {
  folder = await mkdtemp(path.join(tmpdir(), 'chat-files-'))
  process.env.PRIVATE_PATH = folder
})
after(async () => {
  if (saved === undefined) delete process.env.PRIVATE_PATH
  else process.env.PRIVATE_PATH = saved
  await rm(folder, { recursive: true, force: true })
})

test('a kept file comes back as it was and is gone once deleted', async () => {
  const kept = await writeChatFile(
    7,
    acceptChatFile(upload('a.pdf', pdf), admin)!,
  )
  assert.match(kept, /^7\/[\da-f-]{36}\.pdf$/)
  const where = path.join(folder, 'serendipity-files', 'vault', kept)
  assert.ok(existsSync(where))
  assert.deepEqual(await readChatFile(kept), pdf)
  await removeChatFiles([kept])
  assert.equal(existsSync(where), false)
  await assert.rejects(readChatFile(kept), status(404))
})

test('only the exact stored place is read or deleted', async () => {
  await writeFile(path.join(folder, 'other.txt'), 'not yours')
  for (const bad of [
    '../other.txt',
    '7/../../other.txt',
    '/etc/passwd',
    '7/a.txt',
  ])
    await assert.rejects(removeChatFiles([bad]), status(404))
  await assert.rejects(readChatFile(key), status(404))
  await removeChatFiles([key])
  assert.ok((await readdir(folder)).includes('other.txt'))
})

test('a folder that is away stops a delete instead of passing for done', async () => {
  const away = process.env.PRIVATE_PATH
  process.env.PRIVATE_PATH = path.join(folder, 'gone')
  try {
    await assert.rejects(removeChatFiles([key]), status(503))
    assert.equal(existsSync(path.join(folder, 'gone')), false)
  } finally {
    process.env.PRIVATE_PATH = away
  }
})
