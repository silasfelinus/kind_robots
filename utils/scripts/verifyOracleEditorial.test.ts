import assert from 'node:assert/strict'
import { ORACLE_CARD_BY_ID, ORACLE_CARDS } from '../oracle/content'
import { ORACLE_READER_LIST } from '../oracle/readers'
import { passageFor } from '../oracle/reading'
import { ORACLE_SPREADS } from '../oracle/spreads'
import { EDITORIAL_CARDS } from '../oracle/tones/editorialPass'
import { validateOracle } from '../oracle/validate'
import {
  CARD_LENSES,
  NON_DAILY_POSITIONS,
  positionContextFor,
} from '../oracle/tones/positionEditorial'

const today = ORACLE_SPREADS.one.positions[0]!
const passages = new Set<string>()
const positionalPassages = new Set<string>()
const positions = [
  ...ORACLE_SPREADS.three.positions,
  ...ORACLE_SPREADS.five.positions,
]
assert.deepEqual(
  positions.map((position) => position.id),
  [...NON_DAILY_POSITIONS],
)
assert.deepEqual(
  Object.keys(CARD_LENSES).sort(),
  ORACLE_CARDS.map((card) => card.id).sort(),
)
for (const reader of ORACLE_READER_LIST) {
  assert.deepEqual(validateOracle(ORACLE_CARDS, reader.content), [])
  assert.equal(Object.keys(EDITORIAL_CARDS[reader.id]).length, 78)
  for (const card of ORACLE_CARDS) {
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
      for (const positionId of NON_DAILY_POSITIONS) {
        const position = positions.find((entry) => entry.id === positionId)!
        const lens = positionContextFor(reader.id, id, orientation, positionId)
        const positional = passageFor(reader.content, {
          card,
          orientation,
          position,
        })
        assert.equal(
          positional,
          `${lens} ${orientation === 'upright' ? upright : reversed}`,
        )
        assert.equal(
          reader.content.positionText[positionId]?.[id]?.[orientation],
          positional,
        )
        assert.ok(
          !positionalPassages.has(positional),
          `${reader.id}/${positionId}/${id}/${orientation}`,
        )
        positionalPassages.add(positional)
      }
    }
    assert.equal(reader.content.cardText?.[id]?.prompt, prompt)
  }
}
assert.equal(passages.size, 780)
assert.equal(positionalPassages.size, 6240)
for (const reader of ORACLE_READER_LIST) {
  for (const orientation of ['upright', 'reversed'] as const) {
    const help = positionContextFor(
      reader.id,
      'the-two-bots',
      orientation,
      'help',
    )
    const hinder = positionContextFor(
      reader.id,
      'the-two-bots',
      orientation,
      'hinder',
    )
    assert.notEqual(help, hinder)
    assert.ok(
      help.includes(
        orientation === 'upright'
          ? 'honest companionship'
          : 'speaking your truth',
      ),
    )
    assert.ok(
      hinder.includes(
        orientation === 'upright' ? 'pleasing everyone' : 'hiding your tastes',
      ),
    )
  }
}
console.log('verifyOracleEditorial: ok')
