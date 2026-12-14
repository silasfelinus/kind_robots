// /utils/gameCharacterEntries.ts
//
// New Character entries for game characters that had no resource row, each
// written from its own game's code and linked to the games it appears in.
//
// Silas, 2026-12-12: the games have outgrown the early resource write-ups, and
// their characters "should be added to resources and linked". A wave here is
// data. buildGameCharacterEntriesSql() turns it into the statements one Prisma
// migration carries, so the rows land on the unattended deploy path
// (`prisma migrate deploy`) like every other schema change. Each entry:
// - inserts one Character owned by the admin account, and only when no row
//   holds its slug yet, so a re-run or a row made by hand first inserts
//   nothing. Silas, 2026-12-14: game characters are public; "We only need
//   private if mature". So an entry is public unless it is marked isMature,
//   which inserts it private and mature. The first wave (zuzu-cast-entries)
//   shipped private before that rule; publishing step zuzu-cast-entries-public
//   made those rows public;
// - links that Character to its games through GameAppearance, matched by slug,
//   name AND owner, so a row someone else made with the same slug is left
//   alone; resolving the game's Project row through Project.conductorSlug;
// - never updates or deletes.
//
// Slugs carry the world prefix (zuzu-...) so they cannot meet an unrelated
// character's slug. A shipped wave is never edited: corrections go in a new
// wave and a new migration, or through the Character editor once the row
// exists. verifyGameAppearances.test.ts pins each wave's migration to this
// builder's output and every evidence and image path to a real file.
import {
  findGame,
  isGameRole,
  type GameAppearanceStatusValue,
} from './gameRegistry'
import { sqlString, type BackfillLink } from './gameAppearanceBackfill'

export type GameCharacterEntry = {
  slug: string
  name: string
  title?: string
  species: string
  gender: string
  class: string
  role: string
  genre: string
  backstory: string
  personality: string
  drive: string
  quirks: string
  presentation: string
  artPrompt: string
  imagePath?: string
  /** Mature content: inserted private and mature. Everything else is public. */
  isMature?: boolean
  links: BackfillLink[]
}

/**
 * 'public-unless-mature' is the rule for every wave. 'private' records only
 * how the first wave shipped, before Silas's 2026-12-14 rule; a later
 * publishing step made those rows public.
 */
export type GameCharacterEntryVisibility = 'public-unless-mature' | 'private'

export type GameCharacterEntryWave = {
  key: string
  title: string
  status: GameAppearanceStatusValue
  slugPrefix: string
  ownerUserId: number
  visibility: GameCharacterEntryVisibility
  entries: GameCharacterEntry[]
}

const ZUZU_ART_STYLE =
  'anthropomorphic weird west, painterly western art, dusty amber and indigo palette, crisp linework, simple background, no text'

const WEIRD_WEST = 'Weird West'

