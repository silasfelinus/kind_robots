/**
 * The MONSTRIQUE scrapbook ledger (conductor monstress-convention t-010):
 * the seven album eras and the secret 1963 roadshow, the cast, the case's
 * secrets and Odette's deals, as scrapbook pages that fill in from evidence
 * across all six chapters.
 *
 * Pages work like the idol cards in romance.ts: each one is earned by the
 * case state, unlocked once in the edition's kit progress and kept for good,
 * so a page found in one run stays in the scrapbook for every later one. A
 * locked page shows only its hint, which never names the culprit or the
 * night manager's part. Exactly one page names the killer, and it is earned
 * only by the unmasking.
 *
 * Nothing here is mature-only, so both editions hold every page, and no page
 * gates a clue. Story canon: conductor projects/monstress-convention/
 * STORY-BIBLE.md and FRANCHISE-HISTORY.md (the album ledger).
 */
import type { CaseChapter, CaseState } from './prologue'
import type { MonstriqueCharacterId } from '../monstrique/characterModels'
import { MONSTRIQUE_ALBUMS } from '../monstrique/albumHistory'

export type LedgerSection = 'eras' | 'cast' | 'secrets' | 'deals'

export const LEDGER_SECTIONS: ReadonlyArray<{
  id: LedgerSection
  title: string
  blurb: string
}> = [
  {
    id: 'eras',
    title: 'Seven eras',
    blurb:
      'Every Monstrique line-up from the 1963 roadshow to the 2024 box set, and the woman each one left out.',
  },
  {
    id: 'cast',
    title: 'The cast',
    blurb:
      'Everybody in Midnight City who talked to you, and a few who would not.',
  },
  {
    id: 'secrets',
    title: 'Secrets',
    blurb: 'Odette’s Harker Files and what the case turned over.',
  },
  {
    id: 'deals',
    title: 'Odette’s deals',
    blurb:
      'The contracts, invoices and licences that paid ten percent of everything to one agent.',
  },
]

export interface LedgerPage {
  id: string
  section: LedgerSection
  title: string
  /** A year, a role or a file number. */
  eyebrow: string
  text: string
  /** What the locked page shows. Never a spoiler. */
  hint: string
  /** The chapter that usually fills the page. */
  chapter: CaseChapter
  /** Cast pages: whose portrait the page shows. */
  character?: MonstriqueCharacterId
  /** Era pages: the album in utils/monstrique/albumHistory.ts. */
  album?: string
  /** The one page that may name the killer: earned only by the unmasking. */
  afterUnmask?: boolean
  earned: (state: CaseState) => boolean
}

/** True if the case holds any of these clues or flags. */
const holds =
  (...keys: string[]) =>
  (state: CaseState): boolean =>
    keys.some(
      (key) => state.evidence.includes(key) || state.flags.includes(key),
    )

const asked =
  (target: string) =>
  (state: CaseState): boolean =>
    state.asked.some((entry) => entry.split(':')[1] === target)

const either =
  (...tests: Array<(state: CaseState) => boolean>) =>
  (state: CaseState): boolean =>
    tests.some((test) => test(state))

// --- Seven eras and the roadshow -----------------------------------------------

const ERA_PROOF: Record<
  string,
  { proved: string; hint: string; chapter: CaseChapter; keys: string[] }
