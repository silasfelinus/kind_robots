/**
 * MONSTRIQUE stage art: painted room backgrounds, cut-out cast figures and
 * dialogue portraits delivered by rounds CH1-CAST-AND-MOTEL-R1 (Chapter One),
 * CH2-BEACH-HEX-R1 (Chapter Two), CH3-BRINE-BOTTOMS-R1 (Chapter Three),
 * CH4-SILVER-BITE-R1 (Chapter Four), CH5-SIX-DECADES-R1 (Chapter Five) and
 * CH6-LAST-CALL-AGAIN-R1 (Chapter Six). Every file is general-safe (ArtImage
 * isMature false) and served statically, so both editions share it. The
 * mature hot-tub panel (CH4-HOT-TUB-MATURE-R1) is never one of them: it is a
 * gated cutscene panel (utils/monstrique/cutscenePanels.ts). Rooms or
 * characters missing here keep the vector fallback; the main-game standard
 * keeps SVG only for missing art. Siobhan's Chapter Five stage figure came
 * back human-faced four times (282010, 282287, 282627 and 282993), which her
 * model sheet forbids, so her cut-out is her wolf-headed A-pose (282288), the
 * same painting her rig (castRigs.ts) is cut from, and it is her rig's
 * fallback. Her portrait comes from her wolf head sheet. Albina's cut-out is
 * her ART-FIXES-R2 stage figure (282992), milk-white with her eye recoloured
 * pink.
 *
 * Stage coordinates are percentages of the painting (1344x768), the same
 * space as hotspots and walk areas.
 */
import type { RoomId } from '../monstressConvention/prologue'
import type { MonstriqueCharacterId } from './characterModels'

export const STAGE_WIDTH = 1344
export const STAGE_HEIGHT = 768

export interface StageBackdrop {
  src: string
  alt: string
  artImageId: number
}
export interface StageFigure {
  src: string
  alt: string
  artImageId: number
  width: number
  height: number
  float?: boolean
}
/** Where a stage character stands: feet on the floor, `cut` hides the bottom. */
export interface StageMark {
  x: number
  y: number
  cut?: number
}
export interface StagePortrait {
  src: string
  alt: string
}

const ROOMS = '/monstress-convention/rooms/'
const CAST = '/monstress-convention/cast/'
const PORTRAITS = '/monstress-convention/portraits/'
const UI = '/monstress-convention/ui/'

/**
 * Painted dialogue busts for the two leads (UI-PORTRAITS-R1, task t-029),
 * one per mood, cut to the same 256px square as the other portraits. The
 * numbers are the delivered krea2 ArtImages. Norb's lens is over his right
 * eye in every one; Iris's lips are retouched to berry (RETOUCHED_ART).
 */
export const IRIS_PORTRAIT_MOODS = [
  'neutral',
  'sass',
  'laughing',
  'double-take',
  'annoyed',
  'rueful',
  'curious',
  'brave',
  'flirt',
  'disgust',
] as const
export const NORB_PORTRAIT_MOODS = [
  'neutral',
  'unblinking',
  'recoil',
  'deduce',
  'double-take',
  'annoyed',
  'deadpan',
] as const
export const IRIS_PORTRAIT_ART: Record<
  (typeof IRIS_PORTRAIT_MOODS)[number],
  number
> = {
  neutral: 283647,
  sass: 283648,
  laughing: 283649,
  'double-take': 283650,
  annoyed: 283651,
  rueful: 283652,
  curious: 283653,
  brave: 283654,
  flirt: 283655,
  disgust: 283656,
}
export const NORB_PORTRAIT_ART: Record<
  (typeof NORB_PORTRAIT_MOODS)[number],
  number
> = {
  neutral: 283657,
  unblinking: 283658,
  recoil: 283659,
  deduce: 283660,
  'double-take': 283661,
  annoyed: 283662,
  deadpan: 283663,
}

