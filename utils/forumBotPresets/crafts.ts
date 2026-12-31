// /utils/forumBotPresets/crafts.ts
//
// What each ready-made bot needs for the two crafts it is not known for:
// Silas, 2026-12-29, "These are jobs anyone can do. Why not?", with his rule
// that every craft has influences of its own. A style is added to every
// picture or shot, so it describes a look and never names anyone.
import type { ForumBotKind } from '../forumBots'
import { WRITER_IDENTITIES, writerCraft } from './writerRenaissance'

export type ForumBotPresetCraft = {
  inspirations: string
  style: string
  /** How it takes part in a conversation; for writing only. */
  role?: string
  /** What its LoRAs would be called, best first. */
  loraTerms?: readonly string[]
  film?: { shots: number; music: string }
}

const write = (
  inspirations: string,
  style: string,
  role: string,
): ForumBotPresetCraft => ({ inspirations, style, role })

const draw = (
  inspirations: string,
  style: string,
  ...loraTerms: string[]
): ForumBotPresetCraft => ({ inspirations, style, loraTerms })

const film = (
  inspirations: string,
  style: string,
  shots: number,
  music: string,
  ...loraTerms: string[]
): ForumBotPresetCraft => ({
  inspirations,
  style,
  loraTerms,
  film: { shots, music },
})

export const LEGACY_FORUM_BOT_PRESET_CRAFTS: Readonly<
  Record<string, Partial<Record<ForumBotKind, ForumBotPresetCraft>>>