> = {
  'beach-hex': {
    proved:
      'You proved it: the face scratched off the 1964 sleeve is Francesca’s, and the remaster dropped her props credit.',
    hint: 'A face is scratched off an old surf-record sleeve. Find out whose.',
    chapter: 2,
    keys: ['sleeve-face', 'remaster-credit'],
  },
  'velvet-crypt': {
    proved:
      'You proved it: Lagoon Lullaby was written by Laguna Brine and credited to Harker Music.',
    hint: 'A 1974 song has the wrong name under it. Play the sleeve the other way round.',
    chapter: 3,
    keys: ['reversed-credit'],
  },
  'night-creatures': {
    proved:
      'You proved it: Cleo’s 1986 royalty barcode is still on the reissue, under a silver launch decal.',
    hint: 'Something on a 1986 sleeve is hiding under something shinier.',
    chapter: 4,
    keys: ['billing-1986', 'telegram-1986'],
  },
  'silver-bite': {
    proved:
      'You proved it: the 1994 tour insert has every date stamped CANCELLED BY MANAGEMENT.',
    hint: 'A torn 1994 tour insert. Read the small print on every date.',
    chapter: 4,
    keys: ['tour-insert'],
  },
  'back-from-the-grave': {
    proved:
      'You heard it from Vespa: one tired quote, sent to every paper in town, and an “indefinite hiatus”.',
    hint: 'Ask the fly woman in the hot tub about 2006.',
    chapter: 4,
    keys: ['vespa-heard'],
  },
  'blood-moon': {
    proved:
      'You heard it from Blobzo: “unmarketable”, off the photocards, and two million fans who made their own.',
    hint: 'Ask the slime star in the hot tub what happened in 2017.',
    chapter: 4,
    keys: ['blobzo-heard'],
  },
  'six-decades': {
    proved:
      'You proved it: a Siobhan collector insert shipped three months after she was dropped, and her face cut out of every NEXT photocard.',
    hint: 'The 2024 deluxe box has one insert too many.',
    chapter: 5,
    keys: ['deluxe-insert', 'cut-photocards'],
  },
}

/** The scrapbook page id for an album era. */
export const eraPageId = (album: string): string => 'ledger-era-' + album

const ERA_PAGES: LedgerPage[] = [
  {
    id: eraPageId('roadshow-1963'),
    section: 'eras',
    title: 'The 1963 Roadshow',
    eyebrow: '1963 · before the first album',
    album: 'roadshow-1963',
    text: 'The secret eighth erasure. Albina, Allie Gator, was a billed founder of the Monstrique roadshow until a sponsor wanted a more photogenic lead. The convention timeline starts in 1964 and the panel before it is freshly painted over. Her signed program proves she was there.',
    hint: 'Monstrique’s official history starts in 1964. Somebody remembers the year before.',
    chapter: 5,
    earned: holds('roadshow-program', 'painted-1963'),
  },
  ...MONSTRIQUE_ALBUMS.map((album): LedgerPage => {
    const proof = ERA_PROOF[album.id]!
    return {
      id: eraPageId(album.id),
      section: 'eras',
      title: album.title,
      eyebrow: album.year + ' · ' + album.movement,
      album: album.id,
      text:
        album.removed +
        ' out, ' +
        album.replacement +
        ' in. The press release said: “' +
        album.officialStory +
        '” ' +
        proof.proved,
      hint: proof.hint,
      chapter: proof.chapter,
      earned: holds(...proof.keys),
    }
  }),
]

// --- The cast ---------------------------------------------------------------------

const cast = (
  character: MonstriqueCharacterId,
  title: string,
  eyebrow: string,
  text: string,
  hint: string,
  chapter: CaseChapter,
  earned: (state: CaseState) => boolean,
): LedgerPage => ({
  id: 'ledger-cast-' + character,
  section: 'cast',
  character,
  title,
  eyebrow,
  text,
  hint,
  chapter,
  earned,
})

