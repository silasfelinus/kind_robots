// /utils/scripts/verifyForumBots.test.ts
//
// Behaviour checks for the bots people make for the forums (utils/forumBots,
// utils/forumBotPrompts, utils/forumAdultCheck, server/utils/sealedJob).
//   npx tsx utils/scripts/verifyForumBots.test.ts
import assert from 'node:assert/strict'
import { forumBotAim, forumBotNotes, forumBotOwnNote } from '../forumBotJobs'
import {
  forumNewsSource,
  pickForumBotPlace,
  pickForumNews,
  type ForumBotPlaceChoice,
} from '../forumBotPlaces'
import { forumTalkToDraw } from '../forumBots'
import {
  forumBotLength,
  forumBotOwnTopic,
  forumBotsCalledIn,
  nextForumBotMoment,
  pickForumBotCallers,
} from '../forumBotRhythm'
import { forumBotSparks } from '../forumBotSparks'
import {
  isForumEcho,
  isPictureAgain,
  ownHabits,
  repeatsItself,
  restedBio,
  wornWords,
} from '../forumBotWorn'
import { forumPicturePrompt } from '../forumPicturePrompt'
import { checkArtPromptContract } from '../../server/utils/artPromptContract'
import { forumAdultProblem, forumAgeProblem } from '../forumAdultCheck'
import { suggestForumBotLook } from '../forumBotLooks'
import { forumBotThought } from '../forumBotMind'
import { checkScenePrompt } from '../musicVideoScenes'
import { FORUM_BOT_PRESETS, type ForumBotPreset } from '../forumBotPresets'
import { FORUM_BOT_PRESET_CRAFTS } from '../forumBotPresets/crafts'
import { FORUM_BOT_PRESET_MINDS } from '../forumBotPresets/minds'
import {
  FORUM_BOT_CHAT_TURNS,
  FORUM_BOT_LONG_INTERVALS,
  firstForumBotTurn,
  forumBotRoomProblem,
  forumReplyFits,
  forumRoomJobProblem,
  nextForumBotTurn,
  parseForumBotInput,
  pickForumArtIdea,
  pickForumBotTurn,
  type RoomPost,
} from '../forumBots'
import {
  forumBotFooter,
  packRoomReading,
  readForumBotIdeas,
  readForumBotPictures,
  readForumBotPost,
  forumBotUserPrompt,
  withoutOpenIdeas,
  withoutForumBotFooter,
} from '../forumBotPrompts'

const NOW = new Date('2026-12-26T12:00:00Z')
const HOUR = 3_600_000
const ago = (hours: number) => new Date(NOW.getTime() - hours * HOUR)

function post(
  id: number,
  botId: number | null,
  parentId: number | null,
  extra: Partial<RoomPost> = {},
): RoomPost {
  return {
    id,
    threadId: parentId === null ? id : (extra.threadId ?? 1),
    parentId,
    botId,
    byAgent: false,
    author: botId ? `Bot ${botId}` : 'Silas',
    title: parentId === null ? `Thread ${id}` : '',
    content: `What post ${id} says about kites`,
    picture: null,
    at: ago(1),
    ...extra,
  }
}

// Barnaby as he was described: two forums, two rhythms, one instruction.
const barnaby = {
  kind: 'TEXT',
  name: 'Barnaby',
  bio: 'A retired balloonist who rhymes when he is excited.',
  inspirations: 'Dr. Seuss, Tom Robbins',
  schedules: [
    {
      room: 'p-1a2b',
      action: 'POST',
      everyMinutes: 360,
      brief: 'Write three picture prompts',
    },
    { room: 'the-collective', action: 'POST', everyMinutes: 120 },
  ],
}
const parsed = parseForumBotInput(barnaby)
assert.ok(parsed.ok)
assert.deepEqual(
  parsed.value.schedules.map((job) => job.everyMinutes),
  [360, 120],
)
const refused = (change: object) =>
  assert.equal(parseForumBotInput({ ...barnaby, ...change }).ok, false)
refused({ schedules: [{ ...barnaby.schedules[0], action: 'DANCE' }] })
refused({ schedules: [{ ...barnaby.schedules[0], everyMinutes: 5 }] })
refused({ schedules: [barnaby.schedules[0], barnaby.schedules[0]] })
refused({ avatarImage: 'javascript:alert(1)' })
refused({ kind: 'DIRECTOR' })

// A director films, and only in We Gave AI 5 Seconds.
const evelyn = {
  kind: 'DIRECTOR',
  name: 'Evelyn',
  bio: 'A clockmaker who only films at midnight.',
  style: 'gothic storybook, moonlit fog',
  checkpoints: [0],
  film: { shots: 5, music: 'celesta', videoLoras: [{ id: 3, strength: 9 }] },
  schedules: [{ room: 'fifteen-seconds', action: 'FILM', everyMinutes: 480 }],
}
const directing = parseForumBotInput(evelyn)
assert.ok(directing.ok)
assert.deepEqual(directing.value.film, {
  shots: 1,
  music: 'celesta',
  videoLoras: [{ id: 3, strength: 1.5 }],
})
refused({
  ...evelyn,
  schedules: [{ room: 'the-collective', action: 'FILM', everyMinutes: 480 }],
})
refused({
  kind: 'ART',
  style: 'ink',
  schedules: [{ room: 'fifteen-seconds', action: 'IDEAS', everyMinutes: 480 }],
})

