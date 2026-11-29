/**
 * MONSTRIQUE finale epilogues (conductor monstress-convention t-010): what
 * each of the five Chapter Six front pages costs and earns. Every ending is a
 * solved case and the ghosts go free in all five (no fail states, Silas
 * 2026-11-28); what differs is what happens next to Iris, Norb, The Unwashed
 * Truth, Marta, the Countess, the two ghosts and the erased stars, and which
 * of them pays for the choice.
 *
 * - Last Call: the whole truth, sourced. Nobody pays who did not earn it.
 * - Little Miss Somebody: every name put back, sixty years too late.
 * - Little Miss Scapegoat: the paper's own mistake in print; Marta pays for
 *   the apology with her privacy.
 * - Headline Too Early: right on every fact, careless with the people in it.
 *   The paper is sued and survives.
 * - Ten Percent Forever: rich, damned, and Violet never forgives you.
 *
 * The cards react to the case without gating anything: favours done, Violet's
 * fee, Gavin reported, Marta's say-so, the Countess's portrait and, in the
 * mature edition with romance shown, the relationships Iris said yes to.
 * Epilogues only ever follow an unmasking, so they may name the Countess.
 */
import type { CaseState } from './prologue'
import type { ChapterSixEnding } from './chapterSix'
import { ROMANCE_ARCS } from './romance'

export type EpilogueSubject =
  | 'iris'
  | 'norb'
  | 'paper'
  | 'marta'
  | 'countess'
  | 'ghosts'
  | 'stars'
  | 'gavin'
  | 'romance'

export const EPILOGUE_SUBJECTS: Record<EpilogueSubject, string> = {
  iris: 'Iris',
  norb: 'Norb',
  paper: 'The Unwashed Truth',
  marta: 'Marta',
  countess: 'The Countess',
  ghosts: 'Odette and Violet',
  stars: 'The erased stars',
  gavin: 'Gavin',
  romance: 'After hours',
}

/** The subjects every epilogue covers, in the order the cards play. */
export const EPILOGUE_CORE: readonly EpilogueSubject[] = [
  'ghosts',
  'countess',
  'marta',
  'stars',
  'paper',
  'norb',
  'iris',
]

export interface EpilogueCard {
  id: string
  subject: EpilogueSubject
  heading: string
  text: string
  /** True when the case changed the card's words. */
  reactive: boolean
}

export type EpilogueTone = 'hopeful' | 'bittersweet' | 'comic' | 'dark'

interface EpiloguePlan {
  tone: EpilogueTone
  /** What the choice meant, in one line. */
  ethic: string
  core: Record<
    Exclude<EpilogueSubject, 'gavin' | 'romance'>,
    { heading: string; text: string }
  >
  /** Violet's fee, settled or not. */
  violet: { paid: string; unpaid: string }
  /** The stars whose favours Iris did, by name. */
  favours: (names: string) => string
  /** The Countess's one portrait in a century, if Iris took it. */
  portrait: string
  /** Marta said yes to her name on a sleeve. */
  credit: string
  gavin: { heading: string; reported: string; unreported: string }
  /** Mature edition, romance shown: the women who said yes. */
  romance: (names: string) => string
}

