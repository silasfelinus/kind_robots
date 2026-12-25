// Copies WizBattle out of a Holodeck checkout, where it is written:
//   node scripts/wizbattle/copy.mjs ../holodeck
// Change it there and copy it again. What is Kind Robots' own is not touched: `babylon`, `comfortVignette`, `spaceLayout`
// and `play` in utils/wizbattle/stage, and `door` and `line` in server/lib/wizbattle.
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { ESLint } from 'eslint'
import { format, resolveConfig } from 'prettier'

const source = resolve(process.argv[2] ?? '../holodeck')
const target = resolve(import.meta.dirname, '../..')
const HEADSET_ONLY = ['wizGate.ts']

const lint = new ESLint({ cwd: target, fix: true })

/** Holodeck's page has a room, a headset and a tablet round the game. This one does not. */
const WORDS = {
  'wizHud.ts': [
    ["'WITH PEOPLE',", "'JOIN A GAME',"],
    ["'ONLY BOTS'", "'MATCH SETUP'"],
    [
      "'Death is just your next mutation.'",
      "'Choose your rounds and bots, then start or host.'",
    ],
    ["['Opponents', 327]", "['Bot opponents', 327]"],
    ['GET IN THERE  (Enter)', 'START NOW  (Enter)'],
    ["'GET IN THERE'", "'START NOW'"],
    ["? 'WITH PEOPLE'", "? 'HOST LOBBY'"],
    [
      'Matches in this room. Bots fill in.',
      'Anybody signed in can join. Bots fill in.',
    ],
    [
      'Open one, and everybody in the room hears of it.',
      'Open one, and send a friend the link.',
    ],
    [
      'Sign in and join your Holodeck room first, then come back here.',
      'Sign in to Kind Robots first, then come back here.',
    ],
    [
      "off: 'Calling the room.', calling: 'Calling the room.'",
      "off: 'Calling the arena.', calling: 'Calling the arena.'",
    ],
    [
      'This room does not let this account in.',
      'Your sign-in has run out. Sign in again to play with people.',
    ],
    ['The Holodeck was updated.', 'WizBattle was updated.'],
    [
      'Everybody in the room can see it and join.',
      'Anybody signed in can join, and so can whoever has the link.',
    ],
    [
      "    ...OPEN_TO.map((o, i) => ({ id: 'open-' + o, x: 420 + i * 268, y: 424, w: 250, h: 52 })),\n",
      '',
    ],
    [
      'x: 420 + i * 100, y: 484, w: 84, h: 52',
      'x: 420 + i * 100, y: 424, w: 84, h: 52',
    ],
    [
      'x: 420 + i * 402, y: 544, w: 384, h: 52',
      'x: 420 + i * 402, y: 484, w: 384, h: 52',
    ],
    [
      "['Open to', 451], ['You are', 511], ['You see it in', 571]",
      "['You are', 451], ['You see it in', 511]",
    ],
    ['import { OPEN_TO, PATIENCES,', 'import { PATIENCES,'],
  ],
  'wizStage.ts': [
    [/\n {6}group\('Headset', .*\n/, '\n'],
    [
      'OPTIONS, RANGES, SIGHTS, SLIME_EFFECTS, SPOTS, TURNS, keyName',
      'OPTIONS, RANGES, SIGHTS, SLIME_EFFECTS, SPOTS, keyName',
    ],
    ['ACTION_NAMES, EDGES, ', 'ACTION_NAMES, '],
    ["'view' | 'turn' | 'edges' | 'wrist'", "'view'"],
    ["'calm' | 'help' | 'tilt' | 'seated'", "'calm' | 'help' | 'tilt'"],
  ],
  'wizStage.css': [[/\/\* Between battles on a phone[\s\S]*?\n\}\n/, '']],
  'wizLink.ts': [
    ['  protected calls() {', '  protected override calls() {'],
    ['  say(message: WizSend', '  override say(message: WizSend'],
  ],
  'wizBattle.ts': [
    // The table is a headset's, and so is everything it is made of.
    [
      /\n {2}private makeTop\(\) \{[\s\S]*?\n {2}\}\n/,
      "\n  private makeTop() { return MeshBuilder.CreatePlane('wiz-table', { width: 1, height: 1 }, this.scene) }\n",
    ],
    ['import { Color3, DynamicTexture', 'import { DynamicTexture'],
    ['Quaternion, StandardMaterial, Texture', 'Quaternion, Texture'],
    [
      "this.page = 'hall'; link.again()",
      `this.page = 'hall'
      if (link.state === 'on') {
        const { target, bots, skill, coat } = setup
        link.say({
          type: 'open',
          setup: { ...this.table, target, bots, skill },
          coat,
          device: this.device,
        })
      } else link.again()`,
    ],
    [
      '  seek(table: string) { this.sought = table }',
      "  seek(table: string) { this.sought = table }\n  /** Straight to the matches among people. */\n  toHall() { this.page = 'hall' }\n  /** Whether those are what is on the console. */\n  get amongPeople() { return this.mode === 'setup' && (this.page === 'hall' || this.page === 'lobby') }",
    ],
  ],
}
const KEYS = /'holodeck\.wizbattle\./g