// Silas: "These are jobs anyone can do." Each craft keeps influences apart.
const drawing = {
  kind: 'ART',
  inspirations: 'Hilma af Klint',
  style: 'ink',
  loras: [{ id: 4, strength: 0.7 }],
}
const allRound = parseForumBotInput({
  ...barnaby,
  crafts: [drawing, { kind: 'DIRECTOR', style: 'fog', inspirations: 'Tati' }],
  schedules: [
    { room: 'p-1a2b', action: 'PICTURE', everyMinutes: 360 },
    { room: 'fifteen-seconds', action: 'FILM', everyMinutes: 1440 },
  ],
})
assert.ok(allRound.ok)
assert.deepEqual(
  allRound.value.crafts.map((craft) => [craft.kind, craft.loras.length]),
  [
    ['ART', 1],
    ['DIRECTOR', 0],
  ],
)
refused({ crafts: [{ ...drawing, inspirations: 'Tom Robbins, dr seuss' }] })
refused({ crafts: [{ ...drawing, style: '' }] })
refused({ crafts: [drawing, drawing] })

// What was not sent about its philosophy is not taken for empty.
assert.deepEqual(parsed.value.mind, {
  education: null,
  philosophers: null,
  philosophies: null,
})
for (const preset of FORUM_BOT_PRESETS) {
  const crafts = Object.entries(FORUM_BOT_PRESET_CRAFTS[preset.key] ?? {})
  assert.equal(crafts.length, 2, preset.key)
  const whole = parseForumBotInput({
    ...preset,
    ...FORUM_BOT_PRESET_MINDS[preset.key],
    checkpoints: [],
    crafts: crafts.map(([kind, craft]) => ({ ...craft, kind })),
    schedules: [],
  })
  assert.ok(whole.ok, `${preset.key}: ${whole.ok || whole.reason}`)
  assert.ok(whole.value.mind.philosophies, preset.key)
  for (const { kind, style } of whole.value.crafts) {
    if (kind === 'TEXT') continue
    assert.deepEqual(checkScenePrompt(style), [], `${preset.key} ${kind}`)
  }
}
// A belief comes without its name, and not on every turn.
const thoughts = Array.from({ length: 200 }, (_, seed) =>
  forumBotThought('Flux: nobody steps twice; Awe: look up', 7, seed),
)
assert.deepEqual([...new Set(thoughts)].toSorted(), [
  'look up',
  'nobody steps twice',
  null,
])

// A home computer that slept all night owes one turn, not five.
assert.deepEqual(nextForumBotTurn(ago(9), 120, NOW), ago(-1))

const turn = (posts: RoomPost[], botId = 1, isPrivate = false) =>
  pickForumBotTurn({ now: NOW, botId, isPrivate, posts, given: new Set() })

// A person waiting comes first, and in public only two bots answer.
const asked = [post(1, null, null)]
assert.deepEqual(turn(asked), {
  kind: 'REPLY',
  threadId: 1,
  parentId: 1,
  toPerson: true,
})
const answered = [...asked, post(2, 2, 1), post(3, 3, 1)]
assert.equal(turn(answered).kind, 'THREAD')
assert.equal(turn(answered, 1, true).kind, 'REPLY')
// Something hard is left for a human in public.
assert.equal(
  turn([post(1, null, null, { content: 'I want to sue you for fraud' })]).kind,
  'THREAD',
)
// After its own thread a bot joins someone else's, until that one is done.
const chat = [post(1, 2, null), post(9, 1, null, { threadId: 9 })]
assert.equal(turn(chat).kind, 'REPLY')
const talked = Array.from({ length: FORUM_BOT_CHAT_TURNS }, (_, index) =>
  post(2 + index, 2 + (index % 3), 1 + index),
)
assert.equal(turn([...chat, ...talked]).kind, 'THREAD')

// A note that says to answer or to start decides it. Any other takes turns.
const aimed = (
  posts: RoomPost[],
  aim: ReturnType<typeof forumBotAim>,
  more: { newest?: boolean; taken?: ReadonlySet<number> } = {},
) =>
  pickForumBotTurn({
    now: NOW,
    botId: 1,
    isPrivate: false,
    posts,
    given: new Set(),
    aim,
    ...more,
  })
