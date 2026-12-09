// /utils/scripts/zuzuShowdownRoundRobin.ts
//
// Zuzu Showdown balance round robin CLI (conductor zuzu-showdown t-031). Runs the deterministic
// CPU-vs-CPU round robin in utils/zuzuShowdown/roundRobin.ts and prints per-fighter and per-matchup
// results with the exact source SHA, CPU level, seed range, match count and replay digest, so a balance
// claim can be rerun instead of trusted from PR prose. It never tunes fighters.
//
//   npm run showdown:round-robin -- --seeds 1-4 --level hard
//   npx tsx utils/scripts/zuzuShowdownRoundRobin.ts --seeds 1-8 --fighters zuzu,coyote-vagrant --json
//
// Options:
//   --seeds A-B        inclusive seed range (default 1-4); a single number runs one seed
//   --level L          kid | normal | hard | showdown (default hard)
//   --fighters a,b,c   fighter slugs (default: the whole selectable roster)
//   --mirrors          also play mirror matches (side-bias check)
//   --raw              use the authored kits without the live showtime damage scale
//   --json             print the full JSON report (including every match) instead of the table
//   --out FILE         also write the JSON report to FILE

import { execFileSync } from 'node:child_process'
import { writeFileSync } from 'node:fs'
import type { CpuLevel } from '../zuzuShowdown/cpu'
import { formatReport, runRoundRobin } from '../zuzuShowdown/roundRobin'

function sourceSha(): string {
  if (process.env.GITHUB_SHA) return process.env.GITHUB_SHA
  try {
    const sha = execFileSync('git', ['rev-parse', 'HEAD'], {
      encoding: 'utf8',
    }).trim()
    const dirty = execFileSync(
      'git',
      ['status', '--porcelain', '--', 'utils/zuzuShowdown'],
      {
        encoding: 'utf8',
      },
    ).trim()
    return dirty ? `${sha}+dirty` : sha
  } catch {
    return 'unknown'
  }
}

export function parseArgs(argv: string[]) {
  const opts = {
    seedStart: 1,
    seedEnd: 4,
    level: 'hard' as CpuLevel,
    fighters: undefined as string[] | undefined,
    mirrors: false,
    showtime: true,
    json: false,
    out: undefined as string | undefined,
  }
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i]
    const value = () => {
      const v = argv[++i]
      if (v === undefined) throw new Error(`${arg} needs a value`)
      return v
    }
    if (arg === '--seeds') {
      const match = /^(\d+)(?:-(\d+))?$/.exec(value())
      if (!match) throw new Error('--seeds expects N or A-B')
      opts.seedStart = Number(match[1])
      opts.seedEnd = Number(match[2] ?? match[1])
    } else if (arg === '--level') opts.level = value() as CpuLevel
    else if (arg === '--fighters')
      opts.fighters = value().split(',').filter(Boolean)
    else if (arg === '--mirrors') opts.mirrors = true
    else if (arg === '--raw') opts.showtime = false
    else if (arg === '--json') opts.json = true
    else if (arg === '--out') opts.out = value()
    else throw new Error(`unknown option: ${arg}`)
  }
  return opts
}

function main() {
  const opts = parseArgs(process.argv.slice(2))
  const report = runRoundRobin(opts)
  const sha = sourceSha()
  const full = { sourceSha: sha, ...report }
  if (opts.out) writeFileSync(opts.out, `${JSON.stringify(full, null, 2)}\n`)
  console.log(
    opts.json ? JSON.stringify(full, null, 2) : formatReport(report, sha),
  )
}

if (process.argv[1]?.endsWith('zuzuShowdownRoundRobin.ts')) main()