const PLANS: Record<ChapterSixEnding, EpiloguePlan> = {
  'last-call': {
    tone: 'hopeful',
    ethic:
      'The whole truth, sourced and fair. Nobody pays for it who did not earn the bill.',
    core: {
      ghosts: {
        heading: 'Checked out',
        text: 'At dawn the ice machine clanks twice and Room 205 is just a room again. Odette and Violet go up arm in arm, still arguing about who gets the window.',
      },
      countess: {
        heading: 'Night court',
        text: 'The night shift collects the Countess from her crypt at sundown, with a court order, a priest and a very long extension cord for the lamps. She asks for a mirror in the courtroom. She is refused.',
      },
      marta: {
        heading: 'Back on the desk',
        text: 'Cleared on page two, in Norb’s smallest and most careful type. Marta goes back to the night desk, takes her first Sunday off since 1965 and refills the ice herself on Monday, out of habit.',
      },
      stars: {
        heading: 'The sleeves stay wrong',
        text: 'The story names the killer, not the old erasures, so the sleeves stay wrong for now. Every star Odette painted out reads it all the same, and knows somebody finally looked.',
      },
      paper: {
        heading: 'Syndicated',
        text: 'Five proofs, every one footnoted. Three bigger papers run it under their own mastheads with a credit line in six-point type. The Unwashed Truth gets a modest bump, a framed clipping and its first letter from a lawyer that says thank you.',
      },
      norb: {
        heading: 'The elbow',
        text: 'Norb washes the elbow twice and does not mention it again for a week. Then he mentions it every day.',
      },
      iris: {
        heading: 'A byline',
        text: 'Iris gets her first byline, under his, and a pay rise of exactly one dollar an hour. She frames the dollar.',
      },
    },
    violet: {
      paid: 'Violet leaves paid in full and tells Odette so all the way up.',
      unpaid:
        'Violet leaves without her fee and tells Odette so all the way up. Odette: I’ll owe you, darling. Violet: You’re dead. Odette: Then I’ll owe you forever.',
    },
    favours: (names) => 'Thank-you notes arrive for weeks, from ' + names + '.',
    portrait:
      'In her cell she keeps one thing: the photograph Iris took, the first face she has seen of her own since 1890.',
    credit:
      'She told Iris she would take her name back one day. Not this week. This week she wants the ice machine fixed.',
    gavin: {
      heading: 'Photo credit',
      reported:
        'Gavin’s frames run with a photo credit, right above the restraining order he already has. He asks Iris to sign his copy. She does not.',
      unreported:
        'Gavin’s frames run with a photo credit. Norb reports him the same afternoon, from a sanitary distance. Being right about the mist does not make it all right to point a lens through people’s curtains.',
    },
    romance: (names) =>
      'Some thank-yous outlast a case. Every Halloween a card comes for Iris from ' +
      names +
      ', and she keeps every one in the camera bag.',
  },
  'miss-somebody': {
    tone: 'bittersweet',
    ethic:
      'The truth and every name put back. It costs sixty years nobody can refund.',
    core: {
      ghosts: {
        heading: 'All of them',
        text: 'Before she goes, Odette signs the correction to the liner notes herself: Erased by O. Harker. Then the ghosts rise into the dawn together, and for once Odette does not take ten percent of anything.',
      },
      countess: {
        heading: 'Billed anyway',
        text: 'Convicted at a night sitting. Her 1994 billing goes back on the reissue with everyone else’s, because Norb will not erase a name, not even hers. She asks for top billing from her cell. She gets alphabetical.',
      },
      marta: {
        heading: 'On drums',
        text: 'Marta plays the launch at the motel, face on, on a borrowed kit, and she is still good. The first royalty cheque covers the kit. Nothing covers 1964, and she says so into the microphone, and then she counts in the next song.',
      },
      stars: {
        heading: 'The corrected reissue',
        text: 'Allie Gator second on the bill. Francesca’s props, Laguna’s song, Cleo’s billing, Vespa, Blobzo and Siobhan where they stood. The reissue sells out in a week. Most of them were young the last time anybody printed their names.',
      },
      paper: {
        heading: 'The record',
        text: 'The Unwashed Truth prints the whole ledger, 1963 to 2024, and the record shop on Motel Row pins it beside the till. It is the first time the paper has been used as a reference rather than a coaster.',
      },
      norb: {
        heading: 'Roll call',
        text: 'Norb reads every name aloud at the launch, in two pairs of gloves, and bumps elbows with eleven people. He is very brave about it.',
      },
      iris: {
        heading: 'Photography: Iris Quill',
        text: 'Iris shoots every restored star for the inner sleeve. Her name is in the credits too, small, at the bottom, where everybody else’s used to be.',
      },
    },
    violet: {
      paid: 'Violet was paid already, so the first royalty goes to the motel’s ice machine fund instead. Violet: Somebody had to.',
      unpaid:
        'Violet’s fee comes out of Odette’s share of the first royalty, at Odette’s own insistence. Violet: With interest. Odette: ...With interest.',
    },
    favours: (names) =>
      'The ones Iris helped along the way sign the launch poster for her: ' +
      names +
      '.',
    portrait:
      'The reissue’s back cover uses Iris’s photograph of the Countess, the only one in a century. She is furious that it is flattering.',
    credit:
      'Marta’s say-so is printed on the sleeve in her own words: Put me down as the drummer. I was there.',
    gavin: {
      heading: 'Liner notes',
      reported:
        'Gavin asks to be thanked in the liner notes. He is listed under Evidence, and under it, Reported.',
      unreported:
        'Gavin asks to be thanked in the liner notes. Norb reports him instead and lists him under Evidence. The mist was real. So were the curtains.',
    },
    romance: (names) =>
      'At the launch party Iris dances with ' +
      names +
      ' in turn, and leaves the scrapbook open at the page where it started.',
  },
  'miss-scapegoat': {
    tone: 'comic',
    ethic:
      'The truth with the paper’s own mistake printed beside it. Marta pays for the apology with her privacy.',
    core: {
      ghosts: {
        heading: 'Still laughing',
        text: 'The ghosts rise into the dawn together. Violet is still laughing at the headline. Odette is mortified that a paper would admit anything. Odette: Never correct, darling. Deny, then sue.',
      },
      countess: {
        heading: 'Page one',
        text: 'Named on page one, under the correction, and collected by the night shift the same evening. Her lawyers object that the paper called her “the Countess” and not “Countess Draculina”. The judge rules that she has been called worse, and accurately.',
      },
      marta: {
        heading: 'Little Miss Scapegoat',
        text: 'The correction clears her, and makes her famous for the worst week of her life. Tourists queue at the desk to meet the night manager everybody got wrong. She charges them for ice. She would rather have stayed invisible, and she tells Iris so, and then she tells her again.',
      },
      stars: {
        heading: 'Page six',
        text: 'The old erasures run on page six, after the apology, in a box. The stars read about themselves as a footnote to somebody else’s mistake. Laguna writes a song about it. It is better than the one Odette stole.',
      },
      paper: {
        heading: 'The paper that corrects itself',
        text: 'Every clue that pointed at Marta, laid out in order, and every one that cleared her. Midnight City has never seen a paper apologise in seventy-two-point type. Subscriptions double. Nobody quite trusts a paper that is right first time, but everybody trusts one that says when it was wrong.',
      },
      norb: {
        heading: 'Framed',
        text: 'Norb frames the correction above his desk and dusts it every morning with a fresh glove. He calls it the most important thing the paper has ever printed, and he means it.',
      },
      iris: {
        heading: 'Signed',
        text: 'Iris writes the correction herself and signs it. It is the hardest thing she has ever filed, and the first thing her mother cuts out and sticks on the fridge.',
      },
    },
    violet: {
      paid: 'Violet goes up paid, laughing, and leaves the cape on the bed for whoever books 205 next.',
      unpaid:
        'Violet goes up unpaid and laughing. Violet: Print a correction for my fee while you’re at it.',
    },
    favours: (names) =>
      'The stars Iris helped come to the motel to stand behind Marta at the desk when the tourists get pushy: ' +
      names +
      '.',
    portrait:
      'The Countess cuts Iris’s portrait of her out of the newspaper and sends it back with one word written across it: Unflattering. It is extremely flattering.',
    credit:
      'Marta had said yes to her name on a sleeve. Now her name is on a headline instead, which was not what she meant.',
    gavin: {
      heading: 'Also corrected',
      reported:
        'The correction has a second paragraph: the paper also printed the photographs of a man already reported for taking them. It will not do so again.',
      unreported:
        'The correction has a second paragraph, which reports Gavin. He is the only person in Midnight City who complains about being corrected.',
    },
    romance: (names) =>
      'The first calls after the correction come from ' +
      names +
      '. Nobody mentions the headline. Everybody mentions the headline.',
  },
  'headline-too-early': {
    tone: 'comic',
    ethic:
      'The truth, fast. Right on every fact and careless with the people in it.',
    core: {
      ghosts: {
        heading: 'A name is a name',
        text: 'The ghosts rise from Room 205 at dawn all the same, because a name is a name, however early it lands. Odette approves of the lawsuit. Odette: Finally, some proper publicity.',
      },
      countess: {
        heading: 'Sued, then charged',
        text: 'Her lawyers file before breakfast. By sundown the night shift has her, and the same lawyers are her defence team. The libel suit is withdrawn a month later, after the paper agrees to correct one detail: her age.',
      },
      marta: {
        heading: 'You could have asked',
        text: 'The post ran her testimony word for word, and the hatch, and the ladder. By lunch there are reporters in the sewer and a camera crew in Allie’s dressing room. Marta: You could have asked me first, honey. Iris refills the ice for a month without being told.',
      },
      stars: {
        heading: 'The sidebar',
        text: 'The scoop’s sidebar lists every erasure. The stars’ lawyers queue up behind the Countess’s, against the Harker estate this time, not the paper. Two of them win.',
      },
      paper: {
        heading: 'Sued into dust, read by thousands',
        text: 'The Unwashed Truth is sued, frozen for a week and bankrupt for a fortnight. Forty thousand new subscribers pay the legal fund in pennies. It survives, published from a laptop on the motel ice machine, and it is never going back to coasters.',
      },
      norb: {
        heading: 'The footnotes',
        text: 'Norb publishes his footnotes as a forty-part follow-up, one a day. The Countess’s lawyers read every one. He considers this a triumph of the form.',
      },
      iris: {
        heading: 'Deposition',
        text: 'Iris sits through a nine-hour deposition in her best coat and stands by every word. She does not get fired. Norb: You were right, Iris. Next time be right after lunch.',
      },
    },
    violet: {
      paid: 'Violet, paid and amused, leaves the motel a one-star review for the ghosts it keeps.',
      unpaid:
        'Violet goes up unpaid and points out that, legally, she is now a creditor of the Harker estate. The lawyers queue for her too.',
    },
    favours: (names) =>
      'The stars Iris helped chip in to the legal fund before anybody asks: ' +
      names +
      '.',
    portrait:
      'The post used Iris’s portrait of the Countess without asking her either. That is the one thing in it she sues over and wins: one dollar, paid in 1890 coins.',
    credit:
      'She had told Iris she would take her name back on her own terms. The post took it for her.',
    gavin: {
      heading: 'Uncredited',
      reported:
        'Gavin’s frames went up uncredited. He sues too, and loses, because he had already been reported for taking them.',
      unreported:
        'Gavin’s frames went up uncredited. He sues too. In discovery the lawyers find how he took them, and he is reported by four separate firms in one afternoon.',
    },
    romance: (names) =>
      'Somebody has to bring coffee to a nine-hour deposition. Iris is not short of offers: ' +
      names +
      '.',
  },
  'ten-percent': {
    tone: 'dark',
    ethic:
      'The truth, sold. Two ghosts go free and everyone else keeps paying.',
    core: {
      ghosts: {
        heading: 'Never forgiven',
        text: 'Odette waves her cigarette holder on the way up and tells Iris she has a future in management. Violet goes without a word and does not look back. She never forgives Iris. Not in this life or the next.',
      },
      countess: {
        heading: 'Never charged',
        text: 'Named in Room 205 and nowhere else. The Countess is never charged. Every year on the anniversary a single black rose arrives at Iris’s new address, with no card, because they both know exactly what it means.',
      },
      marta: {
        heading: 'Gone for ice',
        text: 'Nobody ever clears her in print. The city still half believes the night manager did it, so Marta goes back to being nobody, more completely than before. The register is signed GONE FOR ICE every night, in a hand nobody sees.',
      },
      stars: {
        heading: 'Ten percent of them',
        text: 'The credits stay erased. Iris’s ten percent includes every royalty Odette ever kept from them, so now Iris is paid for their erasure, exactly the way Odette was.',
      },
      paper: {
        heading: 'Ice machines',
        text: 'No story. The Unwashed Truth limps on as a column about ice machines, written with two gloved fingers. It is very good about ice machines.',
      },
      norb: {
        heading: 'Will not be filing',
        text: 'Norb does not file, does not call and does not take Iris’s calls. He leaves her desk exactly as it was, with the camera bag on the chair, in case.',
      },
      iris: {
        heading: 'Rich and damned',
        text: 'A pink convertible, a white coat and ten percent of everything Monstrique, forever, including the clause Odette always joked about. Some nights Iris still drives past the Last Call at three in the morning and listens for the ice machine.',
      },
    },
    violet: {
      paid: 'The fee Iris won for Violet is on the nightstand of her new apartment the next morning, untouched. Violet left it there. Keep it, honey. You’ll want to count it.',
      unpaid:
        'Violet was never paid. Iris could pay her now, ten times over. The ghost is gone and the money is not.',
    },
    favours: (names) =>
      'The stars Iris once helped stop returning her calls: ' + names + '.',
    portrait:
      'Iris kept the negative of the Countess’s portrait. She never prints it. She never throws it away.',
    credit: 'Marta had said yes to her name on a sleeve. Iris sold the sleeve.',
    gavin: {
      heading: 'Gavin keeps the frames',
      reported:
        'Gavin, already reported, keeps the mist frames. Every year he mails Iris a print. She pays him to stop. He does not stop.',
      unreported:
        'Gavin keeps the mist frames, and nobody reports him, because nobody is filing anything. Every year he mails Iris a print. She pays him to stop.',
    },
    romance: (names) =>
      'Money buys a lot of dinners. Not one of them is with ' +
      names +
      '. Word about the convertible got around.',
  },
}

