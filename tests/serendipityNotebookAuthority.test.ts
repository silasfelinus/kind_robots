import assert from 'node:assert/strict'
import { test } from 'node:test'
import { sameNotebookAuthority } from '../utils/serendipityNotebook'

const admin = { userId: 1, isAdmin: true, persona: 'serendipity' }

test('notebook receipts require current matching account, role and persona', () => {
  assert.equal(sameNotebookAuthority(admin, { ...admin }), true)
  assert.equal(sameNotebookAuthority(admin, null), false)
  assert.equal(
    sameNotebookAuthority(admin, { ...admin, isAdmin: false }),
    false,
  )
  assert.equal(sameNotebookAuthority(admin, { ...admin, userId: 2 }), false)
  assert.equal(
    sameNotebookAuthority(admin, { ...admin, persona: 'sabrina' }),
    false,
  )
})

test('family remains authorized only while the exact scope is unchanged', () => {
  const family = { ...admin, isAdmin: false }
  assert.equal(sameNotebookAuthority(family, { ...family }), true)
  assert.equal(sameNotebookAuthority(family, admin), false)
  assert.equal(sameNotebookAuthority(family, null), false)
})
