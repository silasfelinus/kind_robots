import assert from 'node:assert/strict'
import { ORACLE_CARD_BY_ID, ORACLE_CARDS } from '../oracle/content'
import { ORACLE_READER_LIST } from '../oracle/readers'
import { passageFor } from '../oracle/reading'
import { ORACLE_SPREADS } from '../oracle/spreads'
import { EDITORIAL_CARDS } from '../oracle/tones/editorialPass'
import { validateOracle } from '../oracle/validate'

const today = ORACLE_SPREADS.one.positions[0]!
const passages = new Set<string>()
for (const reader of ORACLE_READER_LIST) {
  assert.deepEqual(validateOracle(ORACLE_CARDS, reader.content), [])
  assert.equal(Object.keys(EDITORIAL_CARDS[reader.id]).length, 71)
  for (const card of ORACLE_CARDS.filter(
    (card) =>
      card.arcana === 'major' ||
      card.suit === 'sparks' ||
      card.suit === 'currents' ||
      card.suit === 'breezes',
  )) {
    assert.ok(EDITORIAL_CARDS[reader.id][card.id], `${reader.id}/${card.id}`)
  }
  for (const [id, [upright, reversed, prompt]] of Object.entries(
    EDITORIAL_CARDS[reader.id],
  )) {
    const card = ORACLE_CARD_BY_ID[id]!
    assert.ok(card)
    for (const orientation of ['upright', 'reversed'] as const) {
      const text = passageFor(reader.content, {
        card,
        orientation,
        position: today,
      })
      assert.ok(text.endsWith(orientation === 'upright' ? upright : reversed))
      assert.ok(!passages.has(text))
      passages.add(text)
    }
    assert.equal(reader.content.cardText?.[id]?.prompt, prompt)
  }
}
assert.equal(passages.size, 710)
console.log('verifyOracleEditorial: ok')