const CAST_PAGES: LedgerPage[] = [
  cast(
    'iris',
    'Iris Quill',
    'Assistant, photographer, fixer',
    'The only pair of hands at The Unwashed Truth. Broke, shameless, brave and extremely good at her job. She touches everything, photographs the rest and flirts with anybody who stands still, especially her boss.',
    'Check in at the Last Call.',
    1,
    () => true,
  ),
  cast(
    'norb',
    'Norbert “Norb” Vale',
    'Midnight City’s premiere blogger',
    'Four foot eleven, double-gloved, all about the case. A brilliant deducer who will not touch an object or a person. He always says no.',
    'Check in at the Last Call.',
    1,
    () => true,
  ),
  cast(
    'odette',
    'Odette Harker',
    'The client · ghost · Room 205',
    'Ran Monstrique licensing and inherited sixty years of contracts she did not sign and never stopped profiting from. Fifty-eight when she died; her ghost looks thirty-five, because ghosts appear as they see themselves. Pays in blackmail.',
    'Room 205 has a guest who will not check out.',
    1,
    holds('odette-met'),
  ),
  cast(
    'violet',
    'Violet Wisp',
    'Professional companion · ghost · Room 205',
    'Hired for one night in a cape and plastic fangs, and now stuck in Room 205 with her client forever. Worst. Overnight. Ever. She notices sounds, smells, doors and ice buckets, and she was never paid.',
    'Room 205 has a second guest, and she is not happy about it.',
    1,
    holds('violet-met'),
  ),
  cast(
    'marta',
    'Marta',
    'Night manager since 1965',
    'Thick foundation, long gloves and a silk scarf in every season. Dry, helpful and always just refilling the ice.',
    'Somebody is always behind the front-office counter.',
    1,
    either(holds('guest-ledger', 'crime-room-access'), asked('marta')),
  ),
  cast(
    'pip',
    'Pip',
    'Maintenance',
    'Keeps a log of every clank the ice machine makes, which turns out to be the most reliable clock in Midnight City.',
    'The ice machine has a biographer.',
    1,
    holds('ice-timing'),
  ),
  cast(
    'gavin',
    'Gavin',
    'Superfan with a telephoto lens',
    'Never the killer and always a creep. His time-stamped courtyard photographs are evidence anyway, and he gets reported for taking them.',
    'Somebody in the courtyard takes a lot of pictures.',
    1,
    either(
      holds('fan-photo', 'fan-exonerated', 'stalker-reported'),
      asked('gavin'),
    ),
  ),
  cast(
    'dolores',
    'Dolores',
    'Superfan next door',
    'Heard the ice arrive and then nothing. Owns every episode, can name the one a cough is from and sells trading cards at the convention.',
    'The walls at the Last Call are thin. Knock next door.',
    1,
    either(holds('neighbor-testimony', 'dealer-met'), asked('neighbor')),
  ),
  cast(
    'clem',
    'Clem',
    'Projectionist since 1964',
    'Threads the 1964 Beach Hex reel at the Starlite drive-in and remembers the day they cut Francesca.',
    'The drive-in still has somebody in the booth.',
    2,
    holds('clem-met'),
  ),
  cast(
    'deedee',
    'Dee Dee',
    'Carhop on roller skates',
    'A bat-winged carhop at the Starlite snack bar who knows everybody’s business, and whose face is missing from which sleeve.',
    'The snack bar serves gossip on roller skates.',
    2,
    holds('deedee-met'),
  ),
  cast(
    'francesca',
    'Francesca Stein',
    'Cut 1964 · Bolt Street science-cinema',
    'Designed Monstrique’s props and made five jewelled Hexblades. Odette sold her drawings as merchandise and never paid the invoice. She runs midnight science-horror shows and is the patron saint of them.',
    'A stitched woman runs a cinema on Bolt Street.',
    2,
    holds('francesca-met'),
  ),
  cast(
    'laguna',
    'Laguna Brine',
    'Pushed out 1974 · Brine Bottoms',
    'Wrote Lagoon Lullaby and watched Harker Music take the credit and a fish-stick company take her face. Lives on the bayou with a houseful of younglings, a guitar and a porch, and she has been right here the whole time.',
    'The lagoon girl lives somewhere with a lot of mosquitoes.',
    3,
    holds('laguna-met'),
  ),
  cast(
    'delta',
    'Delta Brine',
    'Bait shop and airboat tours',
    'Laguna’s eldest, deadpan and competent, with grease on her coveralls and an airboat that can get anywhere in the bayou.',
    'Somebody in Brine Bottoms rents boats.',
    3,
    holds('delta-met'),
  ),
  cast(
    'cherie',
    'Cherie Brine',
    'Gator Bait Bar & Grill',
    'Laguna’s second daughter waits tables, brings the cheesecake and hears everything said over it.',
    'The bayou bar has a waitress who listens.',
    3,
    holds('cherie-met'),
  ),
  cast(
    'coral',
    'Coral Pike',
    'The licensed “Laguna” since 2017',
    'A human nightclub singer in green body paint and latex gills, polished and kind and trapped by a contract countersigned on the hill.',
    'The Laguna on stage at the Velvet Crypt. Look closely.',
    3,
    holds('coral-met'),
  ),
  cast(
    'cleo',
    'Cleo Pappatra',
    'Hired 1964 · erased 1986 · back 2006',
    'The mummy who stayed. Called too old-fashioned for music television in 1986, she became a couture and perfume icon who owns her own wardrobe, and outlasted everyone who announced her sabbatical.',
    'Somebody at the convention has been famous for three thousand years.',
    4,
    either(holds('cleo-met'), asked('mummy-actress')),
  ),
  cast(
    'draculina',
    'Countess Draculina',
    'Charter member · dropped 1994 · back 2006',
    'Looks about twenty and has been an adult for centuries. A clique queen with compliments for weapons and a mansion on the hill. She has not seen her own face since 1890, and she was on camera all night.',
    'Somebody on the hill has the best alibi in Midnight City.',
    4,
    holds('countess-met'),
  ),
  cast(
    'vespa',
    'Dr. Vespa Vane',
    'In 1986 · out 2006',
    'A fly woman with four thousand eyes, a late-night show and a leaked interview that was never really an interview. Wants a date who can hold eye contact.',
    'The motel hot tub has a guest who sees everything.',
    4,
    holds('vespa-met'),
  ),
  cast(
    'blobzo',
    'Blobzo',
    'In 1994 · out 2017',
    'A slime star called unmarketable by idol executives, with two million followers and a cooking channel. Wants one night solid.',
    'The motel hot tub has a guest who is mostly the hot tub.',
    4,
    holds('blobzo-met'),
  ),
  cast(
    'siobhan',
    'Siobhan MacRae',
    'The Pack · in 2017 · out 2024',
    'A Scottish werewolf with a big collar, wild hair and a pop-star bounce, dropped for being insufficiently controlled. Her voice is still on the 2024 record.',
    'The Pack plays a dive bar on the wrong side of the convention.',
    5,
    holds('siobhan-met'),
  ),
  cast(
    'nyx',
    'Nyx Sable',
    'The Pack · were-panther',
    'Siobhan’s co-writer and frenemy, precise and razor-witted. Each says the other stole the solo; Odette negotiated the feud for both of them.',
    'Every band has a rival. The Pack has one in the same band.',
    5,
    holds('nyx-met'),
  ),
  cast(
    'vixie',
    'Vixie Rae',
    'The 2024 recruit',
    'A freshly groomed were-fox who replaced Siobhan in the 2024 line-up and mimes to her vocals every night.',
    'The new girl on the NEXT stage moves her lips very carefully.',
    5,
    holds('vixie-met'),
  ),
  cast(
    'albina',
    'Albina “Allie Gator”',
    'Billed founder, 1963',
    'Over six feet of albino alligator in lipstick and a starlet’s robe, performing to an empty chair in a dressing room under the motel. She was famous, and she would like that remembered.',
    'Somebody below the motel is rehearsing for an audience of none.',
    5,
    holds('albina-met'),
  ),
  cast(
    'hettie',
    'Hettie Hex',
    'Keeper of Hex & Giggles',
    'Sells rubber bats, licensed costumes and fog by the gallon. Writes everything in her order book and tells everybody everything.',
    'The joke shop on Novelty Row keeps very good records.',
    6,
    holds('hettie-met'),
  ),
]