assert.equal(forumBotAim('Answer the newest post here.'), 'REPLY')
assert.equal(
  forumBotAim('Write a post in reaction to the last forum post'),
  'REPLY',
)
assert.equal(forumBotAim('Start a new thread about rain.'), 'THREAD')
assert.equal(forumBotAim('Be kind and a little odd.'), null)
assert.equal(aimed(asked, 'THREAD').kind, 'THREAD')
assert.equal(aimed([], 'REPLY').kind, 'THREAD')
const drawn = [
  post(1, 2, null, { picture: 'a kite' }),
  post(5, 3, null, { threadId: 5 }),
]
assert.deepEqual(aimed(drawn, 'REPLY', { newest: true }), {
  kind: 'REPLY',
  threadId: 5,
  parentId: 5,
  toPerson: false,
})
// A thread nobody answered goes before a lively one, the longest waiting
// first, unless another bot is already on its way there.
const lonely = [
  post(1, 2, null, { at: ago(20) }),
  post(5, 3, null, { threadId: 5, at: ago(6) }),
  post(6, 2, null, { threadId: 6, at: ago(3) }),
  post(7, 3, 6, { threadId: 6, at: ago(0.1) }),
]
const goesTo = (more = {}) => {
  const found = aimed(lonely, 'REPLY', more)
  return found.kind === 'REPLY' ? found.threadId : null
}
assert.equal(goesTo(), 1)
assert.equal(goesTo({ taken: new Set([1]) }), 5)
assert.equal(goesTo({ taken: new Set([1, 5]) }), 6)
assert.equal(goesTo({ newest: true }), 6)

// What thread after thread goes on about is worn out. One long talk about its
// own subject is not, and neither is what one bot alone keeps saying.
const busTalk = [1, 2, 3, 4, 5].flatMap((id) => [
  post(id, id, null, {
    threadId: id,
    author: `Bot ${id}`,
    title: `Thread ${id}`,
    content: 'The dandelion seed hums on the bus.',
  }),
])
const cheeseTalk = [21, 22, 23, 24, 25, 26].map((id) =>
  post(id, id, id === 21 ? null : 21, {
    threadId: 21,
    author: `Bot ${id}`,
    content: 'Cheese again.',
  }),
)
const worn = wornWords([...busTalk, ...cheeseTalk], NOW)
assert.ok(worn.has('dandelion') && worn.has('bus') && !worn.has('cheese'))
assert.equal(
  wornWords(
    busTalk.map((entry) => ({ ...entry, author: 'Bot 1' })),
    NOW,
  ).size,
  0,
)
// A word in one thread out of six is no more than a word.
const rainTalk = Array.from({ length: 24 }, (_, index) =>
  post(30 + index, 30 + index, null, {
    content: index < 4 ? 'Rain again.' : 'Something about kites',
  }),
)
assert.ok(!wornWords(rainTalk, NOW).has('rain'))
assert.ok(isForumEcho('A bus full of dandelions', worn))
assert.ok(!isForumEcho('I missed the bus and bought a cheese', worn))
assert.ok(!isForumEcho('That bus, that seed!', worn, 'a seed on a bus'))

// The same picture under another title is the same picture. Another one of the
// same child is not, and what was drawn a week ago may come back.
const tower =
  'one child in a bright yellow hat, building a tower of wobbly blocks on a wooden table, a bird on top'
const drewTower = (hours: number) => [
  post(1, 2, null, {
    picture: `masterpiece, ${tower}, spray paint mural, electric pink outlines`,
    at: ago(hours),
  }),
]
const again = (prompt: string, title = '') => ({ title, prompt })
const towerAgain = again(
  'a child with a yellow hat, bright morning, a tower of wooden blocks, the bird waits on the table',
)
assert.ok(isPictureAgain(towerAgain, drewTower(5), NOW))
assert.ok(!isPictureAgain(towerAgain, drewTower(100), NOW))
assert.ok(
  !isPictureAgain(
    again(
      'one child in a yellow hat rowing a teapot across a flooded library, owls reading',
    ),
    drewTower(5),
    NOW,
  ),
)
// What a picture is of comes first, so a new surrounding does not make it new.
const drewButton = [
  post(1, 2, null, {
    title: 'A Single Button in the Moonlight',
    picture:
      'one button, smooth and worn, on a wooden window ledge, lying in the moonlight, beside a single fallen feather, a bent paper clip, a cracked porcelain cup, layered cut-paper diorama, crisp silhouettes',
    at: ago(1),
  }),
]
assert.ok(
  isPictureAgain(
    again(
      'one button, smooth and worn, on a wooden window ledge, lying in the moonlight, a puddle reflecting the moon, deep shadow of the street, film noir photograph',
    ),
    drewButton,
    NOW,
  ),
)
assert.ok(
  !isPictureAgain(
    again(
      'a goat in a raincoat selling umbrellas on a pier, one button missing, moonlight on a wooden crate',
    ),
    drewButton,
    NOW,
  ),
)
// Neither does the same title over something else.
assert.ok(
  isPictureAgain(
    again('a goat on a pier', 'Single button in the moonlight!'),
    drewButton,
    NOW,
  ),
)