/** Favours that put an erased or overlooked star in Iris's debt. */
const FAVOURS: ReadonlyArray<readonly [string, string]> = [
  ['invoice-returned', 'Francesca Stein'],
  ['records-hosed', 'Laguna Brine'],
  ['billing-restored', 'Cleo Pappatra'],
  ['vespa-portrait', 'Dr. Vespa Vane'],
  ['blobzo-solid', 'Blobzo'],
  ['masters-returned', 'Siobhan MacRae'],
  ['pack-truce', 'Nyx Sable'],
  ['albina-portrait', 'Allie Gator'],
]

function listOf(parts: readonly string[]): string {
  if (parts.length < 2) return parts.join('')
  return parts.slice(0, -1).join(', ') + ' and ' + parts.at(-1)!
}

/** The stars whose favours this case did, in the order Iris met them. */
export function favoursDone(state: Pick<CaseState, 'flags'>): string[] {
  return FAVOURS.filter(([flag]) => state.flags.includes(flag)).map(
    ([, name]) => name,
  )
}

/** Women whose romance Iris said yes to, by the beats in the case. */
export function romancesKept(state: Pick<CaseState, 'flags'>): string[] {
  return ROMANCE_ARCS.filter((arc) =>
    arc.beats.some((beat) => state.flags.includes(beat.id)),
  ).map((arc) => arc.name.replace(/^The /, 'the '))
}

