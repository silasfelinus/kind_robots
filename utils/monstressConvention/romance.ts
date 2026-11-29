/**
 * MONSTRIQUE side content: banter, friendships, consensual romances and the
 * MONSTRIQUE idol arcs (conductor projects/monstress-convention t-008).
 *
 * Everything here is optional. Nothing in this file adds evidence, topics,
 * items, gratitude or chapter progress, so no clue, ending or achievement
 * needed for completion can wait on it.
 *
 * - Banter: one short exchange per room, Iris and Norb plus whoever is in
 *   the room. General-safe; a few rooms have a flirtier mature variant that
 *   only plays with romance shown.
 * - Friendships: Iris hangs out with someone she has helped. General-safe,
 *   in both editions and with romance hidden; this is the alternate,
 *   nonsexual version of every romance beat.
 * - Romances (mature edition, romance shown): Iris is the only romancer and
 *   every beat is opt-in on both sides. Iris flirts; the other woman says
 *   no until she is ready, then asks; Iris answers yes or no. Saying no,
 *   or backing off to friends at any time, costs nothing. Norb is never a
 *   route: he only ever rebuffs.
 * - Idol arcs: short scrapbook arcs for the MONSTRIQUE stars met so far,
 *   earned through ordinary play in either edition.
 *
 * Like chapterTwo.ts, this module has no runtime import from prologue.ts.
 */
import type { CaseResult, CaseState } from './prologue'

function clone(state: CaseState): CaseState {
  const next: CaseState = {
    ...state,
    flags: [...state.flags],
    evidence: [...state.evidence],
    topics: [...state.topics],
    inventory: [...state.inventory],
    asked: [...state.asked],
    transcript: [...state.transcript],
    gratitude: { ...state.gratitude },
  }
  if (state.filed) next.filed = [...state.filed]
  if (state.deductions) next.deductions = [...state.deductions]
  return next
}
function done(state: CaseState, line: string): CaseResult {
  return {
    state: { ...state, transcript: [...state.transcript, line] },
    line,
    changed: true,
  }
}
function refuse(state: CaseState, line: string): CaseResult {
  return { state, line, changed: false }
}
function add(list: string[], value: string): void {
  if (!list.includes(value)) list.push(value)
}
function drop(list: string[], value: string): void {
  const index = list.indexOf(value)
  if (index >= 0) list.splice(index, 1)
}
const chapter = (state: CaseState): number => state.chapter ?? 1
const level = (state: CaseState, who: string): number =>
  state.gratitude[who] ?? 0

/** What a flirt gets when the player has hidden romance in Settings. */
export const ROMANCE_HIDDEN_LINE =
  'Romance & flirting is hidden in Settings. Everything in the case still works.'

// --- Banter ------------------------------------------------------------------

export interface Banter {
  id: string
  room: string
  /** General-safe, and what plays whenever romance is hidden. */
  line: string
  /** Mature edition with romance shown only: Iris flirts, Norb declines. */
  flirty?: string
}