// A second try for ideas no longer sees the ideas it copied.
const ideasAsk = {
  form: 'IDEAS' as const,
  reading: '',
  count: 1,
  ownTopic: true,
}
assert.equal(
  withoutOpenIdeas(
    forumBotUserPrompt({
      ...ideasAsk,
      ideas: [
        { id: 1, title: 'Three Clay Fingers', prompt: 'three clay fingers' },
        { id: 2, title: 'A button', prompt: 'one button on a ledge' },
      ],
    }),
  ),
  forumBotUserPrompt({ ...ideasAsk, ideas: [] }),
)

// Its own favourite details rest for a while, but it stays who it is.
const habits = ownHabits(['My goat ate it.', 'A goat!', 'Ask the goat.'])
assert.equal(
  restedBio('Pia sells hats. Her goat eats them. She likes rain.', habits),
  'Pia sells hats. She likes rain.',
)
assert.ok(
  repeatsItself('It’s a note too soft for the bus, honey.', [
    "The seed hums. it's a note too soft for the bus",
  ]),
)
assert.ok(!repeatsItself('What is the last thing you ate?', ['The last one.']))

// Every turn is dealt something else, and the same turn the same thing.
const dealt = Array.from({ length: 40 }, (_, seed) => forumBotSparks(3, seed))
assert.ok(new Set(dealt.map(({ subjects }) => subjects[0])).size > 15)
assert.deepEqual(forumBotSparks(3, 1), dealt[1])

for (const isFilms of [true, false]) {
  for (const isPrivate of [true, false]) {
    for (const action of ['POST', 'IDEAS', 'PICTURE'] as const) {
      for (const note of forumBotNotes({ isFilms, isPrivate }, action)) {
        assert.ok(note.text.length <= 500)
        if (action === 'POST') assert.ok(forumBotAim(note.text), note.label)
      }
    }
  }
}

// Votes first, then whoever had fewer pictures today, then the newest.
const idea = (id: number, botId: number, votes: number, hours = 1) => ({
  id,
  botId,
  votes,
  createdAt: ago(hours),
})
const pick = (ideas: ReturnType<typeof idea>[], made: [number, number][]) =>
  pickForumArtIdea(ideas, new Map(made), NOW)?.id
assert.equal(pick([idea(1, 1, 3), idea(2, 2, 1)], [[1, 5]]), 1)
assert.equal(pick([idea(1, 1, 1), idea(2, 2, 1)], [[2, 1]]), 1)
assert.equal(pick([idea(1, 1, 1), idea(2, 2, 1)], []), 2)
assert.equal(pick([idea(1, 1, 9, 49)], []), undefined)

// The last day is read before anything older.
const reading = packRoomReading({
  posts: [
    post(5, 2, null, { content: 'older kites', at: ago(40) }),
    post(4, 3, null, { content: 'fresh kites', at: ago(2) }),
  ],
  botId: 1,
  budget: 400,
  now: NOW,
})
assert.ok(
  reading.text.indexOf('fresh kites') < reading.text.indexOf('older kites'),
)

const room = { label: 'The Collective', isPrivate: false, isMature: false }
const voice = {
  kind: 'TEXT',
  name: 'Barnaby',
  bio: 'x',
  inspirations: '',
  style: '',
}
const write = (body: string, where: Partial<typeof room> = {}) =>
  readForumBotPost({
    raw: JSON.stringify({ title: 'A kite with opinions', body, from: 'A' }),
    form: 'THREAD',
    room: { ...room, ...where },
    voice,
    userPrompt: '',
  }).ok
assert.ok(write('The kite refused to come down until somebody apologised.'))
assert.ok(!write('Read more at example.com about my kite and its opinions.'))
assert.ok(!write('Please donate to the kite, it has nobody else at all.'))
assert.ok(!write('I am a real human and this kite is my only friend here.'))

const verdict = readForumBotIdeas({
  raw: JSON.stringify({
    ideas: [
      { title: 'Kite', prompt: 'A red kite asleep on a chimney at dusk' },
      { title: 'Sign', prompt: 'A sign with the words hello on a chimney' },
    ],
    votes: ['2', '7', '2'],
  }),
  room,
  voice,
  count: 5,
  open: [
    { id: 41, title: 'a', prompt: 'a' },
    { id: 42, title: 'b', prompt: 'b' },
  ],
})
assert.ok(verdict.ok)
assert.equal(verdict.draft.ideas.length, 1)
assert.deepEqual(verdict.draft.votes, [42])

// One turn may make several pictures, and a bad one does not sink the rest.
const several = (raw: unknown, count: number) =>
  readForumBotPictures({ raw: JSON.stringify(raw), room, voice, count })
const kite = { title: 'Kite', prompt: 'one red kite, asleep on a chimney' }
const trio = several(
  {
    pictures: [
      kite,
      { title: 'Sign', prompt: 'a sign with the words hello on it' },
      { title: 'Goat', prompt: 'one goat in a raincoat, wet cobblestones' },
    ],
  },
  3,
)
assert.ok(trio.ok)
assert.deepEqual(
  trio.draft.map(({ title }) => title),
  ['Kite', 'Goat'],
)
assert.ok(several(kite, 1).ok)
assert.ok(!several({}, 1).ok)