export const ZUZU_CAST_ENTRIES_WAVE: GameCharacterEntryWave = {
  key: 'zuzu-cast-entries',
  title: 'Zuzu game characters with no resource row yet',
  status: 'WIRED',
  slugPrefix: 'zuzu-',
  ownerUserId: 1,
  visibility: 'private',
  entries: [
    {
      slug: 'zuzu-swamp-witch',
      name: 'The Swamp Witch',
      title: 'Avatar of the Thing Behind the Door',
      species: 'Person-shaped avatar',
      gender: 'she/her',
      class: 'Hexer',
      role: 'Final arcade challenger',
      genre: WEIRD_WEST,
      backstory:
        'The Swamp Witch is the Thing Behind the Door wearing a body it can send out into the world. She waits in the mud at the Thin Place, the last fight before the door itself, and she speaks for the Thing as "we". She does not want to win so much as to bargain: every fighter who reaches her is offered a deal, and those who refuse have to get past her to the door.',
      personality:
        'Patient, sly and unhurried. Talks in bargains and soft threats, never raises her voice, and treats every fight as a negotiation she is sure to win eventually.',
      drive:
        'To keep the door open a crack and collect the debts of everyone who makes a deal with her.',
      quirks:
        'Speaks of herself as "we". Catches a blow in a bottle and keeps it. Sinks into the mud when she is losing and surfaces right under you.',
      presentation:
        'A gaunt woman on a coil of swamp tentacles, mossy green skin, violet and shadow robes, gnarled clawed hands, glass bottles hanging from her belt.',
      artPrompt: `A gaunt swamp witch rising on a coil of mossy tentacles from black mud, violet ragged robes, gnarled clawed hands holding a corked glass bottle, a dark door ajar behind her in the marsh fog, ${ZUZU_ART_STYLE}`,
      imagePath: '/zuzu-showdown-portraits/witch-bust-hd.webp',
      links: [
        {
          gameKey: 'zuzu-showdown',
          role: 'fighter',
          gameEntityKey: 'swamp-witch',
          evidence: 'utils/zuzuShowdown/fighters/swamp-witch.ts',
          note: 'Playable zoner and trapper.',
        },
        {
          gameKey: 'zuzu-showdown',
          role: 'boss',
          gameEntityKey: 'swamp-witch',
          evidence: 'utils/zuzuShowdown/arcade.ts',
          note: 'Last arcade fight before the Thing Behind the Door.',
        },
      ],
    },
    {
      slug: 'zuzu-grave-marshal',
      name: 'The Grave Marshal',
      title: 'Law of the Dead',
      species: 'Skeleton',
      gender: 'he/him',
      class: 'Lawman',
      role: 'Ghost Town boss',
      genre: WEIRD_WEST,
      backstory:
        "Silver Gulch's old marshal kept the law long after he was buried. When the bell began to toll and the dead climbed out of Boot Hill, he climbed out with them and went straight back to work, holding the end of Ghost Town from behind a barricade of coffins. His tin star stays lit as long as he stands.",
      personality:
        'Stern, methodical and stubborn past death. Fights by the book, from cover, with warning shots that are really aimed shots.',
      drive: 'To keep order in a town where nobody is alive to keep it for.',
      quirks:
        'Strikes matches on his badge. Whistles up deputies when the fight turns. Vaults his barricade rather than lose the cover.',
      presentation:
        'A skeletal lawman in a long dusty duster and wide hat, a tarnished star on his chest, a long iron revolver, crouched behind coffins and a whiskey barrel.',
      artPrompt: `A skeletal frontier marshal in a long duster and wide-brimmed hat, a glowing tarnished star on his chest, long revolver raised, crouched behind a barricade of coffins under a full moon, ${ZUZU_ART_STYLE}`,
      links: [
        {
          gameKey: 'zuzu-ghost-trail',
          role: 'boss',
          gameEntityKey: 'marshal',
          evidence: 'utils/arcade/ghostTrail/bosses/marshal.ts',
          note: 'First headline boss, at Boot Hill.',
        },
      ],
    },
    {
      slug: 'zuzu-drowned-ferryman',
      name: 'The Drowned Ferryman',
      title: 'Toll of the Deep',
      species: 'Drowned dead',
      gender: 'he/him',
      class: 'Boatman',
      role: 'Drowned Watering Hole boss',
      genre: WEIRD_WEST,
      backstory:
        'When the river burst its banks the Ferryman drowned with his boat, and he never stopped working the crossing. He poles a black skiff across the Drowned Watering Hole by the light of a corpse-light lantern, and every traveler who wants to cross pays his toll one way or another. Wounded, he sinks and comes back up with his hood torn away and his eyes burning red.',
      personality:
        'Quiet, grim and transactional. Keeps his distance, lets the water do the work, and only grows wild when he is hurt.',
      drive: 'To collect the toll from everyone who crosses his water.',
      quirks:
        'His lantern wards him until he swings. His own dark water follows the skiff wherever it goes. Calls the drowned up from the mud.',
      presentation:
        'A tall drowned boatman in a sodden hood on a black skiff, a corpse-light lantern in one hand and a long dripping oar in the other, a chain wound round him.',
      artPrompt: `A tall drowned ferryman in a sodden hood standing in a black skiff on dark flood water, a pale green lantern in one hand and a long oar in the other, drowned hands reaching from the water, ${ZUZU_ART_STYLE}`,
      links: [
        {
          gameKey: 'zuzu-ghost-trail',
          role: 'boss',
          gameEntityKey: 'ferryman',
          evidence: 'utils/arcade/ghostTrail/bosses/ferryman.ts',
          note: 'Third headline boss, at the ferry landing.',
        },
      ],
    },
    {
      slug: 'zuzu-storm-crow-matriarch',
      name: 'The Storm-Crow Matriarch',
      title: 'Mother of the Gale',
      species: 'Storm Crow',
      gender: 'she/her',
      class: 'Storm caller',
      role: 'Storm Crow Pass boss',
      genre: WEIRD_WEST,
      backstory:
        'The Storm Crows nest in the crags above the pass, and their mother rules the wind there. From two lightning-struck snags at the edge of her territory she calls down feathers, lightning and her own brood on anyone who tries to climb through. She is not the Storm Crow captain of the wider world; she is the matriarch of the nesting grounds.',
      personality:
        'Proud, territorial and fierce in defense of her brood. Screeches her warnings before she strikes, and never fights alone if she can help it.',
      drive: 'To keep the pass, the nests and the storm for her children.',
      quirks:
        'Moves between two perches. Calls her brood at most three times a fight. Dives so hard she sprawls in the dirt afterwards.',
      presentation:
        'A huge crow-woman with storm-dark wings and a mane of white hair, perched on a lightning-split dead tree with thunderheads behind her.',
      artPrompt: `A huge crow-woman with storm-dark wings spread wide and a mane of white hair, perched on a lightning-split dead tree, lightning in the clouds and crows circling, ${ZUZU_ART_STYLE}`,
      links: [
        {
          gameKey: 'zuzu-ghost-trail',
          role: 'boss',
          gameEntityKey: 'matriarch',
          evidence: 'utils/arcade/ghostTrail/bosses/matriarch.ts',
          note: 'Fourth headline boss, at Storm Crow Pass.',
        },
      ],
    },
    {
      slug: 'zuzu-bell-heretic',
      name: 'The Bell Heretic',
      title: 'He Who Rang the Dead',
      species: 'Undead giant',
      gender: 'he/him',
      class: 'Bell-ringer',
      role: 'Mission Bell Tower boss',
      genre: WEIRD_WEST,
      backstory:
        "The bell that raises the dead of the desert hangs in the mission tower, and the Heretic is the hand on its rope. A hunched giant in a crimson robe with a ram's skull under his hood, he swings the great bell on its chain as a weapon and rings it to shake the tower down. When he falls the bell keeps tolling, from somewhere under the mission.",
      personality:
        'Zealous and relentless. Every attack is a ritual, announced with a windup, and the louder the toll the more certain he is that he is right.',
      drive: 'To keep the bell ringing, whatever it wakes.',
      quirks:
        'Sigils ward him until an attack leaves him spent. His robe catches fire at half strength. Crowded against a wall, he heaves himself over his foe.',
      presentation:
        "A hunched giant in a crimson hooded robe, a ram's skull face under the hood, clawed red hands on the chain of a huge bronze bell, a burning heart showing through the robe.",
      artPrompt: `A hunched giant in a crimson hooded robe with a ram's skull face, swinging a huge bronze bell on a chain in a candlelit belfry, crimson sigils glowing around him, ${ZUZU_ART_STYLE}`,
      links: [
        {
          gameKey: 'zuzu-ghost-trail',
          role: 'boss',
          gameEntityKey: 'heretic',
          evidence: 'utils/arcade/ghostTrail/bosses/heretic.ts',
          note: 'Fifth headline boss, in the belfry.',
        },
      ],
    },
    {
      slug: 'zuzu-hollis',
      name: 'Hollis',
      title: 'Raider Mother of the Dry Well',
      species: 'Jackal',
      gender: 'she/her',
      class: 'Raider',
      role: 'Leader of the dry-well band',
      genre: WEIRD_WEST,
      backstory:
        'Hollis leads a starving band of raiders who hold the last water on the road through the rocks, with their kits hidden in the stones behind them. Her band says her name like a prayer. She charges a toll for the well and does not pretend it is fair, only that hunger makes its own rules. Jeffery Mittens scouts for her and swears they are not bad, and he is mostly right.',
      personality:
        'Blunt, hard and honest about it. Names a price the way you would name the price of salt. Hungry, not wicked, and she will tell you so.',
      drive: 'To keep her band and their children alive one more season.',
      quirks:
        'Listens with her arms folded. Remembers every favor owed in both directions. Never lets a stranger see where the kits are hidden.',
      presentation:
        'A lean grey jackal in patched raider leathers and a rag sash, a long knife at her hip, standing at a stone well in red canyon rock.',
      artPrompt: `A lean grey jackal raider woman in patched leathers and a rag sash, arms folded, standing by an old stone well in a red rock canyon, small faces peeking from the rocks behind her, ${ZUZU_ART_STYLE}`,
      imagePath: '/shifting-lands/portraits/hollis.webp',
      links: [
        {
          gameKey: 'zuzu-gamebook',
          role: 'npc',
          gameEntityKey: 'hollis',
          evidence: 'utils/zuzuGamebook/cast.ts',
          note: 'Holds the dry well in Act IV.',
        },
        {
          gameKey: 'zuzu-shifting-lands',
          role: 'traveler',
          gameEntityKey: 'hollis',
          evidence: 'utils/shiftingLands/characters.ts',
        },
      ],
    },
    {
      slug: 'zuzu-sister-wren',
      name: 'Sister Wren',
      title: 'The Novice Who Walked Out',
      species: 'Otter',
      gender: 'she/her',
      class: 'Novice healer',
      role: "Novice at the Abbess's mission",
      genre: WEIRD_WEST,
      backstory:
        "Wren was a young novice at the Abbess's mission, scrubbing bowls in the scullery and taught to keep her voice pleasant and her mouth shut. She knew more than she was allowed to say about what happened to the children who stayed. In the gamebook she is the first person inside the walls who might help; in Shifting Lands she has already walked out, the night she stopped pretending not to know, with the infirmary keys still in her pocket.",
      personality:
        'Frightened but perceptive, gentle and more stubborn than she looks. Notices everything and has been trained not to show it.',
      drive: 'To undo some of the harm she once stayed quiet about.',
      quirks:
        'Talks to the dishwater instead of to people. Carries the infirmary keys. Goes silent the moment an older nun says her name.',
      presentation:
        'A young otter novice in a grey habit and white wimple, damp paws, a ring of iron keys at her belt, looking back over her shoulder.',
      artPrompt: `A young otter novice in a grey habit and white wimple holding a ring of iron keys, looking back over her shoulder in a candlelit mission corridor, ${ZUZU_ART_STYLE}`,
      imagePath: '/shifting-lands/portraits/sister-wren.webp',
      links: [
        {
          gameKey: 'zuzu-gamebook',
          role: 'npc',
          gameEntityKey: 'wren',
          evidence: 'utils/zuzuGamebook/cast.ts',
          note: 'Ally or betrayed at the mission in Act V.',
        },
        {
          gameKey: 'zuzu-shifting-lands',
          role: 'traveler',
          gameEntityKey: 'sister-wren',
          evidence: 'utils/shiftingLands/characters.ts',
        },
      ],
    },
    {
      slug: 'zuzu-silent-kit',
      name: 'The Silent Kit',
      title: 'Our Quiet One',
      species: 'Rabbit',
      gender: 'he/him',
      class: 'Mission ward',
      role: 'Child at the mission',
      genre: WEIRD_WEST,
      backstory:
        'A rabbit kit who has lived at the mission a long time, the nuns call him "our quiet one" and stroke his head as they pass. He never speaks. He has watched other children arrive and then disappear, and he keeps what they left behind in a tin box under a loose brick: a ribbon, a whistle, a doll\'s shoe. Under the box\'s false bottom he keeps an old iron key, and he gives it only to someone he thinks might use it.',
      personality:
        'Silent, watchful and quietly brave. Shows kindness in small hidden acts, like sliding his own supper to a younger child when no one is looking.',
      drive:
        'To keep the memory of the children who vanished, and to get the next one out.',
      quirks:
        'Never speaks. Touches each keepsake in his box the way mourners touch the dead. Ears always flat down his back.',
      presentation:
        'A small rabbit kit in a clean grey smock with ears flat down his back, holding an old iron key, an open tin box of keepsakes at his feet.',
      artPrompt: `A small rabbit child in a clean grey smock with ears flat down his back, holding out an old iron key, a tin box of small keepsakes beside a woodpile at dusk, ${ZUZU_ART_STYLE}`,
      imagePath: '/zuzu-gamebook/scenes/rabbit-kit.webp',
      links: [
        {
          gameKey: 'zuzu-gamebook',
          role: 'npc',
          gameEntityKey: 'kit',
          evidence: 'utils/zuzuGamebook/cast.ts',
          note: 'Holds the key at the mission in Act V.',
        },
      ],
    },
    {
      slug: 'zuzu-mags',
      name: 'Mags',
      title: "Dustwater's Barkeep",
      species: 'Rabbit',
      gender: 'she/her',
      class: 'Barkeep',
      role: 'Saloon keeper in Dustwater',
      genre: WEIRD_WEST,
      backstory:
        'Mags runs the bar in Dustwater with a scattergun under the counter. Above her bottles hangs a single notice: her son Lark, a young rabbit with one bent ear, who went down the mission road and never came back. She has no patience for comfort or lies, only for the truth, and she knows exactly who in town profits from the missing children.',
      personality:
        'Hard, plain-spoken and grieving under it. Trades the truth for kindness and nothing else.',
      drive: 'To learn what happened to Lark, and make someone answer for it.',
      quirks:
        'Keeps one notice framed in knotted string. Pours before you ask. Names names when she trusts you, starting with Gideon Vane.',
      presentation:
        'A grey rabbit in a long coat and red kerchief behind a lamplit bar, a scattergun within reach and a framed notice of a young rabbit above the bottles.',
      artPrompt: `A grey rabbit barkeep woman in a long coat and red kerchief behind a lamplit frontier bar, a scattergun under the counter, a framed hand-drawn notice of a young rabbit above the bottles, ${ZUZU_ART_STYLE}`,
      imagePath: '/shifting-lands/portraits/mags.webp',
      links: [
        {
          gameKey: 'zuzu-gamebook',
          role: 'npc',
          gameEntityKey: 'mags',
          evidence: 'utils/zuzuGamebook/acts/act6.ts',
          note: 'Behind the bar in Dustwater, Act VI.',
        },
        {
          gameKey: 'zuzu-shifting-lands',
          role: 'traveler',
          gameEntityKey: 'mags',
          evidence: 'utils/shiftingLands/characters.ts',
        },
      ],
    },
    {
      slug: 'zuzu-brother-peddler',
      name: 'Brother Peddler',
      title: 'Seller of Blessed Water',
      species: 'Hare',
      gender: 'he/him',
      class: 'Peddler',
      role: 'Traveling seller on the waste road',
      genre: WEIRD_WEST,
      backstory:
        'A hare in a clean black coat with a little tin bell on a cord around his neck, Brother Peddler sells jars of water "blessed by the sisters to the south" to families with nothing left. He works the waystations on the waste road and takes rings, buttons and anything else people will give. He may be a con man, or the last kindness left on that road, and some days he is both.',
      personality:
        'Gentle-voiced, persuasive and slippery. Believes about half of what he says, and never decides which half.',
      drive: 'To get by, and to feel like a good man while he does it.',
      quirks:
        'Asks to be called Brother. Wears the mission bell on a cord. Always owes somebody a favor.',
      presentation:
        'A hare in a clean black coat with a small tin bell on a cord around his neck, holding up a shining glass jar of water beside a half-roofed waystation.',
      artPrompt: `A hare peddler in a clean black coat with a small tin bell on a cord around his neck, holding up a shining jar of water at a ruined desert waystation, a cart of jars behind him, ${ZUZU_ART_STYLE}`,
      imagePath: '/shifting-lands/portraits/brother-peddler.webp',
      links: [
        {
          gameKey: 'zuzu-gamebook',
          role: 'npc',
          gameEntityKey: 'peddler',
          evidence: 'utils/zuzuGamebook/acts/act4.ts',
          note: 'At the waystation in Act IV.',
        },
        {
          gameKey: 'zuzu-shifting-lands',
          role: 'traveler',
          gameEntityKey: 'brother-peddler',
          evidence: 'utils/shiftingLands/characters.ts',
        },
      ],
    },
    {
      slug: 'zuzu-old-ash',
      name: 'Old Ash',
      title: 'Crossroads Witch',
      species: 'Crow',
      gender: 'she/her',
      class: 'Seer',
      role: 'Storm Crow witch at the crossroads',
      genre: WEIRD_WEST,
      backstory:
        "Old Ash is a Storm Crow witch a long way from her cave. She sits on a dead tree where two trails cross, milky-eyed and wrapped in black rags, and sells sight: a feather that shows faces as they really are. She never says what it costs until after. Once she has pricked your thumb she always knows where you are, and she has been known to turn up on a fence post that wasn't there to point the way out.",
      personality:
        'Cryptic, wry and unsettling, with a soft spot she will never admit to. Finishes your thoughts before you have them.',
      drive: 'To collect what she is owed, in her own time and her own coin.',
      quirks:
        'Gives nothing free. Wears bones and bottle-glass on a string. Appears where there was nothing a moment ago.',
      presentation:
        'An old crow witch in a coat of black rags with milky eyes, a string of bones and bottle-glass around her neck, holding up one black feather on a dead branch.',
      artPrompt: `An old crow witch in a coat of black rags with milky white eyes, a necklace of bones and bottle-glass, holding up a single black feather on the branch of a dead tree at a desert crossroads, ${ZUZU_ART_STYLE}`,
      imagePath: '/shifting-lands/portraits/old-ash.webp',
      links: [
        {
          gameKey: 'zuzu-gamebook',
          role: 'npc',
          gameEntityKey: 'old-ash',
          evidence: 'utils/zuzuGamebook/acts/act7.ts',
          note: 'At the crossroads in Act IV; can guide in Act VII.',
        },
        {
          gameKey: 'zuzu-shifting-lands',
          role: 'traveler',
          gameEntityKey: 'old-ash',
          evidence: 'utils/shiftingLands/characters.ts',
        },
      ],
    },
    {
      slug: 'zuzu-gideon-vane',
      name: 'Gideon Vane',
      title: 'Water Baron of Dustwater',
      species: 'Pronghorn',
      gender: 'he/him',
      class: 'Water baron',
      role: 'Owner of every well in Dustwater',
      genre: WEIRD_WEST,
      backstory:
        "Gideon Vane owns every well in Dustwater, and the last pump that still gives sits inside an iron cage outside his water house. He bought those water rights with other families' children, sent down the mission road in exchange for casks branded with a little bell. In Shifting Lands he has walked away from the office, but the ledger of what he did walks with him.",
      personality:
        'Polished, calculating and composed, with a conscience he has spent years arguing with. Very good at making the unforgivable sound like business.',
      drive:
        'At first to hold Dustwater by its throat; later, to outrun the ledger.',
      quirks:
        'The only building in town with glass windows is his. Brands his casks with an arrow. Keeps an armed boar in the doorway.',
      presentation:
        'A horned pronghorn in a black coat and fine waistcoat at a lamplit desk, a heavy ledger open before him and a caged pump outside the window.',
      artPrompt: `A horned pronghorn water baron in a black coat and fine waistcoat at a lamplit desk with an open ledger, a caged water pump visible through the glass window behind him, ${ZUZU_ART_STYLE}`,
      imagePath: '/shifting-lands/portraits/gideon-vane.webp',
      links: [
        {
          gameKey: 'zuzu-gamebook',
          role: 'npc',
          gameEntityKey: 'gideon-vane',
          evidence: 'utils/zuzuGamebook/acts/act6.ts',
          note: 'At his water house in Dustwater, Act VI.',
        },
        {
          gameKey: 'zuzu-shifting-lands',
          role: 'traveler',
          gameEntityKey: 'gideon-vane',
          evidence: 'utils/shiftingLands/characters.ts',
        },
      ],
    },
    {
      slug: 'zuzu-hester-kell',
      name: 'Hester Kell',
      title: 'Bounty Hunter',
      species: 'Badger',
      gender: 'she/her',
      class: 'Bounty hunter',
      role: "Hunter on one coyote's trail",
      genre: WEIRD_WEST,
      backstory:
        "Hester Kell carries a writ in her coat and no lies in her mouth. She has been following one coyote's trail for a long time, across more lands than she likes to count, and she means to see the writ through. She keeps every promise she makes, which is exactly why she makes so few.",
      personality:
        'Steady, honest to a fault and very hard to shake. Has no use for clever talk and no talent for it either.',
      drive: 'To finish the hunt she started, the right way.',
      quirks:
        'Reads the writ again every night. Never lies, even when it would be kinder. Notices tracks before faces.',
      presentation:
        'A stocky badger in a long trail coat and flat-brimmed hat, a folded writ in her breast pocket and a rifle across her shoulders, studying tracks in the dust.',
      artPrompt: `A stocky badger bounty hunter woman in a long trail coat and flat-brimmed hat, a folded writ in her breast pocket and a rifle across her shoulders, kneeling to read coyote tracks in the desert dust, ${ZUZU_ART_STYLE}`,
      imagePath: '/shifting-lands/portraits/hester-kell.webp',
      links: [
        {
          gameKey: 'zuzu-shifting-lands',
          role: 'traveler',
          gameEntityKey: 'hester-kell',
          evidence: 'utils/shiftingLands/characters.ts',
        },
      ],
    },
    {
      slug: 'zuzu-tamsin',
      name: 'Tamsin',
      title: 'Tablelands Guide',
      species: 'Bighorn sheep',
      gender: 'she/her',
      class: 'Guide',
      role: 'Guide on the Tablelands ledges',
      genre: WEIRD_WEST,
      backstory:
        "Tamsin guides travelers across the Tablelands, where the trail is ledges and cairns and one wrong step. She is a widow with two children and her husband's quarry debt still hanging over her. She knows every cairn on the ledges, including the ones she kicked down herself when she needed a route to stay hers.",
      personality:
        "Practical, sharp-eyed and tired, with a guide's calm in a crisis. Kind to travelers, but her children come first, always.",
      drive: 'To pay off the quarry debt and keep her children fed.',
      quirks:
        'Counts cairns out loud. Never takes the same line down twice. Can tell the weather from the rock.',
      presentation:
        "A bighorn sheep woman with curled horns in a dusty guide's coat and pack, standing on a narrow mesa ledge beside a stone cairn.",
      artPrompt: `A bighorn sheep woman with curled horns in a dusty guide's coat and pack, standing on a narrow sandstone ledge beside a stone cairn, vast mesas behind her, ${ZUZU_ART_STYLE}`,
      imagePath: '/shifting-lands/portraits/tamsin.webp',
      links: [
        {
          gameKey: 'zuzu-shifting-lands',
          role: 'traveler',
          gameEntityKey: 'tamsin',
          evidence: 'utils/shiftingLands/characters.ts',
        },
      ],
    },
    {
      slug: 'zuzu-augustin',
      name: 'Augustin',
      title: 'Champion Who Walked Out',
      species: 'Gorilla',
      gender: 'he/him',
      class: 'Former pit fighter',
      role: 'Ex-champion of the Black Verge rings',
      genre: WEIRD_WEST,
      backstory:
        "Augustin was the champion of the Black Verge's iron rings until the night they asked him to fight a child. He walked out instead, and he has not fought for anyone's purse since. He is huge and still frighteningly strong, and he spends that strength now on carrying, lifting and standing between people and harm.",
      personality:
        'Gentle, slow to anger and quietly ashamed of what he used to be good at. Fights only to protect, and spares anyone he can.',
      drive: "To never again be the weapon in somebody else's hand.",
      quirks:
        'Keeps his fists wrapped out of habit. Speaks softly so he does not scare people. Ducks through every doorway.',
      presentation:
        'A huge silverback gorilla in a worn vest with wrapped fists, standing calmly outside a ring of iron posts, a gentle look on a scarred face.',
      artPrompt: `A huge silverback gorilla former pit fighter in a worn vest with wrapped fists, gentle expression on a scarred face, standing outside a rusted iron fighting ring at dusk, ${ZUZU_ART_STYLE}`,
      imagePath: '/shifting-lands/portraits/augustin.webp',
      links: [
        {
          gameKey: 'zuzu-shifting-lands',
          role: 'traveler',
          gameEntityKey: 'augustin',
          evidence: 'utils/shiftingLands/characters.ts',
        },
      ],
    },
  ],
}

