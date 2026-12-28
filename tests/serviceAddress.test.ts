import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import type { AddressInfo } from 'node:net'
import { test } from 'node:test'
import {
  addressProblemLine,
  addressProblemOf,
  findAddressProblem,
} from '../server/utils/serviceAddress'

test('a saved address that fails says why without repeating itself', async () => {
  assert.equal(await findAddressProblem('192.168.1.10:7878'), 'malformed')
  assert.equal(await findAddressProblem('http://u:p@host'), 'malformed')
  const server = createServer((_request, response) => response.end('hello'))
  await new Promise<void>((done) => server.listen(0, '127.0.0.1', done))
  const address = `http://127.0.0.1:${(server.address() as AddressInfo).port}`
  assert.equal(await findAddressProblem(address), 'wrong_service')
  await new Promise((done) => server.close(done))
  assert.equal(await findAddressProblem(address), 'refused')
  assert.doesNotMatch(addressProblemLine('refused', 'Radarr', 7878), /127\.0/)
})

test('network failures map to a reason a person can act on', () => {
  const failed = (code: string) =>
    Object.assign(new TypeError('fetch failed'), { cause: { code } })
  assert.equal(addressProblemOf(failed('ENOTFOUND')), 'unknown_name')
  assert.equal(
    addressProblemOf(failed('SELF_SIGNED_CERT_IN_CHAIN')),
    'certificate',
  )
  assert.equal(addressProblemOf(failed('EHOSTUNREACH')), 'timeout')
})