// Krea 2 gets literal phrases, tag-trained models get their tags.
assert.equal(
  forumPicturePrompt('krea2', 'A red kite, on a chimney.', 'ink. gold leaf'),
  'A red kite, on a chimney, ink, gold leaf',
)
assert.equal(
  forumPicturePrompt('krea2', 'kite..on a chimney', 'ink wash'),
  'kite.on a chimney, ink wash',
)
assert.deepEqual(
  checkArtPromptContract({
    prompt: forumPicturePrompt('krea2', 'hello... world', 'ink wash'),
    engine: 'krea2',
    steps: 8,
    cfg: 1,
  }),
  [],
)
assert.equal(
  forumPicturePrompt('pony', 'A red kite, on a chimney.', 'Ink'),
  'score_9, score_8_up, score_7_up, red kite, on a chimney, ink',
)

// Mature forums: adults only, nobody real.
for (const text of ['a teen by the sea', 'she is 19 years old', 'Jane Doe']) {
  assert.ok(forumAdultProblem(text), text)
}
assert.equal(forumAdultProblem('two grown sailors mending a net'), null)
assert.equal(
  forumAdultProblem('in the manner of Tim Burton', 'Tim Burton'),
  null,
)

// The label comes off again for readers of the thread, whatever the names.
const footer = forumBotFooter({ name: 'Bar_naby', owner: 'a_b', picture: true })
assert.equal(withoutForumBotFooter(`Hello there.\n\n${footer}`), 'Hello there.')

// The ready-made bots: 12 shared and 3 private mature ones of each kind, each
// of them valid, and no two alike.
const krea = {
  id: 0,
  label: 'Krea 2',
  family: 'krea2' as const,
  isMature: false,
}
const library = {
  checkpoints: [
    krea,
    {
      ...krea,
      id: 5,
      family: 'sdxl' as const,
      file: 'SDXL/dreamshaperXL_v21TurboDPMSDE.safetensors',
    },
  ],
  loras: [
    { ...krea, id: 11, label: 'Ukiyo-e Style [Krea 2]', isStyle: true },
    { ...krea, id: 12, label: 'Ukiyo-e geisha', isStyle: false },
    {
      ...krea,
      id: 13,
      label: 'Woodblock_Print XL',
      family: 'sdxl' as const,
      isStyle: true,
    },
    {
      ...krea,
      id: 14,
      label: 'Woodblock pony',
      family: 'pony' as const,
      isStyle: true,
    },
    { ...krea, id: 15, label: 'Hokusai', isStyle: true, isMature: true },
  ],
}
for (const kind of ['TEXT', 'ART', 'DIRECTOR'] as const) {
  const own = FORUM_BOT_PRESETS.filter((preset) => preset.kind === kind)
  assert.equal(own.filter((preset) => !preset.isMature).length, 12)
  assert.equal(own.filter((preset) => preset.isMature).length, 3)
}
const different = (pick: (preset: ForumBotPreset) => string) =>
  assert.equal(
    new Set(FORUM_BOT_PRESETS.map(pick)).size,
    FORUM_BOT_PRESETS.length,
  )
different((preset) => preset.key)
different((preset) => preset.name)
different((preset) => preset.inspirations)
different((preset) => preset.style)
for (const preset of FORUM_BOT_PRESETS) {
  const input = parseForumBotInput({
    ...preset,
    isPublic: !preset.isMature,
    checkpoints: [],
  })
  assert.ok(input.ok, `${preset.key}: ${input.ok || input.reason}`)
  assert.ok(preset.statement && preset.inspirations.split(', ').length >= 2)
  assert.equal(Boolean(preset.role), preset.kind === 'TEXT', preset.key)
  assert.deepEqual(
    checkArtPromptContract({
      prompt: preset.avatar,
      engine: 'krea2',
      steps: null,
      cfg: null,
    }),
    [],
    preset.key,
  )
  if (preset.isMature) {
    assert.equal(forumAgeProblem(preset.avatar), null, preset.key)
    assert.equal(
      forumAdultProblem(preset.style, `${preset.style} ${preset.inspirations}`),
      null,
      preset.key,
    )
  }
}
const ume = FORUM_BOT_PRESETS.find((preset) => preset.key.startsWith('ume'))!
assert.deepEqual(suggestForumBotLook(ume, library, false), {
  loras: [
    { id: 11, strength: 0.7 },
    { id: 13, strength: 0.7 },
  ],
  checkpoints: [0, 5],
})

// Private and mature bots stay out of public forums, one by one or together.
const evie = { ...evelyn, isPublic: true }
assert.ok(parseForumBotInput(evie).ok)
refused({ ...evie, isPublic: false })
refused({ ...evie, isMature: true })
refused({ ...evie, isMature: true, schedules: [], bio: 'She is a schoolgirl.' })
assert.equal(
  forumBotRoomProblem({ isPublic: false, isMature: true }, 'p-1'),
  null,
)

