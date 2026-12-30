import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { test } from 'node:test'
import { createApp, eventHandler, toNodeListener } from 'h3'
import { readChatMessageBody } from '@/server/utils/chatMessageBody'

test('chat message body bounds normal, declared oversized, and chunked oversized requests', async () => {
  const app = createApp({ debug: false })
  app.use(eventHandler(readChatMessageBody))
  const server = createServer(toNodeListener(app))
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve))
  try {
    const address = server.address()
    assert(address && typeof address === 'object')
    const base = 'http://127.0.0.1:' + address.port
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
  } finally {
    await new Promise<void>((resolve, reject) =>
      server.close((error) => (error ? reject(error) : resolve())),
    )
  }
})
