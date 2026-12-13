// /utils/gameCastBackfill/ecotoneLocalsData.ts
//
// Ecotone (Weird Humboldt) mystery locals, transcribed by hand from the twelve
// cases in utils/ecotone/mysteries/cases/*.ts. Each person here appears before
// the case's reveal: in its hook, in a gate's message or body, in a gate
// approach's outcome, or by name in its provenance line. Nothing is drawn from
// a case's reveal, branches or endings, and the people whose identity is the
// twist (or who only appear once the twist is out) are left out on purpose,
// so a Character made from this table never spoils a case.
//
// `line` is a verbatim quote from the case text (the file's own curly
// apostrophes are kept), or '' when nothing pre-reveal fit without hinting.

export type EcotoneLocal = {
  /** `<case id>-<firstname-lastname slug>`, unique */
  key: string
  name: string
  /** the Mystery's `id` field, exactly */
  caseId: string
  /** Short role as the case describes it, e.g. "Admin of the Ridge Ram Watchers" (under 120 chars) */
  role: string
  /** One or two sentences, in your own plain words, saying who they are as the player first meets them. No twist. */
  about: string
  /** A line they actually say in the case text, copied verbatim, or '' if none */
  line: string
  /** Physical description if the text gives one, else '' */
  look: string
  /** file path where you found them */
  evidence: string
}

const CASES = 'utils/ecotone/mysteries/cases'