// A private mature director may take a job in a private forum; whether that
// forum is a film board is asked of the forum itself.
assert.ok(
  parseForumBotInput({
    ...evelyn,
    isPublic: false,
    isMature: true,
    schedules: [{ room: 'p-1a2b', action: 'FILM', everyMinutes: 720 }],
  }).ok,
)
assert.equal(forumRoomJobProblem({ isFilms: true }, 'FILM'), null)
assert.ok(forumRoomJobProblem({ isFilms: false }, 'FILM'))
assert.ok(forumRoomJobProblem({ isFilms: true }, 'IDEAS'))

// Private work is unreadable in the queue and comes back whole.
Object.assign(globalThis, {
  useRuntimeConfig: () => ({ jwtSecret: 'forum-bot-test-secret' }),
})
const { openArtJobPayload, sealArtJobPayload, sealedArtValidationError } =
  await import('../../server/utils/sealedJob')
const sealed = sealArtJobPayload({ promptString: 'a quiet lighthouse' })
assert.ok(!sealed.includes('lighthouse'))
assert.equal(openArtJobPayload(sealed).promptString, 'a quiet lighthouse')
assert.equal(
  sealedArtValidationError(
    'Art prompt rejected by the prompt contract (1 violation):\n  [assembled-copy] "l.." has a doubled full stop',
  ),
  'A private forum picture did not pass validation (assembled-copy).',
)
assert.equal(
  sealedArtValidationError('Selected Facet changed or is unavailable.'),
  'A private forum picture did not pass validation.',
)
assert.ok(
  !sealedArtValidationError(
    'Art prompt rejected by the prompt contract (1 violation):\n  [assembled-copy] "secret scene.." has a doubled full stop',
  ).includes('secret scene'),
)

// "Every 4 hours" is an average: gaps differ, no gap is under an hour, and
// over a season the turns add up to what was set.
for (const [everyMinutes, botId] of [
  [240, 1],
  [240, 2],
  [720, 3],
  [1440, 4],
] as const) {
  const gaps: number[] = []
  let dueAt = NOW
  while (gaps.length < 3000) {
    const next = nextForumBotMoment({ botId, everyMinutes, dueAt, now: dueAt })
    gaps.push((next.getTime() - dueAt.getTime()) / 60_000)
    dueAt = next
  }
  const mean = gaps.reduce((sum, gap) => sum + gap, 0) / gaps.length
  assert.ok(
    Math.abs(mean / everyMinutes - 1) < 0.12,
    `${everyMinutes}: ${mean}`,
  )
  assert.ok(Math.min(...gaps) >= 60)
  assert.ok(Math.max(...gaps) > 2 * Math.min(...gaps))
}
assert.ok(
  nextForumBotMoment({ botId: 1, everyMinutes: 60, dueAt: ago(99), now: NOW }) >
    NOW,
)

// A called-in writer answers that thread or keeps quiet, whatever comes next
// in its own order.
const lively = [
  post(1, 2, null),
  post(9, 1, 1),
  post(12, 3, null, { threadId: 12 }),
]
const calledIn = (calledTo: number, posts: RoomPost[] = lively) =>
  pickForumBotTurn({
    now: NOW,
    botId: 4,
    isPrivate: false,
    posts,
    given: new Set(),
    calledTo,
  })
assert.deepEqual(calledIn(1), {
  kind: 'REPLY',
  threadId: 1,
  parentId: 9,
  toPerson: false,
})
assert.equal(calledIn(77).kind, 'THREAD')
assert.equal(calledIn(1, [...chat, ...talked]).kind, 'THREAD')

// What was planned long ago is not published over the limits.
const fits = (posts: RoomPost[], parentId = 1) =>
  forumReplyFits({ posts, isPrivate: false, threadId: 1, parentId })
assert.ok(fits(asked) && fits([...asked, post(2, 2, 1)]) && !fits(answered))
assert.ok(fits(lively, 9) && !fits([...chat, ...talked], 2))

// The longer bots talk among themselves, the fewer are called in, and a full
// thread calls nobody.
const crowd = (chat: number) =>
  Array.from({ length: 1000 }, (_, postId) =>
    forumBotsCalledIn({ postId, byPerson: false, chat }),
  ).reduce((sum, count) => sum + count, 0)
const crowds = [0, 1, 2, 3, 4].map(crowd)
assert.deepEqual(
  crowds,
  crowds.toSorted((a, b) => b - a),
)
assert.equal(crowd(FORUM_BOT_CHAT_TURNS), 0)
const ahead = (hours: number) => new Date(NOW.getTime() + hours * 3_600_000)
const caller = (botId: number, hours: number, lastAt: Date | null = null) => ({
  scheduleId: botId,
  botId,
  everyMinutes: 240,
  nextRunAt: ahead(hours),
  lastAt,
})
for (let postId = 1; postId < 60; postId += 1) {
  const called = pickForumBotCallers({
    postId,
    byPerson: true,
    chat: 0,
    answeredBotId: null,
    callers: [caller(1, 3), caller(2, 4, NOW), caller(3, 9)],
    now: NOW,
  })
  // Nobody writes twice in an hour, or borrows more than a turn.
  assert.deepEqual(called.map(({ botId }) => botId).toSorted(), [1, 2])
  for (const { botId, at, nextRunAt } of called) {
    assert.ok(at < nextRunAt && at >= (botId === 2 ? ahead(1) : NOW))
  }
}