export const BANTER: readonly Banter[] = [
  {
    id: 'banter-billboard',
    room: 'motel-exterior',
    line: 'Iris: That billboard has said REAWAKENED three times since I was born. Norb: Show business has no concept of a nap, Iris. Nothing famous is ever allowed to stay asleep.',
    flirty:
      'Iris: That billboard says REAWAKENED. You know what else could use reawakening, boss? Norb: My will to continue this conversation. Eyes on the motel.',
  },
  {
    id: 'banter-mint',
    room: 'front-office',
    line: 'Iris: Free mint? Norb: That mint has been in that bowl since 1979. It has seen two murders and a Tupperware party. Iris: It looks very fresh. Norb: It is very brave.',
  },
  {
    id: 'banter-ice',
    room: 'ice-alcove',
    line: 'Norb: Do not lick anything. Iris: I wasn’t going to. Norb: You were looking at the ice the way you look at a hot-dog roller. Iris: Lovingly? Norb: Hungrily.',
  },
  {
    id: 'banter-dubbing',
    room: 'balcony',
    line: 'Iris: Somebody’s TV is playing Beach Hex in French. Norb: I read lips, Iris. In every language, the werewolf is saying “my hair”.',
  },
  {
    id: 'banter-chair',
    room: 'investigators-room',
    line: 'Iris: Two suitcases, one bed, one chair. Who gets the bed? Norb: You do. I have disinfected the chair. The chair and I have an understanding.',
    flirty:
      'Iris: One bed, boss. Scandalous. Norb: There is the bed, there is the chair, and I have disinfected the chair. The chair and I are in a committed relationship, Iris. Please respect it.',
  },
  {
    id: 'banter-dolores',
    room: 'neighbor-room',
    line: 'Dolores: You two married? Iris: He’s my boss. Norb: She’s my employee. Dolores: That’s what Harold and I said. Forty-one years. Norb: That is not reassuring.',
  },
  {
    id: 'banter-carpet',
    room: 'odette-room',
    line: 'Violet: Mind the carpet, sweetie. That’s where I died. Odette: Where WE died, Violet. Even now you hog the credit. Norb, from the doorway: I will be minding the carpet from here.',
  },
  {
    id: 'banter-bandages',
    room: 'convention-center',
    line: 'Iris: Boss, a mummy just offered to sign my arm. Norb: Decline. Bandages are a surface. Iris: She called me darling. Norb: So is that.',
  },
  {
    id: 'banter-towels',
    room: 'drive-in',
    line: 'Iris: Full moon, surf on the screen, a drive-in. Norb: Sand in the speakers and gulls in the projector beam. I brought three towels: one to stand on, one to sit on and one for emotional support.',
    flirty:
      'Iris: Drive-in, full moon, back row. You know what happens at drive-ins, boss. Norb: Tetanus.',
  },
  {
    id: 'banter-1964',
    room: 'projection-booth',
    line: 'Iris: It smells like coffee and burning film. Norb: That is the smell of 1964, Iris. Everything was on fire and everyone was fine with it.',
  },
  {
    id: 'banter-hot-dog',
    room: 'snack-bar',
    line: 'Iris: That hot dog has been rolling since before I was born. Norb: It has achieved a kind of immortality. I respect it. I will not eat it.',
  },
  {
    id: 'banter-spiders',
    room: 'starlite-office',
    line: 'Iris: Nobody’s cleaned this desk since 1965. Norb: Sealed, silent and full of paperwork. My kind of office. Iris: And spiders. Norb: The spiders are filing.',
  },
  {
    id: 'banter-brain-jar',
    room: 'science-cinema',
    line: 'Iris: Giant ants, brains in jars. These lobby cards are gorgeous. Norb: The brain in the jar had the right idea, Iris. No hands, no handshakes, perfect hygiene.',
  },
  {
    id: 'banter-coils',
    room: 'francesca-lab',
    line: 'Iris: Don’t touch the Tesla coil, boss. Norb: You are telling ME not to touch something? Iris: I’m practising your lines. Norb: You have them backwards. You touch. I object.',
  },
  {
    id: 'banter-flamingo',
    room: 'brine-bottoms',
    line: 'Norb: There are two plastic flamingos, and one of them is looking at me. Iris: That one’s Earl’s. Norb: I know whose it is. I am asking why it is looking at me.',
  },
  {
    id: 'banter-coasters',
    room: 'laguna-trailer',
    line: 'Norb: Coasters on every surface. A woman after my own heart. Iris: You have a heart? Norb: It is on a coaster.',
  },
  {
    id: 'banter-bait',
    room: 'bait-shop',
    line: 'Iris: Fish sticks sold as gator bait. Norb: Which is the more honest packaging, Iris? Think about it. Iris: I’d really rather not.',
  },
  {
    id: 'banter-life-jackets',
    room: 'airboat-dock',
    line: 'Iris: Boss, you’re wearing two life jackets. We’re on the dock. Norb: A dock is a boat that has not admitted it yet.',
    flirty:
      'Iris: Two life jackets, boss? I could keep you afloat. Norb: You could keep yourself afloat, three metres away, facing the other direction.',
  },
  {
    id: 'banter-hot-water',
    room: 'gator-bait-bar',
    line: 'Iris: You ordered hot water. Norb: They put a lemon in it. I am leaving it there as a warning to others.',
  },
  {
    id: 'banter-free-drink',
    room: 'velvet-crypt',
    line: 'Norb: The bartender gave me a free drink because I “looked like I needed one”. Iris: Did you drink it? Norb: I adopted it. It sits beside me. We are both judging the mirror ball.',
  },
  {
    id: 'banter-wigs',
    room: 'crypt-dressing-room',
    line: 'Norb: Do not try on the wig. Iris: I would never. Norb: You are wearing the wig, Iris. Iris: ...It’s a good look, though. Norb: It is evidence.',
  },
  {
    id: 'banter-linen',
    room: 'couture-house',
    line: 'Iris: Boss, every gown in here costs more than the blog. Norb: Then do not breathe on them, Iris. Breath has a resale value of zero.',
  },
  {
    id: 'banter-shears',
    room: 'couture-atelier',
    line: 'Iris: She has a greasepaint for every skin on earth. Norb: And one for none. Iris: That’s the creepiest thing you’ve said all week. Norb: It is Tuesday.',
  },
  {
    id: 'banter-frames',
    room: 'mansion-parlour',
    line: 'Iris: No mirrors anywhere. How does she do her hair? Norb: By reputation, Iris. Everyone tells her it is perfect, and it would be unwise to say otherwise.',
    flirty:
      'Iris: No mirrors, boss. Nobody would see us. Norb: I would see us, Iris. I have a very good memory and a very low tolerance.',
  },
  {
    id: 'banter-popcorn',
    room: 'mansion-screening',
    line: 'Iris: A private cinema and no popcorn. Norb: Popcorn is a communal hand-to-mouth activity conducted in the dark. It is the most dangerous food there is.',
  },
  {
    id: 'banter-wardrobes',
    room: 'mansion-vanity',
    line: 'Iris: She kept everything. Every century. Norb: So do I, Iris. Mine are receipts.',
  },
  {
    id: 'banter-towel',
    room: 'hot-tub',
    line: 'Iris: You’re standing on a towel next to a hot tub. That’s almost a pool party. Norb: It is the opposite of a pool party. It is a pool vigil.',
    flirty:
      'Iris: Water’s warm, boss. Room for one more. Norb: There is room for one more because everyone who has been in there has partially dissolved.',
  },
  {
    id: 'banter-lanyard',
    room: 'exhibit-hall',
    line: 'Iris: Sixty years of Monstrique under one roof, boss. Norb: Sixty years of Monstrique under one roof and one ventilation system, Iris. I am breathing through the lanyard.',
  },
  {
    id: 'banter-mime',
    room: 'next-stage',
    line: 'Iris: She’s miming to somebody else’s voice. Norb: Half this city is, Iris. She is merely honest about the equipment.',
  },
  {
    id: 'banter-sticky',
    room: 'pack-dive-bar',
    line: 'Iris: You’re standing on a napkin. Norb: I am standing on four napkins, Iris, in a cross-hatch. It is the only engineering this bar has ever seen.',
    flirty:
      'Iris: Slow song, boss. Dance with me. Norb: I would sooner dance with the floor, Iris, and I have seen the floor.',
  },
  {
    id: 'banter-drain',
    room: 'sewer-tunnel',
    line: 'Norb: I want it on the record that I came down the ladder last and touched nothing but my own sleeves. Iris: Noted, boss. Norb: In ink, Iris.',
  },
  {
    id: 'banter-encore',
    room: 'sewer-dressing-room',
    line: 'Iris: She’s been performing to an empty chair for sixty years. Norb: So have I, Iris. Mine is called a comments section.',
    flirty:
      'Iris: Candlelight, a spotlight and a gramophone. Romantic, boss. Norb: It is a sewer, Iris, with a lighting budget.',
  },
  {
    id: 'banter-whoopee',
    room: 'hex-giggles',
    line: 'Iris: Whoopee cushion, boss? Norb: I have stood very still on that square of linoleum for four minutes, Iris, because I can hear three of them breathing.',
  },
  {
    id: 'banter-beads',
    room: 'hex-giggles-back',
    line: 'Norb: Every bead in that curtain has been touched by every customer since 1971. I came through it backwards with my eyes shut. Iris: You walked into the sewing machine. Norb: Sterilely.',
    flirty:
      'Iris: Cosy back here, boss. Just us and a wig. Norb: And a telephone that has heard everything ever said in this city, Iris. Behave accordingly.',
  },
  {
    id: 'banter-crypt',
    room: 'mansion-crypt',
    line: 'Iris: You okay down here, boss? Norb: It is a cellar full of earth, candles and a woman who sleeps in a box, Iris. It is the cleanest room we have been in all week.',
  },
]

/** Chapter One's banter: hearing all of it is the rebuff gag's alternate. */
export const CHAPTER_ONE_BANTER = BANTER.filter((banter) =>
  [
    'motel-exterior',
    'front-office',
    'ice-alcove',
    'balcony',
    'investigators-room',
    'neighbor-room',
    'odette-room',
    'convention-center',
  ].includes(banter.room),
).map((banter) => banter.id)

export function banterWaiting(state: CaseState): Banter | null {
  return (
    BANTER.find(
      (banter) =>
        banter.room === state.room && !state.flags.includes(banter.id),
    ) ?? null
  )
}

