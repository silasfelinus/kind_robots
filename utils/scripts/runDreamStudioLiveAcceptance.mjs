#!/usr/bin/env node
import { spawnSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const base = 'https://kindrobots.org'
const suites = [
  {
    name: 'preset console',
    file: 'auditDreamStudioPresets.mjs',
    viewports: ['phone', 'tablet', 'tablet-landscape', 'desktop'],
  },
  {
    name: 'resource and Facet galleries',
    file: 'auditDreamStudioGalleries.mjs',
    viewports: ['phone', 'tablet', 'landscape', 'desktop'],
  },
]

// A missing account is an acceptance blocker, never a successful skip.
// Only this step receives the existing credentials. Do not print them.
if (!process.env.KR_AUDIT_USERNAME || !process.env.KR_AUDIT_PASSWORD) {
  console.error(
    'BLOCKED: existing Family audit account credentials unavailable.',
  )
  process.exit(2)
}

const root = mkdtempSync(join(tmpdir(), 'dream-studio-live-'))
let failed = false
try {
  for (const [index, suite] of suites.entries()) {
    const shots = join(root, String(index))
    const child = spawnSync(
      process.execPath,
      ['utils/scripts/' + suite.file, '--base', base, '--shots', shots],
      { stdio: 'ignore', timeout: 11 * 60 * 1000, env: process.env },
    )
    let rows
    try {
      rows = JSON.parse(readFileSync(join(shots, 'report.json'), 'utf8'))
    } catch {
      rows = []
    }
    const complete =
      Array.isArray(rows) && rows.length === suite.viewports.length
    // Report only known labels and pass/fail booleans. Never publish raw
    // browser logs, errors, catalog content, screenshots, or storage state.
    let passed = complete && child.status === 0
    for (const name of suite.viewports) {
      const matches = Array.isArray(rows)
        ? rows.filter((row) => row?.name === name)
        : []
      const ok = matches.length === 1 && matches[0].ok === true
      console.log(
        suite.name + ' / ' + name + ': ' + (ok ? 'PASS' : 'NOT VERIFIED'),
      )
      if (!ok) passed = false
    }
    if (!passed) {
      failed = true
      console.error(
        suite.name +
          ': acceptance incomplete; inspect locally with an authorized audit session.',
      )
    }
  }
} finally {
  rmSync(root, { recursive: true, force: true })
}

if (failed) process.exitCode = 1
