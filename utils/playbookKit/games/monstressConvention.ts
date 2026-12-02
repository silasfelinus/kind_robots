import type { PlaybookKitSpec } from '../types'
import { MONSTRIQUE_TRAILER_BEATS } from '../../monstrique/trailer'

export const MONSTRESS_CONVENTION: PlaybookKitSpec = {
  id: 'monstress-convention',
  conductorSlug: 'monstress-convention',
  title: 'Monstrique',
  tagline: "Everybody's a monster. Somebody's a murderer.",
  premise:
    'In Midnight City, the agent behind MONSTRIQUE has been murdered at a seedy motel, and her ghost hires the city’s most squeamish blogger to find out who did it. You are his assistant. You touch everything.',
  tier: 'vignette',
  route: '/admin/monstrique',
  keyArt: {
    brief:
      'A neon, rain-soaked two-storey Last Call Motor Lodge in Midnight City, ice machine glowing, two ghost women in the Room 205 window and a MONSTRIQUE: REAWAKENED billboard',
    alt: 'Last Call Motor Lodge under a Monstrique billboard',
  },
  acts: [
    {
      id: 1,
      title: 'The Last Call',
      blurb:
        'Your client is dead. Work the motel, satisfy two ghosts and earn a lead into sixty years of Monstrique.',
    },
    {
      id: 2,
      title: 'Beach Hex',
      blurb:
        'The knife says Starlite Pictures, 1964. Run an old reel, read an unpaid invoice and find the face scratched off a sleeve.',
    },
    {
      id: 3,
      title: 'Brine Bottoms',
      blurb:
        'Four knives went on the poster. Account for the lagoon girl’s: a backwards credit, a fish-stick statement, a look-alike’s contract and a dagger in a bayou pawn case.',
    },
    {
      id: 4,
      title: 'Silver Bite',
      blurb:
        'Up the hill and down the Mile: a royalty barcode under a sticker, a greasepaint for people with no shade, an alibi on tape and two witnesses in a motel hot tub.',
    },
    {
      id: 5,
      title: 'Six Decades of Screams',
      blurb:
        'The convention, the Pack’s dive bar and the sewers under the motel: a wolf girl’s alibi, an alligator’s 1963 program, all five knives counted and an ice bucket at the bottom of a hatch.',
    },
    {
      id: 6,
      title: 'Last Call Again',
      blurb:
        'Back to the motel, the joke shop and the hill: fog that climbs stairs, a laugh on a tape, a night manager’s gloves, a costume order and the one question nobody asked Violet. Then choose the front page.',
    },
  ],
  meters: [{ id: 'leads', label: 'Leads', min: 0, max: 10, start: 0 }],
  factions: [],
  cast: [
    {
      id: 'iris',
      name: 'Iris Quill',
      role: 'follower',
      tagline:
        'Assistant, photographer and the only pair of hands at The Unwashed Truth. Flirts with anyone who stands still.',
      portrait: {
        brief:
          'Charming resourceful grown woman photojournalist with camera, practical coat and sharp expression, illustrated retro adventure-game portrait',
        src: '/monstress-convention/portraits/iris-neutral.webp',
        alt: 'Iris Quill, black hair with a white streak, berry lipstick and gold hoops, in her rose trench coat',
      },
    },
    {
      id: 'nico',
      name: 'Norbert “Norb” Vale',
      role: 'figure',
      tagline:
        'Midnight City’s premiere blogger: four foot eleven, double-gloved, all about the case. Always says no.',
      portrait: {
        brief:
          'Very SHORT stocky geeky comic figure: big round head, untidy brown hair greying at the temples, round bulbous pink nose, grey stubble, small round wire spectacles with a thick magnifying lens over his right eye, hot-pink T-shirt under a rumpled charcoal jacket and bow tie, bright yellow rubber gloves. Cartoon caricature, decidedly NOT suave, handsome, muscular or romantic. An original absurd mystery-game sidekick.',
        src: '/monstress-convention/portraits/norb-neutral.webp',
        alt: 'Norb Vale in his round glasses with the thick lens over his right eye, hot-pink T-shirt and bow tie',
      },
    },
    {
      id: 'odette',
      name: 'Odette Harker',
      role: 'figure',
      tagline:
        'The agent who built Monstrique. Murdered, furious and now your client.',
      portrait: {
        brief:
          'Spectral woman talent agent with stern glamorous appearance, elegant evening outfit, expressive theatrical noir ghost portrait',
        src: '/monstress-convention/portraits/odette-neutral.webp',
        alt: 'Odette Harker’s ghost, pale blue in a grey suit and pearls',
      },
    },
    {
      id: 'violet',
      name: 'Violet Wisp',
      role: 'figure',
      tagline:
        'Hired for one night as a vampire, now haunting Room 205 with her client forever. The sharpest witness in the room.',
      romance: {
        arc: 'A working woman stuck in the afterlife with an unpaid bill. Square her night and she may square yours.',
        moments: ['cold-kiss'],
      },
      portrait: {
        brief:
          'Adult woman ghost with lavender aura in a rented satin vampire cape and plastic fangs, wry observant face, glamorous pin-up noir portrait',
        src: '/monstress-convention/portraits/violet-neutral.webp',
        alt: 'Violet Wisp’s ghost in her rented vampire cape',
      },
    },
    {
      id: 'unknown-killer',
      name: 'The Hidden Hand',
      role: 'villain',
      primary: true,
      tagline: 'One ornamental blade, two deaths, too many contracts.',
      portrait: {
        brief:
          'Unidentifiable silhouetted hand holding an elaborate jewel-handled stage knife outside motel room, no graphic violence',
      },
    },
  ],
  reveals: [
    {
      id: 'ghost-accounts',
      title: 'Two Ghosts, Two Stories',
      teaser:
        'An agent remembers contracts; her companion remembers the sounds.',
      text: 'Odette and Violet have different evidence and neither knows who killed them.',
      act: 1,
      about: ['odette', 'violet'],
    },
  ],
  endings: [
    {
      id: 'lead-earned',
      title: 'The Convention Lead',
      tone: 'hopeful',
      summary:
        'Iris and Norb trace the knife to a 1964 Beach Hex prop and follow it to the convention.',
      hint: 'Document the knife, establish the time, clear the stalker and ask both ghosts.',
      about: ['iris', 'nico', 'odette', 'violet'],
      art: {
        brief:
          'Iris and tiny gloved Norb under a Six Decades of Screams banner outside the convention hall, neon noir comedy illustration',
        src: '/monstress-convention/endings/lead-earned.webp',
        alt: 'Iris photographs a glittering convention display of monster starlets while Norb holds up the bagged Beach Hex prop dagger, a beach towel under his arm.',
      },
    },
    {
      id: 'fifth-hexblade',
      title: 'The Fifth Hexblade',
      tone: 'secret',
      summary:
        'The full file: the lobby shrine is missing a knife, and the vanished ice bucket points to someone who still wears a stage face.',
      hint: 'The motel keeps a few secrets after the lead is filed. Count what is missing before you leave for the convention.',
      about: ['iris', 'nico', 'violet', 'unknown-killer'],
      art: {
        brief:
          'Iris pins the last photo to a motel-room cork board while tiny gloved Norb points at a chalk outline of a fifth jewelled dagger, red string running from the shrine, bucket and fangs photos, neon noir comedy',
        src: '/monstress-convention/endings/fifth-hexblade.webp',
        alt: 'Iris pins a photo to a cork board of motel clues strung around a chalk outline of a jewelled dagger while Norb, in yellow gloves, holds a pointer at arm’s length.',
      },
    },
    {
      id: 'five-knives',
      title: 'I Made Five Knives',
      tone: 'secret',
      summary:
        'Chapter Two: the reel, the invoice and the scratched sleeve bring Francesca Stein to admit she made five Hexblades, and only four were ever photographed.',
      hint: 'Chapter Two. Prove the stitched woman was there, then ask her what she made.',
      about: ['iris', 'nico'],
      art: {
        brief:
          'A stitched scientist actress with a lightning-streaked beehive holds up an empty velvet case with five dagger-shaped hollows between two crackling Tesla coils, Iris with her camera and tiny gloved Norb peeking from behind a tin robot costume, neon noir comedy',
        src: '/monstress-convention/endings/five-knives.webp',
        alt: 'Francesca Stein holds up an empty five-slot knife case between two Tesla coils while Iris raises her camera and Norb peeks out from behind a tin robot costume.',
      },
    },
    {
      id: 'real-laguna',
      title: 'The Real Laguna',
      tone: 'secret',
      summary:
        'Chapter Three: the reversed credit, the Lagoon Lass statement, the 2017 look-alike contract and a pawned Hexblade bring Laguna Brine to say it on her porch: the Laguna on stage isn’t Laguna.',
      hint: 'Chapter Three. Prove the song, the face and the knife are hers, then ask her who has been singing as her.',
      about: ['iris', 'nico'],
      art: {
        brief:
          'A big heavily pregnant green-and-gold amphibian woman with feathery pink gills sits on the porch steps of a stilted turquoise trailer with a guitar on her belly and a box of fish sticks bearing her younger face, freshly hosed gold records shining on the skirting, Iris raising her camera and tiny gloved Norb in an orange life jacket on a towel, fireflies, bittersweet bayou comedy',
        src: '/monstress-convention/endings/real-laguna.webp',
        alt: 'Laguna Brine sits on her porch steps with a guitar on her belly and a box of fish sticks bearing her own face, freshly hosed gold records shining on the skirting, while Iris raises her camera and Norb stands well back in a life jacket and yellow gloves.',
      },
    },
    {
      id: 'on-camera',
      title: 'On Camera All Night',
      tone: 'secret',
      summary:
        'Chapter Four: Cleo’s buried 1986 billing, Pappatra No. 0 on the knife’s hilt, the mansion tape and the hot tub’s statement. The shade is for people with no shade, and yet the vampire seems cleared.',
      hint: 'Chapter Four. Find out where everybody else was, then ask the Countess where she was all night.',
      about: ['iris', 'nico'],
      art: {
        brief:
          'A gothic mansion’s private cinema at midnight, a boxy television on a brass cart showing an empty crimson armchair and a timecode, a young-looking vampire starlet with a black bob lounging in a velvet seat gesturing sweetly at the screen, Iris holding up her camera and a little gold makeup jar, tiny gloved Norb on a towel staring at the empty chair, puzzled detective comedy',
        src: '/monstress-convention/endings/on-camera.webp',
        alt: 'Countess Draculina lounges in a velvet cinema seat and gestures sweetly at a television showing an empty crimson armchair, while Iris holds up her camera and a little gold makeup jar and Norb, towel in hand, stares at the empty chair.',
      },
    },
    {
      id: 'little-miss-nobody',
      title: 'Little Miss Nobody',
      tone: 'secret',
      summary:
        'Chapter Five: Siobhan’s alibi, Albina’s 1963 program, all five knives counted and Room 205’s ice bucket at the bottom of the hatch. Every clue points at the night manager, and a careful paper stops pointing and starts proving.',
      hint: 'Chapter Five. Count all five knives and find where the bucket went, then ask the night manager a question.',
      about: ['iris', 'nico'],
      art: {
        brief:
          'A seedy motel front office at night, an empty swivel stool still spinning, long white gloves and a silk headscarf on the counter and a pen standing upright on the register, Iris leaning over with her camera and tiny gloved Norb on the doormat, cliffhanger detective comedy',
        src: '/monstress-convention/endings/little-miss-nobody.webp',
        alt: 'An empty stool spins behind the motel counter, where a pair of long white gloves, a headscarf and a little gold makeup jar lie beside the register, while bare-handed Iris raises her camera and Norb waits on the doormat.',
      },
    },
    {
      id: 'last-call',
      title: 'Last Call',
      tone: 'hopeful',
      summary:
        'Chapter Six: five proofs, a crypt and a confession. Norb prints the whole truth, two ghosts go home at dawn and the boss offers his elbow.',
      hint: 'Chapter Six. Solve the case, then print every word of it.',
      about: ['iris', 'nico', 'odette', 'violet'],
      art: {
        brief:
          'Two glowing ghost women rising arm in arm through a motel ceiling into pink dawn light while Iris and tiny gloved Norb bump elbows below, bittersweet neon noir comedy',
        src: '/monstress-convention/endings/last-call.webp',
        alt: 'Odette and Violet glow arm in arm in the dawn light of Room 205, waving goodbye, while Iris and Norb bump elbows.',
      },
    },
    {
      id: 'miss-somebody',
      title: 'Little Miss Somebody',
      tone: 'bittersweet',
      summary:
        'Chapter Six: the case solved and every name Odette ever painted out put back on a corrected reissue, the drummer on drums at last.',
      hint: 'Chapter Six. Solve the case, then bring Odette’s last file and the drummer’s say-so to the front page.',
      about: ['iris', 'nico', 'odette', 'violet'],
      art: {
        brief:
          'A new record sleeve with a long gold list of names propped on a motel front-desk counter, a smiling night manager in a headscarf and sunglasses holding old drumsticks, Iris photographing her, tender neon noir comedy',
        src: '/monstress-convention/endings/miss-somebody.webp',
        alt: 'Marta, face on at last, holds her old drumsticks behind the counter beside a corrected reissue sleeve while Iris takes her picture and Norb applauds in his yellow gloves.',
      },
    },
    {
      id: 'miss-scapegoat',
      title: 'Little Miss Scapegoat',
      tone: 'comic',
      summary:
        'Chapter Six: the case solved, and the paper prints its own correction, every clue that pointed at the night manager and every one that cleared her.',
      hint: 'Chapter Six. Solve the case, then print the headline about how wrong everybody was.',
      about: ['iris', 'nico'],
      art: {
        brief:
          'Reporters with flash cameras pressed against a motel office window with a giant front page taped inside, a deadpan night manager holding up an ice bucket like a trophy, sheepish Iris and Norb in front, neon noir comedy',
        src: '/monstress-convention/endings/miss-scapegoat.webp',
        alt: 'Reporters crowd the motel office window under a front page reading CORRECTION while Marta raises an ice bucket like a trophy and Iris and Norb look sheepish.',
      },
    },
    {
      id: 'headline-too-early',
      title: 'Headline Too Early',
      tone: 'comic',
      summary:
        'Chapter Six: the case solved and posted before the lawyers read it. Sued into dust by breakfast, forty thousand new readers by lunch.',
      hint: 'Chapter Six. Solve the case, then post it before Norb finishes his footnotes.',
      about: ['iris', 'nico'],
      art: {
        brief:
          'A motel ice-machine alcove turned newsroom, a laptop on the ice machine and legal envelopes stacked to the ceiling, tiny gloved Norb typing gleefully and Iris laughing on a pile of court papers, scrappy neon noir comedy',
        src: '/monstress-convention/endings/headline-too-early.webp',
        alt: 'Norb types on a laptop balanced on the motel ice machine under towers of legal letters while Iris laughs beside him.',
      },
    },
    {
      id: 'ten-percent',
      title: 'Ten Percent Forever',
      tone: 'dark',
      summary:
        'Chapter Six: the case solved and buried for ten percent of everything, forever. Two ghosts go free; one of them never forgives you.',
      hint: 'Chapter Six. Solve the case, then ask Odette what silence is worth.',
      about: ['iris', 'nico', 'odette', 'violet'],
      art: {
        brief:
          'Iris in a white faux-fur coat in the back of a pink convertible outside a neon motel fanning herself with banknotes, a silver ghost toasting her and a lavender ghost turning away on the balcony, tiny gloved Norb appalled on the kerb, guilty neon noir comedy',
        src: '/monstress-convention/endings/ten-percent.webp',
        alt: 'Under the LAST CALL MOTEL neon, Iris lounges in a pink convertible with a fan of banknotes beside a toasting Odette while Violet folds her arms on the balcony and Norb stands in the rain under a tiny umbrella.',
      },
    },
  ],
  moments: [
    {
      id: 'double-murder',
      title: 'Two Women in Room 205',
      caption:
        'Iris finds two murder victims and one unusual ceremonial-looking knife.',
      kind: 'scene',
      act: 1,
      about: ['odette', 'violet', 'unknown-killer'],
      art: {
        brief:
          'Respectful noir aftermath of a double murder in dim motel room, mostly obscured body silhouettes and ornate knife as evidence, no gore',
      },
    },
    {
      id: 'dead-client',
      title: 'Your New Client',
      caption: 'Odette hires Norb from beyond the grave and pays in blackmail.',
      kind: 'scene',
      act: 1,
      about: ['odette', 'nico'],
      art: {
        brief:
          'Glamorous silver-blue ghost agent waving a contract at a tiny gloved germophobe blogger recoiling behind his tall assistant, seedy motel room, comic noir',
      },
    },
    {
      id: 'rental-fangs',
      title: 'Forty-Dollar Fangs',
      caption: 'Iris digs Violet’s rental fangs out of the ice machine.',
      kind: 'scene',
      act: 1,
      about: ['iris', 'violet'],
      art: {
        brief:
          'Iris elbow-deep in a glowing motel ice machine holding up plastic vampire fangs, a horrified tiny man in gloves behind her, neon comedy',
      },
    },
    {
      id: 'cold-kiss',
      title: 'A Cold Kiss',
      caption:
        'Fangs back, fee paid. Violet says thank you the way only a ghost can.',
      kind: 'romance',
      act: 1,
      about: ['iris', 'violet'],
      art: {
        brief:
          'Tasteful pin-up: a lavender ghost woman in a vampire cape kissing Iris, frost blooming on the mirror, Norb visible in the hallway facing the wall, non-explicit',
      },
    },
    {
      id: 'two-ghosts',
      title: 'The Other Two Witnesses',
      caption:
        'Odette and Violet return as distinct ghosts who heard different things.',
      kind: 'scene',
      act: 1,
      about: ['odette', 'violet'],
      art: {
        brief:
          'Two expressive spectral adult women, one agent and one observant companion, appear in a gloomy motel room mirror, playful supernatural mystery',
      },
    },
    {
      id: 'midnight-matinee',
      title: 'Midnight Matinee',
      caption:
        'Clem threads the 1964 reel and the Starlite screen shows the day they cut Francesca.',
      kind: 'scene',
      act: 2,
      about: ['iris', 'nico'],
      art: {
        brief:
          'A forty-foot drive-in screen over moonlit surf playing a black-and-white beach-party film of monster starlets receiving jewelled knives, Iris photographing it from the gravel lot, Norb standing on a towel',
      },
    },
    {
      id: 'scratched-sleeve',
      title: 'The Scratched Sleeve',
      caption:
        'A low flash and a carhop’s gossip put a name to the face scratched off the 1964 sleeve.',
      kind: 'scene',
      act: 2,
      about: ['iris', 'nico'],
      art: {
        brief:
          'Iris holds her camera flash low beside a glass memorabilia case in a retro drive-in snack bar, the raking light revealing a scratched-away beehive silhouette on an old surf-record sleeve, a bat-woman carhop leaning in to gossip',
      },
    },
    {
      id: 'francesca-confesses',
      title: 'Five Knives',
      caption:
        'Francesca Stein: “I made five knives. Four went on the poster.”',
      kind: 'scene',
      act: 2,
      about: ['iris', 'nico'],
      art: {
        brief:
          'A stitched scientist actress in a lab coat beside a blueprint of five numbered jewelled daggers and an empty velvet case, Tesla coils arcing blue, comic noir mystery, no gore',
      },
    },
    {
      id: 'hosed-gold',
      title: 'Hosed Gold',
      caption:
        'Fifty years of gator mud washes off Laguna’s gold records, and the plaque says who wrote Lagoon Lullaby.',
      kind: 'scene',
      act: 3,
      about: ['iris', 'nico'],
      art: {
        brief:
          'Iris sprays a garden hose at a row of muddy gold records nailed round a stilted bayou trailer, one shining like a hubcap, Norb sheltering behind a pickup truck on blocks, fireflies and Spanish moss',
      },
    },
    {
      id: 'number-three',
      title: 'Number Three',
      caption:
        'Delta turns the pawned dagger round: a 3 on the pommel. Accounted for, not acquitted.',
      kind: 'scene',
      act: 3,
      about: ['iris', 'nico'],
      art: {
        brief:
          'A deadpan half-amphibian woman in coveralls turns a jewelled 1960s stage dagger in a glass pawn case to show a small engraved 3 on the pommel, Iris leaning in with her camera, green fluorescent bait-shop light, comic noir, no gore',
      },
    },
    {
      id: 'not-laguna',
      title: 'That Girl Ain’t Me',
      caption:
        'Laguna Brine, on her porch: “That girl ain’t me. I been right here the whole time.”',
      kind: 'scene',
      act: 3,
      about: ['iris', 'nico'],
      art: {
        brief:
          'A big green amphibian woman on a trailer porch at night watching a glamorous look-alike sing on a console TV through the screen door, a guitar on her lap, bittersweet bayou comedy',
      },
    },
    {
      id: 'seems-cleared',
      title: 'And Yet the Vampire Seems Cleared',
      caption:
        'The shade is for people with no shade, and yet the vampire seems cleared.',
      kind: 'scene',
      act: 4,
      about: ['iris', 'nico'],
      art: {
        brief:
          'A young-looking vampire starlet with a black bob and a sweet smile pats an empty velvet cinema seat beside her as Iris holds up a little gold makeup jar and Norb stands on a towel with one gloved finger raised, puzzled detective comedy',
      },
    },
    {
      id: 'gone-for-ice',
      title: 'Gone for Ice',
      caption:
        'The stool spins. The bell over the door rings once. On the register, the pen writes by itself: GONE FOR ICE.',
      kind: 'scene',
      act: 5,
      about: ['iris', 'nico'],
      art: {
        brief:
          'An empty swivel stool spinning behind a motel counter, a pair of long white gloves and a silk scarf left on the register, a fountain pen writing on its own, eerie cliffhanger comedy',
      },
    },
    {
      id: 'nobody-asks',
      title: 'Nobody Ever Asks',
      caption:
        'Violet, watching the door in the mirror all night: “Everybody asks what I saw. Nobody ever asks what I heard.”',
      kind: 'scene',
      act: 6,
      about: ['iris', 'violet'],
      art: {
        brief:
          'A lavender ghost woman in a rented vampire cape and a sharp black wig cupping one ear toward a motel door as a curl of cold mist creeps under it, Iris holding up a spare wig, eerie comedy',
      },
    },
    {
      id: 'last-call-crypt',
      title: 'Last Call in the Crypt',
      caption:
        'Five proofs laid out on a coffin lid, and every candle in the crypt stops flickering.',
      kind: 'scene',
      act: 6,
      about: ['iris', 'nico'],
      art: {
        brief:
          'A candlelit stone crypt with an open coffin, Iris laying five instant photographs on the coffin lid like a winning hand while tiny gloved Norb watches from the bottom step, tense detective comedy',
      },
    },
  ],
  trailer: {
    tagline: 'Two murders, two ghosts, a franchise convention across town.',
    beats: MONSTRIQUE_TRAILER_BEATS,
  },
  allowances: [
    {
      dimension: 'endings',
      max: 11,
      reason:
        'Silas, 2026-11-29: "Go ahead and add limits as needed." Each chapter files its own story, and the finale offers all five STORY-BIBLE endings as front pages the player chooses; the scrapbook keeps one page per filed ending.',
    },
    {
      dimension: 'moments',
      max: 15,
      reason:
        'Silas, 2026-11-29: "Go ahead and add limits as needed." The six-chapter case keeps a scrapbook moment for each chapter’s turning point, the finale’s two included.',
    },
    {
      dimension: 'acts',
      max: 6,
      reason:
        'Each act is one chapter of the six-chapter case in STORY-BIBLE.md, built and filed one at a time; a case only ever plays one chapter at a time and carries its notebook forward. The kit stays at Vignette until playtests earn the next tier.',
    },
  ],
}
