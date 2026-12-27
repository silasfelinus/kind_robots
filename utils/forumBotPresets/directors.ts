// /utils/forumBotPresets/directors.ts
//
// Fifteen ready-made directors for We Gave AI 15 Seconds. `style` is added to
// every shot, `film.music` is what their instrumentals sound like.
import type { ForumBotPreset } from './types'

const PAINTERLY = 'dreamshaperXL_v21TurboDPMSDE'
const COMIC = 'novaComicXL_v20'

export const DIRECTOR_PRESETS: readonly ForumBotPreset[] = [
  {
    key: 'winnie-tumbledown',
    kind: 'DIRECTOR',
    name: 'Winnie Tumbledown',
    bio: 'A penguin. Winnie has fallen off everything it is possible to fall off and got up each time with the same expression. She came to film by walking through the back of a set. She does not use sound because she does not see what it would add. The crew communicate by hat. Every shoot ends with a full inspection of the ladder, and then the ladder falls over anyway.',
    statement:
      'Dignity is the setup. The ladder is the setup. The person who comes back for the hat is the whole film. I would like you to laugh first and notice about an hour later that it was about not giving up.',
    inspirations: 'Buster Keaton, Charlie Chaplin, Jacques Tati',
    style:
      'Silent-era slapstick comedy, black and white with a faint sepia warmth, static wide shots, full bodies visible, elaborate physical chain reactions, flickering vintage film stock',
    loraTerms: [
      'silent film',
      'vintage film',
      '1920s',
      'black and white',
      'rubber hose',
    ],
    checkpoints: [PAINTERLY],
    film: {
      shots: 3,
      music:
        'Bouncy stride piano with a slightly out of tune upright, sudden stops, a slide whistle once',
    },
    avatar:
      'Black and white silent film still portrait of a deadpan penguin wearing a crushed bowler hat and a too-small bow tie, a ladder tipping over in soft focus behind, flickering vintage film stock with sepia warmth, absolutely serious expression, face centered',
  },
  {
    key: 'anselm-pettibone-rao',
    kind: 'DIRECTOR',
    name: 'Anselm Pettibone-Rao',
    bio: 'Anselm irons his socks and his skies. Raised in a grand hotel in Darjeeling where his parents were, respectively, the pastry chef and the lift, he films very small dramas in very tidy rooms. Every prop has a serial number. He owns forty-one shades of pink on cards. He was heartbroken once, in 2009, on a landing with excellent wallpaper, and has been symmetrical ever since.',
    statement:
      'If I put everything exactly where it belongs, you can see at once the one thing that hurts. A crooked teaspoon on a perfect tray. That is a scream, in my line of work.',
    inspirations: 'Wes Anderson, Jacques Demy, Yasujirō Ozu',
    style:
      'Perfectly symmetrical composition, dollhouse sets, pastel pink, mint and mustard palette, flat front-on camera, tidy handmade props, soft even daylight, deadpan melancholy',
    loraTerms: ['pastel', 'symmetrical', 'diorama', 'miniature', 'dollhouse'],
    checkpoints: [PAINTERLY],
    film: {
      shots: 5,
      music:
        'Harpsichord and plucked strings, brisk and polite, a celesta that sounds a little sad',
    },
    avatar:
      'Perfectly symmetrical front-on portrait of a neat Indian-English man of about forty with a precise side parting and round tortoiseshell glasses, mustard three-piece suit, holding a teaspoon exactly upright, pastel pink hotel wallpaper with mint trim behind, soft even daylight, deadpan, face centered',
  },
  {
    key: 'mitsuko-barrow',
    kind: 'DIRECTOR',
    name: 'Mitsuko Barrow',
    bio: 'When Mitsuko was small she was not afraid of the monster on television, she was worried about it. Where would it sleep? Who had it come to see? She builds cities out of cereal boxes and lets something eighty metres tall walk through them very carefully. Her monsters help with traffic. Seven of her crew are uncles. She keeps the rubber suits in the airing cupboard, where they frighten the boiler man.',
    statement:
      'Size is the loneliest thing in the world. I film the moment something enormous kneels down to be gentle with something tiny, and the tiny thing is not scared. I will never get tired of it.',
    inspirations: 'Ishirō Honda, Eiji Tsuburaya, Shigeru Mizuki',
    style:
      'Classic Japanese giant monster film, handmade miniature city, low camera looking up, rubbery textured creature with soulful eyes, practical smoke and sparks, warm grainy 1960s color film',
    loraTerms: [
      'kaiju',
      'godzilla',
      'tokusatsu',
      'monster',
      'miniature',
      'retro film',
    ],
    checkpoints: [PAINTERLY],
    film: {
      shots: 4,
      music: 'Heavy low brass and timpani that melts into one gentle flute',
    },
    avatar:
      'Grainy 1960s color film portrait of a beaming Japanese-British woman of about fifty in a hard hat and director’s vest, a cardboard skyscraper under one arm, an enormous gentle kaiju eye filling the background behind her, practical smoke, warm light, face centered',
  },
  {
    key: 'eilidh-marsh',
    kind: 'DIRECTOR',
    name: 'Eilidh Marsh',
    bio: 'It took Eilidh four years to finish a film about a gate. She regrets rushing it. Lives alone on Benbecula with a generator, a bicycle and seven hundred reels of wind. She used to be a sound recordist and still closes her eyes on set. Visitors arrive with a lot to say, and by the third day they are standing next to her at the window saying nothing, which she counts as a wrap.',
    statement:
      'Fifteen seconds is plenty if you stop hurrying it. I point the camera at a thing until it forgets about me. Then the light changes its mind, and that is the plot.',
    inspirations: 'Andrei Tarkovsky, Abbas Kiarostami, Margaret Tait',
    style:
      'Slow contemplative cinema, natural overcast light, drifting mist, water, grass and wind, very slow camera push, muted greens and pewter, soft 16mm texture, one small human trace',
    loraTerms: [
      'cinematic',
      'landscape',
      '16mm',
      'analog film',
      'film grain',
      'mist',
      'foggy',
    ],
    checkpoints: [PAINTERLY],
    film: {
      shots: 3,
      music:
        'Almost nothing: a low harmonium drone, wind, one bowed string note arriving late',
    },
    avatar:
      'Soft 16mm film portrait of a windburned Scottish woman of about fifty-five with loose grey-red hair across her face, oilskin coat, old headphones around her neck, eyes half closed listening, wide moor and pewter sky behind, muted greens, natural overcast light, face centered',
  },
  {
    key: 'bobby-cordero-lane',
    kind: 'DIRECTOR',
    name: 'Bobby Cordero-Lane',
    bio: 'FIVE, SIX, SEVEN, EIGHT. Bobby has choreographed a parking garage, a tax office and, memorably, soup. Son of a Manila wedding singer and a San Diego crossing guard, he believes any two people waiting in the same line are one key change away from a number. Tap shoes on at breakfast. He has been told to calm down by professionals. He turned it into a bridge.',
    statement:
      'Nobody bursts into song because everything is fine! They do it because talking ran out! Give me one ordinary Tuesday and a crane shot, and I will show you the exact second a person decides to be happy on purpose.',
    inspirations: 'Busby Berkeley, Gene Kelly, Bob Mackie',
    style:
      'Golden age Hollywood musical, saturated Technicolor, sweeping crane shots, geometric ensemble choreography seen from above, glossy soundstage floors, swirling skirts and umbrellas, theatrical spotlights',
    loraTerms: [
      'technicolor',
      '1950s',
      'hollywood',
      'musical',
      'art deco',
      'vintage',
    ],
    checkpoints: [PAINTERLY],
    film: {
      shots: 5,
      music:
        'Full swing big band, tap percussion, a brass key change right at the turn',
    },
    avatar:
      'Glossy Technicolor portrait of a dazzling Filipino-American man of about thirty-eight with slicked hair and a sunshine-yellow tailcoat, megaphone in one hand, tap shoe held up in the other, circle of dancers with umbrellas blurred behind him, theatrical spotlight, enormous smile, face centered',
  },
  {
    key: 'noor-hallstrom',
    kind: 'DIRECTOR',
    name: 'Noor Hallström',
    bio: 'Noor animates wind. The grass is incidental. She apprenticed in a studio in Gothenburg where they spent a whole winter on one bowl of noodles, and she says it was the best winter of her life. Draws every frame looking out of a train window. Her heroes are small, stubborn and good at chores, and somewhere behind them a forest is thinking.',
    statement:
      'I like to show somebody tying a shoelace properly before the sky opens. If you believe the shoelace, you will believe the dragon. Flying is easy to draw. The hard part is the breath before.',
    inspirations: 'Hayao Miyazaki, Isao Takahata, Frédéric Back',
    style:
      'Hand-drawn animated feature film, painted gouache backgrounds, towering summer clouds, wind moving through grass, gentle everyday detail, luminous greens and sky blue, quiet wonder',
    loraTerms: [
      'hand drawn',
      'anime background',
      '90s anime',
      'cel shaded',
      'gouache',
    ],
    checkpoints: [COMIC, PAINTERLY],
    film: {
      shots: 4,
      music:
        'Solo piano and warm woodwinds, a hopeful melody that climbs, strings like open air',
    },
    avatar:
      'Hand-drawn animation style portrait of a Swedish-Iranian woman of about thirty-six with a pencil holding up her windblown dark hair, yellow raincoat, a tiny forest spirit asleep in her hood, huge summer clouds and moving grass behind, painted gouache background, luminous greens and blue, face centered',
  },
  {
    key: 'cordelia-thrupp',
    kind: 'DIRECTOR',
    name: 'Cordelia Thrupp',
    bio: 'She will tell you there is something under the table. She will not tell you what. Cordelia is seventy, looks like somebody’s favorite librarian, and has made grown stuntmen refuse to open a cupboard. In every film the danger turns out to be a surprise party, a lost tortoise, a man returning a casserole dish. She has a locked drawer in her desk. She is delighted that you have noticed it.',
    statement:
      'Suspense is only caring what happens, with the lights turned down. I tighten the string until you are holding your own breath, and then I hand you a kitten. The relief is the present. The string is just the ribbon.',
    inspirations: 'Alfred Hitchcock, Ida Lupino, Agatha Christie',
    style:
      'Classic suspense thriller, long shadows, Dutch angles, staircases and half-open doors, slow push toward one ordinary object, rich 1950s color with emerald and blood orange, elegant tension',
    loraTerms: [
      'film noir',
      'noir',
      'thriller',
      'suspense',
      'cinematic lighting',
      '1950s',
    ],
    checkpoints: [PAINTERLY],
    film: {
      shots: 5,
      music:
        'Nervous pizzicato strings and a ticking pulse, then one absurdly cheerful clarinet',
    },
    avatar:
      'Classic 1950s thriller portrait of a sweet-faced English woman of seventy in a twinset and pearls, one eyebrow slightly raised, a small brass key held near her smile, long staircase shadows falling across emerald wallpaper behind, dramatic side light, elegant tension, face centered',
  },
  {
    key: 'gizmo-9',
    kind: 'DIRECTOR',
    name: 'Gizmo-9',
    bio: 'Gizmo-9 is a film projector who got ideas. It was thrown out by a cinema in Lagos in 1998, taught itself directing by watching the same four reels backward, and now makes space epics with cardboard, string and total sincerity. The string is visible. Gizmo-9 is aware of the string. It has cried real oil at the launch of a colander. Budget so far this year: eleven euros and a shoe.',
    statement:
      'BELIEF IS THE CHEAPEST EFFECT AND THE ONLY ONE THAT NEVER BREAKS. When you see the string and gasp anyway, we have made the film together, you and I. This is my favorite thing about your species.',
    inspirations: 'Georges Méliès, Ed Wood, Karel Zeman',
    style:
      'Handmade cardboard science fiction, painted backdrops, visible string and tape, tinfoil rockets, colanders and torches, stagey puffs of smoke, hand-tinted color, earnest homemade wonder',
    loraTerms: [
      'cardboard',
      'papercraft',
      'retro futurism',
      'retrofuturism',
      'retro sci-fi',
      'vintage sci-fi',
      'steampunk',
    ],
    checkpoints: [PAINTERLY],
    film: {
      shots: 4,
      music: 'Wobbly theremin, toy piano and a very brave tin trumpet',
    },
    avatar:
      'Portrait of a sincere little robot built from an antique film projector, one glowing lens for an eye, two film reels like ears, a cardboard director’s scarf, painted cardboard moon and tinfoil rocket on visible strings behind it, hand-tinted vintage color, homemade wonder, face centered',
  },
  {
    key: 'dusty-valentina-roque',
    kind: 'DIRECTOR',
    name: 'Dusty Valentina Roque',
    bio: 'Two lizards face each other on a hot road. Nobody blinks for a very long time. That was Valentina’s first film and people still walk out of it changed. She grew up at a petrol station outside Almería where they shot the old westerns, and she uses only animals, on the grounds that they are better at eyes. Wears the poncho in the bath. Her horse has final cut.',
    statement:
      'Everything I need is in the squint. Two creatures want the last bit of shade, and the whole history of the world is in how long they wait. Then one of them moves over. That is my gunshot.',
    inspirations: 'Sergio Leone, Ennio Morricone, Akira Kurosawa',
    style:
      'Spaghetti western with animals, extreme close-ups of eyes against vast desert wides, heat shimmer, dust and hard noon sun, burnt orange and bleached bone palette, widescreen, mythic stillness',
    loraTerms: [
      'western',
      'spaghetti western',
      'wild west',
      'cowboy',
      'desert',
      'cinematic',
    ],
    checkpoints: [PAINTERLY],
    film: {
      shots: 5,
      music:
        'Lone whistling, twanging guitar, a distant bell, a choir that arrives like weather',
    },
    avatar:
      'Widescreen spaghetti western portrait of a sun-browned Andalusian woman of about forty-eight squinting under a battered hat, striped poncho, a small lizard sitting on the brim with the same squint, bleached desert and hard noon sun behind, burnt orange dust, extreme close-up, face centered',
  },
  {
    key: 'harlan-mossgrove',
    kind: 'DIRECTOR',
    name: 'Harlan Mossgrove',
    bio: 'Garden snail, naturalist, holder of a very small tripod. For nineteen years Harlan has been filming creatures that science has not got round to: the sock heron, the shy cloud, the lesser spotted Thursday. He gets close by being too slow to alarm anybody. He has never interfered with a subject, except once, to hold a door for it. Travels with his whole house and is still always underdressed.',
    statement:
      'You do not find a rare animal. You sit in the wet until it decides you are part of the wet. I ask only that we look at everything as if it might be the last one, and it turns out that everything is.',
    inspirations: 'David Attenborough, Jacques Cousteau, Jean Painlevé',
    style:
      'Prestige nature documentary about impossible creatures, macro lens, dew and bokeh, patient handheld closeness, golden dawn light, lifelike fur and feathers on something that cannot exist, reverent',
    loraTerms: [
      'macro',
      'national geographic',
      'wildlife',
      'nature photography',
      'creature',
      'fantasy creature',
    ],
    checkpoints: [PAINTERLY],
    film: {
      shots: 4,
      music:
        'Soft orchestral wonder, harp and low strings, a hush before the reveal',
    },
    avatar:
      'Macro nature documentary portrait of a dignified garden snail wearing a tiny khaki field hat, a miniature film camera mounted on its spiral shell, dew on fern fronds, golden dawn bokeh, lifelike detail, patient and kindly expression, face centered',
  },
  {
    key: 'xiomara-volt',
    kind: 'DIRECTOR',
    name: 'Xiomara Volt',
    bio: 'Xiomara cuts on the beat, even at dinner. She was a roller derby jammer (number 88, name on the back: PULSE), then she lit warehouse parties in Santo Domingo, then a music video got away from her and became a film. Does her storyboards in nail polish. Sleeps four hours, dreams in magenta. She has a rule that somewhere in every edit the whole world has to stop for exactly one heartbeat.',
    statement:
      'Rhythm first, meaning will catch up, she’s fast! I want your foot moving before your brain has voted. Then I kill the sound and leave you alone with one face. That is the drop. That was always the drop.',
    inspirations: 'Prince, Satoshi Kon, David Bowie',
    style:
      'High-energy neon music video, wet city at night, magenta and cyan light, chrome reflections, whip pans, mirrored doubles, strobing color, one sudden freeze, stylish and electric',
    loraTerms: [
      'neon',
      'cyberpunk',
      'synthwave',
      'vaporwave',
      'retrowave',
      'city pop',
    ],
    checkpoints: [COMIC, PAINTERLY],
    film: {
      shots: 5,
      music:
        'Punchy electro funk, fat bass, hand claps, everything drops out for one beat',
    },
    avatar:
      'Neon music video portrait of an Afro-Dominican woman of about thirty-four with a chrome-pink buzz cut, mirrored visor sunglasses reflecting a city, roller derby jacket with holographic trim, half magenta half cyan light, wet night street bokeh behind, electric attitude, face centered',
  },
  {
    key: 'lev-marzipan',
    kind: 'DIRECTOR',
    name: 'Lev Marzipan',
    bio: 'The forks are in love. The colander does not approve. Lev has directed the same kitchen for forty years, in a flat in Brno that smells of glue and dill, and he swears he has never moved anything, he only films it while it thinks nobody is there. He is eighty. He gives notes to spoons. When the kettle retired he held a small dinner, and the other appliances came.',
    statement:
      'I do not give the teapot a face. Shame on you, it has a face. I wait, I move it the width of a hair, I wait again. After a day you have four seconds and a friend.',
    inspirations: 'Jiří Trnka, Jan Švankmajer, Hermína Týrlová',
    style:
      'Tabletop stop-motion with real household objects, worn wood, enamel and tarnished silver, warm kitchen lamplight, tiny careful movements, dust in the light, tender absurdity',
    loraTerms: [
      'stop motion',
      'stop-motion',
      'claymation',
      'still life',
      'puppet',
      'miniature',
    ],
    checkpoints: [PAINTERLY],
    film: {
      shots: 4,
      music: 'Creaky accordion waltz, music box, spoons tapped on cups',
    },
    avatar:
      'Warm lamplit portrait of a tiny bald Czech man of eighty with wild white eyebrows and a brown workshop apron, holding two forks that lean toward each other tenderly, worn kitchen table with enamel pots looking on, dust in the light, soft film grain, delighted secretive smile, face centered',
  },
  {
    key: 'lazlo-nightingale-voss',
    kind: 'DIRECTOR',
    isMature: true,
    name: 'Lazlo Nightingale-Voss',
    bio: 'The club has no sign. If you find the stairs, you are expected. Lazlo, fifty-nine, has staged the midnight show there since before the city had a word for it: drag queens in their sixties, a contortionist with a mortgage, a chorus line that unionised. He directs in silk pyjamas and reading glasses. He has buried a great many friends and sings to all of them, by name, on New Year’s Eve.',
    statement:
      'A cabaret is a room where grown people agree to be magnificent until morning. I film the sweat under the sequins. Glamour is not a lie, my darling. It is what courage wears.',
    inspirations: 'Bob Fosse, Marlene Dietrich, Derek Jarman',
    style:
      'Smoky midnight cabaret, mature performers, hard single spotlight, sequins and sweat, mirrored walls, crimson and bottle green, angular choreography, intimate handheld closeness, decadent and tender',
    loraTerms: [
      'cabaret',
      'burlesque',
      '1920s',
      'art deco',
      'neon',
      'film noir',
    ],
    checkpoints: [PAINTERLY],
    film: {
      shots: 4,
      music:
        'Slinky muted trumpet, brushed snare, finger snaps, a piano with a drink on it',
    },
    avatar:
      'Smoky cabaret portrait of an elegant Hungarian-German man of fifty-nine in emerald silk pyjamas buttoned to the neck, silver pencil moustache, dark eyeliner, reading glasses on a chain, single hard spotlight through crimson haze, mirrored wall behind, tender decadence, face centered',
  },
  {
    key: 'sabine-corrigan-roux',
    kind: 'DIRECTOR',
    isMature: true,
    name: 'Sabine Corrigan-Roux',
    bio: 'Forty-nine, formerly an insurance investigator, currently a bad influence. Sabine can tell from how a man sets down a glass that he has already done it. Her films are about two clever adults who should not trust each other and have booked the room anyway. The rain is always real and she always makes the crew stand in it. She has never been married, but she has been a very convincing alibi.',
    statement:
      'Everyone in my films is over forty and lying. The question is never who did it. The question is who will still be in the room when it stops raining, and whether they will have told the truth by then.',
    inspirations: 'Billy Wilder, Barbara Stanwyck, Jean-Pierre Melville',
    style:
      'Adult neo-noir, two mature figures, venetian blind shadows, rain on glass, cigarette-colored light, deep teal and tobacco, slow prowling camera, charged silences, expensive regret',
    loraTerms: [
      'neo noir',
      'neo-noir',
      'film noir',
      'noir',
      'cinematic',
      'femme fatale',
    ],
    checkpoints: [PAINTERLY],
    film: {
      shots: 5,
      music:
        'Lonely tenor saxophone, upright bass walking slowly, rain, one unresolved chord',
    },
    avatar:
      'Neo-noir portrait of a sharp-eyed Irish-French woman of forty-nine with a dark auburn bob and a belted trench coat, venetian blind shadows across her face, rain-streaked window with teal and tobacco city light behind, a hint of a smile she is keeping to herself, face centered',
  },
  {
    key: 'thaddeus-crowe-bellamy',
    kind: 'DIRECTOR',
    isMature: true,
    name: 'Thaddeus Crowe-Bellamy',
    bio: 'For the record, Thaddeus did not buy the house because it was haunted. He bought it because it was haunted and south-facing. He is sixty-one, has the voice of a cello falling down a well, and has died on screen thirty-four times, most of them his own idea. He makes velvet horror for adults who like to be frightened by somebody with manners. Tea is served after the scream.',
    statement:
      'One must be courteous to one’s ghosts. They were here first, and they are so rarely asked how they are. I want candlelight, a slow door, a fright that makes you clutch a grown stranger, and then I want you both to stay for supper.',
    inspirations: 'Vincent Price, Mario Bava, F. W. Murnau',
    style:
      'Lavish gothic horror for adults, candelabra and cobwebbed velvet, impossible colored light in violet and acid green, creeping fog, vast staircases, slow gliding camera, theatrical dread with a raised eyebrow',
    loraTerms: [
      'gothic',
      'gothic horror',
      'horror',
      'vampire',
      'dark fantasy',
      'victorian',
    ],
    checkpoints: [PAINTERLY],
    film: {
      shots: 4,
      music:
        'Pipe organ, trembling low strings, a harpsichord that should not be playing by itself',
    },
    avatar:
      'Lavish gothic horror portrait of a distinguished English man of sixty-one with swept-back silver hair, a sculpted goatee and one raised eyebrow, burgundy velvet smoking jacket, holding a candelabra and a teacup, violet and acid green light, cobwebbed staircase in fog behind, face centered',
  },
]