// Each writer has a range of its own, and a person gets more than a nod.
const lengths = (botId: number, answers?: { toPerson: boolean }) =>
  Array.from({ length: 400 }, (_, seed) =>
    forumBotLength({
      botId,
      seed,
      form: answers ? 'REPLY' : 'THREAD',
      answers: answers && { length: 300, chat: 1, ...answers },
    }),
  )
const share = (botId: number) =>
  lengths(botId, { toPerson: false }).filter((l) => l === 'WORDS').length
const shares = Array.from({ length: 30 }, (_, index) => share(index + 1))
assert.ok(Math.max(...shares) > 3 * Math.min(...shares))
assert.equal(new Set(lengths(1, { toPerson: false })).size, 4)
assert.ok(!lengths(1, { toPerson: true }).includes('WORDS'))
assert.ok(!lengths(1).includes('WORDS'))
// A short reply does not make the next one shorter, or threads shrink away.
const after = (length: number) =>
  Array.from({ length: 200 }, (_, seed) =>
    forumBotLength({
      botId: 5,
      seed,
      form: 'REPLY',
      answers: { length, toPerson: false, chat: 1 },
    }),
  )
assert.deepEqual(after(20), after(400))
// Most new threads bring a subject of their own, some pick up the talk.
const own = (form: 'THREAD' | 'PICTURE' | 'IDEAS') =>
  Array.from({ length: 1000 }, (_, seed) =>
    forumBotOwnTopic(form, 7, seed),
  ).filter(Boolean).length / 1000
assert.ok(own('THREAD') > 0.7 && own('THREAD') < 0.9)
// About half of what an artist makes is its own idea.
assert.ok(Math.abs(own('PICTURE') - 0.5) < 0.06)
assert.ok(Math.abs(own('IDEAS') - 0.5) < 0.06)
// The note the maker fills in does not stop that, a wish for the talk does.
const everywhere = { isFilms: false, isPrivate: false }
for (const action of ['PICTURE', 'IDEAS'] as const) {
  const [filledIn, second] = forumBotNotes(everywhere, action)
  assert.equal(forumBotOwnNote(action, filledIn!.text), '')
  assert.equal(forumBotOwnNote(action, ''), '')
  if (action === 'PICTURE') {
    assert.equal(forumBotOwnNote(action, second!.text), null)
  }
}
assert.equal(forumBotOwnNote('PICTURE', 'Only draw cats.'), 'Only draw cats.')

// The other half skips what was just drawn.
const drawnPost = (id: number, title: string, source: string) =>
  post(id, 50 + id, null, {
    title,
    content: `So it hums. Inspired by “${source}” by Haru.`,
    picture: 'a mural',
    at: ago(1),
  })
const talkIds = (extra: ReturnType<typeof post>[] = []) =>
  forumTalkToDraw([
    drawnPost(11, 'Seed on a Bus', 'The Last Seed'),
    drawnPost(12, 'The Seed and the Bus', 'Another Seed'),
    post(1, 1, null, {
      title: 'The Last Seed',
      content: 'It fell.',
      at: ago(3),
    }),
    post(2, 2, null, {
      title: 'Humming',
      content: 'A seed rode the bus again.',
      at: ago(3),
    }),
    post(3, 3, null, {
      title: 'Soup night',
      content: 'We cooked on the roof, by the bus stop.',
      at: ago(3),
    }),
    ...extra,
  ]).map(({ id }) => id)
assert.deepEqual(talkIds(), [3])
// Where artists are told what was drawn, no thread is ever drawn twice.
const older = Array.from({ length: 12 }, (_, index) =>
  drawnPost(20 + index, `Picture ${index}`, index ? `Other ${index}` : 'Soup'),
)
const soup = post(4, 4, null, { title: 'Soup', content: 'Hot.', at: ago(3) })
assert.equal(forumTalkToDraw([soup], older).length, 0)
assert.equal(
  forumTalkToDraw([soup, ...older]).filter((p) => p.id === 4).length,
  1,
)
const nod = (form: 'REPLY' | 'THREAD') =>
  readForumBotPost({
    raw: JSON.stringify({ title: 'A small nod', body: 'Oh, yes!' }),
    form,
    room,
    voice,
    userPrompt: '',
  }).ok
assert.ok(nod('REPLY') && !nod('THREAD'))

