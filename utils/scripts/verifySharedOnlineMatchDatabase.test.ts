import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { SPACE_COUCH_RULES } from '../gameOfCaptains/multiplayer/expeditionMatch'
import type {
  ExpeditionCommand,
  ExpeditionState,
} from '../gameOfCaptains/multiplayer/expeditionRules'
import { applyHumanCommand, type MatchRecord } from '../multiplayer/match'
import type { OnlineMatch } from '../../server/utils/onlineMatchService'

// Exact scratch DSN before any import of the real Prisma singleton. This
// executable must never run against a deployed database, even by accident.
const scratch = 'mysql://root:scratch@127.0.0.1:3306/online_match_verify'
assert.equal(process.env.ONLINE_MATCH_DB_TEST, '1')
assert.equal(process.env.DATABASE_URL, scratch)
assert.equal(process.env.MIGRATION_DATABASE_URL, scratch)

async function main() {
  const { default: prisma } = await import('../../server/utils/prisma')
  const { sharedOnlineMatches: service, recoverOnlineMatchCpu } =
    await import('../../server/utils/sharedOnlineMatches')
  const { deleteUserWithOwnedData } =
    await import('../../server/utils/userPurge')
  const run = randomUUID()
  const game = SPACE_COUCH_RULES.game
  const id = 'db-match-' + run
  const soloId = 'db-solo-' + run
  const rematchId = 'db-rematch-' + run
  const users: number[] = []

  async function fixture(label: string) {
    const user = await prisma.user.create({
      data: { username: 'online-db-' + label + '-' + run },
      select: { id: true },
    })
    users.push(user.id)
    return user.id
  }

  try {
    const host = await fixture('host')
    const guest = await fixture('guest')
    const outsider = await fixture('outsider')
    await assert.rejects(
      service.create(id, game, host, [guest], 42),
      /forbidden/,
    )
    await prisma.userRelation.createMany({
      data: [
        {
          userId: host,
          relatedUserId: guest,
          type: 'FRIEND',
          status: 'ACCEPTED',
        },
        {
          userId: guest,
          relatedUserId: host,
          type: 'FRIEND',
          status: 'ACCEPTED',
        },
      ],
    })
    const lobby = await service.create(id, game, host, ['cpu', guest], 42)
    assert.equal(lobby.status, 'lobby')
    assert.equal(
      await prisma.asyncGameMatchMember.count({ where: { matchId: id } }),
      2,
    )
    await assert.rejects(service.get(id, outsider), /not-found/)
    await assert.rejects(service.start(id, host), /not-ready/)
    await service.accept(id, guest)
    const first = await service.start(id, host)
    assert.equal(first.turn, 'your-turn')
    const input = {
      expectedRevision: first.revision,
      requestId: 'same-request',
      command: first.legalActions[0],
    }
    await assert.rejects(service.command(id, guest, input), /illegal-action/)
    const [a, b] = await Promise.all([
      service.command(id, host, input),
      service.command(id, host, input),
    ])
    assert.equal(a.revision, b.revision)
    assert.equal(a.revision, 2)
    const persisted = await prisma.asyncGameMatch.findUniqueOrThrow({
      where: { id },
    })
    const saved = JSON.parse(persisted.payload) as OnlineMatch
    assert.equal(saved.record?.events.length, 2)
    assert.equal(
      saved.record?.events.filter(
        (event) => event.requestId === input.requestId,
      ).length,
      1,
    )

    // A different human reads the durable state without the host present.
    const next = await service.get(id, guest, first.revision)
    assert.equal(next.turn, 'your-turn')
    assert.equal(next.revision, 2)
    assert.equal(next.recap.length, 2)
    assert.ok(next.recap.every((entry) => entry.outcome))
    assert.ok((await service.list(guest)).some((entry) => entry.id === id))
    for (const key of ['seed', 'events', 'config', 'requestId', 'userId']) {
      assert.ok(!JSON.stringify(next).includes('"' + key + '"'), key)
    }
    await assert.rejects(
      service.command(id, guest, {
        expectedRevision: 0,
        requestId: 'stale',
        command: next.legalActions[0],
      }),
      /conflict/,
    )

    // Simulate a process dying immediately after committing a human move,
    // before CPU drain. Only the scratch fixture is mutated directly.
    const soloLobby = await service.create(soloId, game, host, ['cpu'], 17)
    assert.equal(soloLobby.status, 'lobby')
    const solo = await service.start(soloId, host)
    const row = await prisma.asyncGameMatch.findUniqueOrThrow({
      where: { id: soloId },
    })
    const snapshot = JSON.parse(row.payload) as OnlineMatch
    const record = snapshot.record as MatchRecord<
      ExpeditionState,
      ExpeditionCommand
    >
    const accepted = applyHumanCommand(record, SPACE_COUCH_RULES, host, {
      matchId: soloId,
      game,
      expectedRevision: solo.revision,
      requestId: 'interrupted',
      command: solo.legalActions[0],
    })
    assert.ok(accepted.ok)
    const write = await prisma.asyncGameMatch.updateMany({
      where: { id: soloId, revision: row.revision },
      data: {
        revision: { increment: 1 },
        payload: JSON.stringify({ ...snapshot, record: accepted.record }),
      },
    })
    assert.equal(write.count, 1)
    assert.equal((await service.get(soloId, host)).turn, 'waiting')
    await recoverOnlineMatchCpu(null)
    const recovered = await service.get(soloId, host)
    assert.equal(recovered.revision, 2)
    assert.equal(recovered.turn, 'your-turn')

    const resumed = await service.command(id, guest, {
      expectedRevision: next.revision,
      requestId: 'guest-first',
      command: next.legalActions[0],
    })
    assert.equal(resumed.revision, 3)
    await service.resign(id, guest)
    const rematch = await service.rematch(id, guest, rematchId, 43)
    assert.equal(rematch.status, 'lobby')
    assert.equal(rematch.owner, true)

    // Exercise the real existing account-purge transaction on fixture users.
    const counts = await deleteUserWithOwnedData(host)
    assert.equal(counts.sharedMatchesAnonymized, 2)
    assert.equal(counts.ownedMatchesDeleted, 1)
    assert.equal(await prisma.user.count({ where: { id: host } }), 0)
    assert.equal(
      await prisma.asyncGameMatchMember.count({ where: { userId: host } }),
      0,
    )
    assert.equal(
      await prisma.asyncGameMatch.count({ where: { id: soloId } }),
      0,
    )
    const survivor = await service.get(id, guest)
    assert.equal(survivor.status, 'resigned')
    assert.equal(survivor.legalActions.length, 0)
    assert.equal((await service.get(rematchId, guest)).status, 'resigned')
    await assert.rejects(service.get(id, host), /not-found/)
    const anonymized = await prisma.asyncGameMatch.findUniqueOrThrow({
      where: { id },
    })
    const match = JSON.parse(anonymized.payload) as OnlineMatch
    assert.equal(match.owner, guest)
    assert.ok(!match.accepted.includes(host))
    for (const config of [match.config, match.record?.config]) {
      assert.ok(config)
      assert.ok(
        config.seats.every(
          (seat) => seat.kind !== 'human' || seat.userId !== host,
        ),
      )
    }
    await deleteUserWithOwnedData(guest)
    assert.equal(
      await prisma.asyncGameMatch.count({
        where: { id: { in: [id, rematchId] } },
      }),
      0,
    )
    console.log(
      'Real MariaDB match persistence, duplicate CAS, reconnect, CPU recovery and member purge passed.',
    )
  } finally {
    // Restrict cleanup to this execution's explicitly created fixture IDs.
    await prisma.asyncGameMatch.deleteMany({
      where: { id: { in: [id, soloId, rematchId] } },
    })
    await prisma.user.deleteMany({ where: { id: { in: users } } })
    await prisma.$disconnect()
  }
}

main().catch((error) => {
  console.error(error)
  process.exitCode = 1
})