export function playBanter(state: CaseState, romance: boolean): CaseResult {
  const banter = banterWaiting(state)
  if (!banter)
    return refuse(
      state,
      'Norb: We have covered this room, Iris. Thoroughly. Twice.',
    )
  const next = clone(state)
  add(next.flags, banter.id)
  return done(next, romance && banter.flirty ? banter.flirty : banter.line)
}

// --- Friendships ---------------------------------------------------------------

export interface Friendship {
  flag: string
  /** The hotspot Iris hangs out with. */
  target: string
  name: string
  ready: (state: CaseState) => boolean
  notYet: string
  line: string
  again: string
}

export const FRIENDSHIPS: readonly Friendship[] = [
  {
    flag: 'friend-violet',
    target: 'violet-ghost',
    name: 'Violet Wisp',
    ready: (state) => level(state, 'violet') >= 2,
    notYet:
      'Violet: Square my night first, honey. My fangs are somewhere they shouldn’t be, and nobody has paid me. Then we can be friends.',
    line: 'Violet: Fangs back, fee paid. You’re good people, Quill. Sit. She teaches Iris three ways to spot a cop in a motel lobby, a fourth way to spot an agent and the only way to get gin out of a rented cape. Odette: She never taught ME anything. Violet: You never tipped.',
    again: 'Violet: Same time tomorrow? I’m not going anywhere. Literally.',
  },
  {
    flag: 'friend-odette',
    target: 'odette-ghost',
    name: 'Odette Harker',
    ready: (state) => state.evidence.includes('harker-file'),
    notYet:
      'Odette: Friendship is a retainer, darling. Earn one. Ask me about my files first.',
    line: 'Odette: Sit, darling. Career advice, free, which is a first. Never sign anything in a motel, never trust a sequel and never let anybody else own your face. Violet: She owned everybody’s face. Odette: Which is how I know.',
    again:
      'Odette: That was my free consultation, darling. The next one is ten percent.',
  },
  {
    flag: 'friend-cleo',
    target: 'mummy-actress',
    name: 'Cleo Pappatra',
    ready: (state) => state.topics.includes('idol-schedule'),
    notYet:
      'Cleo: Introductions first, darling. Say hello like a person, then we can be friends like people.',
    line: 'Cleo signs a headshot for Iris in hieroglyphs and, underneath, in plain English: TO IRIS, WHO ASKED. Cleo: Everybody wants the autograph, darling. Nobody asks what the job was like. It was sixty years of being told I was too old by people who were born yesterday.',
    again: 'Cleo: One headshot per fan, darling. I am a legend, not a printer.',
  },
  {
    flag: 'friend-francesca',
    target: 'francesca',
    name: 'Francesca Stein',
    ready: (state) => state.flags.includes('invoice-returned'),
    notYet:
      'Francesca: I do not make friends, Miss Quill. I make props. Bring me something that proves I made them, and we will see.',
    line: 'Francesca switches off one Tesla coil, which is how she says sit down. She shows Iris the sketchbook: the knives, the moon-buggy, the breakaway coffin, every page signed F. STEIN. Francesca: Sixty years, and you are the first person who asked to see the drawings instead of the girls.',
    again:
      'Francesca: You have seen the sketchbook. Nobody sees it twice. That is a rule I just made.',
  },
  {
    flag: 'friend-laguna',
    target: 'laguna',
    name: 'Laguna Brine',
    ready: (state) => state.flags.includes('records-hosed'),
    notYet:
      'Laguna: Sugar, you can sit on my porch when my gold records shine. Right now they’re wearing fifty years of gator mud.',
    line: 'Laguna hands Iris a fish stick and plays the first verse of Lagoon Lullaby on a guitar balanced on her belly, the way she wrote it in 1974, before anybody turned it around. Fireflies come in on the chorus. Norb, on his towel, very quietly, hums along.',
    again:
      'Laguna: One song a night, sugar. The kids need their sleep and so does Earl’s flamingo.',
  },
  {
    flag: 'friend-delta',
    target: 'delta',
    name: 'Delta Brine',
    ready: (state) => level(state, 'delta') >= 1,
    notYet:
      'Delta: Boudreaux’s been sulking all week. Make him happy and I might sit down with you. Might.',
    line: 'Delta sits on an upturned bait bucket and shows Iris how to tell a gator’s mood by its eyebrows. Delta: Boudreaux’s happy. Look at him. That’s the happiest that eyebrow gets. Iris: He doesn’t have eyebrows. Delta: Not with that attitude.',
    again:
      'Delta: Lesson’s over, city girl. The next one costs a box of fish sticks.',
  },
  {
    flag: 'friend-cherie',
    target: 'cherie',
    name: 'Cherie Brine',
    ready: (state) => level(state, 'cherie') >= 1,
    notYet:
      'Cherie: Take my picture sometime, under the gator, and then we’ll be best friends. That’s how it works out here.',
    line: 'Cherie slides into the booth with two root beers and the whole family album. Cherie: That’s Mama in 1974. That’s Delta’s first gator. That’s me winning Miss Brine Bottoms. Iris: There were two contestants. Cherie: And I beat her, didn’t I?',
    again:
      'Cherie: You’ve seen the album, sugar. There’s a cover charge for the sequel.',
  },
  {
    flag: 'friend-vespa',
    target: 'vespa',
    name: 'Dr. Vespa Vane',
    ready: (state) => level(state, 'vespa') >= 1,
    notYet:
      'Vespa: Friends? Sweetie, friends look me in the eye. Everybody looks at my ear. I don’t have ears.',
    line: 'Vespa sits on the edge of the tub and tells Iris the whole history of television in eleven minutes, with diagrams drawn in the steam. Vespa: And that, sweetie, is why every chat show has a fern. Nobody knows. I know.',
    again:
      'Vespa: Lecture’s over, sweetie. Next one airs Thursday at four in the morning.',
  },
  {
    flag: 'friend-blobzo',
    target: 'blobzo',
    name: 'Blobzo',
    ready: (state) => level(state, 'blobzo') >= 1,
    notYet:
      'Blobzo: Friends? Yes! Oh, but I keep running into the filter. If I could just hold still for one night...',
    line: 'Blobzo films Iris for her cooking channel: Monster Mash, Episode 400, Motel Ice Sorbet. It is a cup of ice. It gets two million views by morning. Blobzo: You’re a natural! Norb is in the back of every shot, holding very still.',
    again: 'Blobzo: Episode 401 isn’t written yet! Come back when it is!',
  },
  {
    flag: 'friend-draculina',
    target: 'draculina',
    name: 'The Countess',
    ready: (state) => level(state, 'draculina') >= 1,
    notYet:
      'The Countess: Friends, darling? I have three hundred years of those in the cellar. Show me something I haven’t seen. Myself, for instance.',
    line: 'The Countess pins the photograph to the very middle of her corkboard, among forty years of empty chairs, and spends a whole minute just looking at it. The Countess: Do you know, darling, I have a perfectly sweet face. Nobody ever told me. They were all too frightened. You weren’t.',
    again:
      'The Countess: Once is a friendship, darling. Twice is a fan club, and I have one of those.',
  },
  {
    flag: 'friend-siobhan',
    target: 'siobhan',
    name: 'Siobhan MacRae',
    ready: (state) => level(state, 'siobhan') >= 1,
    notYet:
      'Siobhan: Pals? Aye, maybe, hen. Once I’ve got something of my own to play you.',
    line: 'Siobhan teaches Iris the chords to the Pack’s first single on the battered guitar, three of them, all wrong in the right way. They play it twice to an empty bar. Norb taps one gloved finger on his napkin, exactly on the beat.',
    again: 'Siobhan: Lesson two’s Thursday, hen. Bring plasters.',
  },
  {
    flag: 'friend-nyx',
    target: 'nyx',
    name: 'Nyx Sable',
    ready: (state) => level(state, 'nyx') >= 1,
    notYet:
      'Nyx: Friends? I don’t have friends, darling. I have a rehearsal schedule. Give me a reason to make room in it.',
    line: 'Nyx walks Iris through the second-chorus choreography, eight counts, slowly, until Iris hits every mark. Nyx: Good. Now miss the last one. On purpose. That’s where the fun is. I learned that from somebody.',
    again: 'Nyx: Eight counts a night, darling. More is showing off.',
  },
  {
    flag: 'friend-albina',
    target: 'albina',
    name: 'Albina “Allie Gator”',
    ready: (state) => level(state, 'albina') >= 1,
    notYet:
      'Albina: Friends, darling? A star has an audience. Show me you are an audience first.',
    line: 'Albina teaches Iris how to take a bow: the hand, the sweep, the drop, the pause just long enough to make them wonder. They take it together to the gramophone’s applause. Norb, in the doorway, bows from the neck, once, and will deny it.',
    again:
      'Albina: One bow a night, darling. Two is an encore, and an encore must be earned.',
  },
]