export const GAME_CHARACTER_ENTRY_WAVES: readonly GameCharacterEntryWave[] = [
  ZUZU_CAST_ENTRIES_WAVE,
]

export function gameCharacterEntriesMigrationSuffix(
  wave: GameCharacterEntryWave,
): string {
  return `_game_appearances_${wave.key.replace(/-/g, '_')}`
}

const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/

const TEXT_LIMITS: Partial<Record<keyof GameCharacterEntry, number>> = {
  name: 256,
  title: 256,
  species: 764,
  gender: 256,
  class: 764,
  role: 256,
  genre: 256,
  drive: 764,
  presentation: 764,
  imagePath: 764,
  slug: 255,
}

export function validateGameCharacterEntryWave(
  wave: GameCharacterEntryWave,
): string[] {
  const problems: string[] = []
  const slugs = new Set<string>()
  if (!Number.isSafeInteger(wave.ownerUserId) || wave.ownerUserId <= 0) {
    problems.push(`${wave.key}: ownerUserId must be a positive integer`)
  }
  for (const entry of wave.entries) {
    if (!SLUG_PATTERN.test(entry.slug)) {
      problems.push(`${entry.name}: slug ${entry.slug} is not kebab-case`)
    }
    if (!entry.slug.startsWith(wave.slugPrefix)) {
      problems.push(`${entry.name}: slug must start with ${wave.slugPrefix}`)
    }
    if (slugs.has(entry.slug)) problems.push(`duplicate slug ${entry.slug}`)
    slugs.add(entry.slug)
    for (const [field, limit] of Object.entries(TEXT_LIMITS)) {
      const value = entry[field as keyof GameCharacterEntry]
      if (typeof value === 'string' && value.length > limit) {
        problems.push(`${entry.name}: ${field} is longer than ${limit}`)
      }
    }
    for (const field of [
      'name',
      'species',
      'backstory',
      'personality',
      'drive',
      'presentation',
      'artPrompt',
    ] as const) {
      if (!entry[field].trim())
        problems.push(`${entry.name}: ${field} is empty`)
    }
    if (!entry.links.length) problems.push(`${entry.name}: needs a game link`)
    const linkKeys = new Set<string>()
    for (const link of entry.links) {
      const identity = `${link.gameKey}:${link.role}`
      if (linkKeys.has(identity)) {
        problems.push(`${entry.name}: duplicate link ${identity}`)
      }
      linkKeys.add(identity)
      if (!findGame(link.gameKey)) {
        problems.push(`${entry.name}: unknown game ${link.gameKey}`)
        continue
      }
      if (!isGameRole(link.gameKey, link.role)) {
        problems.push(`${entry.name}: ${link.gameKey} has no role ${link.role}`)
      }
    }
  }
  return problems
}