function change(name, code) {
  for (const [from, to] of WORDS[name] ?? []) {
    const next = code.replace(from, () => to)
    if (next === code)
      throw new Error(`${name} no longer says: ${from}. Look at WORDS.`)
    code = next
  }
  return code
    .replace(KEYS, "'wizbattle.")
    .replaceAll("from '@babylonjs/core'", "from './babylon'")
}

async function put(from, folder, name, paths) {
  const out = join(target, folder, name)
  let code = change(name, readFileSync(join(source, from, name), 'utf8'))
  for (const [was, is] of paths) code = code.replace(was, is)
  const css = name.endsWith('.css')
  if (!css) {
    const [seen] = await lint.lintText(once(code), { filePath: out })
    code = seen.output ?? once(code)
  }
  const style = { ...(await resolveConfig(out)), filepath: out }
  // A few of its long lines only settle after another time or two.
  for (let was = ''; was !== code;) {
    was = code
    code = await format(code, style)
  }
  writeFileSync(out, code)
}
/** Everything from one place in one import, and nothing deleted by a name worked out on the spot: this repository's own rules. */
function once(code) {
  const lists = new Map()
  const LINE = /^import (type )?\{ ([^}]+) \} from '([^']+)'\n/gm
  for (const [, type = '', names, from] of code.matchAll(LINE)) {
    const key = type + from
    lists.set(key, [...(lists.get(key) ?? []), names])
  }
  return code
    .replace(LINE, (_, type = '', _names, from) => {
      const names = lists.get(type + from)
      lists.delete(type + from)
      return names
        ? `import ${type}{ ${names.join(', ')} } from '${from}'\n`
        : ''
    })
    .replace(/\bdelete ([\w.]+)\[([^\]]+)\]/g, 'Reflect.deleteProperty($1, $2)')
}

const RULES = 'utils/wizbattle/rules'
const STAGE = 'utils/wizbattle/stage'
const DOOR = 'server/lib/wizbattle'
for (const folder of [RULES, STAGE, DOOR])
  mkdirSync(join(target, folder), { recursive: true })

for (const name of readdirSync(join(source, 'packages/wizbattle')))
  if (name.endsWith('.ts'))
    await put('packages/wizbattle', RULES, name, [
      [/(from '\.\/[^']+)\.ts'/g, "$1'"],
    ])

const client = 'apps/client/src'
for (const name of readdirSync(join(source, client)))
  if (
    (/^wiz.*\.(ts|css)$/.test(name) ||
      ['liveLink.ts', 'ownMusic.ts'].includes(name)) &&
    !HEADSET_ONLY.includes(name)
  )
    await put(client, STAGE, name, [
      [
        /from '(?:\.\.\/)+packages\/wizbattle\/([^']+?)(?:\.ts)?'/g,
        "from '../rules/$1'",
      ],
      [/(from '\.\/[^']+)\.ts'/g, "$1'"],
    ])

await put('apps/room-service', DOOR, 'wiz-hall.ts', [
  [
    /from '(?:\.\.\/)+packages\/wizbattle\/([^']+?)\.ts'/g,
    "from '~/utils/wizbattle/rules/$1'",
  ],
  ["from './live-games.ts'", "from './line'"],
  ["from './wiz-rewards.ts'", "from './line'"],
])