export function friendshipFor(target: string): Friendship | null {
  return FRIENDSHIPS.find((friend) => friend.target === target) ?? null
}

/** Hanging out: Iris only, never a clue, never a gate. */
export function hangOut(state: CaseState, target: string): CaseResult | null {
  const friend = friendshipFor(target)
  if (!friend) return null
  if (state.actor === 'nico')
    return refuse(
      state,
      'Norb: I do not “hang out”, Iris. I stand near, at a sanitary distance.',
    )
  if (state.flags.includes(friend.flag)) return refuse(state, friend.again)
  if (!friend.ready(state)) return refuse(state, friend.notYet)
  const next = clone(state)
  add(next.flags, friend.flag)
  return done(next, friend.line)
}

// --- Romances (mature edition, romance shown) ----------------------------------

export interface RomanceBeat {
  /** The flag the beat sets once Iris says yes. */
  id: string
  title: string
  /** The scrapbook keepsake the beat unlocks. */
  keepsake: string
  ready: (state: CaseState) => boolean
  /** The other woman says no, or not yet. */
  notYet: (state: CaseState) => string
  /** She asks; nothing happens until Iris answers. */
  offer: string
  yesLabel: string
  yes: string
  /** Iris says no: no penalty, and the offer can come round again. */
  no: string
}

export interface RomanceArc {
  target: string
  name: string
  ghost: boolean
  beats: RomanceBeat[]
  after: string
  /** Said before her answer, e.g. a jealous ghost's aside. */
  aside?: (state: CaseState) => string
  backOff: string
  resume: string
  waiting: string
}

const ODETTE_JEALOUS = (state: CaseState): string =>
  state.flags.includes('ghost-kiss')
    ? 'Odette: Oh, she gets a kiss and I get a murder. Typical. '
    : ''