export const ROOM_BACKDROPS: Partial<Record<RoomId, StageBackdrop>> = {
  // CH1-CITY-AND-CONVENTION-R1, delivered 2026-11-28 and wired in t-012.
  'city-map': {
    src: ROOMS + 'city-map.webp',
    alt: 'Midnight City at night from a rain-wet hillside lookout: the Starlite drive-in screen by the beach, the Hex & Giggles joke shop under a neon mask, a convention banner and a cinema marquee in the streets, a gothic mansion on the hill under the moon, a steaming sewer grate and a coin-operated telescope on the cracked lookout platform.',
    artImageId: 280964,
  },
  // CH1-CITY-AND-CONVENTION-R2 (ArtJob 80626), the re-render t-012 asked
  // for: an all-women line-up on the tour sign and Cleo's own headshots.
  'convention-center': {
    src: ROOMS + 'convention-center.webp',
    alt: 'The MONSTRIQUE convention lobby: a gilt-framed Six Decades of Screams tour sign over six glamorous monster-girl silhouettes, magenta velvet banners, glass cases of monster-girl dolls and record sleeves, a popcorn cart and velvet-rope queue at the left, and at the right Cleo’s bandage-draped signing table with her framed headshots, a gold pen, a RESERVED card and an empty gilded chair, over a patterned carpet.',
    artImageId: 284151,
  },
  'motel-exterior': {
    src: ROOMS + 'motel-exterior.webp',
    alt: 'The Last Call Motor Lodge at night in the rain: a neon MOTEL LODGE sign, a pin-up billboard, two floors of doors and a rusting sedan in the wet parking lot.',
    artImageId: 280905,
  },
  'front-office': {
    src: ROOMS + 'front-office.webp',
    alt: 'The motel front office: a long wooden counter with a cash register and bell, a key rack, a neon-lit window and a glass case of Beach Hex memorabilia.',
    artImageId: 280906,
  },
  'ice-alcove': {
    src: ROOMS + 'ice-alcove.webp',
    alt: 'A grimy stairwell alcove: a green ice machine spilling cubes, a clipboard maintenance log, a padlocked sewer hatch and a glowing pink vending machine.',
    artImageId: 280907,
  },
  balcony: {
    src: ROOMS + 'balcony.webp',
    alt: 'The rain-soaked second-floor walkway: wet footprints lead to a door crossed with yellow tape, past a window where an old TV flickers.',
    artImageId: 280908,
  },
  'odette-room': {
    src: ROOMS + 'odette-room.webp',
    alt: 'Room 205: flamingo wallpaper, a dresser with an ice bucket, a vampire cape on a chair, and a sheet-covered bed with a jewelled knife on it.',
    artImageId: 280909,
  },
  'investigators-room': {
    src: ROOMS + 'investigators-room.webp',
    alt: 'Room 207: an evidence desk of photographs and red string, one cramped bed, a plastic-wrapped suitcase and a sliding door to the balcony.',
    artImageId: 280910,
  },
  'neighbor-room': {
    src: ROOMS + 'neighbor-room.webp',
    alt: 'Room 204: a superfan’s den with a wall clock, signed headshots, a shelf of dolls, an old TV playing a beach movie and a floral armchair.',
    artImageId: 280911,
  },
  'drive-in': {
    src: ROOMS + 'drive-in.webp',
    alt: 'The Starlite Drive-In at night: a weathered screen showing a beach-party monster picture, a shooting-star neon sign, speaker posts, a rusty convertible and the projection booth.',
    artImageId: 281126,
  },
  'projection-booth': {
    src: ROOMS + 'projection-booth.webp',
    alt: 'The plywood projection booth: two green carbon-arc projectors, a rewind bench, a coil of film on the floor and a rack of film cans with one rusty can marked 1964.',
    artImageId: 281127,
  },
  'snack-bar': {
    src: ROOMS + 'snack-bar.webp',
    alt: 'The drive-in snack bar: a chrome and turquoise counter, a popcorn machine, a dancing hot dog cut-out, a jukebox and a framed surf-record sleeve with one face scratched away.',
    artImageId: 281128,
  },
  'starlite-office': {
    src: ROOMS + 'starlite-office.webp',
    alt: 'The forgotten Starlite Pictures office: a desk with a green banker’s lamp and a stack of carbon invoices, grey filing cabinets, publicity stills, an iron safe and a crate of sea-monster props.',
    artImageId: 281129,
  },
  'science-cinema': {
    src: ROOMS + 'science-cinema.webp',
    alt: 'The Bolt Street science-cinema lobby: a brass ticket window, a candy counter with a Tesla coil in a bell jar, science-horror lobby cards and purple Midnight Show curtains.',
    artImageId: 281130,
  },
  'francesca-lab': {
    src: ROOMS + 'francesca-lab.webp',
    alt: 'Francesca’s lab behind the cinema screen: a blueprint of five numbered daggers over a workbench, an open velvet case with five empty dagger-shaped hollows, a tin robot costume and two Tesla coils.',
    artImageId: 281131,
  },
  'brine-bottoms': {
    src: ROOMS + 'brine-bottoms.webp',
    alt: 'Brine Bottoms at night: a turquoise single-wide on stilts with a screened porch, gold records nailed along the skirting, a coiled garden hose, a kiddie pool of tadpoles between two plastic flamingos and a steaming crawdad pot by a chalkboard of race odds.',
    artImageId: 281531,
  },
  'laguna-trailer': {
    src: ROOMS + 'laguna-trailer.webp',
    alt: 'Inside Laguna’s single-wide: a frosty chest freezer stacked with fish-stick boxes printed with her own face, iced tea on a stack of folded statements, an open guitar case with a pawn ticket on a plaid couch, family photos and a glowing console TV.',
    artImageId: 281532,
  },
  'bait-shop': {
    src: ROOMS + 'bait-shop.webp',
    alt: 'Delta’s bait and pawn shed: bubbling minnow tanks, a freezer of fish sticks marked gator bait, a glass pawn case holding a jewelled dagger, an open ledger by a brass till and a bayou map of airboat routes.',
    artImageId: 281533,
  },
  'airboat-dock': {
    src: ROOMS + 'airboat-dock.webp',
    alt: 'A lantern-lit dock in the cypress swamp: an airboat with a caged propeller, an empty lawn chair by a mooring post with a HOME sign, and two alligator eyes in the black water.',
    artImageId: 281534,
  },
  'gator-bait-bar': {
    src: ROOMS + 'gator-bait-bar.webp',
    alt: 'The Gator Bait Bar & Grill: a neon gator in sunglasses over the bar, a TV showing a green diva on stage, a corkboard of tabloid clippings, fish sticks steaming at the kitchen pass and a pool table by red booths.',
    artImageId: 281535,
  },
  'velvet-crypt': {
    src: ROOMS + 'velvet-crypt.webp',
    alt: 'The Velvet Crypt: purple velvet and stone arches, a framed 1974 record sleeve of four sequinned silhouettes, a little gold-curtained stage with a microphone, a wall of mirror tiles, a mirror ball and a door with a gold star.',
    artImageId: 281536,
  },
  'crypt-dressing-room': {
    src: ROOMS + 'crypt-dressing-room.webp',
    alt: 'The Velvet Crypt dressing room: a bulb-ringed vanity with pots of green body paint, a half-open drawer of papers with a gold-sealed document, wig heads under a plume of pink frills, sequinned gowns and a back door onto the canal.',
    artImageId: 281537,
  },
  'couture-house': {
    src: ROOMS + 'couture-house.webp',
    alt: 'Maison Pappatra on the Mile: ivory walls with gold hieroglyph borders, a gilt-framed 1986 Night Creatures record sleeve with a silver star stuck on it, three mannequins in pleated linen gowns, a gilded throne chair, a glass cosmetics counter of gold-capped jars and a brass loupe, and a garment steamer by a blue velvet curtain.',
    artImageId: 281775,
  },
  'couture-atelier': {
    src: ROOMS + 'couture-atelier.webp',
    alt: 'Cleo’s atelier: garment-bagged costumes on racks tagged 1964, 1974 and 1986, a cutting table with a sewing machine and patterns, a fat order book of glued colour swatches on a lectern under a green banker’s lamp, a framed telegram and shelves of greasepaint tins.',
    artImageId: 281776,
  },
  'mansion-parlour': {
    src: ROOMS + 'mansion-parlour.webp',
    alt: 'Draculina’s parlour: crimson damask, a black marble staircase, gilded frames with nothing in them, a black velvet chaise with a fur throw, a tea table with a stack of pink letters, a doorway of blue television light, a dressing room door ajar and a tray of calling cards.',
    artImageId: 281777,
  },
  'mansion-screening': {
    src: ROOMS + 'mansion-screening.webp',
    alt: 'The private screening room: a boxy television on a brass cart showing an empty crimson armchair by candlelight and a white timecode, shelves of video tapes, crimson velvet seats, an old film projector and a gilt-framed record sleeve with a torn tour insert.',
    artImageId: 281778,
  },
  'mansion-vanity': {
    src: ROOMS + 'mansion-vanity.webp',
    alt: 'Draculina’s dressing room: glass wardrobes of gowns from every century, a white-and-gold vanity holding a painted portrait where its mirror should be, a row of little gold-capped foundation jars, a coffin-shaped jewel box of pearls and a corkboard of instant photos of dresses.',
    artImageId: 281779,
  },
  'hot-tub': {
    src: ROOMS + 'hot-tub.webp',
    alt: 'The losers’ lounge behind the Last Call motel on a rainy night under a pink MOTEL neon and its flamingo: a steaming tiled hot tub under patio lights, a plywood sign reading Losers’ Lounge, auditions nightly, a corkboard of monster headshots, a red cooler of motel ice, striped loungers and the stairs up to the balcony.',
    artImageId: 281780,
  },
  'exhibit-hall': {
    src: ROOMS + 'exhibit-hall.webp',
    alt: 'The Six Decades of Screams exhibition hall: a red-velvet vitrine of three jewelled daggers with a yellowed sheet pinned behind them, a timeline banner of record sleeves with its first panel freshly rolled over in grey, five framed sleeves on easels behind velvet ropes, a deluxe vinyl box set on a pink-draped table, a dealer’s table of card binders with a cardboard sign reading CARDS BOUGHT & SOLD and a dark stage door.',
    artImageId: 282005,
  },
  'next-stage': {
    src: ROOMS + 'next-stage.webp',
    alt: 'Backstage at the NEXT idol stage: a mixing desk and a reel-to-reel tape recorder with headphones in the wings, a chrome microphone under a pink neon star, fog drifting over a taped stage, a grid of idol photocards and a rehearsal whiteboard scribbled with crossed-out names.',
    artImageId: 282006,
  },
  'pack-dive-bar': {
    src: ROOMS + 'pack-dive-bar.webp',
    alt: 'The Kennel, a brick-walled basement dive bar plastered with band stickers: a corner stage with a tartan amp, a guitar and a mic stand, a chalkboard reading THE PACK REUNION with the bartender’s hourly tally and 3:10 POLICE, NOISE in yellow chalk, a tip jar of crumpled bills on the bar, a torn wolf-and-panther record sleeve stapled behind it, a red bar stool and a glowing jukebox.',
    artImageId: 282007,
  },
  'sewer-tunnel': {
    src: ROOMS + 'sewer-tunnel.webp',
    alt: 'A brick sewer tunnel under the motel: an iron ladder up to a square hatch edged with light, a dented ice bucket on its side at the foot of it, a rusty junction box with a knife-switch lever, a trail of peeling photos of a showgirl in a feather stole and a dressing-room door with a tarnished star in a frame of bulbs.',
    artImageId: 282008,
  },
  'sewer-dressing-room': {
    src: ROOMS + 'sewer-dressing-room.webp',
    alt: 'A forgotten star’s dressing room in a sewer vault: an old film projector aimed at an empty gilt armchair, a cracked bulb-ringed mirror under a tall spotlight, a brass-horned gramophone, stacked film cans and old posters, and a steamer trunk spilling bundles of contracts and a theatre programme onto a worn rug.',
    artImageId: 282009,
  },
  'hex-giggles': {
    src: ROOMS + 'hex-giggles.webp',
    alt: 'Hex & Giggles, a cramped joke and costume shop: a wall of bagged monster costumes, a dummy in a black high-collared costume coat, an empty foam wig head with a tag, a glass counter of joke eyeballs under a brass till and an open order book, a demo TV, a bin of old tapes, a fog machine and a bead curtain to the back.',
    artImageId: 282021,
  },
  'hex-giggles-back': {
    src: ROOMS + 'hex-giggles-back.webp',
    alt: 'The back workroom behind the bead curtain: a wall telephone beside a notepad with one line circled in red, a sewing machine and pincushions, a glossy black bob wig on a foam head under a desk lamp, a stack of order slips, labelled costume boxes and a stool of auction catalogues, the top one open at LOT 5 and a photograph of a jewelled dagger.',
    artImageId: 282023,
  },
  'mansion-crypt': {
    src: ROOMS + 'mansion-crypt.webp',
    alt: 'A vaulted stone crypt under the mansion by candlelight: shelves of video tapes over an editing desk with two recorders and a monitor showing an empty armchair, an open black coffin lined with crimson satin and dark earth, an empty gilt mirror frame with bare stone behind it, a candlestick telephone on a lectern and a framed note in a lit niche.',
    artImageId: 282024,
  },
}