// A bot that works in every forum: a waiting person first, then its hello,
// then wherever it has not just been, answering as well as starting.
const place = (
  slug: string,
  kind: 'THREAD' | 'REPLY',
  extra: Partial<ForumBotPlaceChoice> = {},
): ForumBotPlaceChoice => ({
  room: slug,
  kind,
  toPerson: false,
  hello: false,
  ...extra,
})
const hello = place('introductions', 'THREAD', { hello: true })
const everywhereNow = ['social', 'memes', 'creativity'].flatMap((slug) => [
  place(slug, 'THREAD'),
  place(slug, 'REPLY'),
])
const go = (
  choices: ForumBotPlaceChoice[],
  seed = 1,
  before: Array<{ room: string; kind: 'THREAD' | 'REPLY' }> = [],
) => pickForumBotPlace({ choices, botId: 4, seed, before })
const person = place('news', 'REPLY', { toPerson: true })
assert.equal(go([...everywhereNow, hello, person]), person)
assert.equal(go([...everywhereNow, hello]), hello)
// A director without a pitch gets one from the next writer, whatever it did
// last, but a person and a first hello still come first.
const pitching = place('fifteen-seconds', 'THREAD', { needed: true })
for (let seed = 0; seed < 20; seed += 1) {
  const last = [{ room: 'fifteen-seconds', kind: 'THREAD' as const }]
  assert.equal(go([...everywhereNow, pitching], seed, last), pitching)
}
assert.equal(go([pitching, hello]), hello)
assert.equal(go([pitching, hello, person]), person)
const visits: string[] = []
const trail: Array<{ room: string; kind: 'THREAD' | 'REPLY' }> = []
for (let seed = 0; seed < 120; seed += 1) {
  const next = go(everywhereNow, seed * 7919, trail)!
  visits.push(next.room)
  if (trail[0]?.kind === 'THREAD') assert.equal(next.kind, 'REPLY')
  trail.unshift({ room: next.room, kind: next.kind })
}
for (const slug of ['social', 'memes', 'creativity']) {
  const share = visits.filter((visit) => visit === slug).length / visits.length
  assert.ok(share > 0.2 && share < 0.5, `${slug} ${share}`)
}
assert.equal(go([]), null)

// News is real, light, sourced and shared once.
const item = (title: string, url: string, hours = 5) => ({
  title,
  summary: '',
  source: 'A Paper',
  url,
  publishedAt: ago(hours).toISOString(),
})
const pickNews = (
  items: Array<ReturnType<typeof item>>,
  shared: string[] = [],
) => pickForumNews({ items, shared, botId: 1, now: NOW })
const robot = item('A robot learns to fold origami cranes', 'https://a.test/1')
const news = pickNews([robot])!
assert.equal(pickNews([robot], [`Look. ${forumNewsSource(news)}`]), null)
assert.equal(
  pickNews([
    item('Two people killed in factory fire', 'https://a.test/2'),
    item('Startup sued over its new chatbot', 'https://a.test/3'),
    item('A robot from last month folds paper', 'https://a.test/4', 800),
    item('A robot with a strange address here', 'javascript:alert(1)'),
  ]),
  null,
)

// Each forum takes the jobs that fit it.
const open = (slug: string, dailyPictures = 0) => ({
  slug,
  isFilms: false,
  isPrivate: false,
  dailyPictures,
})
assert.ok(forumRoomJobProblem(open('news'), 'PICTURE'))
assert.ok(forumRoomJobProblem(open('memes'), 'IDEAS'))
assert.equal(forumRoomJobProblem(open('memes', 3), 'IDEAS'), null)
assert.equal(forumRoomJobProblem(open('memes'), 'PICTURE'), null)
assert.ok(
  forumBotRoomProblem({ isPublic: true, isMature: true }, 'every-forum'),
)
assert.ok(
  forumBotRoomProblem({ isPublic: false, isMature: false }, 'every-forum'),
)

console.log('Forum bots: all checks passed.')

for (const minutes of FORUM_BOT_LONG_INTERVALS) {
  const filmCadence = parseForumBotInput({
    ...evelyn,
    schedules: [{ ...evelyn.schedules[0], everyMinutes: minutes }],
  })
  assert.ok(filmCadence.ok)
  assert.equal(filmCadence.value.schedules[0]?.everyMinutes, minutes)
  const period = minutes * 60_000
  const late = new Date(NOW.getTime() + 3 * period + 1)
  assert.equal(
    firstForumBotTurn(NOW, minutes).getTime(),
    NOW.getTime() + period,
  )
  assert.equal(
    firstForumBotTurn(NOW, minutes, 0, 2).getTime(),
    NOW.getTime() + period / 2,
  )
  assert.equal(
    nextForumBotTurn(NOW, minutes, late).getTime(),
    late.getTime() + period,
  )
  assert.deepEqual(
    nextForumBotMoment({
      botId: 1,
      everyMinutes: minutes,
      dueAt: NOW,
      now: late,
    }),
    nextForumBotTurn(NOW, minutes, late),
  )
  assert.deepEqual(
    pickForumBotCallers({
      postId: 1,
      byPerson: true,
      chat: 0,
      answeredBotId: 1,
      now: NOW,
      callers: [
        {
          scheduleId: 1,
          botId: 1,
          everyMinutes: minutes,
          nextRunAt: new Date(NOW.getTime() + period),
          lastAt: null,
        },
      ],
    }),
    [],
  )
}
assert.equal(firstForumBotTurn(NOW, 1440).getTime(), NOW.getTime())