export const ROMANCE_ARCS: readonly RomanceArc[] = [
  {
    target: 'violet-ghost',
    name: 'Violet Wisp',
    ghost: true,
    beats: [
      {
        id: 'ghost-kiss',
        title: 'A Cold Kiss',
        keepsake: 'cold-kiss',
        ready: (state) => level(state, 'violet') >= 2,
        notYet: (state) =>
          level(state, 'violet') === 1
            ? 'Violet: You’re sweet. Square the rest of my night, and maybe I’ll show you why I charge what I charge.'
            : 'Violet: Honey, I’m off the clock AND dead. That’s two reasons.',
        offer:
          'Violet: Fangs back, fee paid. So. You keep looking at my mouth, Quill. Do you want to kiss a ghost, or not? Your call. Either answer is fine by me.',
        yesLabel: 'Kiss her',
        yes: 'Violet: Come here, you. The kiss is cold as the ice machine and twice as loud. When Iris opens her eyes her lips are numb, Odette is clapping sarcastically, and Norb is in the hallway, facing the wall.',
        no: 'Iris: Not tonight. Violet: Suit yourself, sweetie. Offer stands. I’m not going anywhere. Literally.',
      },
      {
        id: 'violet-after-hours',
        title: 'After Hours',
        keepsake: 'romance-violet-after-hours',
        ready: (state) =>
          state.flags.includes('ghost-kiss') && chapter(state) >= 2,
        notYet: () =>
          'Violet: One kiss and you think you know me? Come back when you’ve got another chapter in you, Quill.',
        offer:
          'Violet: Odette’s sulking in the mirror and even the ice machine’s gone quiet. Stay after the lights go out? No charge. First time in my life I’ve said that. You can say no.',
        yesLabel: 'Stay',
        yes: 'Iris kicks off her boots. The neon outside buzzes, the lights go out, and the ice machine clanks twice. Nobody in Room 205 notices. In the morning Odette has hung a DO NOT DISTURB sign on the mirror, and Norb has slept in the car.',
        no: 'Iris: I’d better not. Violet: Smart girl. Gin’s on the dresser if you change your mind. It’ll keep. So will I.',
      },
    ],
    after: 'Violet: Same time tomorrow? I’m not going anywhere. Literally.',
    backOff:
      'Iris: Violet, I think we’re better as friends. Violet: Honey, I’ve heard that from cops, clients and one priest. You’re the first who meant it nicely. Friends.',
    resume: 'Violet: Back again? Good. ',
    waiting:
      'Violet: Still waiting on an answer, sweetie. Yes, no or later are all fine.',
  },
  {
    target: 'odette-ghost',
    name: 'Odette Harker',
    ghost: true,
    beats: [
      {
        id: 'odette-toast',
        title: 'A Toast to the Client',
        keepsake: 'romance-odette-toast',
        ready: (state) => state.evidence.includes('harker-file'),
        notYet: () =>
          'Odette: Darling, I represent girls like you. I don’t date them.',
        offer:
          'Odette: Pour me a gin I can’t drink and tell me I’m still the most dangerous woman in Midnight City. Or don’t. I’ve been turned down by better, darling, and I had them all erased.',
        yesLabel: 'Pour the gin',
        yes: 'Iris pours two fingers of gin into the toothbrush glass and toasts the mirror. Odette: You’re wasted on Norb’s payroll, darling. The mirror fogs where she leans close, and for a second her hand is almost warm. Violet: Unbelievable.',
        no: 'Iris: Not my type of client. Odette: Darling, nobody is my type of client. That’s why I’m so good at it.',
      },
      {
        id: 'odette-waltz',
        title: 'The Last Waltz at the Last Call',
        keepsake: 'romance-odette-waltz',
        ready: (state) =>
          state.flags.includes('odette-toast') && chapter(state) >= 2,
        notYet: () =>
          'Odette: One drink, darling, not a contract. Come back when the case has moved.',
        offer:
          'Odette: Somebody in 204 is playing something slow through the wall. I was a terror at the 1974 wrap party. One dance? I’ll lead. I always lead.',
        yesLabel: 'Dance',
        yes: 'Odette leads. Her hands are cold and her steps are perfect, and halfway round the bed she stops being smarmy and just dances. The song ends. The lights flicker out, which Odette insists was not her. Norb, from the balcony, knocks once with his elbow and goes back to his car.',
        no: 'Iris: I don’t dance with clients. Odette: Wise. The last girl who did is in the mirror next to me.',
      },
    ],
    aside: ODETTE_JEALOUS,
    after:
      'Odette: Darling, one waltz is a romance. Two is a franchise. Find my killer.',
    backOff:
      'Iris: Let’s keep this professional, Odette. Odette: Professional? Darling, I invented professional. Then I took ten percent of it.',
    resume: 'Odette: Changed your mind? Everyone does. ',
    waiting:
      'Odette: I asked you a question, darling. Yes or no. I accept both. I invoice for neither.',
  },
  {
    target: 'francesca',
    name: 'Francesca Stein',
    ghost: false,
    beats: [
      {
        id: 'francesca-spark',
        title: 'Every Coil at Once',
        keepsake: 'romance-francesca-spark',
        ready: (state) => level(state, 'francesca') >= 1,
        notYet: () =>
          'Francesca: I have been reassembled four times and courted by two of the Universal monsters. You will need more than eyelashes.',
        offer:
          'Francesca: You kept my invoice. Nobody keeps my invoices. She pulls her goggles down. Francesca: I am going to kiss you, Miss Quill, unless you would rather I did not. Say which.',
        yesLabel: 'Kiss her',
        yes: 'Francesca kisses Iris like she is testing a circuit. Every Tesla coil in the lab arcs at once, the lights blow, and in the dark Norb says, very clearly, I am standing inside the robot costume.',
        no: 'Iris: Rain check? Francesca: Granted. I have waited sixty years for credit. I can wait for a kiss.',
      },
    ],
    after:
      'Francesca: Again? My fuses cost money, Miss Quill. Come back after the midnight show.',
    backOff:
      'Iris: Friends, Francesca? Francesca: Colleagues. It is warmer than it sounds. I married a projector for less.',
    resume: 'Francesca: You are back. Good. ',
    waiting:
      'Francesca: The coils are warming up, Miss Quill. Yes or no, either is a result.',
  },
  {
    target: 'delta',
    name: 'Delta Brine',
    ghost: false,
    beats: [
      {
        id: 'delta-spin',
        title: 'Donuts in the Cypress',
        keepsake: 'romance-delta-spin',
        ready: (state) => level(state, 'delta') >= 1,
        notYet: () =>
          'Delta: You’re a lot, sugar. Boudreaux’s been sulking all week. Make him happy and I might smile. Might.',
        offer:
          'Delta looks at Iris for a long, flat moment. Delta: You fed my gator. You want a ride? Not a tour. A ride. You can say no. Folks do.',
        yesLabel: 'Take the ride',
        yes: 'Delta takes Iris out on the airboat and lets her hold the stick, and they spin donuts through the cypress until the fan coughs out and they drift laughing into the reeds. From the dock, in two life jackets, Norb counts alligators out loud to give them privacy.',
        no: 'Iris: Not today. Delta: Suit yourself. Boat’ll be here. So will I. So will he. She nods at Boudreaux.',
      },
    ],
    after:
      'Delta: Once round the bayou is a date. Twice is a tour, and tours cost twenty dollars.',
    backOff:
      'Iris: Can we just be friends, Delta? Delta: We were never gonna be anything else in daylight, sugar. Friends.',
    resume: 'Delta: Huh. You’re back. ',
    waiting: 'Delta: Ride or no ride, city girl? Either’s fine.',
  },
  {
    target: 'cherie',
    name: 'Cherie Brine',
    ghost: false,
    beats: [
      {
        id: 'cherie-kiss',
        title: 'Frosted Pink',
        keepsake: 'romance-cherie-kiss',
        ready: (state) => level(state, 'cherie') >= 1,
        notYet: () =>
          'Cherie: Ooh, a city girl. You’re cute, but I don’t kiss anybody who hasn’t seen my good side. Take my picture sometime. Under the gator.',
        offer:
          'Cherie: You made me look like a star. Can I kiss you? Big one, all lipstick. You can say no, I won’t cry. Much.',
        yesLabel: 'Kiss her',
        yes: 'Cherie plants a big pink kiss on Iris that leaves frosted lipstick and one gill-frill hair behind. The neon gator sign pops a tube in sympathy. Outside, Norb is sitting in the truck with the windows up.',
        no: 'Iris: Maybe later, Cherie. Cherie: Later’s fine! It’s always last call. I’ll save you a booth.',
      },
    ],
    after:
      'Cherie: Again? Honey, I got tables. Come back at last call. It’s always last call.',
    backOff:
      'Iris: Friends, Cherie? Cherie: Best friends! Friends get the Laguna Platter half price.',
    resume: 'Cherie: You came back! ',
    waiting: 'Cherie: Well? I asked first. Yes, no, it’s all good, sugar.',
  },
  {
    target: 'vespa',
    name: 'Dr. Vespa Vane',
    ghost: false,
    beats: [
      {
        id: 'tub-dip',
        title: 'The Losers’ Lounge',
        keepsake: 'romance-tub-dip',
        ready: (state) => level(state, 'vespa') >= 1,
        notYet: () =>
          'Vespa: You’re cute, sweetie, but you keep looking at my antenna. Look me in the eye. Any of them.',
        offer:
          'Vespa: You held my eye. Nobody does that. The water’s perfect and Blobzo has promised to stay at her end. Get in? Yes or no, sweetie, I’ll survive either.',
        yesLabel: 'Get in',
        yes: 'Iris kicks off her boots and slides into the steam between a fly woman and a slime woman, which is, she will later write, the best seat in Midnight City. Vespa’s hand finds hers under the bubbles. Blobzo turns the whole tub pink and giggles. Behind them, on a towel, Norb faces the fence with great dignity until the patio lights go out.',
        no: 'Iris: Not tonight. Vespa: Then you sit on the edge and I’ll tell you about television. That’s nearly as hot.',
      },
    ],
    after:
      'Vespa: Again, sweetie? I’m a cold-blooded woman in hot water. Give me a minute.',
    backOff:
      'Iris: Friends, Vespa? Vespa: Friends, sweetie. I’ll see you on channel nine at four a.m.',
    resume: 'Vespa: Back again, sweetie? ',
    waiting: 'Vespa: In or out, sweetie? Either is lovely.',
  },
  {
    target: 'draculina',
    name: 'The Countess',
    ghost: false,
    beats: [
      {
        id: 'countess-matinee',
        title: 'A Private Matinee',
        keepsake: 'romance-countess-matinee',
        ready: (state) => level(state, 'draculina') >= 1,
        notYet: () =>
          'The Countess: Darling, you’re adorable, and so is a puppy. Show me something I haven’t seen in a very long time, and then we’ll talk.',
        offer:
          'The Countess: You took my picture, darling, and I looked lovely. Come and watch an old picture with me in the screening room. Just us, the velvet seats and 1964. You may say no. People so rarely do.',
        yesLabel: 'Watch with her',
        yes: 'The screening room goes dark. A 1964 surf picture flickers on the screen, and in it a beach umbrella talks in a voice Iris knows. The Countess rests her head on Iris’s shoulder, cold and weightless, and laughs at every one of her own lines. The reel runs out. Somewhere in the house, Norb is standing in a cupboard with the light on.',
        no: 'Iris: Not tonight. The Countess: Darling, nobody has said no to me since 1890. It’s thrilling. Do it again sometime.',
      },
    ],
    after:
      'The Countess: One matinee a night, darling. I am a classic, not a marathon.',
    backOff:
      'Iris: Friends? The Countess: Friends, darling. I keep all my friends. Ask the cellar.',
    resume: 'The Countess: You came back, darling. They always do. ',
    waiting: 'The Countess: I asked you something, darling. Yes or no.',
  },
  {
    target: 'siobhan',
    name: 'Siobhan MacRae',
    ghost: false,
    beats: [
      {
        id: 'kennel-encore',
        title: 'After Closing at the Kennel',
        keepsake: 'romance-kennel-encore',
        ready: (state) => level(state, 'siobhan') >= 1,
        notYet: () =>
          'Siobhan: You’re a cheeky one, hen, I like that. But I’ve no got my voice back yet. Ask me when I’m singing for myself.',
        offer:
          'Siobhan: Bar shuts at four. Stay after? Just you, me, the amp and one song I’ve never played for anybody. You can say no, hen. I’ll still play it.',
        yesLabel: 'Stay after closing',
        yes: 'The bartender flips the sign and leaves them the keys. Siobhan plays the song she never played for anybody, sitting on the edge of the little stage, and Iris sits close enough to feel the amp hum. The last chord rings out. So does the disco ball’s last working light. Outside on the steps, Norb has been holding the door shut for an hour so nobody else would walk in.',
        no: 'Iris: Not tonight. Siobhan: Then come back for the matinee, hen. I play it better sober anyway.',
      },
    ],
    after:
      'Siobhan: Again? Hen, I’ve only got the one song I’ve never played anybody.',
    backOff:
      'Iris: Friends, Siobhan? Siobhan: Pals, hen. The best kind. The kind that brings plasters.',
    resume: 'Siobhan: Back for more, hen? ',
    waiting: 'Siobhan: Well? Stay or go, hen. Either’s braw.',
  },
  {
    target: 'nyx',
    name: 'Nyx Sable',
    ghost: false,
    beats: [
      {
        id: 'panther-waltz',
        title: 'The Waltz Nobody Could Follow',
        keepsake: 'romance-panther-waltz',
        ready: (state) => level(state, 'nyx') >= 1,
        notYet: () =>
          'Nyx: Precision, darling. You flirt like you dance: eagerly, and a little early. Earn the next count.',
        offer:
          'Nyx: I choreographed a waltz in 2017 that nobody could follow. Siobhan tried once and stood on my tail. Would you like to try? Yes or no, darling. Both are steps.',
        yesLabel: 'Take her hand',
        yes: 'Nyx leads. Iris follows badly, then less badly, then not badly at all, round and round the sticky floor while the jukebox plays a slow song it has no right to play. On the last turn Nyx’s tail curls round Iris’s ankle, deliberately. Across the bar, Siobhan pretends not to watch, and Norb stands on his four napkins like a man guarding a border.',
        no: 'Iris: Not tonight. Nyx: Then watch. Watching is half of choreography.',
      },
    ],
    after: 'Nyx: Once is a waltz, darling. Twice is a rehearsal.',
    backOff: 'Iris: Friends? Nyx: Colleagues. It’s warmer than it sounds.',
    resume: 'Nyx: Back on the count, darling? ',
    waiting: 'Nyx: Yes or no, darling. The jukebox is waiting.',
  },
]

