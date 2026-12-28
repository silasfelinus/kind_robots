import assert from 'node:assert/strict'
import test from 'node:test'
import { summarizeWork } from '../utils/serendipityWorkAnswer'
import type { WorkStepView } from '../utils/serendipityWorkSteps'

const art: WorkStepView = {
  id: 1,
  label: 'Check the art queue',
  state: 'done',
  source: 'ArtQueue',
  summary: 'ArtQueue has 2 jobs waiting.',
  checkedAt: '2026-12-28T05:00:00.000Z',
  detail: null,
}
const radarr: WorkStepView = {
  id: 2,
  label: 'Check Radarr downloads',
  state: 'failed',
  source: null,
  summary: null,
  checkedAt: null,
  detail: 'Radarr did not return a complete result.',
}
const approval: WorkStepView = {
  id: 3,
  label: 'Needs explicit approval',
  state: 'blocked',
  source: null,
  summary: null,
  checkedAt: null,
  detail: 'No change was made.',
}
test('reports facts and missing work separately without reclassifying an approval', () => {
  const result = summarizeWork([art, radarr, approval], true)
  assert.deepEqual(result, {
    lead: 'Here is what I could verify.',
    findings: [{ source: art.source, text: art.summary }],
    limitations: [
      { check: radarr.label, text: radarr.detail },
      { check: approval.label, text: approval.detail },
    ],
  })
})
test('no fabricated finding from pending, failed or incomplete source receipts', () => {
  assert.equal(summarizeWork([art], false), null)
  assert.equal(
    summarizeWork([art, { ...radarr, state: 'running' }], true),
    null,
  )
  assert.equal(summarizeWork([], true), null)
  const noReceipt = summarizeWork([{ ...art, checkedAt: null }, radarr], true)
  assert.deepEqual(noReceipt?.findings, [])
  assert.equal(
    noReceipt?.lead,
    'I could not verify any results for this request.',
  )
  assert.match(noReceipt?.limitations[0]?.text ?? '', /No usable source/)
})