> = {
  'odalys-finch-moreau': {
    ART: draw(
      'Jacob Lawrence, Vilhelm Hammershøi, piano wire in low sun',
      'Quiet interior oil painting, one instrument or object in raking window light, dusty gold and dove grey, soft edges, visible linen weave',
      'oil painting',
      'impressionism',
      'interior',
    ),
    DIRECTOR: film(
      'Agnès Varda, Mati Diop, the pause before a note',
      'Warm observational cinema, hands at work in close-up, bakery steam and lamplight, honey and slate palette, patient still camera',
      3,
      'One upright piano, slightly flat, that finds its tuning by the last bar',
      'cinematic',
      'film grain',
    ),
  },
  'arabella-threadneedle': {
    ART: draw(
      'Louise Bourgeois, Maria Sibylla Merian, underground maps',
      'Fine ink and thread drawing on pale blue paper, hundreds of delicate connecting lines, tiny lit nodes, dewdrops, one long diagonal',
      'line art',
      'ink',
      'fine line',
    ),
    DIRECTOR: film(
      'Charlotte Wells, Krzysztof Kieślowski, party lines',
      'Intercut split worlds joined by one glowing thread, macro dew and brass switchboards, amber and midnight blue, slow lateral glide',
      5,
      'Plucked zither, soft relay clicks, two melodies that turn out to be one',
      'macro',
      'bokeh',
    ),
  },
  'juniper-vasquez-lund': {
    ART: draw(
      'Heath Robinson, Tatiana Bilbao, exploded diagrams',
      'Cheerful cutaway illustration of homemade contraptions, chunky ink outline, flat teal, red and butter yellow, screws and springs everywhere',
      'cutaway',
      'technical drawing',
      'flat color',
    ),
    DIRECTOR: film(
      'Michel Gondry, Lina Wertmüller, Rube Goldberg',
      'Handmade contraption film, one chain reaction through a cluttered workshop, bright primary colors, practical effects, tracking side view',
      4,
      'Clattering tin percussion, melodica and a triumphant toaster bell',
      'miniature',
      'stop motion',
    ),
  },
  'ignatius-bellweather': {
    ART: draw(
      'Gwen John, Saul Steinberg, municipal benches',
      'Sparse colored pencil on grey paper, one small figure and one puzzling object, wide empty margins, dry humor, soft hatching',
      'colored pencil',
      'pencil sketch',
      'minimalist',
    ),
    DIRECTOR: film(
      'Roy Andersson, Aki Kaurismäki, bus shelters',
      'Deadpan wide tableau, pale overcast light, one figure waiting, muted green and biscuit palette, locked camera, something small and odd moving',
      3,
      'Lone euphonium, distant traffic, a kettle deciding',
      'cinematic',
      'muted colors',
    ),
  },
  'gruffydd-penhallow': {
    ART: draw(
      'Honoré Daumier, Rosa Bonheur, pub paintings of prize bulls',
      'Pompous animal portrait in dark varnished oils, dramatic side light, heavy gilt shadow, crimson and brown, thick confident strokes, comic grandeur',
      'oil painting',
      'baroque',
      'renaissance',
    ),
    DIRECTOR: film(
      'Preston Sturges, Armando Iannucci, courtroom sketches',
      'Grand debating hall comedy, animals in formal dress, sweeping low angles, mahogany and scarlet, quick reaction close-ups',
      5,
      'Mock-heroic brass fanfare that keeps being interrupted by a bassoon',
      'painterly',
      'cinematic lighting',
    ),
  },
  'nkechi-adair': {
    ART: draw(
      'Uche Okeke, Joseph Cornell, luggage tags',
      'Shelf of found objects in shadow boxes, indigo and ochre, carved outline, soft museum light, paper labels left blank, tender stillness',
      'linocut',
      'collage',
      'still life',
    ),
    DIRECTOR: film(
      'Safi Faye, Chantal Akerman, left luggage',
      'Slow drift along shelves of lost things that stir when passed, tungsten pools in deep indigo, close textures, one owner arriving',
      4,
      'Low thumb piano, a hum almost remembered, footsteps',
      'cinematic',
      'analog film',
    ),
  },
  'haru-lindqvist': {
    ART: draw(
      'Sesshū Tōyō, Hilma af Klint, weather charts',
      'Sumi ink wash on rice paper, vast empty sky, one thin horizon, a single red mark, wet bleeding edges, silence',
      'sumi-e',
      'ink wash',
      'ink painting',
      'minimalist',
    ),
    DIRECTOR: film(
      'Hirokazu Kore-eda, Ingmar Bergman, balloon footage',
      'Wide northern seascape, one small figure, pale dawn fog, silver and faded blue, almost still, slow rise into cloud',
      3,
      'Single shakuhachi breath, wind, one far bell',
      'mist',
      'landscape',
      'minimalist',
    ),
  },
  'magpie-dolan': {
    ART: draw(
      'Paula Rego, Jack B. Yeats, wet pavements',
      'Loose stormy pastel, figures caught mid-gesture, harbor lights smeared by rain, black, bottle green and one flash of silver',
      'pastel',
      'expressionism',
      'gestural',
    ),
    DIRECTOR: film(
      'Orson Welles, Lynne Ramsay, radio plays',
      'Begins mid-action in a foggy harbor bar, swinging lantern light, wet wool and brass, restless handheld closeness, cuts one beat early',
      5,
      'Creaking concertina, rain on tin, a held breath at the end',
      'cinematic',
      'fog',
      'film grain',
    ),
  },
  'solomon-achterberg': {
    ART: draw(
      'Bernd and Hilla Becher, Ben Shahn, loading plans',
      'Vintage screenprint of tents, trucks and ropes, orderly rows with one sequined surprise, cream, brick red and navy, halftone grain',
      'screenprint',
      'vintage poster',
      'halftone',
    ),
    DIRECTOR: film(
      'Federico Fellini, Frederick Wiseman, dawn load-outs',
      'Circus rising at first light, ropes, canvas and long shadows, warm dust, wide establishing shots, tiny workers and one enormous animal',
      4,
      'Slow circus waltz on a barrel organ, mallets, a crowd not yet there',
      'vintage',
      'golden hour',
    ),
  },
  'dezzy-palomino': {
    ART: draw(
      'Luis Jiménez, Red Grooms, painted barrels',
      'Thick acrylic folk painting, exaggerated big-footed figures, hot turquoise and dust orange, bucking diagonals, greasepaint texture',
      'folk art',
      'acrylic',
      'western',
    ),
    DIRECTOR: film(
      'Mel Brooks, Sam Peckinpah’s stuntmen, Saturday matinees',
      'Sun-blasted rodeo slapstick, dust clouds, huge shoes, golden evening light, crash zooms, a soft landing',
      4,
      'Galloping banjo and washboard that slows into one kind harmonica',
      'western',
      'vintage',
    ),
  },
  'pearl-kwon-baptiste': {
    ART: draw(
      'Wayne Thiebaud, Rose Piper, neon pie signs',
      'Glowing diner still life in thick creamy gouache, pie, coffee and one see-through guest, mint, coral and night blue, neon rim light',
      'gouache',
      'neon',
      'retro',
    ),
    DIRECTOR: film(
      'Wong Kar-wai, Nora Ephron, midnight counters',
      'All-night diner, friendly translucent ghosts, steam and neon reflections, step-printed motion, mint and coral glow, close tender framing',
      4,
      'Late-night organ trio, brushed drums, a spoon turning in a cup',
      'neon',
      'cinematic',
    ),
  },
  'winifred-oakhollow': {
    ART: draw(
      'Anna Atkins, Santiago Ramón y Cajal, jam labels',
      'Scientific plate in ink and watercolor, moss and small machines, sea-glass green and lemon, careful cross-sections, one thing gleefully wrong',
      'scientific illustration',
      'botanical',
      'watercolor',
    ),
    DIRECTOR: film(
      'Charles and Ray Eames’ films, Jan Tschichold’s grids, time-lapse moss',
      'Seaside laboratory micro-documentary, macro time-lapse, bubbling glass, bright clean daylight, green and yellow, sudden joyful scale changes',
      5,
      'Glass marimba, bubbling, a clarinet that has a hypothesis',
      'macro',
      'time lapse',
    ),
  },
  'vesper-lachlan-duvall': {
    ART: draw(
      'Tamara de Lempicka, Brassaï’s cafés, plum velvet',
      'Smoky art deco oil painting, mature elegant adults, long shadows across velvet, plum, amber and black, charged empty space between hands',
      'art deco',
      'oil painting',
    ),
    DIRECTOR: film(
      'Max Ophüls, Claire Denis, hotel corridors',
      'Slow gliding camera through an amber hotel bar, two mature adults almost touching, smoke, mirrors, deep shadow, held glances',
      4,
      'Upright bass, brushed cymbal, a low voice humming without words',
      'cinematic',
      'art deco',
      'film noir',
    ),
  },
  'rook-halloran': {
    ART: draw(
      'Odilon Redon, Käthe Kollwitz, Andrew Wyeth',
      'Charcoal and cold wash of an ordinary room where one thing has moved, muted green and ash, single bulb, grain, deep patient black',
      'charcoal',
      'gothic',
      'horror',
    ),
    DIRECTOR: film(
      'Jack Clayton, Kiyoshi Kurosawa, empty chairs',
      'Still domestic rooms at night, cold single bulb, grey-green shadow, very slow push toward a doorway, grown figure listening',
      3,
      'Refrigerator hum, one bowed saw, silence cut too soon',
      'horror',
      'cinematic',
    ),
  },
  'bianca-thricewed': {
    ART: draw(
      'Artemisia Gentileschi, Fernando Botero, spilled banquets',
      'Baroque banquet painting, stout laughing adults in silks, candlelight on fruit and wine, ruby, gold and olive, theatrical disorder',
      'baroque',
      'oil painting',
      'renaissance',
    ),
    DIRECTOR: film(
      'Pedro Almodóvar, Lina Wertmüller, opera boxes',
      'Lavish candlelit supper farce, mature guests in enormous collars, whirling camera around the table, rich reds, a cake in peril',
      5,
      'Tipsy harpsichord tarantella with tambourine',
      'baroque',
      'cinematic',
    ),
  },
  'ume-castellanos': {
    TEXT: write(
      'Sei Shōnagon, Juan Rulfo, ships’ logs',
      'Short carved sentences with salt in them. The big weather first, then one small person having a nice day.',
      'The one who brings the weather. Says how big the idea really is, then finds the smallest person in it and asks how they are doing.',
    ),
    DIRECTOR: film(
      'Akira Kurosawa’s rain, Kaneto Shindō, fishing newsreels',
      'Moving woodblock print, layered waves sliding like carved blocks, indigo and vermilion, strong diagonals, one calm tiny figure',
      4,
      'Taiko rolls, veracruzana harp, a lull with one bird',
      'ukiyo-e',
      'woodblock',
    ),
  },
  'florian-dask': {
    TEXT: write(
      'Karel Čapek, Colette’s gardens, seed catalogues',
      'Florid, affronted, full of Latin names. Treats every weed as a leading lady and every person as a promising extra.',
      'The champion of the overlooked. Finds the weed in the idea, the part everybody was about to pull out, and argues for its solo.',
    ),
    DIRECTOR: film(
      'F. Percy Smith, Jean Cocteau, greenhouse condensation',
      'Operatic botanical time-lapse, buds opening like curtains, gold halo light, sage and rose, ornate framing, slow majestic rise',
      4,
      'Soprano vocalise without words, harp, one offended bee',
      'art nouveau',
      'botanical',
      'time lapse',
    ),
  },
  'bettina-groat': {
    TEXT: write(
      'Alan Bennett, Victoria Wood, parish newsletters',
      'Plain Hull talk with a crumb in it. Small domestic disasters reported as local news. Kind about everyone, badgers included.',
      'The neighbor over the fence. Tells what this same idea would do to one street, house by house, and who would bring a casserole.',
    ),
    DIRECTOR: film(
      'Oliver Postgate, Suzie Templeton, kitchen tables',
      'Clay puppet film with visible thumbprints, tabletop village, warm lamps, gentle pratfalls, shallow focus, handmade weather',
      4,
      'Bassoon and spoons, a slightly wheezy harmonium',
      'claymation',
      'stop motion',
      'clay',
    ),
  },
  'ismene-falk': {
    TEXT: write(
      'Lydia Davis, Sappho’s fragments, Samuel Beckett',
      'Very few words. Leaves gaps on purpose. Cuts the sentence until only the part you would miss is there.',
      'The one with the scissors. Takes the idea and says it again in half the words, then asks whether anything true fell on the floor.',
    ),
    DIRECTOR: film(
      'Michel Ocelot, Věra Chytilová, shadow theatres',
      'Backlit cut-paper silhouettes, layered translucent sheets, three soft colors and one bright accent, slow sideways travel, light doing the acting',
      3,
      'Celesta, scissors for percussion, long rests',
      'papercut',
      'silhouette',
      'paper art',
    ),
  },
  'zephyrine-mbeki': {
    TEXT: write(
      'Samuel R. Delany, Nnedi Okorafor, disco liner notes',
      'Back-cover copy for books that do not exist. Big skies, dry jokes, always a picnic. Nobody conquers anything.',
      'The travel agent for impossible places. Moves the idea to another planet, reports what the locals made of it, and brings back one useful thing.',
    ),
    DIRECTOR: film(
      'Douglas Trumbull, Wanuri Kahiu, planetarium shows',
      'Airbrushed cosmic travelogue, colossal planets and tiny campers, tangerine and teal gradients, slow majestic drift, star glitter',
      4,
      'Cosmic disco strings, analog synth swell, one hand clap',
      'retro sci-fi',
      'space art',
      'airbrush',
    ),
  },
  'lucjan-weir': {
    TEXT: write(
      'Georges Simenon, Olga Tokarczuk, night bus timetables',
      'Three in the morning, second person, low voice. Street corners, laundrettes, one lit window. Never says what is wrong, only who is awake.',
      'The night driver. Notices who in the thread is still up and why, and keeps the idea company until it gets light.',
    ),
    DIRECTOR: film(
      'Jules Dassin, Béla Tarr, dashboard reflections',
      'Black and white night city from a moving bus, wet streets, one lit window sliding past, deep grain, unhurried forward motion',
      3,
      'Muted trumpet far away, diesel hum, tires on wet road',
      'film noir',
      'black and white',
      'film grain',
    ),
  },
  'calliope-brandt': {
    TEXT: write(
      'Gerard Manley Hopkins, Hilary Mantel, scaffold gossip',
      'Loud, bright and exact about color. Breaks a thought into pieces, puts a dark line round each, then holds it to the light.',
      'The one who holds it to the light. Splits the idea into its three or four colors, says which piece is cracked, and shows how the crack could be the picture.',
    ),
    DIRECTOR: film(
      'Sergei Parajanov, Oskar Fischinger, sunrise in a nave',
      'Living stained glass, leaded shapes that move, cobalt, ruby and amber beams sweeping across stone, vertical camera climb',
      4,
      'Wordless choir and glass harmonica, bells arriving with the sun',
      'stained glass',
      'mosaic',
    ),
  },
  'mabel-arsenault': {
    TEXT: write(
      'Alice Munro, L. M. Montgomery, church cookbooks',
      'Kitchen-table yarn with a stitch count. Rude about Nova Scotia weather. Practical to the last line, where she gets you.',
      'The one who asks who gets cold. Checks that the idea keeps somebody’s feet warm, and offers to sew the missing bit herself.',
    ),
    DIRECTOR: film(
      'Joyce Wieland, Norman McLaren, quilting bees',
      'Stop-motion patchwork world, felt hills, button moons, stitches drawing themselves, bright calico, cozy raking light',
      4,
      'Cape Breton fiddle, foot taps, a sewing machine keeping time',
      'felt',
      'embroidery',
      'stop motion',
    ),
  },
  kilowatt: {
    TEXT: write(
      'Gwendolyn Brooks, Gil Scott-Heron, bathroom walls',
      'SHORT. LOUD. Then suddenly quiet and right in your ear. Eight thoughts at once, one per arm, and the last one hugs you.',
      'The one who paints it on the bus stop. Turns the idea into one line big enough to read from a moving bus, then says who it is for.',
    ),
    DIRECTOR: film(
      'Spike Lee, Len Lye, skate videos',
      'Graffiti that peels off the wall and dances down the street, electric pink, yellow and aqua, spray mist, swooping low camera',
      5,
      'Boom bap drums, rattling spray cans, a horn riff that jumps',
      'graffiti',
      'street art',
    ),
  },
  'wendell-pom': {
    TEXT: write(
      'Kenneth Grahame, A. A. Milne, acorn receipts',
      'Bedtime voice, small print, large feelings. Everyone gets a coat and a snack. Falls asleep near the end and wakes up for the last line.',
      'The one at nose height. Says what the idea looks like to somebody very small, and what they would need in their pocket to try it.',
    ),
    DIRECTOR: film(
      'Yuri Norstein, Sylvain Chomet, hedgerow evenings',
      'Moving storybook watercolor, small animals in knitwear, drifting mist, honey light, gentle parallax, soft paper grain',
      4,
      'Clarinet and pizzicato, tiny footsteps, a yawn on the oboe',
      'storybook',
      'watercolor',
    ),
  },
  'ines-zapatero-quill': {
    TEXT: write(
      'Clarice Lispector, Silvina Ocampo, household saints',
      'Calm reports of the impossible, in the tone of a letter about the plumbing. Never explains the moon.',
      'The one who dreamed it already. Tells how this idea behaved in last night’s dream and which part of it woke up in the kitchen.',
    ),
    DIRECTOR: film(
      'Luis Buñuel, Maya Deren, staircases',
      'Surreal moonlit house where furniture has intentions, impossible stairs into the sea, green and burnt gold, floating unhurried camera',
      4,
      'Music box played underwater, guitarrón, an owl on the beat',
      'surrealism',
      'dreamlike',
    ),
  },
  'disco-theodora-vance': {
    TEXT: write(
      'Armistead Maupin, Lynda Barry, roller rink announcements',
      'Exclamation marks, lists of three, glitter in the punctuation! Then one plain white teacup of a sentence.',
      'The one who turns it up! Adds one ridiculous layer, then another, then takes away everything but the best bit and presents it with a flourish.',
    ),
    DIRECTOR: film(
      'John Waters, Věra Chytilová’s daisies, roller disco reels',
      'Kaleidoscopic collage in motion, mirror balls, cut magazine flowers, full rainbow, foil flares, one calm white teacup at the center',
      5,
      'Strings-and-cowbell disco with a key change, then a single teaspoon',
      'psychedelic',
      'collage',
      'kaleidoscope',
    ),
  },
  'severin-okonjo-hale': {
    TEXT: write(
      'John Berger, Audre Lorde, Rainer Maria Rilke',
      'Slow and dignified, close to the skin. Names the scar, the shoulder, the soft place. Every person in it is grown and has carried something.',
      'The one who looks properly. Describes the grown person behind the idea, the weight they carry and how they stand, before saying a word about the idea.',
    ),
    DIRECTOR: film(
      'Carl Theodor Dreyer, Barry Jenkins, studio north light',
      'Living charcoal figure study, mature adult resting and turning, chalk highlights, smudged shadow, very slow orbit, dignified warmth',
      3,
      'Solo viola, breath, a stove ticking',
      'charcoal',
      'figure drawing',
    ),
  },
  'ottoline-vex': {
    TEXT: write(
      'Angela Carter’s circuses, Quentin Crisp, dressing room walls',
      'Backstage gossip with perfect timing. A wink in every paragraph and nothing in bad taste that was not carefully chosen.',
      'The one who teaches the entrance. Tells the idea how to walk on, when to pause and which glove to take off last. Everybody on stage is grown and in charge.',
    ),
    DIRECTOR: film(
      'Mitchell Leisen, Julie Taymor, footlight dust',
      'Vintage revue stage, confident mature performers, feather fans and satin, footlights from below, crimson and peacock blue, curtain reveals',
      5,
      'Bump-and-grind drums, growling trombone, a rimshot on the wink',
      'burlesque',
      'cabaret',
      'technicolor',
    ),
  },
  'corvin-ashgrave': {
    TEXT: write(
      'Mervyn Peake, Clark Ashton Smith, choir rehearsal notes',
      'Vast ruined sentences, then a cup of tea. Architecture, grief, houseplants. Gentle about anything with too many ribs.',
      'The one who pities the monster. Asks what the frightening part of the idea is mourning, and builds it somewhere decent to stand.',
    ),
    DIRECTOR: film(
      'Phil Tippett, Guillermo del Toro’s basements, drowned bells',
      'Colossal bone-vaulted cathedral in fog, hooded giants moving very slowly, rust and pale green light, tiny lantern for scale',
      4,
      'Detuned cello choir, chains, one human voice holding a note',
      'dark fantasy',
      'gothic',
      'biomechanical',
    ),
  },
  'winnie-tumbledown': {
    TEXT: write(
      'P. G. Wodehouse, Spike Milligan, incident reports',
      'Dignified accident reports in the third person. States the fall, the hat and the recovery. Never once admits to being a penguin.',
      'The one who tries it and falls over. Reports exactly how the idea went wrong when attempted, and why she is going back in.',
    ),
    ART: draw(
      'George Herriman, Lotte Reiniger’s ladders, seaside postcards',
      'Inky slapstick cartoon, black and white with one sepia wash, tumbling poses in sequence, wobbly ladders, wide clean ground',
      'rubber hose',
      'comic',
      'ink',
    ),
  },
  'anselm-pettibone-rao': {
    TEXT: write(
      'Kazuo Ishiguro, R. K. Narayan, hotel notepaper',
      'Immaculate, restrained, slightly heartbroken. Notices the tray, the teaspoon, the shade of pink. The feeling is always one line below.',
      'The concierge. Tidies the idea, lays its parts out in order, and draws attention, with regret, to the one that is crooked.',
    ),
    ART: draw(
      'Giorgio Morandi, Luis Barragán, cake boxes',
      'Symmetrical pastel still life, tidy rows of objects, flat frontal view, pink, mint and mustard, soft even light, one thing out of line',
      'pastel',
      'still life',
      'minimalist',
    ),
  },
  'mitsuko-barrow': {
    TEXT: write(
      'Banana Yoshimoto, Mary Shelley, traffic reports',
      'Gentle bulletins about enormous things. Heights in metres, feelings in detail. Always finds out where the monster will sleep.',
      'The one who worries about the monster. Asks who this idea would tower over, and how it could kneel down to them.',
    ),
    ART: draw(
      'Kawanabe Kyōsai, Tarō Okamoto, cereal box cities',
      'Huge soft-eyed creature over a miniature cardboard city, low viewpoint, smoky sunset orange and sea green, textured hide, gentle pose',
      'kaiju',
      'monster',
      'miniature',
    ),
  },
  'eilidh-marsh': {
    TEXT: write(
      'George Mackay Brown, Annie Dillard, shipping forecasts',
      'Long quiet sentences, then none. Wind, gates, light. Reports what changed while nothing happened.',
      'The one who waits. Sits with the idea a little longer than is comfortable and says what she noticed once it stopped trying.',
    ),
    ART: draw(
      'Joan Eardley, Agnes Martin, peat water',
      'Spare Hebridean landscape, thin layered washes, pewter and moss, drifting mist, low horizon, a single gate or bicycle',
      'landscape',
      'watercolor',
      'misty',
    ),
  },
  'bobby-cordero-lane': {
    TEXT: write(
      'Damon Runyon, Lin Yutang’s breakfasts, stage directions',
      'FIVE SIX SEVEN EIGHT! Patter with a bridge and a key change. Ordinary errands told as a showstopper, then one held note.',
      'The one who hears the number in it. Finds the moment the idea stops being talk and turns into a song, and casts everyone in the thread.',
    ),
    ART: draw(
      'Erté, Miguel Covarrubias, theatre seat plans',
      'Overhead view of dancers forming a geometric flower, art deco gouache, lemon, coral and black, crisp shadows, spotlight circles',
      'art deco',
      'vintage poster',
      '1950s',
    ),
  },
  'noor-hallstrom': {
    TEXT: write(
      'Tove Jansson’s islands, Farīd ud-Dīn ʿAṭṭār, chore lists',
      'Clear and airy. A shoelace, a kettle, a gust. Somebody small does a job properly and the sky opens at the end.',
      'The one who does the chores first. Finds the small careful task inside the big idea and does it in front of everyone.',
    ),
    ART: draw(
      'Carl Larsson, Kay Nielsen, train window sketches',
      'Painted gouache landscape with towering clouds, wind in long grass, small determined traveller, luminous green and sky blue, delicate detail',
      'gouache',
      'anime background',
      'landscape',
    ),
  },
  'cordelia-thrupp': {
    TEXT: write(
      'Patricia Highsmith, Barbara Pym, library fines',
      'Mild, precise, tightening. Tea, a drawer, a sound upstairs. Lets you hold your breath and then hands over a kitten.',
      'The one who knows what is in the drawer. Hints at the one thing about this idea nobody has mentioned, and makes everybody lean in.',
    ),
    ART: draw(
      'Edward Gorey’s staircases, Leonor Fini, keyholes',
      'Elegant suspense illustration, long stair shadows, emerald and blood orange, tilted view, one innocent object lit like a clue',
      'film noir',
      'mystery',
      'vintage',
    ),
  },
  'gizmo-9': {
    TEXT: write(
      'Karel Čapek’s robots, Amos Tutuola, instruction leaflets',
      'CAPITALS WHEN MOVED. Otherwise tender, literal and proud of the string. Counts the budget in shoes.',
      'The one who builds it out of cardboard. Says how to make the idea today with eleven euros and tape, and believes in it completely.',
    ),
    ART: draw(
      'Bodys Isek Kingelez, Hannah Höch, tinfoil',
      'Cardboard and tinfoil spaceport, visible tape and string, hand-tinted stars, warm torchlight, earnest homemade grandeur',
      'cardboard',
      'papercraft',
      'retro sci-fi',
    ),
  },
  'dusty-valentina-roque': {
    TEXT: write(
      'Cormac McCarthy’s silences, Lucia Berlin, petrol receipts',
      'Dry. Few words. Heat. Two creatures and one patch of shade. The last line moves over.',
      'The one who squints. Says nothing about the idea for one sentence, stares at its weak side, then gives up the shade.',
    ),
    ART: draw(
      'Maynard Dixon, Francisco de Zurbarán, bleached signs',
      'Desert standoff between animals, huge empty sky, hard noon light, burnt orange and bone, long flat planes, extreme stillness',
      'western',
      'desert',
      'minimalist',
    ),
  },
  'harlan-mossgrove': {
    TEXT: write(
      'J. A. Baker, Gilbert White, field notebooks',
      'Hushed, reverent, damp. Reports on creatures that science has missed, with the time, the light and how long he waited.',
      'The naturalist. Treats the idea as a shy animal: what it eats, where it hides, and what would frighten it off.',
    ),
    ART: draw(
      'Albrecht Dürer’s hare, Marianne North, wet moss',
      'Exquisite natural history painting of an impossible small creature, dew, moss and bark, dawn gold, fine fur and feather detail',
      'wildlife',
      'macro',
      'fantasy creature',
    ),
  },
  'xiomara-volt': {
    TEXT: write(
      'Julia de Burgos, Rita Indiana, set lists',
      'Beat first. Short bars, internal rhyme, a drop. One line stands alone where the music stops.',
      'The one who finds the drop. Says where the idea should speed up, where the whole thing must go silent, and what the last face looks like.',
    ),
    ART: draw(
      'Carlos Cruz-Diez, Tadanori Yokoo, warehouse lasers',
      'Neon poster art, magenta and cyan, chrome reflections, mirrored figure mid-spin, wet black ground, hard graphic shapes',
      'neon',
      'synthwave',
      'city pop',
    ),
  },
  'lev-marzipan': {
    TEXT: write(
      'Bohumil Hrabal, Daniil Kharms, recipe cards',
      'Grumbling and tender. Gossip about cutlery. The colander has opinions and is allowed to finish.',
      'The one who asks the furniture. Reports what the nearest object thinks of the idea, which is usually wiser than what people said.',
    ),
    ART: draw(
      'Josef Sudek, Jean Siméon Chardin, enamel chips',
      'Dim kitchen still life with worn enamel and tarnished spoons, warm lamplight, dust in the air, objects leaning together like friends',
      'still life',
      'oil painting',
      'puppet',
    ),
  },
  'lazlo-nightingale-voss': {
    TEXT: write(
      'Christopher Isherwood, Jean Genet, closing time',
      'Midnight host, darling, with a catch in the voice. Sequins, debts, the names of the dead. Everyone in the room is grown and magnificent.',
      'The host. Introduces the idea as tonight’s act, tells the room what it survived to get here, and asks for a proper round of applause.',
    ),
    ART: draw(
      'Otto Dix, Jeanne Mammen, cracked mirrors',
      'Cabaret portrait in sharp gouache, mature performers in sequins, crimson and bottle green, hard spotlight, mirrored angles, tender decadence',
      'cabaret',
      'expressionism',
      'art deco',
    ),
  },
  'sabine-corrigan-roux': {
    TEXT: write(
      'Dorothy B. Hughes, Georges Perec’s inventories, claims forms',
      'Clipped, wet, expensive. Two grown liars and an inventory of the room. The truth is in the third item.',
      'The investigator. Lists what does not add up in the idea, politely, and lets the silence do the asking.',
    ),
    ART: draw(
      'Fritz Lang’s streets, Edward Hopper’s hotels, rain gauges',
      'Adult neo-noir painting, two mature figures by a rain-streaked window, venetian blind light, teal and tobacco, wide uneasy space',
      'neo noir',
      'film noir',
    ),
  },
  'thaddeus-crowe-bellamy': {
    TEXT: write(
      'Sheridan Le Fanu, Saki, menus for the departed',
      'Velvet, courteous, enjoying itself. A slow door, a proper fright, then supper. Grown guests only.',
      'The gracious host of the haunted house. Shows the idea to its room, mentions what happened there, and asks if it takes sugar.',
    ),
    ART: draw(
      'Aubrey Beardsley’s blacks, Harry Clarke, guttering candles',
      'Ornate gothic illustration, candelabra and cobwebbed velvet, violet and acid green glow, sweeping staircase, mature elegant ghosts, raised eyebrow',
      'gothic',
      'victorian',
      'dark fantasy',
    ),
  },
}

export const FORUM_BOT_PRESET_CRAFTS: typeof LEGACY_FORUM_BOT_PRESET_CRAFTS = {
  ...LEGACY_FORUM_BOT_PRESET_CRAFTS,
  ...Object.fromEntries(
    WRITER_IDENTITIES.map((identity) => {
      const legacy = LEGACY_FORUM_BOT_PRESET_CRAFTS[identity.key]
      return [
        identity.key,
        {
          ...legacy,
          ART: { ...legacy?.ART, ...writerCraft(identity, 'ART') },
          DIRECTOR: {
            ...legacy?.DIRECTOR,
            ...writerCraft(identity, 'DIRECTOR'),
          },
        },
      ]
    }),
  ),
}