export function romanceArcFor(target: string): RomanceArc | null {
  return ROMANCE_ARCS.find((arc) => arc.target === target) ?? null
}

export const ROMANCE_BEATS: readonly RomanceBeat[] = ROMANCE_ARCS.flatMap(
  (arc) => arc.beats,
)

const offerFlag = (beat: RomanceBeat): string => 'offer-' + beat.id
const pausedFlag = (arc: RomanceArc): string => 'romance-paused-' + arc.target

function pendingOffer(state: CaseState, arc: RomanceArc): RomanceBeat | null {
  return arc.beats.find((beat) => state.flags.includes(offerFlag(beat))) ?? null
}

function started(state: CaseState, arc: RomanceArc): boolean {
  return (
    state.flags.includes('flirted-' + arc.target) ||
    arc.beats.some(
      (beat) =>
        state.flags.includes(beat.id) || state.flags.includes(offerFlag(beat)),
    )
  )
}

/**
 * A flirt with a romanceable woman (Iris only; prologue.ts has already
 * refused Norb and the hidden-romance setting). `answer` is Iris's reply to
 * an offer: `yes`, `no` or `back-off`.
 */
export function romanceFlirt(
  state: CaseState,
  arc: RomanceArc,
  answer?: string,
): CaseResult {
  const offer = pendingOffer(state, arc)
  const next = clone(state)
  if (answer === 'yes' || answer === 'no') {
    if (!offer)
      return refuse(state, 'Nobody has asked Iris anything yet. Flirt first.')
    drop(next.flags, offerFlag(offer))
    if (answer === 'no') return done(next, offer.no)
    add(next.flags, offer.id)
    return done(next, offer.yes)
  }
  if (answer === 'back-off') {
    if (!started(state, arc))
      return refuse(state, 'Iris: Nothing to back off from. Yet.')
    for (const beat of arc.beats) drop(next.flags, offerFlag(beat))
    add(next.flags, pausedFlag(arc))
    return done(next, arc.backOff)
  }
  if (answer) return refuse(state, 'Iris can say yes, no, or back off.')
  add(next.flags, 'flirted-' + arc.target)
  const resumed = next.flags.includes(pausedFlag(arc))
  drop(next.flags, pausedFlag(arc))
  const prefix = (resumed ? arc.resume : '') + (arc.aside?.(state) ?? '')
  if (offer) return done(next, prefix + arc.waiting)
  const beat = arc.beats.find((entry) => !next.flags.includes(entry.id))
  if (!beat) return done(next, prefix + arc.after)
  if (!beat.ready(next)) return done(next, prefix + beat.notYet(next))
  add(next.flags, offerFlag(beat))
  return done(next, prefix + beat.offer)
}

