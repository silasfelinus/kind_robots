import assert from 'node:assert/strict'
import test from 'node:test'
import {
  CHAT_PARTNER_HISTORY_PAGE,
  defaultThreadTitle,
  historyWindow,
  parsePartnerHistoryQuery,
  partnerHistoryWhere,
} from './chatPartnerThreadHistory'

test('partner history queries are scoped by viewer, partner kind and exclusive cursor', () => {
  const query = parsePartnerHistoryQuery({
    partnerKind: 'BOT',
    partnerId: '9',
    before: '45',
  })
  assert(query)
  assert.deepEqual(partnerHistoryWhere(21, query), {
    userId: 21,
    partnerKind: 'BOT',
    botId: 9,
    passedAt: null,
    id: { lt: 45 },
  })
  const character = parsePartnerHistoryQuery({
    partnerKind: 'CHARACTER',
    partnerId: '9',
  })
  assert(character)
  assert.deepEqual(partnerHistoryWhere(21, character), {
    userId: 21,
    partnerKind: 'CHARACTER',
    characterId: 9,
    passedAt: null,
  })
  assert.equal(
    parsePartnerHistoryQuery({ partnerKind: 'BOT', partnerId: ['9'] }),
    null,
  )
  assert.equal(
    parsePartnerHistoryQuery({
      partnerKind: 'BOT',
      partnerId: '9',
      before: '0',
    }),
    null,
  )
  assert.equal(
    parsePartnerHistoryQuery({ partnerKind: 'BOT', partnerId: '2147483648' }),
    null,
  )
})

test('all saved titles stay reachable across pages, including empty or untitled threads', () => {
  const rows = Array.from({ length: 60 }, (_, i) => ({
    id: 60 - i,
    title: i === 7 ? null : 'Topic ' + i,
  }))
  const received: typeof rows = []
  let cursor: number | null | undefined
  do {
    const window = historyWindow(
      rows
        .filter((item) => !cursor || item.id < cursor)
        .slice(0, CHAT_PARTNER_HISTORY_PAGE + 1),
    )
    received.push(...window.items)
    cursor = window.nextBefore
  } while (cursor)
  assert.deepEqual(received, rows)
  assert.equal(defaultThreadTitle(rows[7]!.id), 'Conversation 53')
  assert.equal(historyWindow([]).nextBefore, null)
})