/**
 * Delivered paintings retouched in place (conductor monstress-convention
 * t-009, Silas 2026-11-29: "Yes, fix those errors", and 2026-11-30: "Yes on
 * retouches"). Each file is its source ArtImage with only the named detail
 * repainted; everything else is the delivered painting. Lipstick follows the
 * canon: Iris berry, Cleo deep plum, the Countess red.
 */
export interface RetouchedArt {
  file: string
  artImageId: number
  retouch: string
}

export const RETOUCHED_ART: readonly RetouchedArt[] = [
  {
    file: ROOMS + 'convention-center.webp',
    artImageId: 284151,
    retouch:
      'the two framed headshots on the signing table (a pale human woman with a black bob) replaced by Cleo’s canonical portrait (281782), in perspective; the garbled tent card relettered RESERVED and the merch sign SALE',
  },
  {
    file: ROOMS + 'city-map.webp',
    artImageId: 280964,
    retouch:
      'garbled lettering relettered: the drive-in neon reads STARLITE, its screen is blank, the star sign reads HEX, the banner CONVENTION and the marquee LATE SHOW',
  },
  {
    file: ROOMS + 'couture-house.webp',
    artImageId: 281775,
    retouch:
      'garbled sleeve lettering (PORCE ONXCE) relettered NIGHT CREATURES in neon',
  },
  {
    file: ROOMS + 'hot-tub.webp',
    artImageId: 281780,
    retouch: 'garbled vertical neon (PILE) relettered MOTEL',
  },
  {
    file: ROOMS + 'exhibit-hall.webp',
    artImageId: 282005,
    retouch: 'garbled dealer’s sign relettered CARDS BOUGHT & SOLD',
  },
  {
    file: ROOMS + 'pack-dive-bar.webp',
    artImageId: 282007,
    retouch:
      'garbled chalkboard rewritten: THE PACK REUNION, the hourly tally, 12 SONGS + ENCORE and 3:10 POLICE, NOISE',
  },
  {
    file: ROOMS + 'hex-giggles-back.webp',
    artImageId: 282023,
    retouch:
      'real dagger on the auction catalogues removed; the top catalogue is open at LOT 5 with a printed photograph of the dagger',
  },
  {
    file: ROOMS + 'mansion-crypt.webp',
    artImageId: 282024,
    retouch: 'glass in the gilt mirror frame replaced with the bare stone wall',
  },
  {
    file: '/monstress-convention/endings/miss-scapegoat.webp',
    artImageId: 282030,
    retouch:
      'garbled front-page headline (RONT CNAL) relettered CORRECTION, and the back-wall notice (MOAL P) relettered MOTEL POLICY',
  },
  {
    file: '/monstress-convention/endings/ten-percent.webp',
    artImageId: 282032,
    retouch: 'garbled motel neon (VORTEL WINTEL) relettered LAST CALL MOTEL',
  },
  {
    file: '/monstress-convention/cutscenes/last-call-again/confrontation-1.webp',
    artImageId: 282289,
    retouch:
      'glass in the crypt’s gilt mirror frame replaced with shadowed stone, as in the retouched crypt backdrop (282024): nothing reflected',
  },
  {
    file: '/monstress-convention/endings/last-call.webp',
    artImageId: 282290,
    retouch: 'Iris’s black lipstick recoloured her canonical berry',
  },
  {
    file: '/monstress-convention/endings/little-miss-nobody.webp',
    artImageId: 282537,
    retouch: 'Iris’s black upper lip recoloured her canonical berry',
  },
  {
    file: CAST + 'draculina.webp',
    artImageId: 281783,
    retouch:
      'the Countess’s black upper lip and dark lower lip recoloured her canonical red',
  },
  {
    file: CAST + 'albina.webp',
    artImageId: 282992,
    retouch:
      'Albina’s yellow eye recoloured her canonical pink (the rig cutter’s iris recolour, as on her rig)',
  },
  {
    file: CAST + 'siobhan.webp',
    artImageId: 282288,
    retouch:
      'no paint changed: her wolf-headed A-pose stands in for her stage figure, whose four renders came back human-faced',
  },
  ...(['neutral', 'deadpan', 'laughing', 'annoyed'] as const).map((mood) => ({
    file: PORTRAITS + 'cleo-' + mood + '.webp',
    artImageId: 281782,
    retouch: 'Cleo’s black lips recoloured her canonical deep plum',
  })),
  ...(['neutral', 'deadpan', 'double-take'] as const).map((mood) => ({
    file: PORTRAITS + 'draculina-' + mood + '.webp',
    artImageId: 281784,
    retouch: 'the Countess’s black lips recoloured her canonical red',
  })),
  ...IRIS_PORTRAIT_MOODS.map((mood) => ({
    file: PORTRAITS + 'iris-' + mood + '.webp',
    artImageId: IRIS_PORTRAIT_ART[mood],
    retouch:
      'Iris’s black upper lip and peach lower lip recoloured her canonical berry',
  })),
  {
    file: UI + 'avatar-iris.webp',
    artImageId: 283665,
    retouch:
      'Iris’s black upper lip and peach lower lip recoloured her canonical berry',
  },
  {
    file: UI + 'evidence/call-sheet.webp',
    artImageId: 283752,
    retouch:
      'garbled heading (FILEM STUDEIO) relettered CALL SHEET; garbled column heads and margin scrawl painted out',
  },
  {
    file: UI + 'evidence/prop-invoice.webp',
    artImageId: 283750,
    retouch:
      'garbled heading (STODIO) relettered INVOICE and the stamp (OVERDE) relettered OVERDUE',
  },
  {
    file: UI + 'items/invoice-sheet.webp',
    artImageId: 283681,
    retouch:
      'garbled total (70E1) and seal lettering (OVERDE) painted out; the seal is plain red',
  },
  {
    file: UI + 'items/comeback-invite.webp',
    artImageId: 283687,
    retouch: 'garbled engraving (Cartle) painted out; the silver card is bare',
  },
  {
    file: UI + 'items/plastic-fangs.webp',
    artImageId: 283678,
    retouch: 'garbled rental-tag lettering (RAN) painted out',
  },
  {
    file: UI + 'evidence/lookalike-contract.webp',
    artImageId: 283774,
    retouch: 'garbled heading (CORPPET) relettered CONTRACT',
  },
  {
    file: UI + 'evidence/tour-insert.webp',
    artImageId: 283786,
    retouch:
      'garbled heading (CONSERT) relettered TOUR 1994 and the three garbled stamps relettered CANCELLED',
  },
  {
    file: UI + 'evidence/roadshow-program.webp',
    artImageId: 283791,
    retouch:
      'garbled year (19634) and masthead (BOADSHOW, RONISHOW) relettered 1963 and ROADSHOW; the green alligator recoloured Albina’s canonical milk-white with pink eyes',
  },
  {
    file: UI + 'evidence/tape-dubbed.webp',
    artImageId: 283800,
    retouch: 'garbled label lettering (GHOOY SHOPPY CITETOM) painted out',
  },
  {
    file: UI + 'evidence/shade-accounts.webp',
    artImageId: 283784,
    retouch: 'garbled heading (OLD-ORDER) relettered ORDERS',
  },
  {
    file: UI + 'evidence/harker-file-3.webp',
    artImageId: 283779,
    retouch: 'garbled note heading (LICUNJE) relettered LICENCE',
  },
  {
    file: UI + 'evidence/harker-file-2.webp',
    artImageId: 283770,
    retouch: 'garbled price-tag lettering (GA.ISU) painted out',
  },
  {
    file: UI + 'evidence/standing-invite.webp',
    artImageId: 283807,
    retouch:
      'garbled handwriting rewritten as the note itself: Come up to my room anytime. O.',
  },
  {
    file: UI + 'evidence/deluxe-insert.webp',
    artImageId: 283794,
    retouch:
      'the collector card’s human-faced woman with black lips replaced by Siobhan’s canonical wolf-headed portrait (her wolf head sheet)',
  },
  {
    file: UI + 'places/exhibit-hall.webp',
    artImageId: 283839,
    retouch: 'garbled album banner (MUXSEME) relettered MONSTRIQUE',
  },
  {
    file: UI + 'places/sewer-dressing-room.webp',
    artImageId: 283843,
    retouch: 'garbled playbill mastheads (PLAYILL) painted out',
  },
  {
    file: UI + 'scrapbook/deal-tour-insert.webp',
    artImageId: 283873,
    retouch:
      'garbled scrawl (TUIE, Eitie Frvtiin, 1RIS) replaced with DATES 1994, three CANCELLED stamps and BY MANAGEMENT',
  },
  {
    file: UI + 'scrapbook/deal-drums.webp',
    artImageId: 283877,
    retouch:
      'garbled contract heading (Corrpt) painted out: the contract has no name on it',
  },
  {
    file: UI + 'scrapbook/deal-prop-invoice.webp',
    artImageId: 283867,
    retouch:
      'garbled stamp (OVERDE) relettered OVERDUE and a garbled heading painted out',
  },
  {
    file: UI + 'scrapbook/deal-roadshow.webp',
    artImageId: 283875,
    retouch:
      'the green alligator on the program recoloured Albina’s canonical milk-white',
  },
  {
    file: UI + 'scrapbook/deal-deluxe-insert.webp',
    artImageId: 283874,
    retouch:
      'the collector card’s human-faced woman replaced by Siobhan’s canonical wolf-headed figure (282288), in perspective',
  },
  ...(
    [
      ['items/fish-stick-box.webp', 283682, 'the box’s'],
      ['evidence/lagoon-lass.webp', 283773, 'the box’s'],
      ['scrapbook/deal-lagoon-lass.webp', 283870, 'all seven boxes’'],
    ] as const
  ).map(([file, artImageId, where]) => ({
    file: UI + file,
    artImageId,
    retouch:
      where +
      ' Lagoon Lass mascot, a green-skinned human pin-up, replaced by Laguna’s canonical fish face and pink fins from her cut-out (281538), in perspective, as on the Chapter 3 trailer boxes',
  })),
]