// --- Secrets ---------------------------------------------------------------------

const secret = (
  id: string,
  title: string,
  eyebrow: string,
  text: string,
  hint: string,
  chapter: CaseChapter,
  earned: (state: CaseState) => boolean,
  afterUnmask = false,
): LedgerPage => ({
  id: 'ledger-secret-' + id,
  section: 'secrets',
  title,
  eyebrow,
  text,
  hint,
  chapter,
  earned,
  ...(afterUnmask ? { afterUnmask } : {}),
})

const SECRET_PAGES: LedgerPage[] = [
  secret(
    'file-1',
    'Harker File #1',
    'The Beach Hex contracts',
    'Odette’s first file: the 1964 contracts, and the first proof that the agent kept every star’s worst week in a filing cabinet.',
    'The client pays in blackmail. Earn her first file.',
    1,
    holds('harker-file'),
  ),
  secret(
    'fifth-dent',
    'The Fifth Dent',
    'Lobby shrine, Last Call Motor Lodge',
    'Four Hexblades in the velvet and five dents. Somebody took the fifth, and it was not for the shrine.',
    'Count what the motel keeps behind glass.',
    1,
    holds('shrine-photo'),
  ),
  secret(
    'file-2',
    'Harker File #2',
    'The Hexblade replica royalties',
    'Harker Licensing sold replica Hexblades from Francesca’s drawings for forty years and never sent her a cent.',
    'Odette’s second file is about knives.',
    2,
    holds('harker-file-2'),
  ),
  secret(
    'file-3',
    'Harker File #3',
    'The Lagoon Lass licence',
    'Laguna’s 1974 face on every box of Lagoon Lass fish sticks, talent share $0.00, and a look-alike signed in 2017 to be her.',
    'Odette’s third file smells of the bayou.',
    3,
    holds('harker-file-3'),
  ),
  secret(
    'file-4',
    'Harker File #4',
    'The Night Creatures reissue',
    'How a silver decal went over a royalty barcode, and who signed off on it.',
    'Odette’s fourth file is about a sticker.',
    4,
    holds('harker-file-4'),
  ),
  secret(
    'file-5',
    'Harker File #5',
    'The Pack feud',
    'Odette leaked Siobhan’s demo to Nyx and Nyx’s solo to Siobhan, and billed them both for the publicity.',
    'Odette’s fifth file has two sides, and she leaked both.',
    5,
    holds('harker-file-5'),
  ),
  secret(
    'nobody',
    'Little Miss Nobody',
    'Monstrique’s first drummer',
    'Billed in 1963 under the alligator, on drums, as Little Miss Nobody, and on no sleeve since. Every clue in Midnight City ended up pointing at the woman behind the motel desk.',
    'A name the 1964 sleeve never printed.',
    5,
    holds('chapter-five-filed'),
  ),
  secret(
    'mist',
    'Fog That Climbs',
    '3:09 to 3:11 a.m.',
    'Stage fog sinks. Gavin’s frames show a mist climbing the stairs to Room 205 against the wind and sliding under the door. Nobody climbed the stairs. Something did.',
    'Gavin blamed his cheap lens. Look again.',
    6,
    holds('mist-photo'),
  ),
  secret(
    'standing-invite',
    'Come Up Anytime',
    '1964, on Last Call stationery',
    '“Come up to my room anytime. O.” A note Odette wrote in 1964 and somebody kept framed for sixty years. Odette loved one woman all her life, which is why she hired another to wear her face.',
    'Odette never told anybody who she was in love with. She wrote it down once.',
    6,
    holds('standing-invite'),
  ),
  secret(
    'file-6',
    'Harker File #6',
    'Every credit, 1963 to 2024',
    'Odette’s last file, in a ribbon: every name she ever painted out, with the original contracts clipped to each one, and on top a contract with no name on it.',
    'Odette’s last file. She will not part with it easily.',
    6,
    holds('harker-file-6'),
  ),
  secret(
    'unmasked',
    'Unmasked',
    'Fang Heights, the crypt',
    'Countess Draculina killed Odette and Violet. She came up the stairs as mist, needed no invitation because Odette gave her one in 1964, and took the fifth Hexblade off the nightstand. Odette saw only the knife move, because a vampire has no reflection. Violet, watching the door in the mirror, saw no one and heard her say “Nice wig.”',
    'The last page of the case. It stays shut until the very end.',
    6,
    holds('countess-unmasked'),
    true,
  ),
]

