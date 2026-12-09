import { FORMATS, runV6Playtest } from './deepheartV6Simulation'

const matches = Number(process.argv[2] ?? 40)
for (const format of FORMATS) {
  const report = runV6Playtest(format, matches)
  console.log(JSON.stringify(report, null, 2))
}
console.log('Human elapsed playtime is not measured by headless CPU execution.')