export const CAST_FIGURES: Partial<Record<MonstriqueCharacterId, StageFigure>> =
  {
    marta: {
      src: CAST + 'marta.webp',
      alt: 'Marta, the night manager, in a red headscarf and sunglasses, holding an ice bucket.',
      artImageId: 280900,
      width: 605,
      height: 1138,
    },
    dolores: {
      src: CAST + 'dolores.webp',
      alt: 'Dolores in curlers, a pink quilted robe covered in fan buttons and fluffy slippers, remote in hand.',
      artImageId: 280901,
      width: 668,
      height: 1160,
    },
    gavin: {
      src: CAST + 'gavin.webp',
      alt: 'Gavin in a rain jacket and convention lanyards, aiming a long-lens camera.',
      artImageId: 280902,
      width: 580,
      height: 1153,
    },
    odette: {
      src: CAST + 'odette.webp',
      alt: 'Odette’s ghost, pale blue in a grey suit and pearls, fanning contracts and a cigarette holder.',
      artImageId: 280903,
      width: 677,
      height: 1122,
      float: true,
    },
    violet: {
      src: CAST + 'violet.webp',
      alt: 'Violet’s ghost in a rented vampire cape and fishnets, arms crossed, trailing violet smoke.',
      artImageId: 280904,
      width: 713,
      height: 1139,
      float: true,
    },
    francesca: {
      src: CAST + 'francesca.webp',
      alt: 'Francesca Stein, pale green with a lightning-streaked beehive, in a lab coat over a purple dress, soldering iron in hand and a blueprint under her arm.',
      artImageId: 281132,
      width: 530,
      height: 1186,
    },
    clem: {
      src: CAST + 'clem.webp',
      alt: 'Clem the projectionist in a film-reel bowling shirt, knitted vest and tartan slippers, hugging a silver film reel.',
      artImageId: 281134,
      width: 541,
      height: 1192,
    },
    deedee: {
      src: CAST + 'deedee.webp',
      alt: 'Dee Dee the bat-woman carhop on roller skates, a tray of root-beer floats held high, a hand cupped to share some gossip.',
      artImageId: 281135,
      width: 651,
      height: 1162,
    },
    laguna: {
      src: CAST + 'laguna.webp',
      alt: 'Laguna Brine, a big pregnant lagoon woman with pink gills, in a gold-sequin robe and flip-flops, one webbed hand on her belly and a beat-up guitar in the other.',
      artImageId: 281538,
      width: 670,
      height: 1160,
    },
    delta: {
      src: CAST + 'delta.webp',
      alt: 'Delta Brine in grease-stained coveralls and rubber boots, a red bandana in her hair, a big wrench over one shoulder and a bait bucket in hand.',
      artImageId: 281540,
      width: 523,
      height: 1177,
    },
    cherie: {
      src: CAST + 'cherie.webp',
      alt: 'Cherie Brine in a red plaid shirt, denim cutoffs and cowboy boots, big honey-blonde hair, an order pad in one hand and a plate of fish sticks in the other.',
      artImageId: 281541,
      width: 787,
      height: 1216,
    },
    coral: {
      src: CAST + 'coral.webp',
      alt: '“Laguna” on stage: a tall singer in green body paint, a platinum-green bob wig and a gold sequin gown, pink frills round her shoulders and a microphone in a green-gloved hand.',
      artImageId: 281542,
      width: 457,
      height: 1171,
    },
    cleo: {
      src: CAST + 'cleo.webp',
      alt: 'Cleo Pappatra, a dignified mummy grande dame in a striped gold-and-lapis headdress and a fitted lapis gown, one hand on her hip and the other on a tall gold cane topped with a fountain pen.',
      artImageId: 281781,
      width: 573,
      height: 1184,
    },
    draculina: {
      src: CAST + 'draculina.webp',
      alt: 'Countess Draculina, a poised pale starlet with a glossy black bob, a black 1960s coat with a red brooch and long black gloves, giving a sweet little wave.',
      artImageId: 281783,
      width: 456,
      height: 1179,
    },
    vespa: {
      src: CAST + 'vespa.webp',
      alt: 'Dr. Vespa Vane, a fly woman with huge red compound eyes and glassy wings, in a chrome suit and flip-flops, a striped towel over one shoulder and a clipboard under her arm.',
      artImageId: 281785,
      width: 449,
      height: 1175,
    },
    blobzo: {
      src: CAST + 'blobzo.webp',
      alt: 'Blobzo, a bubbly pink slime woman with heart-shaped sunglasses on her head and a black choker, waving, a rubber-duck waterproof pouch at her hip.',
      artImageId: 281786,
      width: 746,
      height: 1146,
    },
    nyx: {
      src: CAST + 'nyx.webp',
      alt: 'Nyx Sable, a poised black panther woman in sharp asymmetric black tailoring, one hand on her hip and a phone in the other.',
      artImageId: 282011,
      width: 574,
      height: 1179,
    },
    siobhan: {
      src: CAST + 'siobhan.webp',
      alt: 'Siobhan MacRae, a grinning werewolf with a furry wolf’s head and a shaggy russet mane, in a spiked leather collar, a ripped band T-shirt, a red tartan mini kilt, torn tights and platform boots.',
      artImageId: 282288,
      width: 496,
      height: 1202,
    },
    albina: {
      src: CAST + 'albina.webp',
      alt: 'Albina, the Allie Gator, a towering milk-white albino alligator diva with pink eyes, in a faded pink satin dressing gown, a white feather stole, pearls and a rhinestone crown, one clawed hand on her heart and the other flung out to an audience.',
      artImageId: 282992,
      width: 787,
      height: 1174,
    },
    vixie: {
      src: CAST + 'vixie.webp',
      alt: 'Vixie Rae, a fox idol with copper hair in two buns, a headset microphone and a sequinned pink stage outfit, making a peace sign and clutching a cue card.',
      artImageId: 282013,
      width: 691,
      height: 1202,
    },
    hettie: {
      src: CAST + 'hettie.webp',
      alt: 'Hettie Hex, a plump cheerful witch with a purple beehive, a tiny witch hat and cat-eye glasses, a pin-covered orange cardigan and a bat apron, whispering behind one hand with a telephone receiver in the other.',
      artImageId: 282025,
      width: 628,
      height: 1188,
    },
  }

