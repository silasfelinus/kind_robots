import assert from 'node:assert/strict'
import { test } from 'node:test'
import type { Caller } from '../server/lib/wizbattle/door'
import { OLD, REFUSED, WizDoor } from '../server/lib/wizbattle/door'
import { WizHall } from '../server/lib/wizbattle/wiz-hall'
import type { TableCard, WizTell } from '../utils/wizbattle/rules/wire'
import { RULES, TABLE_SETUP } from '../utils/wizbattle/rules/wire'

class Page implements Caller {
  heard: WizTell[] = []
  closed: number | null = null
  send(text: string) {
    this.heard.push(JSON.parse(text) as WizTell)
  }
  buffered() {
    return 0
  }
  close(code: number) {
    this.closed ??= code
  }
  last<T extends WizTell['type']>(type: T) {
    return this.heard.findLast((said) => said.type === type) as
      Extract<WizTell, { type: T }> | undefined
  }
  get tables(): TableCard[] {
    return this.last('hall')?.tables ?? []
  }
}

let marks = 0
const greeting = (bearer: string, room = 'kind-robots', rules = RULES) =>
  JSON.stringify({
    type: 'enter',
    rules,
    room,
    bearer,
    key: `page-${String(++marks).padStart(16, '0')}`,
  })
const say = (message: object) => JSON.stringify(message)
const open = say({
  type: 'open',
  setup: { ...TABLE_SETUP, bots: 1 },
  coat: 0,
  device: 'screen',
})

function world() {
  const clock = { now: 0 }
  const door = new WizDoor(
    async (bearer) =>
      bearer.startsWith('ok-')
        ? { id: Number(bearer.slice(3)), name: `P${bearer.slice(3)}` }
        : null,
    new WizHall(() => clock.now),
    () => clock.now,
  )
  const page = async (text: string) => {
    const caller = new Page()
    door.open(caller)
    await door.message(caller, text)
    return caller
  }
  return { clock, door, page }
}

test('a guest with a link gets into that match and sees no other', async () => {
  const { door, page } = world()
  const host = await page(greeting('ok-1'))
  await door.message(host, open)
  const other = await page(greeting('ok-2'))
  await door.message(other, open)
  assert.equal(other.tables.length, 2)
  const id = host.last('table')!.table!.id
  const elsewhere = other.last('table')!.table!.id

  const guest = await page(greeting('guest', `match:${id}`))
  assert.deepEqual(
    guest.tables.map((table) => table.id),
    [id],
  )
  const join = { type: 'join', coat: 1, device: 'screen' }
  await door.message(guest, say({ ...join, table: elsewhere }))
  assert.equal(guest.last('table'), undefined)
  await door.message(guest, open)
  assert.equal(guest.last('table'), undefined)
  await door.message(guest, say({ ...join, table: id }))
  assert.deepEqual(
    guest.last('table')!.table!.people.map((person) => person.name),
    ['P1', 'Guest'],
  )

  await door.message(host, say({ type: 'start' }))
  door.hall.advance(100)
  assert.ok(host.last('see') && guest.last('see'))
  for (const caller of [host, other, guest]) door.leave(caller)
  door.hall.shutdown?.()
})

test('without a session or a link, or with an old page, nobody gets in', async () => {
  const { page } = world()
  assert.equal((await page(greeting('nonsense'))).closed, REFUSED)
  assert.equal((await page(greeting('guest'))).closed, REFUSED)
  assert.equal((await page(greeting('ok-1', undefined, 'old'))).closed, OLD)
  assert.equal((await page('{')).closed, 1008)
  assert.equal((await page(open)).closed, 1008)
})

test('a page nobody is at gives its place back', async () => {
  const { clock, door, page } = world()
  const idle = await page(greeting('ok-1'))
  const silent = new Page()
  door.open(silent)
  clock.now += 13_000
  door.look()
  assert.equal(silent.closed, 1000)
  assert.equal(idle.closed, null)
  clock.now += 11 * 60_000
  door.look()
  assert.equal(idle.closed, 1000)
})