// --- Odette's deals --------------------------------------------------------------

const deal = (
  id: string,
  title: string,
  eyebrow: string,
  text: string,
  hint: string,
  chapter: CaseChapter,
  earned: (state: CaseState) => boolean,
): LedgerPage => ({
  id: 'ledger-deal-' + id,
  section: 'deals',
  title,
  eyebrow,
  text,
  hint,
  chapter,
  earned,
})

const DEAL_PAGES: LedgerPage[] = [
  deal(
    'violet-booking',
    'One Night, Unpaid',
    'Room 205 · the last booking',
    'One cape, one wig, plastic fangs, cash on the night. Odette’s last booking, and the only one she never settled.',
    'Ask the client about the bill.',
    1,
    holds('odette-refused-fee', 'violet-paid', 'odette-purse'),
  ),
  deal(
    'prop-invoice',
    'Five Daggers, Never Paid',
    'Starlite Pictures, 1964',
    'Five jewelled stage daggers by F. Stein, invoiced and never paid.',
    'The drive-in’s old office keeps its paperwork.',
    2,
    holds('prop-invoice'),
  ),
  deal(
    'replicas',
    'Replica Rights',
    'Harker Licensing',
    'Hexblade replicas sold from Francesca’s drawings for decades. Her name is on none of them.',
    'Somebody has been selling souvenirs of somebody else’s work.',
    2,
    holds('merch-license'),
  ),
  deal(
    'lagoon-lullaby',
    'Written By, Credited To',
    'Velvet Crypt, 1974',
    'Lagoon Lullaby: written by Laguna Brine, credited to Harker Music.',
    'A 1974 credit reads differently backwards.',
    3,
    holds('reversed-credit'),
  ),
  deal(
    'lagoon-lass',
    'Talent Share $0.00',
    'Lagoon Lass fish sticks',
    'Laguna’s 1974 face licensed to a fish-stick brand for fifty years. Her share: nothing.',
    'Read the small print on a box of fish sticks.',
    3,
    holds('lagoon-lass'),
  ),
  deal(
    'lookalike',
    'Licensed to Be Laguna',
    'The 2017 contract',
    'Coral Pike, licensed to be “Laguna” on stage since 2017, countersigned on the hill at Fang Heights.',
    'The Laguna on stage has a contract. Find it.',
    3,
    holds('lookalike-contract'),
  ),
  deal(
    'barcode',
    'The Silver Decal',
    'Night Creatures reissue',
    'Cleo’s 1986 royalty barcode, still printed on the reissue, under a silver launch decal.',
    'Steam can lift a sticker.',
    4,
    holds('billing-1986'),
  ),
  deal(
    'tour-insert',
    'Cancelled by Management',
    'Silver Bite, 1994',
    'A tour insert with every date stamped CANCELLED BY MANAGEMENT. The breakup was not amicable.',
    'A 1994 tour that never happened.',
    4,
    holds('tour-insert'),
  ),
  deal(
    'deluxe-insert',
    'Shipped After She Was Dropped',
    'Six Decades of Screams deluxe box, 2024',
    'A premium Siobhan collector insert, shipped three months after she was out of the band. They sold her face after they took her name.',
    'Count the inserts in the 2024 box set.',
    5,
    holds('deluxe-insert'),
  ),
  deal(
    'roadshow',
    'Billed Founder',
    'The 1963 roadshow program',
    'Albina’s signed program, billed as a founder, and the 1964 launch that claimed she was never hired.',
    'The roadshow before the first album printed a program.',
    5,
    holds('roadshow-program'),
  ),
  deal(
    'lot-five',
    'Lot 5',
    'Auction catalogue',
    'A Beach Hex Hexblade sold at auction to O. Harker, “a stake, for a party”.',
    'Somebody bought a knife at auction. Find the catalogue.',
    6,
    holds('auction-lot'),
  ),
  deal(
    'drums',
    'A Contract With No Name',
    'Signed in tan greasepaint',
    'On top of Odette’s last file: a 1963 contract with no name on it, signed in tan greasepaint. Under instrument, it says DRUMS.',
    'Odette’s last file has one contract nobody signed with a name.',
    6,
    holds('harker-file-6'),
  ),
]

export const LEDGER_PAGES: readonly LedgerPage[] = [
  ...ERA_PAGES,
  ...CAST_PAGES,
  ...SECRET_PAGES,
  ...DEAL_PAGES,
]

export function ledgerSection(section: LedgerSection): LedgerPage[] {
  return LEDGER_PAGES.filter((page) => page.section === section)
}

/** Ledger pages this case has earned; both stores unlock them in the kit. */
export function ledgerKeepsakes(state: CaseState): string[] {
  return LEDGER_PAGES.filter((page) => page.earned(state)).map(
    (page) => page.id,
  )
}

export function isLedgerPage(id: string): boolean {
  return LEDGER_PAGES.some((page) => page.id === id)
}
