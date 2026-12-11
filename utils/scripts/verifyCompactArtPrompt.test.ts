import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import {
  COMPACT_ART_ENTITY_TYPES,
  COMPACT_ART_PROMPT_MAX,
  compactArtIdentityCandidate,
  isCompactArtEntityType,
  normalizeCompactArtPrompt,
} from '../compactArtPrompt'

assert.equal(normalizeCompactArtPrompt(null), null)
assert.equal(normalizeCompactArtPrompt('  '), null)
assert.equal(normalizeCompactArtPrompt('  silver\n   fox  '), 'silver fox')
assert.equal(normalizeCompactArtPrompt('x'.repeat(280))?.length, 280)
assert.equal(normalizeCompactArtPrompt('🦊'.repeat(280)), '🦊'.repeat(280))
assert.throws(() => normalizeCompactArtPrompt('🦊'.repeat(281)))
assert.throws(() => normalizeCompactArtPrompt({ prompt: 'fox' }))
assert.throws(() => normalizeCompactArtPrompt(undefined))
assert.equal(isCompactArtEntityType('resource'), false)
assert.equal(isCompactArtEntityType('character'), true)
assert.equal(compactArtIdentityCandidate('Zuzu', []), null)
assert.equal(compactArtIdentityCandidate('Zuzu', ['zuzu']), null)
assert.equal(
  compactArtIdentityCandidate('Zuzu', ['fox', 'ronin', 'FOX', null]),
  'Zuzu, fox, ronin',
)
assert.equal(
  compactArtIdentityCandidate('Zuzu', ['x'.repeat(500), 'fox']),
  'Zuzu, fox',
)
const candidate = compactArtIdentityCandidate('x'.repeat(90), [
  'y'.repeat(90),
  'z'.repeat(90),
  'w'.repeat(90),
])
assert.ok(candidate && [...candidate].length <= COMPACT_ART_PROMPT_MAX)

const schema = readFileSync('prisma/schema.prisma', 'utf8')
const migration = readFileSync(
  'prisma/migrations/20261210235500_compact_catalog_art_prompts/migration.sql',
  'utf8',
)
for (const type of COMPACT_ART_ENTITY_TYPES) {
  const model = type[0]!.toUpperCase() + type.slice(1)
  const block = schema.match(
    new RegExp('model ' + model + ' \\{[\\s\\S]*?\\n\\}'),
  )
  if (!block) throw new Error(`Missing schema model: ${model}`)
  assert.match(block[0], /artPrompt\s+String\?\s+@db.Text/)
  assert.match(block[0], /compactArtPrompt\s+String\?\s+@db.VarChar\(280\)/)
  assert.ok(
    migration.includes(
      'ALTER TABLE `' +
        model +
        '` ADD COLUMN `compactArtPrompt` VARCHAR(280) NULL;',
    ),
  )
}
console.log('Compact catalog art prompt contracts passed.')

const manager = readFileSync('components/art/entity-art-manager.vue', 'utf8')
const editor = readFileSync(
  'components/art/compact-art-prompt-editor.vue',
  'utf8',
)
const store = readFileSync('stores/compactArtPromptStore.ts', 'utf8')
assert.ok(manager.includes('<compact-art-prompt-editor'))
assert.ok(manager.includes('isCompactArtEntityType(props.entityType)'))
assert.ok(manager.includes('props.entity.userId === userStore.userId'))
assert.ok(manager.includes('userStore.showMature'))
assert.ok(editor.includes('@submit.prevent="save"'))
assert.ok(editor.includes('useCompactArtPromptStore'))
assert.ok(editor.includes("emit('saved', value)"))
assert.ok(store.includes("method: 'PATCH'"))
assert.ok(store.includes('!response.success'))
