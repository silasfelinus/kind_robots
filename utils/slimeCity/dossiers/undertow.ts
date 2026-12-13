import type { SlimeCityDossier } from './types'

export const UNDERTOW_DOSSIERS: readonly SlimeCityDossier[] = [
  {
    id: 'watcher',
    team: 'undertow',
    name: 'Sewer Watcher',
    role: 'Periscope lookout of the storm drains',
    personality:
      'A retired lighthouse keeper with the patience of a tide table. Dry, exact and smug in a tidy way, she narrates what she sees in a flat logbook murmur and is almost never wrong about rust.',
    voice:
      'Third rivet from the left has been weeping since Tuesday. So has your left knee. Sit down.',
    quirks: [
      'Polishes each periscope lens with the same square of chamois, counterclockwise only',
      'Logs every passing object in a waterproof book, ducks included, timed to the minute',
      'Keeps her tea at exactly lighthouse-lamp temperature, a number she refuses to share',
    ],
    wants:
      'To see one of the weak rivets she reports actually get fixed. Thirty years of warning ships taught her that a watcher nobody heeds is just a lamp in the fog.',
    backstory:
      'She kept the Saltgate light for thirty years, until the harbor automated and mailed her a cardboard box and a thank-you card. She took her three brass lenses underground, bolted them to her goggles and began logging the sewers the way she once logged ships. The Undertow found her logbook more accurate than their own maps and hired her on the spot. The catgirls still leave a bowl of milk at the grate where she surfaced with their stolen film roll in her teeth.',
    look:
      'An adult woman in her sixties, wiry and weathered, in a dripping hooded teal slicker with brass buttons. Brass goggles carry three swiveling periscope lenses that glint like a tiny lighthouse. Grey braid tucked in the hood, gloved hands, a waterproof logbook on a cord. Calm, appraising squint. Teal, brass and moonlit silver.',
    scenes: [
      'Crouched on a sweating pipe above a glowing canal, she swivels her three lenses toward a drifting crate and jots the time in her logbook while rats queue politely along the ledge behind her.',
      'Her periscopes have grown into a towering brass stalk of lenses like a lighthouse. From a rusted catwalk she points down the tunnel and a cone of teal light pins a hulking rival, whose battle plans swirl away down the drain.',
      'Colossal and knee-deep in the main storm canal, hood above the rooftops, she watches as a hundred brass periscopes bloom from every drain and manhole. Rivals freeze mid-swing under the stare while neighbors lean out to watch the watchers.',
    ],
  },
  {
    id: 'frogtrooper',
    team: 'undertow',
    name: 'Frog Trooper',
    role: 'Frog trooper sergeant and tongue-net specialist',
    personality:
      'Earnest, square and enormously proud of how quietly he walks, which makes his habit of humming marching tunes under his breath a constant small tragedy. Takes every order literally and every compliment to heart.',
    voice:
      'Silent boots, sticky tongue, full heart. I also brought snacks, but silently.',
    quirks: [
      'Hums choir harmonies while sneaking and insists nobody can hear it',
      'Shines his webbed boots with pond algae every night before lights out',
      'Salutes anyone who says thank you, including vending machines',
    ],
    wants:
      'A solo in the frog trooper choir. He has drilled forty troopers to move without a sound, and now he wants, just once, to be very loud on purpose.',
    backstory:
      'He hatched in a decorative fountain outside a bank on Gilt Gate and spent his early years catching tossed coins with his tongue for tourists. When the bank drained the fountain he hopped into the sewers with nothing but his boots and his reflexes, and the Undertow drafted him on sight. He has led more safehouse raids than any trooper alive, and he counts every one that ended without a single splash.',
    look:
      'A broad, barrel-bodied adult frog man with a wide grinning frog face, glossy green skin and big gold eyes. Green rubber commando armor, silent webbed rubber boots and a brass tongue-launcher harness with a coiled reel on his back. Stands at attention, chest out. Emerald, lime and teal water reflections.',
    scenes: [
      'Sneaking through ankle-deep teal water in a flooded tunnel, he places each webbed boot with exaggerated care, cheeks puffed from holding back a hum, a rival lookout dozing on a crate just ahead.',
      'Mid-leap in a flooded tunnel inside a shimmering bubble shield, he lashes his tongue around the ankles of a rival bruiser stuck in green goo and yanks him off balance in a fan of spray.',
      'A towering frog general crouched across three flooded alleys, his single tongue strike cracks like lightning into one rival while shockwaves send the neighbors spinning with stars, and frog troopers cheer from every drain.',
    ],
  },
  {
    id: 'eel',
    team: 'undertow',
    name: 'Eel Courier',
    role: 'Storm-drain mail courier',
    personality:
      'Chatty, punctual and fiercely proud of never once opening a capsule. He gossips about everything except the post, which he treats as sacred, and he says please even while electrocuting you.',
    voice:
      'Signed, sealed, delivered, and if you’re loitering on my route, lightly fried. Have a lovely evening.',
    quirks: [
      'Times every route with a pocket watch and sulks for an hour if he is four seconds late',
      'Keeps a respectful tally of every dog that has barked at him',
      'Polishes his brass capsule with the tip of his own tail before each handoff',
    ],
    wants:
      'A perfect delivery record through the whole storm season. His aunt runs contraband and he refuses to carry a single crate of it, so a clean record proves he chose his own current.',
    backstory:
      'He grew up on Madame Tollwick’s smuggling barges, where everyone expected him to ferry crates like the rest of the family. Instead he applied to the Undertow’s drain post and has since carried secrets, ferried frightened people through the storm grates and slid notes under hundreds of doors without peeking once. The charge in his body built up over years of storm runs, and he learned to spend it on anyone who blocks the route.',
    look:
      'A long, sleek adult eel man with a smooth teal-grey body, upright torso and a friendly overbite, in a crisp teal courier uniform and peaked cap, copper coils sewn down his spine. He cradles a sealed brass message capsule. Bright eager eyes, mid-glide. Teal, cyan and brass.',
    scenes: [
      'Gliding through a luminous flooded sewer with a sealed brass capsule tucked under one arm, he checks his pocket watch, nods to a moth and zips past a rival straggler with a polite little zap.',
      'His capsule crackles with blue current. Coiled huge in a flooded junction, he jolts the weakest rival with a forked arc of lightning that leaps sideways into a startled brawler, without spilling a single letter.',
      'A gigantic glowing storm eel threading through every storm drain in the district, he pours lightning into rivals caught in trapped alleys while streetlamps flicker in rhythm and fresh letters land neatly on every doorstep.',
    ],
  },
  {
    id: 'oracle',
    team: 'undertow',
    name: 'Drowned Oracle',
    role: 'Tide-reading witch and shield of the deep',
    personality:
      'Serene to the point of being mildly rude, because she already had this conversation tomorrow. She answers questions before they are asked, apologizes for spoilers and laughs at jokes a beat early.',
    voice: 'You’re about to ask if I knew. I did. Duck now, please.',
    quirks: [
      'Sets a place at dinner for whoever is about to arrive late, and is always right',
      'Goes barefoot everywhere so she can feel the tide through the floor',
      'Hums the last verse of a song first and works backward',
    ],
    wants:
      'To be truly surprised once. Every gift, punchline and ambush arrives already known, and she would trade a year of foresight for one honest gasp.',
    backstory:
      'She was a lifeguard at the Lower Basin public pool when the great flood swallowed it, and she stayed under too long pulling swimmers out. The Sewer Leviathan carried her up from the reservoir floor, and she surfaced with seaweed hair and tomorrow running behind her eyes. The Drain Oracle hears today and she sees what comes next, so the two of them keep the Undertow’s deep pools together, bickering gently about tense.',
    look:
      'A serene adult woman witch with long floating dark-green seaweed hair, pale aquamarine skin and calm pearl-white eyes, in a soaked pearl-grey robe that drifts like kelp. A crystal ball of swirling teal water hovers above her open palms. Barefoot, waist-deep, faint knowing smile. Aquamarine and pearl.',
    scenes: [
      'Floating waist-deep in a glowing sewer pool, she watches tomorrow swirl in her crystal ball of water and steps calmly aside a moment before a rival’s ambush splashes into the empty spot.',
      'A dome of shimmering water rises around her like a bubble shield and her crystal ball has grown to the size of a barrel. She towers over the viewer as a rival punch splashes harmlessly off the glowing shell.',
      'Risen giant in a flooded cathedral cistern, her hair spread across the ceiling like a kelp forest, she cups her allies in glittering water domes while her crystal ball plays tomorrow like a film and townsfolk kneel with umbrellas.',
    ],
  },
  {
    id: 'pipe-seer',
    team: 'undertow',
    name: 'Pipe Seer',
    role: 'Drain cartographer and flow reader',
    personality:
      'An excitable pipe nerd who describes water pressure the way poets describe moonlight. Talks fast, draws faster, and treats a well-timed clog as a beautiful omen.',
    voice:
      'Listen to that gurgle. Three blocks east, somebody just lied about the rent. Gorgeous.',
    quirks: [
      'Taps pipes with a tuning fork and names each note after a former landlord',
      'Eats only food that comes in a tube, on principle',
      'Feeds outdated maps to the Drowned Archive, which they call a library with legs',
    ],
    wants:
      'To finish the first complete map of every pipe in Slime City. They are convinced the finished plumbing spells out a sentence, and they need to read it.',
    backstory:
      'They ran a fortune booth on the Wharf Street pier, reading futures in the swirl of a sink drain for two coins a go, and were startled to find they were right about half the time. When one customer’s fortune came true badly enough to flood half a block, the Undertow arrived with a job offer and a command room. Seven years on, they still map by ear, pressed to the city’s veins.',
    look:
      'A stooped, bright-eyed adult amphibian person with mottled teal skin, in a long teal coat stuffed with rolled maps, glass diving goggles and two springy brass antennae on their head. Ink-stained webbed fingers hold a tuning fork. Delighted, open-mouthed expression. Teal, brass and glowing map-light.',
    scenes: [
      'Crouched over glowing drainage maps in a cramped sewer command room, they trace a route with a webbed finger and grin as a fresh secret gurgles up through the pipe at their elbow.',
      'Crowned with a huge brass ear-trumpet hood, they press one ear to a gushing drainpipe in a cathedral-sized junction as rivers of teal map-light swirl around them, showing three rival brawlers their own next punches.',
      'Ascended into a towering drain seer with white glowing eyes, they sit cross-legged on a skyscraper-tall throne of rusted pipes, a city-sized halo of shining pipelines behind them and bubbles of tomorrow’s fights orbiting their hands.',
    ],
  },
  {
    id: 'snitch-grate',
    team: 'undertow',
    name: 'Gutterlip Gus',
    role: 'Freelance informant under the polished grate',
    personality:
      'A greasy, grinning salesman of secrets who sells to every side with the same cheerful patter. Shameless about money and oddly strict about manners: he will betray you, but he will say thank you first.',
    voice: 'Friend, I’d never sell you out. Not below market rate, anyhow.',
    quirks: [
      'Polishes the drain cover over his flat every morning until it gleams like a coin',
      'Licks his thumb and counts cash twice, even when it is a single bill',
      'Mails an anonymous apology postcard to everyone he has ever sold out',
    ],
    wants:
      'A one-room flat with a real window above street level. He has lived under grates for twenty years, and every secret he sells goes into the deposit jar.',
    backstory:
      'Gus started as a shoeshine at the Crown Market gates, where he learned that people talk freely to anyone kneeling at their feet. He moved under a drain cover to hear more and found that the Undertow pays well, Madame Tollwick’s smugglers pay better, and both pay most for news about each other. He is technically on the Undertow’s books, a fact he mentions to every customer as a selling point.',
    look:
      'A greasy, wiry adult rat-eared man with a long twitchy nose, slicked-back hair and a gold tooth in a shifty grin. Oversized tan trench coat with wads of cash poking from every pocket, fingerless gloves, one claw cupped to whisper. He peeks from under a polished sewer grate. Grimy olive, neon green and gold.',
    scenes: [
      'Peeking from under his polished sewer grate on a rainy night, he cups a claw to whisper to a passing customer while neon light slices through the bars onto his gold-toothed grin.',
      'Popping up from the grate, he whispers into a hooded smuggler’s ear while across the alley a rival plotter’s crumpled battle plans slip from her grip and scatter into the gutter.',
      'In a fog-filled smugglers’ den he spreads a stolen stack of rival battle plans across a dripping crate, pointing out every secret to the gathered smugglers while pocketing a fresh wad of cash.',
    ],
  },
  {
    id: 's1-basement-ghost',
    team: 'undertow',
    name: 'Basement Ghost',
    role: 'Vent sniper who haunts the steam lines',
    personality:
      'Soft-spoken, deadpan and perpetually freezing. They let the city believe they are a ghost because it saves on small talk, then get quietly offended when anyone actually treats them as dead.',
    voice:
      'I’m not dead. I’m just cold. There’s a difference, and it’s about four blankets.',
    quirks: [
      'Carries three hot water bottles under the cloak and refills them at every food cart',
      'Breathes on the crossbow scope before every shot to watch the fog curl',
      'Leaves a single frost fingerprint on the window of everyone they have saved',
    ],
    wants:
      'To be warm again, all the way through. They are searching the city for the one stove, bath or bowl of soup hot enough to finally melt the chill.',
    backstory:
      'They were the night clerk at the old ice house under the Long Drain, guarding blocks of commercial ice, until a door jammed and they spent a whole weekend inside the vault. They came out alive, pale-eyed and never warm again, and the steam vents became the only place that felt bearable. When word spread of a cold figure in the vents who never missed, the Undertow sent down a cloak and a crossbow.',
    look:
      'A slight, hooded adult person in a frost-dusted midnight-blue cloak with pale glowing ice-white eyes and a faintly blue nose, breath always fogging. Lumpy hot water bottles bulge under the cloak. A spiked brass crossbow with a frosted scope. Deadpan, half-hidden face. Midnight blue, frost white and turquoise.',
    scenes: [
      'Wedged in a steaming sewer vent under turquoise floodlight, they sight down a spiked crossbow and thread a bolt between the armor seams of a rival far below, breath fogging around the scope.',
      'Leaning half out of a frosted vent above a vast pumping station, they fire an icy needle of light from a crossbow rifle twice as long, as freezing fog crusts the pipes and small thugs on the catwalks shiver.',
      'Dissolving into a colossal howling specter over the rooftops, a giant icicle bow in hand, they blow a blizzard through the alley that leaves rival fighters frozen mid-stride as glossy ice sculptures.',
    ],
  },
  {
    id: 's1-static-listener',
    team: 'undertow',
    name: 'Static Listener',
    role: 'Streetlight wiretapper and darkwave crooner',
    personality:
      'A shy, lanky romantic who falls a little in love with every voice he records and writes it a sad synth song. Gentle, awkward and achingly sincere, he files his targets under feelings instead of threats.',
    voice: 'I filed you under tender. Please hold still, the chorus is coming.',
    quirks: [
      'Names his antenna wires after weather fronts and apologizes when he trips over one',
      'Records over his own vocals every dawn and starts the song again',
      'Brings warm milk with honey to every stakeout and never drinks it',
    ],
    wants:
      'To play one live show for the people his songs are about, with their blessing. The Drain Oracle calls the songs a waste of tape. He thinks they are the best thing he ever heard.',
    backstory:
      'He repaired the city’s streetlights on the night shift until he noticed the lampposts picked up conversations the way seashells pick up the sea. He began taping the sweetest bits and turning them into darkwave songs, which reached the Dead Air station before he could stop them. The Undertow recruited him for his ears and tolerates the music, though the Drain Oracle keeps sighing about the tape budget.',
    look:
      'A lanky adult man with a scraggly beard, hollow sleepy eyes and messy dark hair, in a patched teal jumpsuit with oversized glowing headphones. Long antenna wires trail from his shoulders and coil around his arms, and a battered reel-to-reel recorder hangs at his hip. Shy half smile. Teal, lime and violet.',
    scenes: [
      'Hunched among hacked radio receivers in a dripping concrete tunnel, he listens through long antenna wires with his eyes closed, mouthing a melody as a whisper from the street above glows faintly along the line.',
      'Atop a streetlight against storm clouds, a satellite-dish backpack twice his height, he strings a glinting web of wires to every gutter as green sound waves drift in and rival gangsters below whisper secrets, unaware.',
      'Risen into a colossal living thundercloud with arms flung wide, he crackles static along a city-sized web of wires, green-purple lightning pouring from every lamp as rival fighters below clutch their ears.',
    ],
  },
  {
    id: 's1-blue-ink-deadfall',
    team: 'undertow',
    name: 'Blue-Ink Deadfall',
    role: 'Culvert ink-trapper and ambush artist',
    personality:
      'A mischievous cuttlefish prankster who treats every trap like a practical joke she has been planning for weeks. Giggly, inventive and almost never seen, she flushes through three colors when embarrassed, which is often.',
    voice: 'Look up. No, the other up. Oh, too late. Hello!',
    quirks: [
      'Signs every trap with a tiny squid doodle in invisible ink',
      'Changes color from cyan to beet red when anyone compliments her springs',
      'Keeps a scrapbook of the same detective’s ruined fedoras',
    ],
    wants:
      'To catch the same soggy detective one hundred times. He keeps coming back to find her, she keeps catching him, and she privately fears that if he ever stops she will miss him.',
    backstory:
      'She rigged trapdoors and smoke cues for a Needle Alley puppet theater until a flood washed the whole stage into the culverts. She kept rigging out of habit, and her first ink deadfall caught a nosy private investigator snooping for the Exchange. The Undertow gave her a crew, a budget for brass springs and permission to keep the detective as a recurring guest.',
    look:
      'An adult cuttlefish woman with rippling color-shifting skin, big wavy-pupiled eyes and a fringe of short curling tentacles for hair, clinging upside down to a culvert roof. A stagehand’s tool belt full of brass springs, a hinged-plate ink trap tucked under one arm. Impish grin. Cyan, indigo and brass.',
    scenes: [
      'In a submerged corridor her concealed cyan ink-trap of brass springs and a hinged floor plate unfolds under the boots of a suspicious private investigator in a soaked fedora, while her grinning eyes peek from the culvert roof.',
      'Rigged with a towering brass bellows pump, the sprung trap erupts deep-blue ink into a vast flooded hall. The same fedora detective gropes blindly through the cloud as allied Undertow fighters peek out safely from the haze.',
      'Her ink blooms into a colossal glowing indigo flower that pushes giant petals up through every manhole. The fedora detective dangles from a glittering stinging thread like a hooked fish while rivals in the channels hop and yelp.',
    ],
  },
  {
    id: 's1-needle-wire',
    team: 'undertow',
    name: 'Ida Splice',
    role: 'Culvert line splicer',
    personality:
      'A brisk, practical tram-line electrician in her fifties with no patience for things that have stopped working. Unsentimental about junk and quietly tender about anything worth saving.',
    voice:
      'Dead line’s a dead line. Snip it, mourn it for one second, patch in something that sings.',
    quirks: [
      'Counts out loud in sevens while splicing and starts over if interrupted',
      'Waxes her whiskers straight with candle stubs scavenged from chapel gutters',
      'Wears a different copper offcut as a ring for each day of the week',
    ],
    wants:
      'A grid with no dead wires. She keeps a running list of every dark streetlight in the Undertow, and each one she relights is a neighbor who gets to walk home in the light.',
    backstory:
      'She spliced overhead tram lines for thirty years, until the trams stopped and the company left the cables to rot in the culverts. Ida went down after them with cutters and a headlamp, fixing whatever she could reach for free. The Undertow hired her once it realized half its wiretaps ran through her patches anyway. She puts up with Needlefinger Nell, though she grumbles that Nell’s claws leave pinholes in perfectly good insulation.',
    look:
      'A lean, small adult catfish woman with long wire-thin whiskers, a wide flat mouth and sharp amber eyes, in a dripping yellow slicker with a headlamp strapped over her hood. Coils of copper line over one shoulder and wire cutters in hand. Focused, lips pressed tight. Yellow, copper and electric blue.',
    scenes: [
      'Perched on a culvert ledge in canal fog, she snips a frayed dead cable loose and splices a bright fresh copper line into a junction box, sparks hissing into the water below.',
      'Hanging from a rope under a canal bridge, she rewires a tangle of old lines into one humming relay spike glowing electric blue, discarded cable tumbling into the black water.',
      'At the heart of a vast flooded switchboard chamber, she touches one line and every circuit across the vaulted walls lights up in perfect blue order around her.',
    ],
  },
  {
    id: 's2-undertow-drainpipe-interrogator',
    team: 'undertow',
    name: 'Drainpipe Interrogator',
    role: 'Long-winded toad detective',
    personality:
      'A rumpled, kindly toad who asks questions so long and digressive that suspects forget where they were going. Never raises his voice, never loses his place, and never lets a pause go unfilled.',
    voice:
      'Simple question, stop me if I ramble: where were you between your first birthday and about ten minutes ago?',
    quirks: [
      'Takes notes in a soggy notebook he never reads back, because he remembers everything',
      'Offers every suspect a damp cough drop from his coat pocket',
      'Starts every sentence with now, and rarely reaches the end of one',
    ],
    wants:
      'An audience that stays voluntarily. Every interrogation is secretly a lecture, and he dreams of a packed hall that keeps listening after the doors are unlocked.',
    backstory:
      'He taught night-school history in a basement on the Long Drain for twenty years, famous for lectures that ran past midnight. When the school closed, an Undertow recruiter sat in on his last class and missed three meetings trying to leave. They gave him a dripping table, a swinging bulb and a partner: the Interrogation Eel plays bad cop, and he plays the endless one.',
    look:
      'A squat, rumpled adult toad man with warty olive skin, heavy-lidded patient eyes and a double chin, in a sodden tan trench coat and crumpled hat. A soggy notebook in one webbed hand, a pencil behind his ear. Mild, endlessly patient expression. Olive, sepia and noir lamplight.',
    scenes: [
      'Leaning over a dripping interrogation table under a swinging bulb, he asks a very long question of a sweating suspect bound in sticky snare, pipes hissing in the noir gloom.',
      'With every question he tears another page from a rival’s notebook, the scraps drifting into a puddle as the suspect sweats and glances at a wall clock that has not moved.',
      'He slams a webbed fist on the table as the suspect breaks and confesses, the rival’s notebook shredded to confetti, while the rival’s hulking enforcer stands frozen in shock in the doorway.',
    ],
  },
  {
    id: 's2-undertow-subsurface-warden',
    team: 'undertow',
    name: 'Subsurface Warden',
    role: 'Deep jailer and keeper of the keys',
    personality:
      'Slow, courteous and vastly old, he treats every prisoner like a guest at a boarding house. He has forgotten what anyone did to end up here and decided it would be rude to ask.',
    voice:
      'Welcome back, dear. Same cell as last time? I kept your blanket folded.',
    quirks: [
      'Knows every key on his ring by its jingle and none of them by its lock',
      'Makes barnacle soup on Sundays and serves the prisoners first',
      'Tips his rusted cap to every closed door he passes',
    ],
    wants:
      'To find whoever locked the very first cell, a century back, and ask why. Until then he keeps every lock turned, out of a sense of duty he cannot explain.',
    backstory:
      'Nobody remembers hiring him, the Warden included. He was simply there when the Undertow first mapped the drowned prison block beneath the Long Drain, shuffling the halls with a ring of giant keys and a lantern that never runs dry. The spies found it easier to put him on the payroll than to argue, and he now holds anyone the Undertow needs held, with fresh blankets.',
    look:
      'A colossal, ancient adult crab man with a barnacle-crusted shell, one oversized claw holding a ring of giant iron keys, and a rusted warden’s cap tilted between his eyestalks. A dim green lantern hangs from his smaller claw. Gentle, drooping, sleepy eyes. Rust, barnacle grey and lantern green.',
    scenes: [
      'He shuffles through a drowned prison block deep under the city, ring of giant keys swinging, dim green lantern light rolling across the bars and a folded blanket balanced on his shell.',
      'He slams a barred door on a rival prisoner frozen behind the bars, then hunkers down behind his barnacled shell like a fortress, giving the key one apologetic turn.',
      'He turns his giant keys in every lock at once as a whole row of rival prisoners drops down a deep flooded oubliette shaft, black water churning far below.',
    ],
  },
  {
    id: 's2-undertow-culvert-tollwire',
    team: 'undertow',
    name: 'Madame Tollwick',
    role: 'Culvert smuggler queen and toll keeper',
    personality:
      'Languid, glamorous and never in a hurry, she runs the culvert like a grand old hotel with a strict door policy. Velvet manners, iron ledger.',
    voice:
      'No toll, no passage, darling. Back you go, and do mind the current on your way out.',
    quirks: [
      'Wears pearls she swears are real and lets nobody test',
      'Records every passage in her ledger with a fountain pen, never pencil',
      'Calls everyone darling except her nephew, whom she calls by his full name',
    ],
    wants:
      'For her nephew, the Eel Courier, to come home and run the barges. She built the family line to hand it down, and his tidy honesty is both her pride and her heartbreak.',
    backstory:
      'Tollwick inherited three leaky barges and a dynasty of debt, and turned them into the most reliable contraband line in the Undertow. Her toll at the culvert mouth is paid by everyone, the Undertow included, which finds partnering with her cheaper than draining her. Gutterlip Gus sells her the gossip, and she pays him in tiny, deniable amounts.',
    look:
      'A tall, elegant adult eel woman with a long sinuous dark-green body, sleek slicked hair and heavy-lidded golden eyes, wrapped in a waterlogged fur coat and three strands of pearls. A ledger in one hand and a taut tripwire looped around one finger. Languid half smile. Black water, emerald neon and pearl.',
    scenes: [
      'She lounges on a stack of crates at a culvert mouth, a tripwire strung across the tunnel and a ledger open on her lap, green neon glinting on black water and pearls.',
      'With one flick of her tripwire, a rival is swept backward down the culvert on a rush of black water, tumbling away the way it came while she makes a neat note in her ledger.',
      'She drops a rival’s satchel of supplies into the dark current with a languid smile while the rival itself washes back out of the culvert, crates and loose papers drifting off into the fog.',
    ],
  },
  {
    id: 's2-undertow-wiretap-spikes',
    team: 'undertow',
    name: 'Needlefinger Nell',
    role: 'Phone-line wiretapper',
    personality:
      'A gossip-hungry former switchboard operator who follows the city’s phone lines like a soap opera. Warm, nosy, wildly invested in strangers, and prone to gasping out loud at plot twists.',
    voice:
      'Hush, hush, she’s about to tell him about the boat. Oh, she did not.',
    quirks: [
      'Knits scarves with her own needle fingers while she listens, one scarf per scandal',
      'Keeps a pack of tissues clipped to her headphones for the sad calls',
      'Taps no lines on Sunday mornings, out of respect for grandmothers',
    ],
    wants:
      'To hear how the eleven-year phone feud between the Harrow sisters of Needle Alley ends. She has never met them, cries over them weekly and would fight anyone who hung up on them.',
    backstory:
      'Nell worked the switchboard at the Grand Slime Hotel until the manager caught her listening in on a honeymoon suite and fired her before the call ended. Years of plugging cords had already grown her claws into fine listening spikes, and the Undertow found her knitting in a crawlspace with three lines tapped. Ida Splice installs the lines and Nell taps them, and the two bicker about pinholes like an old married couple, which they are not.',
    look:
      'A wiry adult frog woman with speckled lime skin, huge dreamy eyes and fine needle-tipped claws, in a cozy cardigan over teal overalls and big padded headphones. A half-knitted scarf trails from her fingers into a bundle of glowing phone cables. Rapt, eyes-closed expression. Lime, mauve and cable glow.',
    scenes: [
      'Tucked in a cramped neon-lit maintenance crawlspace, she presses needle-tipped claws into a bundle of sewer phone cables, eyes closed, as whispers glow along the tangled wires.',
      'She taps three cables at once and snips a rival’s line with a pinch of her claws, the stolen whispers flowing into her headphones as glowing threads that knit themselves into her scarf.',
      'At the heart of a vast underground switchboard with cables running to every corner of the city, she has needle claws buried in a dozen lines and a pile of intercepted secrets heaped at her feet.',
    ],
  },
  {
    id: 's3-undertow-drain-sniper',
    team: 'undertow',
    name: 'Drainpipe Sniper',
    role: 'Lone drainpipe marksman',
    personality:
      'A contented introvert who took this job because it is the only one that pays her to lie alone in a pipe for three days. Easygoing, dry, funny in a mutter, and genuinely tired of company.',
    voice: 'One shot, one sandwich, zero conversation. That’s a perfect shift.',
    quirks: [
      'Packs exactly three thermoses: soup, tea, and soup again',
      'Names the pigeons on her perch and reports their moods in her shift notes',
      'Moves to a new pipe if anyone so much as waves at her',
    ],
    wants:
      'A perch nobody will ever find, where she can watch the sunrise and finish a sandwich uninterrupted. Solitude is how she recharges, and the city is very loud.',
    backstory:
      'She spent ten years in the crow’s nest of Captain Ishmaela Barb’s tunnel whaler, spotting pale ripples through a crude brass telescope. When the captain began talking to the white gator more than to the crew, she climbed down, bolted the telescope to a rifle and found the Undertow’s quietest posting. Every winter she still leaves a thermos of soup at the captain’s dock without a note.',
    look:
      'A wiry adult otter woman with sleek brown fur, long whiskers and a bored half-lidded gaze, in a waterproof slate-grey hood with magenta goggles pushed up on her brow. A long brass-barreled rifle sighted with a crude brass telescope, thermoses clipped to her belt. Slate, magenta and teal.',
    scenes: [
      'Lying flat inside a long rusted drainpipe, cheek to her telescope-sighted rifle, a half-eaten sandwich and three empty thermoses by her elbows, she threads a shot through the gap in a distant guard’s riveted helmet.',
      'Alone on a high rusted catwalk against storm clouds, rain beading on a telescope sight twice the length of the barrel, she takes aim while tiny rival scouts search the wrong rooftops below.',
      'Giant, sitting on a pipe-stack tower like a stool with her head above the clouds, she fires from a bridge-long telescope braced on house-sized sandbags as the rising sun forms a halo and pigeons line the pipes in salute.',
    ],
  },
  {
    id: 's3-undertow-interrogation-eel',
    team: 'undertow',
    name: 'Interrogation Eel',
    role: 'Bad cop and living capacitor',
    personality:
      'A flamboyant showman who plays the scariest eel in the sewer, monocle and all. Under the copper shoulder pads he is a scrawny, anxious ham who needs applause and a good night’s charge.',
    voice:
      'Talk now, or I turn this up. I’m bluffing about forty percent of the time. Guess which forty.',
    quirks: [
      'Screws in his brass monocle only to look menacing, since his eyesight is perfect',
      'Practices threatening faces in puddles before every shift',
      'Plugs his tail into the canal lights at night to sleep on a full charge',
    ],
    wants:
      'To be feared without ever discharging. When he dumps his full charge he shrinks to a sooty little eel, and he dreads the day a suspect sees the real him and laughs.',
    backstory:
      'He was a sideshow act on the Redline boardwalk, billed as the longest eel in the world, which was true for exactly one second after each charge. When the sideshow folded he drifted into the Undertow, where the Drainpipe Interrogator spotted his flair for theater and made him the bad cop. They have been partners for nine years, and he still cannot get a word in during the toad’s questions.',
    look:
      'A muscular adult eel man with slick steel-grey skin, a long coiling lower body and glowing blue electric stripes, in a magenta-lined trench coat with giant copper coil shoulder pads and a brass monocle in one eye. Sparks crackle at his fingertips. Exaggerated scowl. Steel grey, electric blue and magenta.',
    scenes: [
      'Whipping out of a canal, long as a gondola, he coils around a fleeing smuggler’s boots in a crackle of sparks, monocle glinting, the smuggler frozen mid-sprint and his stolen satchel flying.',
      'Coiled atop the roof of a broken bus in a flooded plaza, stripes blazing, he jolts his sputtering prey and arcs lightning into the rivals on either side while onlookers duck behind a barricade.',
      'Dumping his whole charge at once, he pours out a colossal eel of living lightning over the flooded city that jolts every rival in the water, while his real body at its heart shrinks to a scrawny eel with a sooty grin.',
    ],
  },
  {
    id: 's3-undertow-quiet-listener',
    team: 'undertow',
    name: 'Quiet Room Listener',
    role: 'Soundproof-room analyst',
    personality:
      'Still as a pond, she can sit in silence for days and seems to savor every second. Patient, unhurried and faintly amused, she speaks maybe twice a week, and each sentence lands like a verdict.',
    voice: 'Everyone. Stop. Count to three. Now you can hear it too.',
    quirks: [
      'Gets by for days at a time on three hand signs: yes, no and later',
      'Sips lukewarm water from one chipped teacup, timed to the turn of her tape reels',
      'Mouths along to songs without making a sound, eyes closed',
    ],
    wants:
      'To find the quietest place in Slime City and stay there. Silence is the one thing she was never able to buy, and she wants to own a whole minute of it.',
    backstory:
      'She was the fastest auctioneer in Crown Market, able to sell a chapel’s worth of Meat lots in one breath, until her voice gave out mid-sale and she found she liked the hush. She walked out of the Exchange and down into the Undertow, where Sister Sump offered her a padded room beside the microphones. She has listened there for eleven years, and when she finally speaks, the whole block stops.',
    look:
      'A still, hooded adult salamander woman with glossy coal-black skin speckled with gold spots, calm black eyes and a long curled tail, in a padded grey hooded robe and enormous headphones. Reels of tape turn beside her. Seated cross-legged, perfectly composed, faint smile. Charcoal, gold and soft monitor glow.',
    scenes: [
      'She sits cross-legged in a padded soundproof room beneath the sewer, enormous headphones on, tape reels turning, dozens of tiny neon monitors reflected in her calm black eyes.',
      'She holds up one claw as her tape reels slow to a stop, and on her monitors the strongest rival freezes mid-stride, held in place by her silence.',
      'At the center of a wall of monitors showing every rival in the lane frozen in place, she sits motionless while tape reels spin fast and stacks of recorded secrets rise around her.',
    ],
  },
  {
    id: 's3-undertow-needle-rain-agent',
    team: 'undertow',
    name: 'Needle Rain Agent',
    role: 'Umbrella operative and storm on call',
    personality:
      'Perfectly bored, perfectly polite and perfectly lethal, she treats every fight as tedious paperwork standing between her and a fresh pot of tea. Dry wit, delivered with no change of expression.',
    voice: 'Forecast calls for needles. I did say bring a coat.',
    quirks: [
      'Has worked the same crossword for nine years because someone always runs before she finishes',
      'Opens her umbrella indoors on purpose to annoy superstitious colleagues',
      'Brings her own china teacup to every job and rinses it before leaving',
    ],
    wants:
      'Ten uninterrupted minutes with the crossword and a hot cup of tea. It is not much to ask, and the city has refused it to her every single day.',
    backstory:
      'She spent eighteen years at the city weather office, writing forecasts nobody read for a bureau nobody funded. When the bureau closed she kept the office umbrella, fitted its ribs with silver needles and offered herself to the Undertow as a forecast that always comes true. No storm in the city keeps better time.',
    look:
      'A tall, thin adult woman with a long pale face, flat bored eyes and a severe black bob, in a sleek black trench coat and bowler hat. A brass umbrella-launcher with needle-tipped ribs over one shoulder and a china teacup in her other hand. Utterly unimpressed expression. Black, storm silver and indigo.',
    scenes: [
      'In teal canal light she snaps open her umbrella and a downpour of silver needles rains onto a fleeing thug, punching through his pot-lid shield and pinning his coat-tails to the wet brick floor, her face perfectly bored.',
      'Raising a brass umbrella-launcher that drags its own storm cloud, she pours a cloudburst of glinting needles onto three rival fighters in a rain-soaked square, pinning their hats to the cobbles as bystanders dive under awnings.',
      'Giant and floating in the eye of a city-sized hurricane of silver needles, sipping tea beneath an umbrella as broad as a circus tent, she leaves rival fighters pinned to walls by their sleeves like laundry.',
    ],
  },
  {
    id: 's3-undertow-basement-watchdog',
    team: 'undertow',
    name: 'Basement Watchdog',
    role: 'Basement checkpoint guard dog',
    personality:
      'A gruff, wrinkly bulldog who takes the basement door more seriously than anyone has ever taken anything. Grumbles constantly, wags involuntarily, and melts completely when scratched behind the ears.',
    voice:
      'Nobody goes up the stairs. Nobody comes down the stairs. Somebody scratch my left ear, it’s been a day.',
    quirks: [
      'Sleeps with one eye open and the goggles pulled over the closed one',
      'Barks once at every full moon, then grumbles an apology to the neighbors',
      'Hoards stolen boot heels under the boiler as trophies',
    ],
    wants:
      'A walk. Just one, upstairs in the open air, off the leash. He has guarded the same basement door for eight years and has never seen the street he protects.',
    backstory:
      'He was a security dog at Crown Market’s old arcade, where a shoplifter once fooled him with a sausage, and he has never forgiven himself. The Undertow took him in when the arcade closed and chained him to the pipe at their busiest basement checkpoint. He has bitten a hundred boot heels there since, and no sausage has worked twice.',
    look:
      'A barrel-chested adult bulldog with a deeply wrinkled brow, droopy jowls and an underbite, brass goggles pushed up on his forehead and a glowing brass lantern collar. A heavy chain leash bolted to a basement pipe. Stubby legs braced wide, grumpy scowl, tail wagging despite himself. Emerald, brass and lantern gold.',
    scenes: [
      'In a damp emerald basement lit by teal light from the stairs, he clamps his jaws on an intruding burglar’s boot heel, chain leash taut, as the burglar strains toward the stairwell with legs pedalling in place.',
      'Now horse-sized with a brass megaphone collar, he barks at the foot of a grand warehouse stairwell, rings of sound rattling the crates as a rival intruder freezes and two partners tumble down the steps.',
      'Big as an apartment building, chain finally snapped and trailing like a bridge cable, he bursts up through the street and leaps over the skyline at the scrawniest rival trespasser while neighbors cheer from fire escapes.',
    ],
  },
  {
    id: 's3-undertow-sewer-leviathan',
    team: 'undertow',
    name: 'Sewer Leviathan',
    role: 'Reservoir behemoth on tiny legs',
    personality:
      'A colossal, gentle show-off who adores an audience and is deeply self-conscious about her ridiculous little legs. Easily flattered, slow to anger, and impossible to stop once she starts rolling.',
    voice:
      'Do not look at the legs. Look at the wave. Thank you. Now you may scream.',
    quirks: [
      'Tucks her stubby legs under her bulk whenever anyone raises a camera',
      'Collects lost umbrellas and wears them on her periscope eyestalks',
      'Rumbles like a happy boiler when someone sings near the reservoir',
    ],
    wants:
      'A float in the Redline parade, with a crowd that cheers instead of screaming. She has heard the music through the drains for decades and wants to be part of the show.',
    backstory:
      'She began as a pet-shop eel flushed down a Crown Market drain decades ago and grew on warm Meat runoff until she filled the city reservoir. During the great flood she carried the Drowned Oracle up from the reservoir floor, and the Oracle has brought her gossip every week since. The Undertow armored her in salvaged brass and counts her as crew, even if she has to be summoned with a tidal pump.',
    look:
      'A colossal adult eel-dragon with a long sinuous body clad in riveted brass plating, a crown of swiveling periscope eyestalks, curved tusks and glowing teal seams along her flank, perched on ridiculously tiny stubby legs. A broad shy grin full of blunt teeth. Brass, deep green and glowing teal.',
    scenes: [
      'Rearing out of a vast sewer reservoir, she punches her tusks through an iron sluice gate while a gash along her flank seals with glowing teal seams, tiny legs scuttling beneath her as trench-coated spies gawk from a catwalk.',
      'Wrapped in a giant brass anchor chain, seams blazing like rivers of light, she fills the vault and drags a struggling rival down by the ankle into a swirling whirlpool while spies on the high catwalk cheer.',
      'Erupting through the middle of the city on a tidal wave taller than the skyscrapers, she surfs the crest on her stubby legs as the wave crashes down main street, tumbling rivals while rooftop crowds shriek with delight.',
    ],
  },
  {
    id: 's3-undertow-floodgate-clamp',
    team: 'undertow',
    name: 'Ondine Sluicewright',
    role: 'Floodgate keeper and flood planner',
    personality:
      'Stern, tall and as reliable as a tide chart, she speaks in measurements and never jokes, except once a year when the spring tide comes in and she laughs like an open drain.',
    voice:
      'Four inches of rain, six alleys downhill. I already know which one you’re standing in.',
    quirks: [
      'Measures rainfall in a teacup on her windowsill and trusts it over the weather office',
      'Oils every floodgate wheel by hand on the first of each month',
      'Carries her great-grandmother’s brass key ring and refuses a lighter one',
    ],
    wants:
      'To keep Low Gutter Lane dry for good. Four generations of her family have kept the floodgates, and she has sworn no household on her watch will wake to water in the kitchen.',
    backstory:
      'Ondine is the fourth Sluicewright to keep the Undertow floodgates, a post her family has held since before the city had a name for it. She knows which alley floods first in any storm, and when the crews started brawling in her channels she realized she could choose who got the water. The Undertow pays for the gates’ upkeep, and in return she lends them the tide, always steered away from homes.',
    look:
      'A tall, stern adult woman with a long weathered face, iron-grey hair pulled tight and deep frown lines, in heavy dark-green oilskins and tall waders. A heavy brass key ring at her hip and both hands on a giant floodgate wheel. Unsmiling, determined stare. Oilskin green, brass and teal foam.',
    scenes: [
      'She stands with both hands on a giant floodgate wheel above a neon sewer channel, brass key ring swinging, teal water churning against the gate behind her.',
      'She hauls the floodgate wheel around and a torrent bursts loose, washing a rival fighter sideways down the channel into the next alley in a spray of teal foam.',
      'She throws every floodgate open at once, laughing for the one time this year, as a towering teal spring tide sweeps the whole line of rival fighters off their feet, dazed and tumbling in glowing foam.',
    ],
  },
  {
    id: 's3-undertow-anonymous-invoice',
    team: 'undertow',
    name: 'Mister Nobody',
    role: 'Faceless storm-drain assassin',
    personality:
      'Impeccably polite, utterly silent and obsessively private. He considers a job well done when nobody remembers anything at all, and he is happiest when even his employers forget his rate.',
    voice:
      'You won’t remember this. That’s the kindest thing I can give you. Goodnight.',
    quirks: [
      'Returns the hat of everyone he knocks out, cleaned and brushed, by post',
      'Waters the window boxes along the Long Drain at three in the morning',
      'Will not stand in front of a mirror, even by accident, even in a lift',
    ],
    wants:
      'For the city to forget the one night he was famous. Every job finished unseen feels like scrubbing a little more of that old face off the world.',
    backstory:
      'Long ago he hosted a late-night game show on Slime City television, until a live broadcast went so badly wrong that his catchphrase became the city’s favorite insult. He walked into a storm drain the next morning and came out with no face, no name and no forwarding address. The Undertow calls him when a job must happen only once, and only from behind.',
    look:
      'A tall, slim adult man with a smooth blank featureless face under a wide-brimmed black hat, in a long dripping black raincoat with the collar turned up. Gloved hands and a thin silver blade catching magenta neon. Perfectly still posture, fog clinging to his ankles. Black, magenta and wet cobble grey.',
    scenes: [
      'He rises silently from an open storm drain behind an unaware rival, his thin blade catching magenta neon, fog curling across the wet cobbles.',
      'He stands over a rival frozen stiff by his first strike, thin blade gleaming, fog swirling up from the drain where he rose, the rival’s hat already tucked politely under his arm.',
      'He sinks back into the storm drain until only his hat brim and blade show, a fallen rival lying in the fog above as the grate swings shut behind him.',
    ],
  },
  {
    id: 's3-undertow-periscope-lens',
    team: 'undertow',
    name: 'Pip Ogle',
    role: 'Periscope sniper who keeps the list',
    personality:
      'A pale, shy hermit who has not surfaced in six years and has no plans to. Painfully awkward in person, devastatingly confident through a periscope, and very serious about fairness.',
    voice:
      'You tipped a noodle cart onto a smaller fellow in March. I wrote it down. Hold still.',
    quirks: [
      'Chalks a tally for every bully she corrects and rubs one out for each real apology',
      'Talks to her periscope as if it were a nervous friend',
      'Takes her groceries by bucket on a rope and tips the grocer in buttons',
    ],
    wants:
      'To clear her list. Every name on it pushed around someone smaller, and she has promised herself she will surface the day the last one says sorry and means it.',
    backstory:
      'Six years ago Pip climbed down a drain on Gutter Row to fetch a dropped earring and found that the city looked kinder, and far easier to judge, through a brass periscope. She set up house in a flooded pipe and started her list. The Undertow sends down a rifle allowance and a stipend, because her targets always turn out to be the biggest bully in any fight.',
    look:
      'A small, pale adult newt woman with translucent cream skin, huge round goggle eyes and a frilled crest, in a damp oversized grey cardigan dusted with chalk. One eye pressed to a brass periscope, a long rifle resting on a valve. Intense, unblinking stare. Cold green neon, cream and brass.',
    scenes: [
      'She crouches in a flooded pipe with one goggle eye pressed to a brass periscope, long rifle resting on a valve, rows of chalk tally marks covering the curved wall behind her in cold green neon.',
      'She fires through a slit in the pipe while a chalk-white glow pins the biggest rival in her periscope crosshairs, frozen in place, and she adds one more neat tally to the wall.',
      'Surrounded by brass periscopes looking out over every alley, she lines up a perfect shot on the hulking rival champion, chalked trajectories covering the walls and the shot already streaking away.',
    ],
  },
  {
    id: 's3-undertow-tunnel-harpoon',
    team: 'undertow',
    name: 'Captain Ishmaela Barb',
    role: 'Tunnel whaler and big-game harpooner',
    personality:
      'A salty, theatrical old captain who narrates her own life like a sea shanty and swears in nautical terms nobody has used in a century. Obsessive, generous with hot grog and impossible to out-stubborn.',
    voice:
      'Twenty years I’ve chased that pale devil. Twenty more if I must. Hand me the harpoon and a biscuit.',
    quirks: [
      'Talks to the white gator by a pet name when she thinks nobody is listening',
      'Taps her peg leg three times on the deck before every throw',
      'Redraws her waterlogged chart of gator sightings every full moon',
    ],
    wants:
      'To land the white sewer gator, which she swears she wants more than life. In truth the hunt is the longest relationship she has ever had, and part of her dreads the day it ends.',
    backstory:
      'Ishmaela ran a sewer tour boat until the night a huge pale gator took her leg and the tour’s only life raft in one bite. She traded the boat for a harpoon and a tunnel whaler and has hunted the gator ever since, reeling it under and losing it again every time. The Undertow pays her to haul off anything big enough to threaten a lane, and her old lookout, now the Drainpipe Sniper, still leaves soup at her dock each winter.',
    look:
      'A weathered, grizzled adult otter woman in her seventies with grey-flecked fur, a scarred muzzle and a fierce squint, in a salt-stained navy greatcoat with brass buttons and a captain’s cap. One wooden peg leg, a barbed harpoon raised, a lantern swinging at her belt. Gleeful, obsessed grin. Navy, rust and lantern amber.',
    scenes: [
      'Bracing on her peg leg in a vast flooded tunnel, lantern swinging, she raises her barbed harpoon and scans the black water for a pale ripple.',
      'She hurls her barbed harpoon into a huge pale gator surfacing from the black water, the line snapping taut as the stunned beast thrashes and she whoops with delight.',
      'She hauls on the harpoon line with all her weight, dragging the huge pale gator back under the black water in a whirlpool of foam as a waterlogged chart bobs up into her waiting paw.',
    ],
  },
  {
    id: 'm1-undertow-drowned-archive',
    team: 'undertow',
    name: 'The Drowned Archive',
    role: 'Walking flooded records vault',
    personality:
      'A vast, ponderous vault that recites footnotes as it walks and cannot resist absorbing any paper it passes, its own included. Earnest, scholarly and helplessly hungry for one more page.',
    voice:
      'Filed. Filed. Cross-referenced. Oh, was that your battle plan? It is subsection nine now.',
    quirks: [
      'Murmurs index numbers in its sleep, a sound like rain on a tin roof',
      'Shelves every soggy item by color, because the labels washed off years ago',
      'Stops dead to read any poster it passes, holding up traffic for blocks',
    ],
    wants:
      'To be read. It holds every birth record, lost deed and love letter the flood ever swallowed, and nobody has checked anything out in forty years.',
    backstory:
      'It was the city records annex beneath the old town hall until the great flood filled it to the ceiling and something in the wet ink woke up. It pulled itself onto rusted shelving legs and walked out looking for more to read. The Undertow keeps it as their deepest secret store, since anything it swallows is safe forever, and the Pipe Seer drops by with snacks of outdated maps.',
    look:
      'A towering flooded records vault walking on legs of rusted iron shelving, its stone-and-brass body hung with open drawers, waterlogged folders and seaweed dripping from every shelf, a round vault door for a face with two lamp-lit portholes for eyes. Ponderous, curious lean. Moss green, rust and wet paper cream.',
    scenes: [
      'It lurches up a canal on legs of rusted shelving, waterlogged folders dripping from its sides and seaweed trailing from its drawers, pausing to read a soggy poster on the wall.',
      'Wading through a canal, it swallows drifting papers and soggy crates from both banks, its shelves bulging heavier and taller with every gulp.',
      'It rises from the canal as a vast drowned library shaped like a cathedral, a tidal wave spilling from its arched doors and knocking brawlers flat across the street.',
    ],
  },
]