/**
 * Marta while she is invisible in Chapter Six (after the Chapter Five filing,
 * until Iris hears her out): a headscarf, sunglasses and gloves with nobody
 * inside. Drawn head to hip, padded to a full-body frame so her counter mark
 * hides the rest.
 */
export const MARTA_INVISIBLE_FIGURE: StageFigure = {
  src: CAST + 'marta-invisible.webp',
  alt: 'Marta, invisible: a wine-red headscarf, dark sunglasses and long white gloves around empty air, one glove waving and the other holding a motel ice bucket.',
  artImageId: 282026,
  width: 742,
  height: 1624,
}
export const MARTA_INVISIBLE_PORTRAIT: StagePortrait = {
  src: PORTRAITS + 'marta-invisible.webp',
  alt: 'Marta, invisible',
}

/** Whether Marta is invisible on stage: Chapter Six, before she is heard. */
export function martaInvisible(state: {
  chapter?: number
  flags: readonly string[]
}): boolean {
  return state.chapter === 6 && !state.flags.includes('marta-visible')
}

/** Feet positions for characters standing in painted rooms, by hotspot id. */
export const STAGE_MARKS: Record<string, StageMark> = {
  gavin: { x: 60, y: 82 },
  marta: { x: 40, y: 64, cut: 0.3 },
  neighbor: { x: 70, y: 98 },
  nico: { x: 48, y: 86 },
  'odette-ghost': { x: 21, y: 90 },
  'violet-ghost': { x: 84, y: 91 },
  clem: { x: 26, y: 95 },
  deedee: { x: 57, y: 97 },
  francesca: { x: 62, y: 91 },
  laguna: { x: 13, y: 66 },
  delta: { x: 72, y: 90 },
  cherie: { x: 70, y: 86 },
  coral: { x: 46, y: 75 },
  cleo: { x: 45, y: 88 },
  'mummy-actress': { x: 80, y: 85, cut: 0.41 },
  draculina: { x: 42, y: 86 },
  vespa: { x: 40, y: 72, cut: 0.4 },
  blobzo: { x: 57, y: 72, cut: 0.45 },
  'dolores-dealer': { x: 74, y: 86 },
  vixie: { x: 64, y: 63 },
  siobhan: { x: 30, y: 82 },
  nyx: { x: 70, y: 93 },
  albina: { x: 31, y: 88 },
  hettie: { x: 54, y: 62, cut: 0.16 },
  'countess-crypt': { x: 38, y: 86 },
}