export function epilogueTone(ending: ChapterSixEnding): EpilogueTone {
  return PLANS[ending].tone
}

export function epilogueEthic(ending: ChapterSixEnding): string {
  return PLANS[ending].ethic
}

export interface EpilogueOptions {
  audience: 'general' | 'mature'
  /** Romance shown (mature edition only). */
  romance: boolean
}

/**
 * The epilogue for a chapter-six ending: seven core cards, then Gavin, then
 * (mature edition, romance shown) the relationships kept. A case with no
 * favours, no fee and no romance still gets every core card.
 */
export function epilogueFor(
  ending: ChapterSixEnding,
  state: Pick<CaseState, 'flags'> | null,
  options: EpilogueOptions,
): EpilogueCard[] {
  const plan = PLANS[ending]
  const flags = state?.flags ?? []
  const has = (flag: string) => flags.includes(flag)
  const cards = EPILOGUE_CORE.map((subject): EpilogueCard => {
    const base = plan.core[subject as keyof EpiloguePlan['core']]
    const always =
      subject === 'marta' && ending === 'miss-somebody' ? [plan.credit] : []
    const extra: string[] = []
    if (state && subject === 'ghosts')
      extra.push(has('violet-paid') ? plan.violet.paid : plan.violet.unpaid)
    if (state && subject === 'stars') {
      const names = favoursDone({ flags })
      if (names.length) extra.push(plan.favours(listOf(names)))
    }
    if (subject === 'countess' && has('countess-portrait'))
      extra.push(plan.portrait)
    if (subject === 'marta' && !always.length && has('marta-credit'))
      extra.push(plan.credit)
    return {
      id: ending + '-' + subject,
      subject,
      heading: base.heading,
      text: [base.text, ...always, ...extra].join(' '),
      reactive: extra.length > 0,
    }
  })
  if (state)
    cards.push({
      id: ending + '-gavin',
      subject: 'gavin',
      heading: plan.gavin.heading,
      text: has('stalker-reported')
        ? plan.gavin.reported
        : plan.gavin.unreported,
      reactive: true,
    })
  if (state && options.audience === 'mature' && options.romance) {
    const kept = romancesKept({ flags })
    if (kept.length)
      cards.push({
        id: ending + '-romance',
        subject: 'romance',
        heading: EPILOGUE_SUBJECTS.romance,
        text: plan.romance(listOf(kept)),
        reactive: true,
      })
  }
  return cards
}