export function entryIsPublic(
  wave: GameCharacterEntryWave,
  entry: GameCharacterEntry,
): boolean {
  return wave.visibility === 'public-unless-mature' && !entry.isMature
}

function optionalString(value: string | undefined, cast: string): string {
  return value ? sqlString(value) : `CAST(NULL AS ${cast})`
}

export function buildCharacterInsertSql(
  wave: GameCharacterEntryWave,
  entry: GameCharacterEntry,
): string {
  const columns: Array<[string, string]> = [
    ['name', sqlString(entry.name)],
    ['slug', sqlString(entry.slug)],
    ['title', optionalString(entry.title, 'CHAR(256)')],
    ['species', sqlString(entry.species)],
    ['gender', sqlString(entry.gender)],
    ['class', sqlString(entry.class)],
    ['role', sqlString(entry.role)],
    ['genre', sqlString(entry.genre)],
    ['backstory', sqlString(entry.backstory)],
    ['personality', sqlString(entry.personality)],
    ['drive', sqlString(entry.drive)],
    ['quirks', sqlString(entry.quirks)],
    ['presentation', sqlString(entry.presentation)],
    ['artPrompt', sqlString(entry.artPrompt)],
    ['imagePath', optionalString(entry.imagePath, 'CHAR(764)')],
    ['isPublic', entryIsPublic(wave, entry) ? 'TRUE' : 'FALSE'],
    ['isMature', entry.isMature ? 'TRUE' : 'FALSE'],
    ['userId', 'u.`id`'],
    ['updatedAt', 'CURRENT_TIMESTAMP(3)'],
  ]
  return [
    `-- ${entry.name}: ${entryIsPublic(wave, entry) ? 'public' : 'private'} entry, owned by user ${wave.ownerUserId} when that account exists`,
    'INSERT INTO `Character`',
    `  (${columns.map(([column]) => `\`${column}\``).join(', ')})`,
    `SELECT ${columns.map(([, value]) => value).join(',\n  ')}`,
    `FROM (SELECT 1 AS one) seed`,
    `LEFT JOIN \`User\` u ON u.\`id\` = ${wave.ownerUserId}`,
    `WHERE NOT EXISTS (SELECT 1 FROM \`Character\` c WHERE c.\`slug\` = ${sqlString(entry.slug)});`,
  ].join('\n')
}

