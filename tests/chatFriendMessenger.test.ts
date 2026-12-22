import assert from 'node:assert/strict'
import { test } from 'node:test'
import { dockSections, olderDockThreads } from '../utils/chatFriendDock'
import { filterChatPresets } from '../utils/chatFriendPartners'

test('older conversations remain reachable without duplicating pinned or recent chats', () => {
  const threads = Array.from({ length: 18 }, (_, index) => ({
    id: index + 1,
    isFavorite: index === 1,
    favoriteOrder: index === 1 ? 1 : null,
    lastMessageAt: new Date(2026, 11, index + 1).toISOString(),
    partner: {
      key: String(index + 1),
      name: index === 0 ? 'Serendipity' : 'Partner ' + index,
      isPreset: index === 0,
    },
  }))
  const sections = dockSections(threads)
  const older = olderDockThreads(threads)
  assert.equal(sections.host?.id, 1)
  assert.deepEqual(
    sections.favorites.map((row) => row.id),
    [2],
  )
  assert.equal(sections.recent.length, 12)
  assert.deepEqual(
    older.map((row) => row.id),
    [6, 5, 4, 3],
  )
  assert.equal(
    new Set([
      sections.host?.id,
      ...sections.favorites.map((row) => row.id),
      ...sections.recent.map((row) => row.id),
      ...older.map((row) => row.id),
    ]).size,
    threads.length,
  )
})

test('preset search respects standard versus mature browse mode', () => {
  const presets = [
    { name: 'Serendipity', isMature: false },
    { name: 'Sabrina Casanova', isMature: true },
    { name: 'Story Bot', isMature: false },
  ]
  assert.deepEqual(filterChatPresets(presets, '', 'standard'), [
    presets[0],
    presets[2],
  ])
  assert.deepEqual(filterChatPresets(presets, ' SABRINA ', 'standard'), [])
  assert.deepEqual(filterChatPresets(presets, ' SABRINA ', 'mature'), [
    presets[1],
  ])
})
