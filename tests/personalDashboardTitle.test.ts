import assert from 'node:assert/strict'
import test from 'node:test'
import { personalDashboardTitle } from '../utils/personalDashboardTitle'

test('the personal dashboard names the current viewer, never the prior viewer', () => {
  assert.equal(
    personalDashboardTitle('/dashboard', { name: ' Silas ', username: 's' }),
    'Silas’s Dashboard',
  )
  assert.equal(
    personalDashboardTitle('/dashboard/', { name: ' ', username: '  Kate ' }),
    'Kate’s Dashboard',
  )
  assert.equal(personalDashboardTitle('/dashboard', null), 'Dashboard')
  assert.equal(personalDashboardTitle('/dashboard', {}), 'Dashboard')
})

test('other workspaces keep their own titles', () => {
  const viewer = { name: 'Silas' }
  for (const path of [
    '/',
    '/home',
    '/admin',
    '/home/dashboard',
    '/dashboard/x',
  ]) {
    assert.equal(personalDashboardTitle(path, viewer), undefined)
  }
})