function linkRow(link: BackfillLink): string {
  const game = findGame(link.gameKey)
  if (!game) throw new Error(`unknown game ${link.gameKey}`)
  return [
    `${sqlString(link.gameKey)} AS gameKey`,
    `${sqlString(link.role)} AS role`,
    `${sqlString(link.gameEntityKey)} AS gameEntityKey`,
    `${optionalString(link.note, 'CHAR(512)')} AS note`,
    `${sqlString(game.conductorSlug)} AS conductorSlug`,
  ].join(', ')
}

export function buildCharacterLinksSql(
  wave: GameCharacterEntryWave,
  entry: GameCharacterEntry,
): string {
  const rows = entry.links
    .map((link) => `  SELECT ${linkRow(link)}`)
    .join('\n  UNION ALL\n')
  return [
    `-- ${entry.name}: ${entry.links.length} game link${entry.links.length === 1 ? '' : 's'}`,
    'INSERT INTO `GameAppearance`',
    '  (`entityType`, `entityId`, `gameKey`, `role`, `gameEntityKey`, `status`, `source`, `note`, `projectId`, `updatedAt`)',
    `SELECT 'character', r.\`id\`, l.gameKey, l.role, l.gameEntityKey, ${sqlString(wave.status)}, 'BACKFILL', l.note, p.\`id\`, CURRENT_TIMESTAMP(3)`,
    'FROM `Character` r',
    'JOIN (',
    rows,
    ') l',
    'LEFT JOIN `Project` p ON p.`conductorSlug` = l.conductorSlug',
    `WHERE r.\`slug\` = ${sqlString(entry.slug)} AND r.\`name\` = ${sqlString(entry.name)} AND r.\`userId\` = ${wave.ownerUserId}`,
    'ON DUPLICATE KEY UPDATE `GameAppearance`.`id` = `GameAppearance`.`id`;',
  ].join('\n')
}

