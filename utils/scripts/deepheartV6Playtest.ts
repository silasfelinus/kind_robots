import { FORMATS, runV6Playtest } from './deepheartV6Simulation'

const matches = Number(process.argv[2] ?? 40)
const requested = process.argv[3]
const formats = FORMATS.filter((format) => !requested || requested === format)
if (!formats.length) throw new Error('Unknown crew format: ' + requested)
for (const format of formats) {
  const report = runV6Playtest(format, matches)
  console.log(JSON.stringify(report, null, 2))
}
console.log('Human elapsed playtime is not measured by headless CPU execution.')
