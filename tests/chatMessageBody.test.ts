import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { test } from 'node:test'
import { createApp, eventHandler, toNodeListener } from 'h3'
import { readChatMessageBody } from '@/server/utils/chatMessageBody'
import { CHAT_FILE_MAX_BYTES } from '@/utils/chatFile'

async function served(run: (base: string) => Promise<void>) {
  const app = createApp({ debug: false })
  app.use(
    eventHandler((event) =>
      readChatMessageBody(event, {
        mayAttachFiles: event.node.req.headers['x-may-attach'] === 'yes',
      }),
    ),
  )
  const server = createServer(toNodeListener(app))
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve))
  try {
    const address = server.address()
    assert(address && typeof address === 'object')
    await run('http://127.0.0.1:' + address.port)
  } finally {
    server.closeAllConnections()
    await new Promise<void>((resolve, reject) =>
      server.close((error) => (error ? reject(error) : resolve())),
    )
  }
}

test('chat message body bounds normal, declared oversized, and chunked oversized requests', async () => {
  await served(async (base) => {
    const send = (body: string) =>
      fetch(base, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body,
      })
    const good = await send('{"content":"hello","requestId":"0000-1234"}')
    assert.equal(good.status, 200)
    assert.equal((await good.json()).content, 'hello')
    assert.equal((await send('{bad')).status, 400)
    assert.equal(
      (await send(JSON.stringify({ picture: 'a'.repeat(1_000_000) }))).status,
      413,
    )

    async function* chunks() {
      for (let i = 0; i < 20; i++) yield Buffer.alloc(65_536, 97)
    }
    const chunked = await fetch(base, {
      method: 'POST',
      body: chunks(),
      duplex: 'half',
    } as unknown as RequestInit)
    assert.equal(chunked.status, 413)
  })
})

test('a text with a file is a form, bounded and only for who may attach', async () => {
  await served(async (base) => {
    const attach = (bytes: BlobPart, allowed = 'yes') => {
      const body = new FormData()
      body.set('content', 'keep this')
      body.set('requestId', '0000-1234')
      body.set('isMature', 'false')
      body.set('file', new File([bytes], 'notes.txt'))
      return fetch(base, {
        method: 'POST',
        headers: { 'x-may-attach': allowed },
        body,
      })
    }
    const kept = await (await attach('made up')).json()
    assert.equal(kept.content, 'keep this')
    assert.equal(kept.file.name, 'notes.txt')
    assert.equal(kept.file.isMature, false)
    assert.equal(Buffer.from(kept.file.bytes.data).toString(), 'made up')
    assert.equal((await attach('made up', 'no')).status, 403)
    assert.equal(
      (await attach(Buffer.alloc(CHAT_FILE_MAX_BYTES + 65_536))).status,
      413,
    )
  })
})