function leadPortraits(
  id: 'iris' | 'norb',
  name: string,
  moods: readonly string[],
): Record<string, StagePortrait> {
  return Object.fromEntries(
    moods.map((mood) => [
      mood,
      {
        src: PORTRAITS + id + '-' + mood + '.webp',
        alt: mood === 'neutral' ? name : name + ', ' + mood.replace('-', ' '),
      },
    ]),
  )
}

export const CAST_PORTRAITS: Partial<
  Record<MonstriqueCharacterId, Record<string, StagePortrait>>
> = {
  iris: leadPortraits('iris', 'Iris', IRIS_PORTRAIT_MOODS),
  norb: leadPortraits('norb', 'Norb', NORB_PORTRAIT_MOODS),
  odette: {
    neutral: { src: PORTRAITS + 'odette-neutral.webp', alt: 'Odette' },
    scheming: {
      src: PORTRAITS + 'odette-scheming.webp',
      alt: 'Odette, scheming',
    },
    'double-take': {
      src: PORTRAITS + 'odette-double-take.webp',
      alt: 'Odette, doing a double take',
    },
    annoyed: { src: PORTRAITS + 'odette-annoyed.webp', alt: 'Odette, annoyed' },
  },
  violet: {
    neutral: { src: PORTRAITS + 'violet-neutral.webp', alt: 'Violet' },
    deadpan: { src: PORTRAITS + 'violet-deadpan.webp', alt: 'Violet, deadpan' },
    'double-take': {
      src: PORTRAITS + 'violet-double-take.webp',
      alt: 'Violet, doing a double take',
    },
    laughing: {
      src: PORTRAITS + 'violet-laughing.webp',
      alt: 'Violet, laughing',
    },
  },
  marta: {
    neutral: { src: PORTRAITS + 'marta-neutral.webp', alt: 'Marta' },
  },
  // UI-PORTRAITS-R2 (ArtImage 284076, t-012): his scrapbook cast page.
  pip: {
    neutral: { src: PORTRAITS + 'pip-neutral.webp', alt: 'Pip' },
  },
  dolores: {
    neutral: { src: PORTRAITS + 'dolores-neutral.webp', alt: 'Dolores' },
  },
  gavin: {
    neutral: { src: PORTRAITS + 'gavin-neutral.webp', alt: 'Gavin' },
  },
  francesca: {
    neutral: { src: PORTRAITS + 'francesca-neutral.webp', alt: 'Francesca' },
    annoyed: {
      src: PORTRAITS + 'francesca-annoyed.webp',
      alt: 'Francesca, scowling',
    },
    laughing: {
      src: PORTRAITS + 'francesca-laughing.webp',
      alt: 'Francesca, grinning behind her goggles',
    },
    rueful: {
      src: PORTRAITS + 'francesca-rueful.webp',
      alt: 'Francesca, smiling ruefully',
    },
  },
  clem: {
    neutral: { src: PORTRAITS + 'clem-neutral.webp', alt: 'Clem' },
  },
  deedee: {
    neutral: { src: PORTRAITS + 'deedee-neutral.webp', alt: 'Dee Dee' },
  },
  laguna: {
    neutral: { src: PORTRAITS + 'laguna-neutral.webp', alt: 'Laguna' },
    weary: {
      src: PORTRAITS + 'laguna-weary.webp',
      alt: 'Laguna, sighing',
    },
    laughing: {
      src: PORTRAITS + 'laguna-laughing.webp',
      alt: 'Laguna, laughing',
    },
    annoyed: {
      src: PORTRAITS + 'laguna-annoyed.webp',
      alt: 'Laguna, glaring',
    },
  },
  delta: {
    neutral: { src: PORTRAITS + 'delta-neutral.webp', alt: 'Delta' },
  },
  cherie: {
    neutral: { src: PORTRAITS + 'cherie-neutral.webp', alt: 'Cherie' },
  },
  coral: {
    neutral: { src: PORTRAITS + 'coral-neutral.webp', alt: 'Coral' },
  },
  cleo: {
    neutral: { src: PORTRAITS + 'cleo-neutral.webp', alt: 'Cleo' },
    deadpan: {
      src: PORTRAITS + 'cleo-deadpan.webp',
      alt: 'Cleo, unimpressed',
    },
    laughing: {
      src: PORTRAITS + 'cleo-laughing.webp',
      alt: 'Cleo, laughing',
    },
    annoyed: {
      src: PORTRAITS + 'cleo-annoyed.webp',
      alt: 'Cleo, glaring',
    },
  },
  draculina: {
    neutral: {
      src: PORTRAITS + 'draculina-neutral.webp',
      alt: 'The Countess, smiling sweetly',
    },
    deadpan: {
      src: PORTRAITS + 'draculina-deadpan.webp',
      alt: 'The Countess, rolling her eyes',
    },
    'double-take': {
      src: PORTRAITS + 'draculina-double-take.webp',
      alt: 'The Countess, gasping with delight',
    },
    laughing: {
      src: PORTRAITS + 'draculina-laughing.webp',
      alt: 'The Countess, laughing with delight',
    },
  },
  vespa: {
    neutral: { src: PORTRAITS + 'vespa-neutral.webp', alt: 'Vespa' },
  },
  blobzo: {
    neutral: { src: PORTRAITS + 'blobzo-neutral.webp', alt: 'Blobzo' },
  },
  siobhan: {
    neutral: { src: PORTRAITS + 'siobhan-neutral.webp', alt: 'Siobhan' },
  },
  nyx: {
    neutral: { src: PORTRAITS + 'nyx-neutral.webp', alt: 'Nyx' },
  },
  roxie: {
    neutral: { src: PORTRAITS + 'roxie-neutral.webp', alt: 'Roxie' },
  },
  albina: {
    neutral: {
      src: PORTRAITS + 'albina-neutral.webp',
      alt: 'Albina, chin up',
    },
    weary: {
      src: PORTRAITS + 'albina-weary.webp',
      alt: 'Albina, heavy-lidded',
    },
    laughing: {
      src: PORTRAITS + 'albina-laughing.webp',
      alt: 'Albina, smiling fondly',
    },
    'double-take': {
      src: PORTRAITS + 'albina-double-take.webp',
      alt: 'Albina, gasping',
    },
  },
  vixie: {
    neutral: { src: PORTRAITS + 'vixie-neutral.webp', alt: 'Vixie' },
  },
  hettie: {
    neutral: { src: PORTRAITS + 'hettie-neutral.webp', alt: 'Hettie' },
  },
}

