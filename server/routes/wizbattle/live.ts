// The line WizBattle's page keeps open while people play together (server/lib/wizbattle/door.ts).
// Who somebody is comes in the first message and never in the address, so no log holds a session.
import type { Caller } from '~/server/lib/wizbattle/door'
import { WizDoor } from '~/server/lib/wizbattle/door'
import prisma from '~/server/utils/prisma'
import { validateApiKeyString } from '~/server/utils/validateKey'

const SHARED_GUEST = 10

const door = new WizDoor(async (bearer) => {
  const { isValid, user, kind } = await validateApiKeyString(bearer)
  if (!isValid || !user || kind !== 'jwt' || user.id === SHARED_GUEST)
    return null
  const row = await prisma.user.findUnique({
    where: { id: user.id },
    select: { username: true },
  })
  return { id: user.id, name: row?.username || 'Contestant' }
})
const callers = new Map<string, Caller>()

export default defineWebSocketHandler({
  open(peer) {
    let behind = 0
    const caller: Caller = {
      send: (text) => {
        behind = Number(peer.send(text)) || 0
      },
      buffered: () => peer.websocket.bufferedAmount ?? behind,
      close: (code, why) => peer.close(code, why),
    }
    callers.set(peer.id, caller)
    door.open(caller)
  },
  message(peer, message) {
    const caller = callers.get(peer.id)
    if (caller) return door.message(caller, message.text())
  },
  close(peer) {
    const caller = callers.get(peer.id)
    callers.delete(peer.id)
    if (caller) door.leave(caller)
  },
  error(peer) {
    peer.terminate()
  },
})