export function buildGameCharacterEntriesSql(
  wave: GameCharacterEntryWave,
): string {
  const problems = validateGameCharacterEntryWave(wave)
  if (problems.length) {
    throw new Error(
      `Character entry wave ${wave.key} is invalid:\n${problems.join('\n')}`,
    )
  }
  const header = [
    `-- Game character entries: ${wave.key} (${wave.title}).`,
    '-- Generated by utils/gameCharacterEntries.ts; regenerate with',
    `-- npx tsx utils/scripts/planGameAppearanceBackfill.ts --entries ${wave.key} --sql`,
    `-- Each entry inserts one ${wave.visibility === 'private' ? 'private' : 'public (private if mature)'} Character only when its slug is free,`,
    '-- then links it to its games by slug, name and owner. Inserts only.',
  ].join('\n')
  const body = wave.entries
    .map(
      (entry) =>
        `${buildCharacterInsertSql(wave, entry)}\n\n${buildCharacterLinksSql(wave, entry)}`,
    )
    .join('\n\n')
  return `${header}\n\n${body}\n`
}

/**
 * A publishing step: makes a shipped wave's rows public, for rows that are
 * still the wave's own (its slug, its owner), not mature, and still private.
 * Never touches a row someone else holds at that slug.
 */
export type GameCharacterPublishStep = {
  key: string
  waveKey: string
  reason: string
}