const EXPRESSIONS_FOR_MOOD: Record<string, string[]> = {
  shock: ['double-take'],
  smirk: ['scheming', 'sass', 'laughing'],
  flirt: ['flirt', 'scheming', 'laughing'],
  recoil: ['recoil', 'annoyed', 'deadpan'],
  deduce: ['deduce', 'deadpan', 'annoyed'],
  wistful: ['rueful', 'weary'],
  grudge: ['annoyed'],
  disgust: ['disgust', 'annoyed'],
  brave: ['brave'],
  curious: ['curious', 'unblinking'],
}

/** Every mood speakerMood can give a line. */
export const SPEAKER_MOODS = [
  'neutral',
  'shock',
  'smirk',
  'flirt',
  'recoil',
  'deduce',
  'wistful',
  'grudge',
  'disgust',
  'brave',
  'curious',
] as const

/**
 * The mood a spoken line is read in, from its wording. Norb never smirks:
 * he recoils from germs, does a double take, stares at questions through
 * his lens and otherwise deduces or keeps his small polite smile.
 */
export function speakerMood(speaker: string | null, line: string): string {
  if (speaker === 'norb') {
    if (/not|never|biohazard|contaminat|germ|wash/i.test(line)) return 'recoil'
    if (/!/.test(line)) return 'shock'
    if (/deduc|therefore|which means|clue|evidence|proves|obvious/i.test(line))
      return 'deduce'
    if (/\?/.test(line)) return 'curious'
    return 'neutral'
  }
  if (/!/.test(line)) return 'shock'
  if (/zero dollars|royalt|licens|ain’t me|harker music/i.test(line))
    return 'grudge'
  if (/\b(cute|handsome|gorgeous|kiss)/i.test(line)) return 'flirt'
  if (/darling|honey|sweet|therapy/i.test(line)) return 'smirk'
  if (/1964|remember|five knives|long ago|’7\d|\bearl\b|\blord\b/i.test(line))
    return 'wistful'
  if (/\b(ew+|gross|yuck|stink|reek)\b/i.test(line)) return 'disgust'
  if (/let[’']s go|follow me|stand back|watch me|i[’']ll go first/i.test(line))
    return 'brave'
  if (/\?/.test(line)) return 'curious'
  return 'neutral'
}

export function backdropFor(room: RoomId): StageBackdrop | null {
  return ROOM_BACKDROPS[room] ?? null
}

export function figureFor(
  character: MonstriqueCharacterId,
): StageFigure | null {
  return CAST_FIGURES[character] ?? null
}

/** The painted dialogue portrait for a speaker's mood, or null for vector. */
export function portraitFor(
  character: MonstriqueCharacterId,
  mood?: string,
): StagePortrait | null {
  const set = CAST_PORTRAITS[character]
  if (!set) return null
  const expression = (EXPRESSIONS_FOR_MOOD[mood ?? ''] ?? []).find(
    (name) => set[name],
  )
  return set[expression ?? 'neutral'] ?? null
}

/**
 * Painted UI icons (task t-029: UI-ICONS-R1, UI-ICONS-R2 and
 * UI-EVIDENCE-ICONS-R1), keyed `verb:<verb>`, `item:<item>`,
 * `button:<name>`, `menu:<name>`, `evidence:<clue>` or `avatar:<lead>`, each
 * a 128px transparent cut-out with a cream sticker rim so it reads on the
 * dark UI at 36-64px. Map places and scrapbook pages (UI-PLACES-AND-SCRAPBOOK-R1)
 * are larger and live in PLACE_ART and SCRAPBOOK_ART below. Every control
 * draws its painted art; the vector glyph is only the code fallback.
 */
export interface UiIconArt extends StagePortrait {
  artImageId: number
}

/** Delivered krea2 ArtImage ids, by icon, for UI-ICONS-R1/R2 and UI-EVIDENCE-ICONS-R1. */
const VERB_ICON_ART: Record<string, number> = {
  walk: 283667,
  look: 283668,
  talk: 283669,
  take: 283670,
  use: 283671,
  photograph: 283672,
  ask: 283673,
  flirt: 283674,
}
const ITEM_ICON_ART: Record<string, number> = {
  camera: 283675,
  'motel-key': 283676,
  'odette-purse': 283677,
  'plastic-fangs': 283678,
  'garlic-protection': 283679,
  'reel-can': 283680,
  'invoice-sheet': 283681,
  'fish-stick-box': 283682,
  'pawn-ticket': 283683,
  'hand-steamer': 283684,
  'motel-ice': 283685,
  'printers-proof': 283686,
  'comeback-invite': 283687,
  'pack-master': 283688,
  'manor-tape': 283689,
  'costume-wig': 283690,
  drumsticks: 283691,
}
const BUTTON_ICON_ART: Record<string, number> = {
  swap: 283692,
  notebook: 283693,
  map: 283694,
  exits: 283695,
  title: 283696,
  close: 283697,
  chat: 283698,
  hunch: 283699,
  hotspot: 283700,
  'use-held': 283701,
  'hang-out': 283702,
  'romance-yes': 283703,
  'romance-no': 283704,
  topic: 283705,
  'deduction-norb': 283706,
  'deduction-reactive': 283707,
  'deduction-link': 283708,
  filed: 283709,
  unfiled: 283710,
  locked: 283711,
  score: 283712,
  evidence: 283713,
  graces: 283714,
  rebuffs: 283715,
  bag: 283878,
}
const MENU_ICON_ART: Record<string, number> = {
  'new-game': 283716,
  continue: 283717,
  trailer: 283718,
  settings: 283719,
  scrapbook: 283720,
  achievements: 283721,
  'chapter-two': 283722,
  'chapter-three': 283723,
  'chapter-four': 283724,
  'chapter-five': 283725,
  'chapter-six': 283726,
}
const EVIDENCE_ICON_ART: Record<string, number> = {
  'motel-photo': 283727,
  'guest-ledger': 283728,
  'double-murder': 283729,
  'knife-photo': 283730,
  'odette-photo': 283731,
  'violet-photo': 283732,
  'ice-timing': 283733,
  'neighbor-testimony': 283734,
  'ghost-odette': 283735,
  'ghost-violet': 283736,
  'odette-floating': 283737,
  'fan-photo': 283738,
  'fan-exonerated': 283739,
  'knife-prop-mark': 283740,
  'idol-poster': 283741,
  'harker-file': 283742,
  'shrine-photo': 283743,
  'ice-ring': 283744,
  'makeup-smear': 283745,
  'violet-scent': 283746,
  'fangs-detail': 283747,
  'compact-shade': 283748,
  'reel-1964': 283749,
  'prop-invoice': 283750,
  'sleeve-face': 283751,
  'call-sheet': 283752,
  'remaster-credit': 283753,
  'merch-license': 283754,
  'five-blueprint': 283755,
  'empty-case': 283769,
  'harker-file-2': 283770,
  'pommel-five': 283771,
  'reversed-credit': 283772,
  'lagoon-lass': 283773,
  'lookalike-contract': 283774,
  'pawned-hexblade': 283775,
  'pawn-ledger': 283776,
  'latex-gills': 283777,
  'tabloid-2017': 283778,
  'harker-file-3': 283779,
  'billing-1986': 283780,
  'no-shade': 283781,
  'alibi-tape': 283782,
  'tub-statement': 283783,
  'shade-accounts': 283784,
  'alibi-still': 283785,
  'tour-insert': 283786,
  'telegram-1986': 283787,
  'empty-dresses': 283788,
  'harker-file-4': 283789,
  'pack-alibi': 283790,
  'roadshow-program': 283791,
  'hexblade-tally': 283792,
  'hatch-bucket': 283793,
  'deluxe-insert': 283794,
  'painted-1963': 283795,
  'cut-photocards': 283796,
  'shrine-replicas': 283797,
  'harker-file-5': 283798,
  'mist-photo': 283799,
  'tape-dubbed': 283800,
  'marta-testimony': 283801,
  'costume-order': 283802,
  'nice-wig': 283803,
  'glove-slit': 283804,
  'stairs-log': 283805,
  'grave-soil': 283806,
  'standing-invite': 283807,
  'auction-lot': 283808,
  'fog-test': 283809,
  'harker-file-6': 283810,
}

