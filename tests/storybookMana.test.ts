import assert from 'node:assert/strict'
import test from 'node:test'
import {
  storybookOpenManaRef,
  storybookTurnManaRef,
} from '../server/utils/storybookMana'

test('storybookOpenManaRef commits only when opening narration ran', () => {
  assert.equal(
    storybookOpenManaRef({
      run: { id: 42 },
      pendingTurn: { turnIndex: 1 },
      narrationError: null,
    }),
    'storybook-run:42:open',
  )

  assert.equal(
    storybookOpenManaRef({
      run: { id: 42 },
      pendingTurn: null,
      narrationError: 'Provider timed out.',
    }),
    null,
  )

  assert.equal(
    storybookOpenManaRef({
      run: { id: 42 },
      pendingTurn: null,
      narrationError: null,
    }),
    null,
  )
})

test('storybookTurnManaRef commits only for narrated non-replayed turns', () => {
  assert.equal(
    storybookTurnManaRef(42, {
      turnIndex: 2,
      replayed: false,
      narrated: true,
    }),
    'storybook-run:42:turn:2',
  )

  assert.equal(
    storybookTurnManaRef(42, {
      turnIndex: 1,
      replayed: false,
      narrated: true,
    }),
    'storybook-run:42:turn:1',
  )

  assert.equal(
    storybookTurnManaRef(42, {
      turnIndex: 2,
      replayed: true,
      narrated: false,
    }),
    null,
  )

  assert.equal(
    storybookTurnManaRef(42, {
      turnIndex: 5,
      replayed: false,
      narrated: false,
    }),
    null,
  )

  assert.equal(
    storybookTurnManaRef(42, {
      turnIndex: 2,
      replayed: false,
      narrated: true,
      narrationError: 'Narration failed.',
    }),
    null,
  )
})