export const ZUZU_CAST_ENTRIES_PUBLIC_STEP: GameCharacterPublishStep = {
  key: 'zuzu-cast-entries-public',
  waveKey: 'zuzu-cast-entries',
  reason:
    'Silas, 2026-12-14: "None of these should be private ... We only need private if mature".',
}

export const GAME_CHARACTER_PUBLISH_STEPS: readonly GameCharacterPublishStep[] =
  [ZUZU_CAST_ENTRIES_PUBLIC_STEP]

export function gameCharacterPublishMigrationSuffix(
  step: GameCharacterPublishStep,
): string {
  return `_${step.key.replace(/-/g, '_')}`
}

export function buildGameCharacterPublishSql(
  step: GameCharacterPublishStep,
): string {
  const wave = GAME_CHARACTER_ENTRY_WAVES.find(
    (item) => item.key === step.waveKey,
  )
  if (!wave) throw new Error(`unknown entry wave ${step.waveKey}`)
  const slugs = wave.entries
    .filter((entry) => !entry.isMature)
    .map((entry) => `  ${sqlString(entry.slug)}`)
  return [
    `-- Publishing step: ${step.key} (makes wave ${wave.key} public).`,
    `-- ${step.reason}`,
    '-- Generated by utils/gameCharacterEntries.ts; regenerate with',
    `-- npx tsx utils/scripts/planGameAppearanceBackfill.ts --publish ${step.key} --sql`,
    `-- Only rows still owned by user ${wave.ownerUserId}, not mature and still private change.`,
    '',
    'UPDATE `Character`',
    'SET `isPublic` = TRUE, `updatedAt` = CURRENT_TIMESTAMP(3)',
    'WHERE `slug` IN (',
    slugs.join(',\n'),
    `) AND \`userId\` = ${wave.ownerUserId} AND \`isMature\` = FALSE AND \`isPublic\` = FALSE;`,
    '',
  ].join('\n')
}