export interface RomanceChoice {
  answer: 'yes' | 'no' | 'back-off'
  label: string
}

/** The answers Iris can give a woman right now (none when romance is hidden). */
export function romanceChoices(
  state: CaseState,
  target: string,
  romance: boolean,
): RomanceChoice[] {
  const arc = romanceArcFor(target)
  if (!romance || !arc || state.actor !== 'iris') return []
  const offer = pendingOffer(state, arc)
  const choices: RomanceChoice[] = offer
    ? [
        { answer: 'yes', label: offer.yesLabel },
        { answer: 'no', label: 'Not tonight' },
      ]
    : []
  if (started(state, arc) && !state.flags.includes(pausedFlag(arc)))
    choices.push({ answer: 'back-off', label: 'Just friends' })
  return choices
}

/**
 * Flags only the mature edition's romances can set. The general account
 * slot refuses a save that carries any of them.
 */
export function isRomanceFlag(flag: string): boolean {
  return (
    ROMANCE_BEATS.some((beat) => beat.id === flag) ||
    flag.startsWith('offer-') ||
    flag.startsWith('romance-paused-') ||
    flag.startsWith('flirted-')
  )
}

/** Keepsake moments a case has earned: mature edition, romance shown. */
export function romanceKeepsakes(state: CaseState): string[] {
  return ROMANCE_BEATS.filter((beat) => state.flags.includes(beat.id)).map(
    (beat) => beat.keepsake,
  )
}

export function isRomanceKeepsake(id: string): boolean {
  return ROMANCE_BEATS.some((beat) => beat.keepsake === id)
}

/**
 * Lines that change when romance is hidden: the same action, the same flags,
 * a friendlier line.
 */
export const ROMANCE_HIDDEN_LINES: Record<string, string> = {
  'use:convertible':
    'Iris climbs into the back seat and pats the cracked leather. Iris: Drive-in, back row, a convertible. Best seat in the house, boss. Norb: I am waiting by the speaker post. The speaker post has been disinfected by sixty years of salt air.',
}

// --- MONSTRIQUE idol arcs ------------------------------------------------------

export interface IdolCard {
  id: string
  stage: string
  title: string
  text: string
  hint: string
  earned: (state: CaseState) => boolean
}

export interface IdolArc {
  id: string
  name: string
  era: string
  cards: IdolCard[]
}

/**
 * One short arc per MONSTRIQUE star met so far (FRANCHISE-HISTORY.md), each
 * card a scrapbook keepsake in both editions. Cleo's encore, her 1986
 * billing, belongs to Chapter Four and is added there.
 */