export const ECOTONE_LOCALS: readonly EcotoneLocal[] = [
  // The Mystery of the Crab Pot Ghost
  {
    key: 'crab-pot-ghost-teo',
    name: 'Teo',
    caseId: 'crab-pot-ghost',
    role: "Graciela's grandkid in King Salmon, owner of a marine scanner",
    about:
      "Teo texts you at five in the morning about a crab pot in their grandmother's locked living room, and keeps relaying odd radio traffic from the bay.",
    line: 'are u up. crustacean emergency.',
    look: '',
    evidence: `${CASES}/crabPotGhost.ts`,
  },
  {
    key: 'crab-pot-ghost-graciela',
    name: 'Graciela',
    caseId: 'crab-pot-ghost',
    role: "Teo's grandmother, who lives in the blue house past the bait shop in King Salmon",
    about:
      'Graciela woke to nine live Dungeness crabs dripping onto her decades-old rug behind a locked door. She saw someone in yellow pulling pots off Buhne Point at four in the morning.',
    line: 'I saw them off Buhne Point at four this morning, out in the drizzle, pulling pots like it was 1970.',
    look: '',
    evidence: `${CASES}/crabPotGhost.ts`,
  },
  {
    key: 'crab-pot-ghost-royce',
    name: 'Royce',
    caseId: 'crab-pot-ghost',
    role: 'Retired welder next door to Graciela',
    about:
      'Royce hoses out a skiff on a trailer at dawn, has fixed every lock on the street, and dislikes the new landlord even more than Graciela does.',
    line: '',
    look: 'A yellow rain jacket.',
    evidence: `${CASES}/crabPotGhost.ts`,
  },

  // The Mystery of Murder Mountain
  {
    key: 'crow-court-dot-kimura',
    name: 'Dot Kimura',
    caseId: 'crow-court',
    role: 'Bartender at the nameless tavern at the bend above Alderpoint',
    about:
      'Dot is eighty-two and has poured coffee on this ridge since before the road was paved. She calls about crows on behalf of the geology students and insists she does not need help herself.',
    line: 'Both are true, and only one of them is funny.',
    look: '',
    evidence: `${CASES}/crowCourt.ts`,
  },
  {
    key: 'crow-court-odette',
    name: 'Odette',
    caseId: 'crow-court',
    role: 'Geology student whose field camp was run off the ridge',
    about:
      'Odette gave Dot your number after a feathered figure chased the geology camp away, and keeps texting you photos and news from the bar.',
    line: 'In rows. Pointing.',
    look: '',
    evidence: `${CASES}/crowCourt.ts`,
  },
  {
    key: 'crow-court-brent',
    name: 'Brent',
    caseId: 'crow-court',
    role: 'Treasure hunter with a metal detector',
    about:
      'Brent is one of two men with a metal detector and a lot of opinions who come up the ridge looking for money they believe is buried at the old Pell homestead.',
    line: '',
    look: '',
    evidence: `${CASES}/crowCourt.ts`,
  },

  // The Mystery of the Ridge Ram
  {
    key: 'kneeland-ram-dwight',
    name: 'Dwight',
    caseId: 'kneeland-ram',
    role: 'Admin of the Ridge Ram Watchers',
    about:
      'Dwight is twenty-two, runs the cryptid-hunting group camped at the mile 4 turnout, and is sure the Ridge Ram leaves tribute on the cars it dents.',
    line: 'Cryptids do tribute.',
    look: '',
    evidence: `${CASES}/kneelandRam.ts`,
  },
  {
    key: 'kneeland-ram-glenda',
    name: 'Glenda',
    caseId: 'kneeland-ram',
    role: 'Oldest of the Ridge Ram Watchers, a retired long-haul trucker',
    about:
      'Glenda keeps a spiral notebook of every Ridge Ram sighting and shares it with newcomers who earn it.',
    line: '',
    look: '',
    evidence: `${CASES}/kneelandRam.ts`,
  },
  {
    key: 'kneeland-ram-tamsin',
    name: 'Tamsin',
    caseId: 'kneeland-ram',
    role: 'Member of the Ridge Ram Watchers',
    about:
      "Tamsin is a Watcher who knows the group's cryptid spreadsheet well enough to catch a tall tale on the spot.",
    line: '',
    look: '',
    evidence: `${CASES}/kneelandRam.ts`,
  },
  {
    key: 'kneeland-ram-hector-villanueva',
    name: 'Hector Villanueva',
    caseId: 'kneeland-ram',
    role: 'Retired pharmacist who drives the clawfoot bathtub cart',
    about:
      'Hector is sixty-nine and one of the over-sixty drivers in the old shearing shed above the fog. He takes newcomers seriously once they can keep up in a push-start.',
    line: 'You’re in, kid. Provisionally.',
    look: 'Forearms like bridge cables.',
    evidence: `${CASES}/kneelandRam.ts`,
  },
  {
    key: 'kneeland-ram-sergeant-butters',
    name: 'Sergeant Butters',
    caseId: 'kneeland-ram',
    role: 'The ram who came with the shearing shed on Kneeland ridge',
    about:
      'Sergeant Butters wanders the shed eating whatever he likes while nobody stops him. No driver has ever managed to pass him, so the shed made that a rule.',
    line: '',
    look: 'A shaggy white ram wearing a red bandana.',
    evidence: `${CASES}/kneelandRam.ts`,
  },

  // The Mystery of the Graveyard Gavel
  {
    key: 'midnight-magistrate-lupe-miranda',
    name: 'Lupe Miranda',
    caseId: 'midnight-magistrate',
    role: 'Your stats study group partner, granddaughter of Tony Miranda',
    about:
      "Lupe meets you on a Ferndale corner holding the same cream summons you got, after her grandfather's gnome vanished and a board from their own fence turned up on the porch.",
    line: 'My family is haunted now',
    look: '',
    evidence: `${CASES}/midnightMagistrate.ts`,
  },
  {
    key: 'midnight-magistrate-tony-miranda',
    name: 'Tony Miranda',
    caseId: 'midnight-magistrate',
    role: 'Eighty-six-year-old widower on the Miranda side of the fence',
    about:
      "Tony still sets out his late wife Pilar's good cups for company and has not spoken to the Halvorsens next door in decades. He holds the returned fence board like a rifle.",
    line: 'My Pilar would’ve gone up that hill in her slippers just to see the wig.',
    look: '',
    evidence: `${CASES}/midnightMagistrate.ts`,
  },
  {
    key: 'midnight-magistrate-signe-halvorsen',
    name: 'Signe Halvorsen',
    caseId: 'midnight-magistrate',
    role: 'Eighty-four-year-old matriarch on the Halvorsen side of the fence',
    about:
      "Signe holds the Mirandas' ceramic gnome like a hostage and swears she will not attend the Midnight Court, though she has been seen buying a new hat.",
    line: 'Also, what does one wear.',
    look: '',
    evidence: `${CASES}/midnightMagistrate.ts`,
  },

  // The Mystery of the Midnight Mane
  {
    key: 'midnight-mane-dani',
    name: 'Dani',
    caseId: 'midnight-mane',
    role: 'Plays Columbia in the Bellwether Palace midnight shadow cast',
    about:
      'Dani texts you after the masked lion turns up at the midnight show again and asks someone outside the cast to look into it.',
    line: 'we need someone not in the cast to look into it',
    look: '',
    evidence: `${CASES}/midnightMane.ts`,
  },
  {
    key: 'midnight-mane-brody',
    name: 'Brody',
    caseId: 'midnight-mane',
    role: "Lead of the Bellwether's current midnight cast",
    about:
      'Brody is furious that the lion keeps stealing his entrance and his ovations, and gets more nervous every Saturday.',
    line: 'The lion stole my entrance. My turn. And it got a standing ovation.',
    look: 'Blond, and still in heels after the show.',
    evidence: `${CASES}/midnightMane.ts`,
  },
  {
    key: 'midnight-mane-marguerite-tsai',
    name: 'Marguerite Tsai',
    caseId: 'midnight-mane',
    role: 'Owner of the Bellwether Palace',
    about:
      'Marguerite owns the old vaudeville house and is in the middle of selling it to a buyer from a Eureka outfit called Gull & Gable.',
    line: '',
    look: '',
    evidence: `${CASES}/midnightMane.ts`,
  },
  {
    key: 'midnight-mane-gil',
    name: 'Gil',
    caseId: 'midnight-mane',
    role: 'Projectionist at the Bellwether Palace',
    about:
      'Gil is eighty-one and has run the projection booth since the platters were new. A reel he never spliced keeps appearing on the end of the print.',
    line: 'There’s a reel on the end of the print that wasn’t there when I threaded it.',
    look: 'Hands that do not shake.',
    evidence: `${CASES}/midnightMane.ts`,
  },
  {
    key: 'midnight-mane-pops',
    name: 'Pops',
    caseId: 'midnight-mane',
    role: 'Oldest member of the Bellwether midnight cast',
    about:
      "Pops remembers the show's old audience callbacks and is careful about which names he will say out loud.",
    line: 'Those callbacks died in the eighties.',
    look: '',
    evidence: `${CASES}/midnightMane.ts`,
  },
  {
    key: 'midnight-mane-ronnie-delacroix',
    name: 'Ronnie "Lady Mane" Delacroix',
    caseId: 'midnight-mane',
    role: 'Former lead of the Bellwether shadow cast',
    about:
      "Ronnie led the Bellwether's midnight show for thirty-odd years, and has quietly been teaching Brody her old routine.",
    line: '',
    look: 'Silver hair and sharp eyeliner.',
    evidence: `${CASES}/midnightMane.ts`,
  },

  // The Mystery of the Sea-Goat of Samoa
  {
    key: 'sea-goat-jojo',
    name: 'Jojo',
    caseId: 'sea-goat',
    role: 'Night-shift tow truck driver',
    about:
      'Jojo keeps towing abandoned scrap-thief trucks off the mill road on Samoa and calls you about a goat with a tail. She brings maple bars and a crowbar.',
    line: 'Do you do monsters?',
    look: '',
    evidence: `${CASES}/seaGoat.ts`,
  },
  {
    key: 'sea-goat-dolores-ybarra',
    name: 'Dolores Ybarra',
    caseId: 'sea-goat',
    role: 'Longtime resident of the Samoa company-town cottages',
    about:
      'Dolores is seventy-six, re-canes porch chairs without stopping for visitors, and remembers the mill whistle and the foreman who blew it.',
    line: 'MY GRANDSON IS TYPING. I DO NOT TEXT.',
    look: '',
    evidence: `${CASES}/seaGoat.ts`,
  },
  {
    key: 'sea-goat-walt-keough',
    name: 'Walt Keough',
    caseId: 'sea-goat',
    role: 'Last foreman of the Samoa pulp mill',
    about:
      'Walt blew the brass mill whistle by hand at every shift change and carried it home on his shoulder when the mill closed. He now lives in Yuma with his sister.',
    line: '',
    look: '',
    evidence: `${CASES}/seaGoat.ts`,
  },
  {
    key: 'sea-goat-tess-keough',
    name: 'Tess Keough',
    caseId: 'sea-goat',
    role: "Eelgrass restoration biologist, Walt Keough's daughter",
    about:
      'Tess has spent nine years in waders running an eelgrass restoration project in Humboldt Bay, grant to grant.',
    line: '',
    look: '',
    evidence: `${CASES}/seaGoat.ts`,
  },

  // The Mystery of the Second Voice
  {
    key: 'second-voice-marisol',
    name: 'Marisol',
    caseId: 'second-voice',
    role: 'Owner of the Seawall Bait and Tackle on the Trinidad harbor road',
    about:
      'Marisol opened the bait shop a year ago, keeps her radio on the Harbor Hour all day, and is the first to wave you over about it.',
    line: 'I put that squid sign up before I knew I was doing it.',
    look: '',
    evidence: `${CASES}/secondVoice.ts`,
  },
  {
    key: 'second-voice-lyle-pettibone',
    name: 'Lyle Pettibone',
    caseId: 'second-voice',
    role: 'Sweetest man on the Trinidad pier by morning, crankiest bartender in Westhaven after dark',
    about:
      "Lyle cheerfully buys sardines and asks after everyone's mother on the pier, and also works nights behind the bar at the Double Hitch. The Harbor Hour never says a word about him.",
    line: '',
    look: 'A scar through the eyebrow; a yellow rain slicker on the pier, a black T-shirt behind the bar.',
    evidence: `${CASES}/secondVoice.ts`,
  },
  {
    key: 'second-voice-darlene',
    name: 'Darlene',
    caseId: 'second-voice',
    role: 'Regular at the end of the Trinidad pier',
    about:
      'Darlene finally tells Mo, kindly, that his seagull-and-lawyer joke has never once been funny, right after the Harbor Hour says she thinks so.',
    line: 'Nine years I’ve been meaning to say that',
    look: '',
    evidence: `${CASES}/secondVoice.ts`,
  },
  {
    key: 'second-voice-mo',
    name: 'Mo',
    caseId: 'second-voice',
    role: 'Trinidad pier regular with exactly one joke',
    about:
      'Mo has told the same joke about a seagull and a lawyer for years, and is stricken when Darlene finally says what she thinks of it.',
    line: '',
    look: '',
    evidence: `${CASES}/secondVoice.ts`,
  },
  {
    key: 'second-voice-davey',
    name: 'Davey',
    caseId: 'second-voice',
    role: 'Works at the Double Hitch Tavern in Westhaven',
    about:
      'Davey vouches that Lyle worked the bar all night and has a photo from 2:14 a.m. to prove it.',
    line: '',
    look: '',
    evidence: `${CASES}/secondVoice.ts`,
  },

  // The Mystery of the Stubborn Herd
  {
    key: 'stubborn-herd-rosie-quaresma',
    name: 'Rosie Quaresma',
    caseId: 'stubborn-herd',
    role: 'Runs the counter, the website and the goat at the Quaresma Family Creamery',
    about:
      'Rosie is twenty and calls you in about aged cheese wheels vanishing from the family cave. She feeds you a tasting flight before you sit down and wants her grandmother kept out of it.',
    line: 'Come taste stuff and solve crimes. I will feed you.',
    look: '',
    evidence: `${CASES}/stubbornHerd.ts`,
  },
  {
    key: 'stubborn-herd-alma-quaresma',
    name: 'Alma Quaresma',
    caseId: 'stubborn-herd',
    role: "Head of the Quaresma Family Creamery, Rosie's grandmother and boss",
    about:
      "Alma is eighty, makes the creamery's oldest-recipe wheels herself, and can outstare almost anyone on her porch.",
    line: '',
    look: 'Eighty, five feet tall, built like a fence post.',
    evidence: `${CASES}/stubbornHerd.ts`,
  },
  {
    key: 'stubborn-herd-trevor',
    name: 'Trevor',
    caseId: 'stubborn-herd',
    role: 'Surveyor for Bayline Coastal Holdings',
    about:
      'Trevor is staking out forty-eight luxury homes on the Quaresma bottomland and keeps getting walked off it by slow, determined cows. He also says he saw a glowing calf.',
    line: 'they dont run. they just walk at you very slowly forever',
    look: '',
    evidence: `${CASES}/stubbornHerd.ts`,
  },
  {
    key: 'stubborn-herd-inez',
    name: 'Inez',
    caseId: 'stubborn-herd',
    role: "Trevor's survey partner at Bayline Coastal Holdings",
    about:
      "Inez eats her sandwich through every cow standoff and keeps the county's maps handy on her tablet.",
    line: 'By a Quaresma. Not the one who’s eighty.',
    look: '',
    evidence: `${CASES}/stubbornHerd.ts`,
  },

  // The Mystery of the Two-Tailed Mermaid
  {
    key: 'two-tailed-mermaid-nadia',
    name: 'Nadia',
    caseId: 'two-tailed-mermaid',
    role: 'Fire spinner on the Arcata Plaza',
    about:
      "Nadia keeps finding her missing friend Coral's busking hat on the Plaza at sunrise, full of sea glass, and asks you to come with her to the beach where it was first found.",
    line: 'I don’t want to be on that beach alone',
    look: 'Wears her fire-spinning chains as a belt.',
    evidence: `${CASES}/twoTailedMermaid.ts`,
  },
  {
    key: 'two-tailed-mermaid-gordon',
    name: 'Gordon',
    caseId: 'two-tailed-mermaid',
    role: 'Volunteer seal counter at the Little River mouth, a retired shop teacher',
    about:
      'Gordon counts the harbor seals at the river mouth every week and has noticed the seals reacting to singing on the rocks at dusk. Gordon keeps everything in a spreadsheet.',
    line: 'I count the seals at this river mouth every week, rain or shine.',
    look: 'Carries a waterproof notebook full of tally marks.',
    evidence: `${CASES}/twoTailedMermaid.ts`,
  },
  {
    key: 'two-tailed-mermaid-coral-venn',
    name: 'Coral Venn',
    caseId: 'two-tailed-mermaid',
    role: 'Arcata Plaza busker who went missing a year ago',
    about:
      'Coral did her last show on the Plaza a year ago; the next morning her van was in the lot at Clam Beach and her green belled hat lay on the sand. Searchers looked for a week.',
    line: '',
    look: '',
    evidence: `${CASES}/twoTailedMermaid.ts`,
  },

  // The Mystery of the Virgin Sacrifice
  {
    key: 'virgin-sacrifice-brynn',
    name: 'Brynn',
    caseId: 'virgin-sacrifice',
    role: 'Self-appointed president of the student Paranormal Society',
    about:
      'Brynn emails the whole campus list about robed figures on a ridge above Rio Dell after one tied a red ribbon to her car mirror. She has kept a spreadsheet of cult sightings since ninth grade.',
    line: 'Anyone with a car and a spine, please come.',
    look: '',
    evidence: `${CASES}/virginSacrifice.ts`,
  },

  // The Mystery of the Wandering Arrows
  {
    key: 'wandering-arrows-priya',
    name: 'Priya',
    caseId: 'wandering-arrows',
    role: 'Outdoor club trip leader',
    about:
      "Priya's club finds an arrow wedged behind the Black Sands Beach trailhead sign, pointing at a rock out in the ocean, and she texts you about it.",
    line: 'it points at nothing. like the ocean. like specifically a rock IN the ocean',
    look: '',
    evidence: `${CASES}/wanderingArrows.ts`,
  },
  {
    key: 'wandering-arrows-dmitri',
    name: 'Dmitri',
    caseId: 'wandering-arrows',
    role: 'Hydrology major on the outdoor club trip',
    about:
      'Dmitri got lost on the trail, fell asleep, and woke beside a burned-out fire with a trail map drawn on the back of his hand. He followed it and it was right.',
    line: 'I followed it here. It was right.',
    look: 'A beard he is still negotiating with.',
    evidence: `${CASES}/wanderingArrows.ts`,
  },
  {
    key: 'wandering-arrows-hap-sundberg',
    name: 'Hap Sundberg',
    caseId: 'wandering-arrows',
    role: 'Sheep rancher in the Mattole Valley',
    about:
      'Hap is seventy-nine, remembers the 1992 quakes lifting the coast out of the sea, and has an arrow in his fence post that will not hold still.',
    line: 'I remember ’92, and I don’t like things that won’t hold still.',
    look: '',
    evidence: `${CASES}/wanderingArrows.ts`,
  },

  // The Mystery of the Dated Jugs
  {
    key: 'water-bearer-nell-okafor',
    name: 'Nell Okafor',
    caseId: 'water-bearer',
    role: 'Retired Blue Lake school bus driver living on a well road',
    about:
      'Nell knows every driveway out past the city water by its pothole. Six jugs turned up on her road overnight and she wants someone to look before the neighbors drink them.',
    line: 'Nobody heard a step. And the dogs didn’t bark, which out here is the real miracle.',
    look: '',
    evidence: `${CASES}/waterBearer.ts`,
  },
  {
    key: 'water-bearer-earl',
    name: 'Earl',
    caseId: 'water-bearer',
    role: 'Korbel resident and overnight radio caller',
    about:
      'Earl calls the community radio show about a humming light over the Mad River, then turns up on the gravel bar in boots to watch it.',
    line: 'Planes don’t hum in harmony, is my point.',
    look: '',
    evidence: `${CASES}/waterBearer.ts`,
  },
  {
    key: 'water-bearer-arlo',
    name: 'Arlo',
    caseId: 'water-bearer',
    role: 'Old-timer in a camp chair on the Mad River gravel bar',
    about:
      'Arlo delivered propane up the Korbel back roads in 1974, including to the Long Bucket Ranch before its members vanished.',
    line: 'Same as ’74',
    look: '',
    evidence: `${CASES}/waterBearer.ts`,
  },
]