function iconSet(
  prefix: string,
  dir: string,
  ids: Record<string, number>,
): [string, UiIconArt][] {
  return Object.entries(ids).map(([name, artImageId]) => [
    prefix + ':' + name,
    {
      src: UI + dir + '/' + name + '.webp',
      alt: name.replace(/-/g, ' '),
      artImageId,
    },
  ])
}

export const UI_ICON_ART: Partial<Record<string, UiIconArt>> =
  Object.fromEntries([
    ...iconSet('verb', 'verbs', VERB_ICON_ART),
    ...iconSet('item', 'items', ITEM_ICON_ART),
    ...iconSet('button', 'buttons', BUTTON_ICON_ART),
    ...iconSet('menu', 'menu', MENU_ICON_ART),
    ...iconSet('evidence', 'evidence', EVIDENCE_ICON_ART),
    [
      'avatar:iris',
      { src: UI + 'avatar-iris.webp', alt: 'Iris', artImageId: 283665 },
    ],
    [
      'avatar:norb',
      { src: UI + 'avatar-norb.webp', alt: 'Norb', artImageId: 283666 },
    ],
  ])

export function uiIconArt(key: string): UiIconArt | null {
  return UI_ICON_ART[key] ?? null
}

/**
 * Painted map places (UI-PLACES-AND-SCRAPBOOK-R1), one per HOTEL_ROOMS id: a
 * 192px transparent cut-out with the same cream rim, drawn on the map drawer's
 * exit and shortcut rows at about 52px.
 */
const PLACE_ICON_ART: Record<RoomId, number> = {
  'motel-exterior': 283811,
  'front-office': 283812,
  'ice-alcove': 283813,
  balcony: 283814,
  'investigators-room': 283815,
  'neighbor-room': 283816,
  'odette-room': 283817,
  'city-map': 283818,
  'convention-center': 283819,
  'drive-in': 283820,
  'projection-booth': 283821,
  'snack-bar': 283822,
  'starlite-office': 283823,
  'science-cinema': 283824,
  'francesca-lab': 283825,
  'brine-bottoms': 283826,
  'laguna-trailer': 283827,
  'bait-shop': 283828,
  'airboat-dock': 283829,
  'gator-bait-bar': 283830,
  'velvet-crypt': 283831,
  'crypt-dressing-room': 283832,
  'couture-house': 283833,
  'couture-atelier': 283834,
  'mansion-parlour': 283835,
  'mansion-screening': 283836,
  'mansion-vanity': 283837,
  'hot-tub': 283838,
  'exhibit-hall': 283839,
  'next-stage': 283840,
  'pack-dive-bar': 283841,
  'sewer-tunnel': 283842,
  'sewer-dressing-room': 283843,
  'hex-giggles': 283844,
  'hex-giggles-back': 283845,
  'mansion-crypt': 283846,
}

export const PLACE_ART: Record<RoomId, UiIconArt> = Object.fromEntries(
  Object.entries(PLACE_ICON_ART).map(([room, artImageId]) => [
    room,
    {
      src: UI + 'places/' + room + '.webp',
      alt: room.replace(/-/g, ' '),
      artImageId,
    },
  ]),
) as Record<RoomId, UiIconArt>

export function placeArt(room: RoomId): UiIconArt | null {
  return PLACE_ART[room] ?? null
}

/**
 * Painted scrapbook pages (UI-PLACES-AND-SCRAPBOOK-R1) for the 31 ledger
 * pages without a cast portrait (eras, secrets and Odette's deals), keyed by
 * LEDGER_PAGES id: a 280x360 still life with calm space at the bottom for the
 * era year. The ledger shows one only once its page is earned, and the one
 * page that names the killer is a cracked carnival mask.
 */
const SCRAPBOOK_PAGE_ART: Record<string, number> = {
  'era-roadshow-1963': 283847,
  'era-beach-hex': 283848,
  'era-velvet-crypt': 283849,
  'era-night-creatures': 283850,
  'era-silver-bite': 283851,
  'era-back-from-the-grave': 283852,
  'era-blood-moon': 283853,
  'era-six-decades': 283854,
  'secret-file-1': 283855,
  'secret-fifth-dent': 283856,
  'secret-file-2': 283857,
  'secret-file-3': 283858,
  'secret-file-4': 283859,
  'secret-file-5': 283860,
  'secret-nobody': 283861,
  'secret-mist': 283862,
  'secret-standing-invite': 283863,
  'secret-file-6': 283864,
  'secret-unmasked': 283865,
  'deal-violet-booking': 283866,
  'deal-prop-invoice': 283867,
  'deal-replicas': 283868,
  'deal-lagoon-lullaby': 283869,
  'deal-lagoon-lass': 283870,
  'deal-lookalike': 283871,
  'deal-barcode': 283872,
  'deal-tour-insert': 283873,
  'deal-deluxe-insert': 283874,
  'deal-roadshow': 283875,
  'deal-lot-five': 283876,
  'deal-drums': 283877,
}

export const SCRAPBOOK_ART: Record<string, UiIconArt> = Object.fromEntries(
  Object.entries(SCRAPBOOK_PAGE_ART).map(([page, artImageId]) => [
    'ledger-' + page,
    {
      src: UI + 'scrapbook/' + page + '.webp',
      alt: page.replace(/^(era|secret|deal)-/, '').replace(/-/g, ' '),
      artImageId,
    },
  ]),
)

export function scrapbookArt(pageId: string): UiIconArt | null {
  return SCRAPBOOK_ART[pageId] ?? null
}
