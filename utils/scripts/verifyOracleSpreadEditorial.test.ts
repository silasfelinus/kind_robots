import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import {
  ORACLE_CARDS,
  ORACLE_CARD_BY_ID,
  ORACLE_CONTENT,
} from '../oracle/content'
import { ORACLE_READER_LIST } from '../oracle/readers'
import { buildReading, composeReading, pairTextFor } from '../oracle/reading'
import { ORACLE_SPREADS } from '../oracle/spreads'
import { validateOracle } from '../oracle/validate'

const allFraming = new Set<string>()
const allSpecialPairs = new Set<string>()
const allEnergyPairs = new Set<string>()

for (const reader of ORACLE_READER_LIST) {
  assert.deepEqual(validateOracle(ORACLE_CARDS, reader.content), [])
  assert.equal(Object.keys(reader.content.specialPairs).length, 20)
  assert.equal(Object.keys(reader.content.energyPairs).length, 56)
  for (const text of Object.values(reader.content.energyPairs)) {
    assert.ok(!allEnergyPairs.has(text))
    allEnergyPairs.add(text)
  }
  for (const text of Object.values(reader.content.specialPairs)) {
    assert.ok(!allSpecialPairs.has(text))
    allSpecialPairs.add(text)
  }
  for (const spread of ['three', 'five'] as const) {
    for (const field of ['openings', 'closings'] as const) {
      const variants = reader.content[field][spread]
      assert.equal(variants.length, 3)
      for (const text of variants) {
        assert.ok(!allFraming.has(text))
        allFraming.add(text)
      }
    }
  }
  for (const spread of ['one', 'three', 'five'] as const) {
    for (let i = 0; i < 100; i++) {
      const seed = `spread-editorial:${spread}:${i}`
      const reading = buildReading(ORACLE_CARDS, reader.content, spread, seed)
      assert.equal(reading.transitions.length, reading.cards.length)
      assert.equal(reading.transitions.at(-1), null)
      assert.deepEqual(reading.transitions.filter(Boolean), reading.pairs)
      assert.equal(reading.pairs.length, reading.cards.length - 1)
      assert.equal(new Set(reading.pairs).size, reading.pairs.length)
      assert.ok(reading.pairs.every((pair) => pair.split(/\s+/).length <= 50))
      const body = [reading.opening]
      for (const [index, card] of reading.cards.entries()) {
        body.push(reading.passages[index]!)
        const next = reading.cards[index + 1]
        const expected = next ? pairTextFor(reader.content, card, next) : null
        assert.equal(reading.transitions[index], expected)
        if (expected) body.push(expected)
      }
      body.push(reading.closing)
      assert.equal(reading.text, body.join('\n\n'))
      assert.equal(
        composeReading(reading.cards, reader.content, spread, seed).text,
        reading.text,
      )
    }
  }
  const positions = ORACLE_SPREADS.three.positions
  const contextualPast = {
    card: ORACLE_CARD_BY_ID['the-fair-scale']!,
    orientation: 'reversed' as const,
    position: positions[0]!,
  }
  const contextualPresent = {
    card: ORACLE_CARD_BY_ID['seven-of-breezes']!,
    orientation: 'upright' as const,
    position: positions[1]!,
  }
  const contextual = pairTextFor(
    reader.content,
    contextualPast,
    contextualPresent,
  )
  assert.ok(contextual?.includes('judgment blurred by anger'))
  assert.ok(contextual?.includes('finding an honest route'))
  assert.notEqual(
    contextual,
    pairTextFor(ORACLE_CONTENT, contextualPast, contextualPresent),
  )
  const uprightPast = { ...contextualPast, orientation: 'upright' as const }
  assert.notEqual(
    contextual,
    pairTextFor(reader.content, uprightPast, contextualPresent),
  )
  const cards = [
    {
      card: ORACLE_CARD_BY_ID['the-moon-pool']!,
      orientation: 'reversed' as const,
      position: positions[0]!,
    },
    {
      card: ORACLE_CARD_BY_ID['the-sunrise-engine']!,
      orientation: 'upright' as const,
      position: positions[1]!,
    },
    {
      card: ORACLE_CARD_BY_ID['the-gardener']!,
      orientation: 'reversed' as const,
      position: positions[2]!,
    },
  ]
  const reading = composeReading(cards, reader.content, 'three', 'pair-check')
  assert.equal(
    reading.transitions[0],
    reader.content.specialPairs['the-moon-pool|the-sunrise-engine'],
  )
  assert.equal(
    reading.transitions[1],
    reader.content.specialPairs['the-gardener|the-sunrise-engine'],
  )
}
assert.equal(allFraming.size, 60)
assert.equal(allSpecialPairs.size, 100)
assert.equal(allEnergyPairs.size, 280)

const page = readFileSync(
  new URL('../../pages/play/tarot.vue', import.meta.url),
  'utf8',
)
assert.match(page, /v-if="reading\.reading\.transitions\[index\]"/)
assert.doesNotMatch(page, /v-for="pair in reading\.reading\.pairs"/)

console.log('verifyOracleSpreadEditorial: ok')