export const IDOL_ARCS: readonly IdolArc[] = [
  {
    id: 'cleo',
    name: 'Cleo Pappatra',
    era: 'Beach Hex, 1964 · Night Creatures “sabbatical”, 1986 · back in 2006',
    cards: [
      {
        id: 'idol-cleo-then',
        stage: 'Then',
        title: 'The Mummy Who Stayed',
        text: 'Hired in 1964 the year they cut Francesca, wrapped in gold lamé for the Beach Hex sleeve. In 1986 the franchise announced a “fashion sabbatical”. She came back in 2006 and outlasted everyone who announced it.',
        hint: 'Say hello at the convention signing table.',
        earned: (state) => state.topics.includes('idol-schedule'),
      },
      {
        id: 'idol-cleo-now',
        stage: 'Now',
        title: 'To Iris, Who Asked',
        text: 'A headshot signed in hieroglyphs and plain English. “Everybody wants the autograph. Nobody asks what the job was like.”',
        hint: 'Hang out with Cleo once you have said hello.',
        earned: (state) => state.flags.includes('friend-cleo'),
      },
      {
        id: 'idol-cleo-billing',
        stage: 'Credit due',
        title: 'Night Creatures, 1986',
        text: 'A silver sticker steamed off a reissue, and under it the royalty barcode that said she sang on four tracks and designed every costume.',
        hint: 'Chapter Four. Give Cleo back her 1986 billing.',
        earned: (state) => state.flags.includes('billing-restored'),
      },
    ],
  },
  {
    id: 'francesca',
    name: 'Francesca Stein',
    era: 'Cut from Beach Hex, 1964 · rehired for Velvet Crypt, 1974',
    cards: [
      {
        id: 'idol-francesca-then',
        stage: 'Then',
        title: 'The Face on the Sleeve',
        text: 'She built the knives, the moon-buggy and the breakaway coffin for Beach Hex, then a sponsor wanted a simpler act and her face was scratched off the sleeve.',
        hint: 'Chapter Two. Find the stitched woman’s midnight show.',
        earned: (state) => state.flags.includes('francesca-met'),
      },
      {
        id: 'idol-francesca-credit',
        stage: 'Credit due',
        title: 'Paid in Full, 1964',
        text: 'A yellow carbon invoice, sixty years overdue, back in the hands of the woman who wrote it.',
        hint: 'Chapter Two. Give Francesca proof she made the props.',
        earned: (state) => state.flags.includes('invoice-returned'),
      },
      {
        id: 'idol-francesca-now',
        stage: 'Now',
        title: 'The Sketchbook',
        text: 'Every page signed F. STEIN. “You are the first person who asked to see the drawings instead of the girls.”',
        hint: 'Chapter Two. Hang out with Francesca after the invoice.',
        earned: (state) => state.flags.includes('friend-francesca'),
      },
    ],
  },
  {
    id: 'vespa',
    name: 'Dr. Vespa Vane',
    era: 'Night Creatures, 1986 · smeared out of Back From the Grave, 2006',
    cards: [
      {
        id: 'idol-vespa-then',
        stage: 'Then',
        title: 'The New Girl, 1986',
        text: 'Hired for the lasers and the shoulder pads, the fly woman on a silver launch decal. She did not ask whose barcode was underneath it.',
        hint: 'Chapter Four. Meet her in the motel hot tub.',
        earned: (state) => state.flags.includes('vespa-met'),
      },
      {
        id: 'idol-vespa-credit',
        stage: 'Credit due',
        title: 'Tired with Every Eye',
        text: 'One honest answer in 2006, printed without the joke and sent to every paper in town with a bow on it.',
        hint: 'Chapter Four. Ask her about the interview.',
        earned: (state) => state.flags.includes('vespa-heard'),
      },
      {
        id: 'idol-vespa-now',
        stage: 'Now',
        title: 'Four in the Morning',
        text: 'Three nights a week on channel nine, the most observant woman in television, and somebody finally held her eye.',
        hint: 'Chapter Four. Take her portrait, looking right at her.',
        earned: (state) => state.flags.includes('vespa-portrait'),
      },
    ],
  },
  {
    id: 'blobzo',
    name: 'Blobzo',
    era: 'Silver Bite, 1994 · off the Blood Moon photocards, 2017',
    cards: [
      {
        id: 'idol-blobzo-then',
        stage: 'Then',
        title: 'The New Girl, 1994',
        text: 'Hired for Silver Bite, the slime star of three albums, and on every fan-made photocard the studio never printed.',
        hint: 'Chapter Four. Meet her in the motel hot tub.',
        earned: (state) => state.flags.includes('blobzo-met'),
      },
      {
        id: 'idol-blobzo-credit',
        stage: 'Credit due',
        title: 'Still Marketable',
        text: 'Two million followers, a cooking channel and a home-made photocard pinned in the middle of the losers’ lounge.',
        hint: 'Chapter Four. Ask her what “unmarketable” means.',
        earned: (state) => state.flags.includes('blobzo-heard'),
      },
      {
        id: 'idol-blobzo-now',
        stage: 'Now',
        title: 'One Night Solid',
        text: 'A scoop of motel ice and, for one whole night, elbows.',
        hint: 'Chapter Four. Something cold might help.',
        earned: (state) => state.flags.includes('blobzo-solid'),
      },
    ],
  },
  {
    id: 'siobhan',
    name: 'Siobhan MacRae',
    era: 'Blood Moon, 2017 · dropped from Six Decades of Screams, 2024',
    cards: [
      {
        id: 'idol-siobhan-then',
        stage: 'Then',
        title: 'Promoted from the Pack, 2017',
        text: 'A wolf girl in tartan, the loudest voice on Blood Moon and the only one who sang it live.',
        hint: 'Chapter Five. Meet her at the Kennel.',
        earned: (state) => state.flags.includes('siobhan-met'),
      },
      {
        id: 'idol-siobhan-credit',
        stage: 'Credit due',
        title: 'Do Not Credit',
        text: 'Dropped in March, sold in June: a collector card in the deluxe box and a reel on a sound desk with her voice and someone else’s face.',
        hint: 'Chapter Five. Photograph the deluxe box’s small print.',
        earned: (state) => state.evidence.includes('deluxe-insert'),
      },
      {
        id: 'idol-siobhan-now',
        stage: 'Now',
        title: 'A Voice in a Biscuit Tin',
        text: 'The Pack’s master reel, back with the woman singing on it.',
        hint: 'Chapter Five. Something on the NEXT sound desk belongs to her.',
        earned: (state) => state.flags.includes('masters-returned'),
      },
    ],
  },
  {
    id: 'albina',
    name: 'Albina “Allie Gator”',
    era: 'The 1963 roadshow · painted out before Beach Hex, 1964',
    cards: [
      {
        id: 'idol-albina-then',
        stage: 'Then',
        title: 'Second on the Bill, 1963',
        text: 'Forty cities by Greyhound, a high note like a drainpipe Judy Garland, and a sponsor in Toledo who wanted someone more photogenic.',
        hint: 'Chapter Five. Find the voice under the motel.',
        earned: (state) => state.flags.includes('albina-met'),
      },
      {
        id: 'idol-albina-credit',
        stage: 'Credit due',
        title: 'Back on the Timeline',
        text: 'A grey panel at the convention, a printed program taped over it, and somebody in the crowd whose mother saw her in Toledo.',
        hint: 'Chapter Five. The timeline needs its first year back.',
        earned: (state) => state.flags.includes('billing-1963'),
      },
      {
        id: 'idol-albina-now',
        stage: 'Now',
        title: 'Every Side Her Good Side',
        text: 'Her first portrait since 1963, in her own spotlight, snout up a quarter inch.',
        hint: 'Chapter Five. Take her portrait in her light.',
        earned: (state) => state.flags.includes('albina-portrait'),
      },
    ],
  },
  {
    id: 'laguna',
    name: 'Laguna Brine',
    era: 'Beach Hex, 1964 · pushed out of Velvet Crypt, 1974',
    cards: [
      {
        id: 'idol-laguna-then',
        stage: 'Then',
        title: 'The Lagoon Girl',
        text: 'Beach Hex’s lagoon girl wrote Lagoon Lullaby in 1974 and wanted the credit. The studio wanted her in a swimsuit. She went home to the bayou and never stopped singing.',
        hint: 'Chapter Three. Meet the real Laguna on her porch.',
        earned: (state) => state.flags.includes('laguna-met'),
      },
      {
        id: 'idol-laguna-credit',
        stage: 'Credit due',
        title: 'Hosed Gold',
        text: 'Fifty years of gator mud off the gold records, and the plaque underneath says who wrote the song.',
        hint: 'Chapter Three. Her gold records need a wash.',
        earned: (state) => state.flags.includes('records-hosed'),
      },
      {
        id: 'idol-laguna-now',
        stage: 'Now',
        title: 'The Way She Wrote It',
        text: 'Lagoon Lullaby on the porch, played the right way round, fireflies on the chorus and Norb humming on his towel.',
        hint: 'Chapter Three. Hang out with Laguna once the records shine.',
        earned: (state) => state.flags.includes('friend-laguna'),
      },
    ],
  },
]

export const IDOL_CARDS: readonly IdolCard[] = IDOL_ARCS.flatMap(
  (arc) => arc.cards,
)

/** Idol scrapbook cards a case has earned, in either edition. */
export function idolCardsEarned(state: CaseState): string[] {
  return IDOL_CARDS.filter((card) => card.earned(state)).map((card) => card.id)
}

/**
 * Scrapbook keepsakes a case has earned: idol cards in either edition, and
 * romance keepsakes in the mature edition only.
 */
export function sideKeepsakes(
  state: CaseState,
  audience: 'general' | 'mature',
): string[] {
  return [
    ...idolCardsEarned(state),
    ...(audience === 'mature' ? romanceKeepsakes(state) : []),
  ]
}

/** Whether any one idol's arc is complete in this case. */
export function idolArcComplete(state: CaseState): boolean {
  return IDOL_ARCS.some((arc) => arc.cards.every((card) => card.earned(state)))
}
