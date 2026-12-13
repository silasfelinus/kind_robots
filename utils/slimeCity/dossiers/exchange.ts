import type { SlimeCityDossier } from './types'

export const EXCHANGE_DOSSIERS: readonly SlimeCityDossier[] = [
  {
    id: 'repo',
    team: 'exchange',
    name: 'Ossuary Goblin',
    role: 'Rafter scavenger who pries loose the tithe',
    personality:
      'A chirpy, sentimental magpie who believes every hinge, teacup and nail is lonely until it sits on a chapel shelf. He takes things the way other people adopt kittens, with total sincerity and no paperwork.',
    voice:
      'This doorknob was crying, I swear it. I gave it a home. You can visit on tithe days.',
    quirks: [
      'Names every object he pries loose and introduces it to the others on the shelf',
      'Sleeps in the rafters hugging a cracked teacup he calls Duchess',
      'Hums the tithe-bell’s tune off key whenever he is about to steal something',
    ],
    wants:
      'To fill the Shelf of Small Things so completely that the Thing That Hungers will feast on brass and crockery forever, and nobody on Crown Market has to pay in anything that bleeds.',
    backstory:
      'He was a junk-cart haggler on Gutter Row who went broke giving discounts to customers with sad stories. The chapel took his cart as tithe and, to everyone’s surprise, him with it. He has been the newest acolyte for nineteen years because nobody ever wants to replace him, and he follows the Relic Reaper around like a hopeful apprentice.',
    look:
      'A wiry middle-aged adult goblin with sea-green skin, a creased grinning face with stubble and crow’s feet, huge amber lantern eyes and big notched ears. Too-big robe of wet black velvet with a rounded cowl pushed back off his head, a jangling ring of tiny brass keys, a bone crowbar. Arms always full of hinges and candlesticks.',
    scenes: [
      'Crouched on a candlelit chapel rafter, he pries a giant iron nail from a beam with his bone crowbar, hugging hinges and teacups to his chest as a brass meat scale sways on its chain beside him.',
      'Low angle in the chapel: bulked up with borrowed strength, he hefts the giant nail like a spear before a tottering heap of teacups and candlesticks, a fallen rival’s helmet hung proudly on his belt.',
      'Grown enormous atop a mountain of pried-loose doors, bells and candlesticks filling the nave, he lifts a giant brass meat scale while glowing gold pours down to his crew boss and acolytes bow along the pews.',
    ],
  },
  {
    id: 'collector',
    team: 'exchange',
    name: 'Tithe-Bell Ringer',
    role: 'Drowned bell-ringer who tolls every debt',
    personality:
      'A booming, half-deaf old salt who shouts everything and counts everything twice. He is pedantic about one point above all: the debt is Meat, never money, and he will correct you at full volume.',
    voice:
      'PARDON? NO, NOT COINS. MEAT. THE BELL SAYS MEAT. CLANG ONCE IF YOU UNDERSTAND.',
    quirks: [
      'Counts under his breath in tolls instead of numbers, so five is clang clang clang clang clang',
      'Polishes the barnacles on his bell helmet with a toothbrush every Sunday',
      'Leaves the tentacles of his beard wrapped around a mug of hot brine to keep them limber',
    ],
    wants:
      'One full minute of silence to learn what his own thoughts sound like, and a Last Rites peal loud enough that Little Brother Lancet finally stops sulking about volume.',
    backstory:
      'He was the harbor’s fog-bell keeper until the old harbor flooded into the streets and Crown Market sank a story lower. He rang the bell through the whole drowning, and when the water settled he had a bell for a head and tentacles for a beard. The priesthood says the Thing heard him and kept him. He feuds endlessly with Lancet over who gets to be heard in chapel.',
    look:
      'A broad-shouldered barrel-chested adult man in his sixties with a barnacled bronze bell for a helmet, a thick beard of pale curling tentacles, ruddy weathered cheeks and squinting kind eyes. Dripping teal robes, string-tied meat parcels on a strap across his back, a heavy bronze handbell swung like a mace.',
    scenes: [
      'Down a flooded market alley he swings his bronze handbell like a mace, each clang bursting into rings of gold light that knock a rival brawler off his feet while meat parcels bounce on his back.',
      'He stands on an overturned market crate tolling over a sprawled crowd of rivals, counting each fallen fighter with a separate clang as gold rings ripple across the black water and tally lamps flicker on.',
      'Atop a drowned bell tower at midnight he rings a colossal bronze bell with his whole body, a slow tidal wave of gold sound rolling over the city and pressing a towering rival flat to the rooftops.',
    ],
  },
  {
    id: 'broker',
    team: 'exchange',
    name: 'Butcher-Priest',
    role: 'Confessor who whispers balances to the Thing',
    personality:
      'Gaunt, deadpan and unhurried, he speaks in a low voice as if everyone were in a library. He is the one priest who listens to the Thing below, and he has quietly concluded that it is lonely.',
    voice:
      'Three molars. Balance noted. I will tell it you were polite. It likes polite.',
    quirks: [
      'Lays out the teeth he collects in neat rows by size like a jeweler setting pearls',
      'Talks to the floor drain about the weather, sports and his bad knee, never about food',
      'Takes his tea with a single cube of salt and drinks it standing up',
    ],
    wants:
      'To teach the Thing That Hungers to enjoy a conversation that is not about eating, because he believes a creature that has a friend might stop needing a feast.',
    backstory:
      'Molar Street knew him as the dental technician who made dentures for the poorest butchers and took payment in favors. When the chapel needed someone to carry messages down the drain, he volunteered because nobody else would kneel that long. Forty years of whispering made him the Thing’s only confidant. Brother Cleaver makes the cuts he blesses, and the two of them eat supper together every night without a word.',
    look:
      'A tall, gaunt adult man in his sixties with ash-grey skin, sunken patient eyes, a thin white moustache and long ink-dark fingers. A rounded cowl of wet black velvet, a stained ivory apron, tiny brass scales and a golden cleaver on his belt. Serene, unreadable expression.',
    scenes: [
      'He leans over a candlelit stone counter weighing a palmful of loose teeth on tiny brass scales, then bends to whisper into a gurgling floor drain where a pale tentacle curls up to listen.',
      'Kneeling at a flooded altar, he signs a contract on a slab of glowing pale vellum as the tentacle wraps gently around his wrist like a handshake and the black water around them begins to shine.',
      'On a vast butcher’s block above the black water, he raises the golden cleaver as high priest while giant tentacles rise behind him in a reverent arch and the strongest rival shrinks under his gaze.',
    ],
  },
  {
    id: 'mogul',
    team: 'exchange',
    name: 'The Meat Mogul',
    role: 'The Thing’s merchant face and master of the mint',
    personality:
      'Jovial, booming and a little too eager, like a salesman who learned people from watching them through floorboards for three centuries. He gets idioms slightly wrong and laughs at them anyway.',
    voice:
      'Shake on it, friend! Firmly! The early bird pays the worm! No, wait, I had that right.',
    quirks: [
      'Practices handshakes on the coin press when nobody is looking',
      'Sits on the deed paperwork like an egg because it keeps the contracts warm',
      'Keeps a scrapbook of market-stall small talk and rehearses it before every meeting',
    ],
    wants:
      'To be invited to a dinner party as a guest instead of the host, the owner or the menu, because in three hundred years nobody has ever asked him how his day was.',
    backstory:
      'When the Thing That Hungers first bargained with the founders of Crown Market, it noticed they only trusted a face. So it grew one, porcelain and smiling, and sent it upstairs to run the Meat mint. The Mogul has signed every coin since. He fusses over Auditor Prime Gilt as the new heir, offering advice she did not ask for, and secretly hopes she will be the first to treat him like a business partner instead of a curse.',
    look:
      'An enormous ancient adult merchant-thing in a gold-embroidered crimson robe, a smiling white porcelain mask with rosy painted cheeks hiding a face of coiling pale tentacles behind it, many green eyes glinting at the mask’s edges. Fat gold rings on tentacle fingers, a jeweler’s loupe on a chain, a giant coin press always beside him.',
    scenes: [
      'Enthroned on a mountain of string-tied meat parcels at the bottom of a flooded vault, he waves hello as the giant coin press beside him stamps glowing crimson tokens and green eyes open in the black water behind.',
      'On the trading floor of Crown Market he spreads tentacle arms wide over a row of grinning collectors, gold contract light flowing from his rings into their hooks and bells as a crowd of rivals backs away.',
      'Towering over the whole market at night, mask cracked into a delighted grin, he deals a fan of glowing meat-futures cards from a tentacle hand while a river of crimson coins spirals up from the vault below.',
    ],
  },
  {
    id: 'audit-fiend',
    team: 'exchange',
    name: 'Flesh-Ledger Fiend',
    role: 'Scorekeeping fiend who tallies every blow',
    personality:
      'A gleeful, hyperactive stats nerd who treats every brawl like a championship season. It calls the action like a play-by-play announcer and loves a close margin more than a big win.',
    voice:
      'And that’s seventeen unanswered blows, folks, a new chapel record! Somebody fetch me a fresh claw!',
    quirks: [
      'Keeps a running batting average for every rival it has ever watched fight',
      'Polishes its gold monocle on its own tail and squints dramatically through it at bad math',
      'Gasps audibly at round numbers and refuses to end a tally on thirteen',
    ],
    wants:
      'To balance the Flesh Ledger to zero exactly once, every debt paid and every blow answered, just to see what a perfect page looks like before it dies of excitement.',
    backstory:
      'It hatched in the chapel archives from a spilled inkwell and a dropped receipt, and it has been tallying ever since. The ledger chained to its back grew with it, page by page, until it was too heavy to put down. It took the Novice Grave-Scrivener under its wing because his arithmetic was a disgrace, and now checks his sums every night with loud, affectionate despair.',
    look:
      'A hunched adult fiend the size of a big dog with mottled crimson skin, hooked claws, a long whip tail, a wide fanged grin and a single gold monocle over one huge eye. A massive ledger bound in pale stitched hide is chained to its back like a turtle shell. Twitchy, delighted posture.',
    scenes: [
      'Perched on a stack of bone filing drawers in a candlelit crypt, it scratches tally notches into the ledger’s hide cover with one long claw while a brawl rages on the flooded floor below.',
      'The ledger falls open on its back like great hide wings, pages flapping and glowing, as the fiend leaps onto a rival’s shoulders swinging a heavy chain and cackling over the score.',
      'In a cathedral of stacked ledgers, a ghostly choir of pale skeletons rises from the open pages, singing out the unpaid balance as a storm of glowing notches rains down on every rival at once.',
    ],
  },
  {
    id: 's1-executive-repo',
    team: 'exchange',
    name: 'Relic Reaper',
    role: 'Evictor and tender curator of the ossuary',
    personality:
      'A melancholy, courtly old curator who repossesses heirlooms with the tenderness of a museum keeper. He apologizes to the furniture, never to the owners, and outlasts every argument by sighing at it.',
    voice:
      'Your clock will be dusted every Tuesday. It will be loved. It simply will not be yours.',
    quirks: [
      'Writes a little provenance card for every object he takes and files it in his coat lining',
      'Dusts the ossuary shelves with a turkey feather at the same hour every night',
      'Hooks armchairs with his scythe but always lowers them gently, cushion side up',
    ],
    wants:
      'To return one single relic to its owner someday, properly restored, because he has kept four thousand of them safe from the flood and never once seen anyone smile at him.',
    backstory:
      'He was the curator of the Crown Market Museum of Ordinary Things, which flooded and was repossessed in a single night. Rather than watch the collection sink, he signed on with the Exchange and has carried off heirlooms ever since, telling himself he is saving them. The Ossuary Goblin follows him everywhere, and he pretends to find it tiresome while saving the goblin the best candlestick of every haul.',
    look:
      'A lanky stooped adult man in his seventies with a bleached ram-skull helmet over a long grey face and drooping white whiskers. Moth-eaten black frock coat lined with pockets, white cotton curator’s gloves, a hooked bone scythe, a bulging sack over one shoulder spilling clocks and lamps.',
    scenes: [
      'He strolls out of a flooded tenement with a grandfather clock, birdcage and brass lamp poking from his sack, pausing to hook an armchair with his scythe as the adult residents peer out in dismay.',
      'In the ossuary he arranges the relics of the evicted on long bone shelves, gently setting down a fallen rival’s battered trophy among the clocks and teacups by the light of a single lamp.',
      'An endless candlelit inventory hall: he swings his scythe in a wide arc through the rival line while thousands of relics on the shelves around him glow gold, watching their keeper like an audience.',
    ],
  },
  {
    id: 's1-guild-clerk',
    team: 'exchange',
    name: 'Novice Grave-Scrivener',
    role: 'Night-shift temp copying names for the dead',
    personality:
      'A jittery, overqualified poet who took a night job to pay rent and is terrified of the ghosts who keep reading over his shoulder. The ghosts adore him and leave him compliments on his handwriting.',
    voice:
      'Sorry, sorry, is that two Ls in your name? I really want to get this right for your headstone.',
    quirks: [
      'Writes tiny apology poems in the margins whenever he blots a name',
      'Brews ghost-pepper tea to stay awake and coughs through every sip',
      'Jumps at every gust of wind, then thanks it for stopping by',
    ],
    wants:
      'A permanent contract with a pension and dental, since every job he has had was temporary. He has not yet noticed that the Eternal Night Clerk post is very permanent indeed.',
    backstory:
      'He graduated top of his class in calligraphy from a correspondence school that went bankrupt the same week. The Exchange posted a notice for a temporary grave-scrivener, one night only, and he has been working that one night for three years. The Flesh-Ledger Fiend checks his arithmetic every dawn and calls him hopeless with obvious fondness.',
    look:
      'A thin, nervous adult man in his late twenties with tousled black hair, round wire spectacles, a big anxious smile and ink-stained fingers. A too-large black cassock with rolled sleeves, a crow-feather quill behind one ear, a pot of glowing crimson ink and a ledger of blank pages.',
    scenes: [
      'At a crooked desk in a cemetery at midnight he dips his crow quill into glowing crimson ink, while curious ghosts lean over his shoulder and a gravedigger taps her shovel impatiently.',
      'His quill flicks a ribbon of glowing ink across the graveyard that slices a charging rival like a paper cut, the ghosts cheering behind him and his spectacles flashing red.',
      'Grown calm and pale as the eternal night clerk, he writes at a vast floating desk above the cemetery as ink rivers flow from his ledger into the sky and a moon of ghostly lamps hangs over him.',
    ],
  },
  {
    id: 's1-debt-garnish',
    team: 'exchange',
    name: 'Tithemaw',
    role: 'Ancient dragon regrowing from a collection plate',
    personality:
      'Imperious, sulky and deeply embarrassed about having spent four centuries as a collection plate. It remembers being enormous and expects everyone to treat it that way, even while it fits in a pew.',
    voice:
      'I was a STORM over these rooftops once. Stop passing me down the row and put the coin in.',
    quirks: [
      'Curls into a perfect circle when it sleeps out of four hundred years of habit',
      'Bites anyone who tries to polish it',
      'Counts every coin dropped on it and sulks loudly if the third pass comes up short',
    ],
    wants:
      'To grow back to its full storm-cloud size and never be passed hand to hand down a pew again, and also, privately, to be thanked for all those Sundays of service.',
    backstory:
      'It was a wild violet dragon that roosted over the old harbor until it signed a bad contract with the founders of Crown Market: protection in exchange for a little of its size each year. By the time it read the fine print it was flat, round and brass. Every tithe it swallows lets it remember a little of its old shape. Play it again and it remembers more.',
    look:
      'An adult violet dragon whose body is still partly fused with a dented brass collection plate: a round brass belly shield, scaly violet wings edged with gold rim, curling smoke for whiskers, slitted gold eyes full of offended pride. At full size the plate becomes its breastplate. Always trailing violet smoke.',
    scenes: [
      'An empty brass collection plate lies on a cracked chapel flagstone under a single candle, violet smoke curling up from it in the shape of a coiled dragon as a butcher-priest in a rounded velvet cowl peers down at it.',
      'A haughty wyrm the size of a hound bursts from the plate in a swirl of violet smoke, snapping up coins mid-air over the pews as a rival brawler stumbles back with a smoking jacket.',
      'Unbound and enormous, the violet dragon coils around the chapel spire in a lightning storm, brass breastplate blazing, roaring a river of violet fire down on the rivals in the market square below.',
    ],
  },
  {
    id: 's1-golden-handshake',
    team: 'exchange',
    name: 'Brother Goldpalm, Seller of Indulgences',
    role: 'Friar upselling forgiveness at the pulpit',
    personality:
      'A plump, beaming retail genius who genuinely believes in customer satisfaction. He runs absolution like a corner shop: loyalty stamps, seasonal specials and a handshake that never lets go first.',
    voice:
      'Today only, friend: confess two, get the third half off. Just a little blood for the receipt.',
    quirks: [
      'Hands out punch cards where ten small sins earn one free medium sin',
      'Hums cheerful jingles he wrote himself for every season of the church calendar',
      'Never lets go of a handshake first, even once dragged three blocks by a nervous customer',
    ],
    wants:
      'To be named Friar of the Month on the chapel noticeboard, a prize that does not exist, and to beat the Meat Futures Broker’s quarterly numbers with honest retail.',
    backstory:
      'He ran the busiest sausage stall on Crown Market until a bad batch put him in debt to the chapel. Rather than pay, he offered to work off the loan selling indulgences and tripled the chapel’s income in a month. The gilded glove was a bonus from the Mogul. He considers the Meat Futures Broker a smug fraud who sells nothing anyone can hold.',
    look:
      'A plump, rosy adult man in his fifties with a shiny bald head, a cheerful double chin, twinkling eyes and a salesman’s beaming smile. Blood-red cassock with a rope belt, one gilded mechanical glove with fat gold fingers, a rubber receipt stamp on a cord around his neck.',
    scenes: [
      'At a butcher-block pulpit in a neon-lit sewer market chapel he stamps blank receipts with gusto, while kneeling slime parishioners line up with small offerings and he pumps one’s hand with his gilded glove.',
      'He spreads his arms over two grateful crewmates who glow with fresh gold strength, his golden glove raised in blessing, a long happy queue of parishioners winding out of the chapel door behind him.',
      'Under a rain of glowing gold receipts he hands out a plenary indulgence to his whole crew, allies rising transfigured in a gilded haze around him as his gilded glove shines like a second sun.',
    ],
  },
  {
    id: 's2-exchange-bargain-rate-collector',
    team: 'exchange',
    name: 'Hook-Hand Almsman',
    role: 'Impeccably polite door-to-door collector',
    personality:
      'An immaculately mannered old doorman who treats every collection as a formal social call. His courtesy is real and relentless, and his politeness turns passive aggressive the moment anyone forgets theirs.',
    voice:
      'Terribly sorry to intrude. Do say when you’re ready. The hook is merely holding your place.',
    quirks: [
      'Wipes his feet on every doormat, including the ones he is about to repossess',
      'Keeps a shoebox of every thank-you note he has ever received, all eleven of them',
      'Tips his hat with the hook and has never once snagged the brim',
    ],
    wants:
      'For the city to remember its manners, because he believes rudeness is the real debt of Slime City, and he would happily forgive a missed payment for a sincere please.',
    backstory:
      'For forty years he was the doorman at the Gilded Larder, the finest hotel on Crown Market, until a revolving door accident and a debt for the repairs. The Exchange offered to settle it if he collected door to door instead. He brought his hotel manners with him, and the hook, he insists, is purely for holding doors.',
    look:
      'A stooped, wiry adult man in his sixties with neatly combed silver hair, a long polite face, a perfect toothy smile and kindly crinkled eyes. Patched but brushed black cassock with polished brass buttons, a tin alms bowl in his right hand and a gleaming meat hook in place of his left.',
    scenes: [
      'He bows politely at a tenement door holding out his tin alms bowl, while his hook has already snagged the startled adult tenant’s belt, candles flickering in jars along the stoop.',
      'Leaning close to a pinned rival, he murmurs a gentle reminder about manners into their ear as his hook glints gold and a trickle of glowing coins pours from their pockets into his bowl.',
      'Under a flood of gold candle light, he stands on the chapel stair tipping his hat with the hook as every debt in the street flies into his raised alms bowl and the rival crew drops to its knees.',
    ],
  },
  {
    id: 's2-exchange-golden-bailiff',
    team: 'exchange',
    name: 'Brass Summoner of the Deep',
    role: 'Drowned process server in six tons of brass',
    personality:
      'Deadpan, procedural and utterly literal, a drowned bailiff who has never failed to deliver a summons in a hundred and forty years. She always knocks first, waits exactly three seconds, then goes through the door.',
    voice:
      'Knock knock. You have been served. Please remain where you are while the wall falls on you.',
    quirks: [
      'Adds one small bell to her chest chain for every summons delivered',
      'Knocks exactly three times and counts to three aloud before bulldozing anything',
      'Will not walk through a door marked private without first apologizing to the hinges',
    ],
    wants:
      'To find the one summons she lost in the great flood, addressed to a family on Barrow Quay, and deliver it at last so the bell chain on her chest can finally be complete.',
    backstory:
      'During the flood that drowned old Crown Market, a court bailiff dove into the harbor after a dropped envelope and never came back up. The Exchange found her suit walking along the sea floor, still carrying her satchel, and gave her a job. Inside the porthole helmet there is only seawater, gold light and stubbornness.',
    look:
      'A towering adult giant in a barnacled tide-green brass diving suit with a round porthole helmet glowing warm gold inside, swirling seawater visible behind the glass. Long chains of small brass bells across her broad chest, seaweed draped on the shoulders, one huge brass fist, a waterlogged leather satchel at her hip.',
    scenes: [
      'She bulldozes through a tenement doorway in a burst of splintered wood and seawater, one huge brass fist raised and seaweed trailing from her shoulders, as the adult residents leap onto the furniture.',
      'Standing waist deep in a flooded alley she slams a fist into the water, and a summons wave of gold-lit seawater hurls the rival across the lane into a stack of crates as her bells jangle.',
      'Rising from the harbor like a lighthouse, she wades down the street emptying houses on both sides with sweeping brass arms, furniture and rivals tumbling out of windows in great sprays of gold water.',
    ],
  },
  {
    id: 's2-exchange-invisible-lien',
    team: 'exchange',
    name: 'Hookmother Gristle',
    role: 'Old ambusher who drags years down below',
    personality:
      'A grandmotherly menace who calls everyone duckling and waits beneath the cobbles with the patience of a cat at a mousehole. She is sweet, terrifyingly spry, and never in a hurry.',
    voice:
      'Mind the cobbles, duckling. Granny’s only borrowing a year or two. You weren’t using that one.',
    quirks: [
      'Knits scarves from sausage string while she waits under the street',
      'Taps the underside of the cobbles twice to say hello to people she likes',
      'Keeps the years she takes in labeled pickle jars, then forgets which one is which',
    ],
    wants:
      'Enough borrowed years to dance one more midsummer jig on Crown Market square with the stall-keepers she knew when she was young, before the last of them is gone.',
    backstory:
      'Sixty years of hauling tripe made her the most feared stall-wife on the market, right up until her hip gave out at eighty. Her little brother, Paymaster Gristle, took the indoor job at the chapel, while she found she could slip beneath the cobbles and pull things down where the years come loose. Every year she drags under keeps her climbing, and she grows a little more mischievous with each one.',
    look:
      'A gaunt, sharp-boned adult woman in her eighties with a wild bun of white hair, bright wicked eyes, a crooked grin and rosy hollow cheeks. Patched butcher-nun habit in bone white and gristle grey, a stained apron with bulging pockets, a rusted meat hook in place of one hand.',
    scenes: [
      'She bursts up through cracked cobblestones in a neon sewer market, coins and teeth spilling from her apron, green underlight and dripping shadows.',
      'Close and large, half out of a hole in the street, she hooks a rival by the ankle and drags them down, wisps of glowing golden years spiraling up into her open apron pocket as she cackles.',
      'The whole lane caves in around her as she rises from the sewer on a hill of broken cobbles, three hooked rivals shrinking as streams of gold years pour into her and she grins, decades younger.',
    ],
  },
  {
    id: 's2-exchange-executive-health-coverage',
    team: 'exchange',
    name: "Embalmer's Blessing",
    role: 'Market embalmer who keeps the living fresh',
    personality:
      'A warm, practical gossip with tallow under her nails, who mends fighters while chattering about the neighbors. She sees no difference between preserving the dead and taking care of the living.',
    voice:
      'Hold still, sweetheart, a little tallow and you’re good as new. Better than new. Moisturized.',
    quirks: [
      'Hums lullabies to bruises and swears they heal faster',
      'Carries peppermints to cover the smell of tallow and offers them to everyone she patches up',
      'Knows every coffin size in the district by heart and guesses yours on sight',
    ],
    wants:
      'For everyone on Crown Market to die very old, very comfortable and very well moisturized, and she has quietly named her own crew beneficiaries on her policy with the Thing.',
    backstory:
      'She inherited the market’s embalming parlor from her aunt and found that most of her customers were dying of things a little care could have fixed. So she started treating them first. The chapel hired her as its medic, and she signed a policy with the Thing that pays her crew when she goes. Brother Hearse brings her the wounded at a run, and she flirts with him shamelessly.',
    look:
      'A sturdy, round-faced adult woman in her forties with warm brown skin, laugh lines, a thick braid of black hair pinned up with brass embalming needles and soft kind eyes. Long ivory apron over a charcoal dress, rolled sleeves, a cracked porcelain jar of glowing golden tallow with a brass lid.',
    scenes: [
      'In a candlelit crypt workshop she dabs glowing golden tallow onto a bruised adult fighter’s shoulder, the bruise closing in a soft golden shimmer while she chatters away.',
      'Struck down mid-shift, she smiles as warm honey-colored mist drifts from her tallow jar to her crew boss, her apron pockets spilling peppermints and her crewmates rushing in to catch her.',
      'Her spirit rises in a golden glow over the chapel as the jar shatters into a swirl of light, two glowing cards fluttering down to her crew while a vast pale tentacle bows below like a grateful heir.',
    ],
  },
  {
    id: 's3-exchange-wage-garnisher',
    team: 'exchange',
    name: 'Little Brother Lancet, Chorister',
    role: 'Angel-voiced chorister who bleeds the sinner',
    personality:
      'A vain, gentle tenor who takes his voice far more seriously than his job. Little Brother is only his choir rank, and he resents it, since he is forty-one and very nearly famous.',
    voice:
      'Hush now, this note is for you. You may feel a small pinch on the high C.',
    quirks: [
      'Gargles warm honey and salt before every fight',
      'Keeps a list of everyone who has ever coughed during his solo',
      'Sterilizes his silver lancet in candle flame while doing vocal scales',
    ],
    wants:
      'A solo in the midnight mass that the Tithe-Bell Ringer cannot drown out, and a promotion to Brother so people stop asking him where his parents are.',
    backstory:
      'Before the choir, he drew blood at the Gutterside Infirmary and sang to patients so they would not watch the needle. The chapel heard him through a drain grate and offered him a place in the choir, plus a lancet. He has been feuding with the Tithe-Bell Ringer about volume ever since, and when he falls he always passes his sheet music to whoever sings next.',
    look:
      'A slight, soft-faced grown man in his forties with a neat salt-and-pepper moustache, laugh lines, a swoop of dark hair and dreamy half-closed eyes. A choir singer’s ruffled white collar over a long crimson robe, a silver lancet held delicately like a conductor’s baton.',
    scenes: [
      'In a candlelit neon sewer cathedral he sings with eyes closed, holding a silver lancet that draws a ribbon of glowing blood from the hulking rival standing before him.',
      'Mid-hymn on the cathedral steps, he weaves glowing red ribbons from three rivals into a shimmering musical staff above his head, the choir behind him swaying as droplets of light rain on his boss.',
      'Alone in a spotlight of moonlight before a packed sewer cathedral, he holds an impossible high note as ribbons of glowing light spiral from the rival across into his lancet and the crowd weeps.',
    ],
  },
  {
    id: 's3-exchange-mortgage-minotaur',
    team: 'exchange',
    name: 'Ossuary Minotaur',
    role: 'Mortgaged bone-bull who charges in straight lines',
    personality:
      'An earnest, soft-spoken giant raised in the ossuary labyrinth with no sense of direction at all. He charges in straight lines because corners confuse him, and he apologizes to every wall he goes through.',
    voice:
      'Excuse me. Pardon. Sorry about your shelf. Is this the way out? It is now.',
    quirks: [
      'Reads his mortgage statement every evening and does sad sums on his hooves',
      'Rings the chapel bells on his horns gently when he wants to be let into a room',
      'Is frightened of mice and will charge through a wall to avoid one',
    ],
    wants:
      'To pay off the mortgage on his own horns and own himself outright, so he can finally take the bone plates off and lie down in a meadow that has no corners.',
    backstory:
      'He grew up in the ossuary labyrinth beneath Crown Market, where his mother left him in the care of the bone-keepers. When he came of age he learned the Exchange had mortgaged him at birth, horns, hooves and all. He works the debt off one charge at a time, and every payment rings another bell.',
    look:
      'A massive adult minotaur with a broad gentle bull face, big worried brown eyes, a brass nose ring and a curly forelock. Ivory bone-plated armor, curling horns hung with small chapel bells and a cloak of lit candles across his shoulders. Shoulders hunched forward in a permanent charge.',
    scenes: [
      'He charges shoulder-first through a wall of stacked bone shelves in an ossuary corridor, skulls tumbling like bowling pins, as a rival adult brawler goes flying off his horns.',
      'Signing the first payment with a hoof print in glowing gold, he stands in a cloud of bone dust as a bell on his horn rings out and a shower of shining Meat tokens tumbles toward his crew boss.',
      'In a cavern of bones he either opens a vast glowing maw or lowers his horns in a devouring charge, the labyrinth walls crashing down in a ring around him as candle flames stream behind.',
    ],
  },
  {
    id: 's3-exchange-retainer-clerk',
    team: 'exchange',
    name: 'Nameless Vigil-Keeper',
    role: 'Faceless candle-keeper who holds the line',
    personality:
      'Serene, soft and immovable, a quiet presence who speaks rarely and only in comforting whispers. Their calm is not emptiness: they are listening to every candle at once.',
    voice:
      'Shh. Every flame here is a name. I will not let yours go out. I cannot promise the same for you.',
    quirks: [
      'Relights any candle within reach, including birthday candles at other people’s parties',
      'Answers to any name you call them, since they no longer have one',
      'Leaves a single lit taper on the doorstep of anyone who has been forgotten',
    ],
    wants:
      'To find their own name among the thousands of tiny flames they tend, because they paid it as tithe long ago and believe it is still burning somewhere in the reliquary.',
    backstory:
      'They once had a name, a face and a debt too large to pay in Meat, so they paid in the only thing left: who they were. The chapel set them to guard the candles of every debtor whose name was lost in the records. They have kept the vigil for longer than anyone can say, and they have never let a flame die.',
    look:
      'A tall faceless adult figure in a deep rounded grey cowl with only a soft warm candle glow where the face should be, wax-pale hands, layered grey robes dusted with old wax. A long brass candle snuffer carried like a staff, hundreds of tiny lit candles always somewhere nearby.',
    scenes: [
      'Behind a carved reliquary desk lined with hundreds of tiny candles in a quiet drowned crypt, they calmly relight a flame as a rival’s punch passes harmlessly through a cloud of wax smoke.',
      'They stand perfectly still at midnight as every candle in the crypt brightens at once, a soft gold glow drifting from the flames toward their crew boss like moths.',
      'Snuffed at last, they lift their snuffer high as every candle in the reliquary flares into a column of white fire that roars up through the city and down on the rival boss.',
    ],
  },
  {
    id: 's3-exchange-seizure-executive',
    team: 'exchange',
    name: 'Crypt Warden',
    role: 'Lantern-headed warden who locks up at midnight',
    personality:
      'A stern, rule-bound night watchman who believes in curfews, closing times and properly shut gates. Under the gruffness he is a hopeless romantic who reads love stories by his own head-light.',
    voice:
      'Gates close at midnight. No exceptions. No, not even for you. Especially not for you.',
    quirks: [
      'Dims his own head when he gets to the sad part of a novel',
      'Jangles his ring of keys three times before he locks anything, for luck',
      'Tips an imaginary hat to every name he carves into the wall',
    ],
    wants:
      'A crypt where every name is accounted for and every gate locks on time, and, he would never admit, someone to read the good parts aloud to him on the long shift.',
    backstory:
      'For thirty years the whole market set its clocks by him, the night watchman who rattled every padlock at midnight. When the market sank into the flood he refused to leave his post, and the Thing below rewarded his stubbornness with a lantern for a head and the keys to every crypt. He has not missed a curfew in a century.',
    look:
      'A stern, barrel-chested adult man in tarnished bronze armor with an old brass ship’s lantern for a head, a warm gold flame burning inside, and a grey watchman’s greatcoat over the armor. A heavy ring of crypt keys at his belt, a dog-eared paperback tucked in one gauntlet.',
    scenes: [
      'In a candlelit catacomb he slams an iron crypt gate shut on a stunned brawler, his lantern head flaring gold as he carves another notch into the bone wall with a key.',
      'He stands in the middle of the crypt with arms folded, lantern burning low and steady, and a hush settles over the catacomb so heavy that the rival across can barely lift a fist.',
      'His lantern blazes like a lighthouse as crypt gates swing open on every side and a column of glowing echo figures marches out behind him, the rival across shrinking in the gold glare.',
    ],
  },
  {
    id: 's3-exchange-hostile-takeover-goon',
    team: 'exchange',
    name: 'Brother Cleaver, Altar Butcher',
    role: 'Silent master of the cut',
    personality:
      'A huge, nearly silent craftsman who treats butchery like fine art and picks his target the way a sommelier picks a vintage. He communicates mostly through nods and long, meaningful looks at knives.',
    voice: 'That one. The shoulder. Trust me.',
    quirks: [
      'Sharpens his cleaver to the rhythm of whatever song is stuck in his head',
      'Rates every rival out of ten for marbling and never says the score aloud',
      'Wipes his blade with a lace handkerchief embroidered by his mother',
    ],
    wants:
      'To have his work recognized as art, and to make the one perfect cut his old master described, after which he intends to retire and open a very small, very quiet delicatessen.',
    backstory:
      'He trained for twenty years under a master butcher in the Glistening Arcade who never spoke a word, and he learned the habit along with the trade. When his master’s shop was claimed by the Exchange, he followed the cleaver to the altar. He makes the cuts the Butcher-Priest blesses, and the two of them share supper in comfortable silence.',
    look:
      'A massive, broad adult man in his thirties with a shaved head, a neat black beard, heavy-lidded thoughtful eyes and huge careful hands. A rounded leather butcher’s cap, a long stained apron over bare tattooed forearms, a rosary of knucklebones and a gleaming cleaver resting on one shoulder.',
    scenes: [
      'He stands before a glowing stone altar in a neon sewer chapel, cleaver resting on his shoulder in red candlelight and steam, studying the street beyond with a connoisseur’s squint.',
      'Reaching across the street, he drags the weakest rival to the altar by the collar with one hand, raising the cleaver in the other as the candles lean toward him.',
      'In a pillar of red light he brings the cleaver down on the biggest rival in one perfect arc, the whole chapel holding its breath and the altar flaring bright behind him.',
    ],
  },
  {
    id: 's3-exchange-golden-foreclosure',
    team: 'exchange',
    name: 'Breathing Ossuary Vault',
    role: 'Walking reliquary that heals as it hoards',
    personality:
      'An anxious, homesick old house of a creature that hates leaving the chapel and breathes heavily when nervous. It is gentle, slow and deeply comforted by being full.',
    voice:
      'Creeeak. A full vault is a happy vault. Please don’t open my door while I’m walking.',
    quirks: [
      'Sighs steam from its vents whenever someone takes a coin out',
      'Hums like a settling house at night and rocks gently from leg to leg',
      'Refuses to cross puddles and steps over them with enormous delicacy',
    ],
    wants:
      'To be filled to the brim and never emptied again, because the worst night of its long life was the great foreclosure, when the founders opened it and scattered everything it held.',
    backstory:
      'It was built as the chapel’s first reliquary, a bone and gold strongbox meant to sit still forever. Centuries of holy relics, Meat and old prayers soaked into its walls until one night it took a breath and stood up. It now walks the district on four tall legs, collecting whatever the Exchange is owed and taking it home.',
    look:
      'A huge round adult reliquary creature of ivory bone and gold filigree on four tall bony legs, with a porthole door like a sleepy eye, steam breathing from its vents and gold coins glinting through the cracks. Old, worn and lovingly patched with bands of brass.',
    scenes: [
      'It walks heavily down a flooded market street, door creaking, gold coins and meat parcels tumbling from a vent as rival brawlers swing clubs at its legs.',
      'Settled in the chapel square at round end, it breathes slow clouds of gold steam that drift to its crew boss, its porthole door glowing warmly while acolytes polish its legs.',
      'Its great door swings open over the market and a blinding tide of gold relic light pours out over every ally, each one swelling with strength as the vault rears up on its bony legs.',
    ],
  },
  {
    id: 's3-exchange-late-fee-sticker',
    team: 'exchange',
    name: 'Sister Scab, Glyph Acolyte',
    role: 'Acolyte who marks debtors with glowing glyphs',
    personality:
      'Sardonic, stoic and unbothered, a former tattoo artist who treats her bleeding palms as a professional inconvenience. She holds grudges like ink: permanently, and in great detail.',
    voice:
      'Hold still. It only glows if you owe. Oh, look at that. You’re practically a lamp.',
    quirks: [
      'Wraps her palms in fresh linen every morning and complains about the laundry bill',
      'Critiques the tattoos of everyone she fights, unasked',
      'Keeps a sketchbook of glyph designs she has never been allowed to use',
    ],
    wants:
      'To finish the one perfect glyph she has been designing for ten years, a mark so complete that every debt written on the city is collected at once, and then take a long vacation.',
    backstory:
      'She ran a tattoo parlor in the back of a Crown Market fishmonger until a client paid in an old Exchange coin. The next morning her palms were bleeding glowing debt marks onto everything she touched. She joined the chapel because they were the only ones who knew what she was, and she has never once pretended to enjoy it.',
    look:
      'A sturdy adult woman in her thirties with a sharp jaw, close-cropped dark hair, heavy-lidded unimpressed eyes and faint tattoo lines up her neck. A bone-white habit with sleeves rolled up, linen wraps around her palms glowing with abstract red knotwork patterns, a battered sketchbook tucked in her belt.',
    scenes: [
      'In a neon sewer chapel alley she presses glowing palms against a hulking rival fighter, abstract red knotwork crawling up its arm as votive candles flicker.',
      'Falling back against a chapel wall, she smirks as the knotwork on the rival across flares red, pulling it down to its knees while her linen wraps unravel in the candle smoke.',
      'Her last breath bursts into a storm of glowing red knotwork that wraps the whole lane of rivals, dragging them down while warm sparks drift from her outstretched palms toward her crew boss.',
    ],
  },
  {
    id: 's3-exchange-escrow-snare',
    team: 'exchange',
    name: 'Deacon Rattlechain, Reliquary Keeper',
    role: 'Lost-and-found deacon who returns rivals home',
    personality:
      'A slow-talking, unflappable skeleton who runs the chapel’s relic collection like a lending library. He is endlessly patient, fond of dad jokes and very strict about chain of custody.',
    voice:
      'No rush, friend. I’ll count to three. Then I’ll count to three again. My chain has all night.',
    quirks: [
      'Builds model ships inside old skulls and gives them as gifts',
      'Tells the same three jokes about toes and laughs at all of them every time',
      'Rattles his chains in a precise rhythm that marks every second of his countdown',
    ],
    wants:
      'To complete the chapel’s relic set, which is missing one left little toe, and to see every borrowed thing in the city returned to where it belongs, rivals included.',
    backstory:
      'Death found him at his desk in the old Crown Market reading room, halfway through an overdue books audit. The chapel raised him to manage the relics and found him so meticulous that they put him in charge of debtors too. He returns them to where they came from with a receipt, which he finds very satisfying.',
    look:
      'A towering lanky adult skeleton with a long patient skull, a tidy grey goatee somehow still attached, reading spectacles on his nose bone and moth-eaten purple deacon’s vestments. Barbed chains coiled around his arms, a bone reliquary box on his back.',
    scenes: [
      'In a candlelit sewer crypt he stands calmly before an open bone reliquary, barbed chains coiled around his arms as neon seeps through the grates above.',
      'With a slow patient swing his chain wraps a rival from head to toe, and he begins counting down on his finger bones as the reliquary behind him opens with a gold glow.',
      'The reliquary swallows a chained rival whole and seals with a satisfying click, a glowing receipt fluttering to his boss as he dusts off his hands and tucks the carbon copy into his vestments.',
    ],
  },
  {
    id: 's3-exchange-repossession-notice',
    team: 'exchange',
    name: 'Mortimer Cartwright, Bone-Cart Driver',
    role: 'Cheerful cart driver who brings the dead back',
    personality:
      'A sunny, chatty skeleton who treats resurrection like a delivery service with a satisfaction guarantee. He loves repeat customers and remembers every one of them by name.',
    voice:
      'Bring out your dead! Gently, gently! They’ll be back by Thursday, better than ever, small fee!',
    quirks: [
      'Rings his hand bell at every corner whether anyone is dead or not',
      'Gives each corpse a little pep talk on the ride to the chapel',
      'Names his cart Hortense and asks her opinion on routes',
    ],
    wants:
      'To have the busiest route in Slime City, because nothing makes him happier than seeing a regular climb off his cart and walk home with a spring in their step.',
    backstory:
      'He drove a milk cart on Crown Market for fifty cheerful years and died happy in the saddle. The chapel sent him back to drive their bone cart instead, and he applies the same principle: fresh deliveries, every morning, with a smile. He swears he never charges more than the customer can pay, and mostly that is true.',
    look:
      'A cheerful adult skeleton with a jaunty jawbone, twinkling green eye-lights, a tall battered stovepipe hat with a ribbon and a striped driver’s waistcoat over a long coat. A brass hand bell, a creaking wooden cart piled with bones and a swinging lantern on a pole.',
    scenes: [
      'He rings a hand bell as he pushes a creaking cart piled with bones through a misty neon sewer street by lantern glow, calling out cheerfully.',
      'Under the lantern pole he helps a glowing ally climb off the bone cart, whole again and waving, while a knocked-out rival lies in the gutter behind them.',
      'At the head of a midnight parade, his cart overflowing with revived allies waving to the crowd, he rings the bell triumphantly while sparks of green lantern light trail behind every wheel.',
    ],
  },
  {
    id: 's3-exchange-ledger-greaves',
    team: 'exchange',
    name: 'Brother Hearse, Pallbearer',
    role: 'Sprinting pallbearer who catches the falling',
    personality:
      'A tireless, upbeat athlete-monk who treats every funeral like a relay race and every ally as someone he refuses to drop. He gives motivational speeches to coffins and means every word.',
    voice:
      'I’ve got you. Nobody hits the cobbles on my watch. Breathe, count to four, and keep moving.',
    quirks: [
      'Runs laps of the chapel at dawn with an empty coffin on his shoulder for training',
      'Times every funeral procession with a pocket watch and tries to beat his personal best',
      'Always carries an extra pair of socks for whoever needs them',
    ],
    wants:
      'To never drop anyone, living or dead, because the first coffin he ever carried slipped on wet cobbles, and he has spent every day since making sure no one falls on his watch.',
    backstory:
      'Messages between ships were his trade, carried at a dead run along the docks, until a rival crew framed him for a lost cargo. He hid in the chapel and found the pallbearers short a man. He has been carrying coffins at a sprint ever since. He brings the wounded to the Embalmer at a run, and blushes every time she thanks him.',
    look:
      'A broad-shouldered athletic adult man in his thirties with deep brown skin, a lean strong jaw, a black mourning veil pinned back over cropped hair and a calm determined gaze. Iron greaves on his shins, a black runner’s tunic, a gilded coffin balanced effortlessly on one shoulder.',
    scenes: [
      'On a rainy neon sewer street he catches a toppling wounded ally with one arm, a gilded coffin balanced on his other shoulder, without missing a step.',
      'Sprinting sideways between alleys with the coffin overhead, he plants himself between two crewmates and a falling rival blow, iron greaves sparking on the cobbles.',
      'Carried out feet first in his own gilded coffin, he raises a fist through the open lid as his brothers race it through the street and every ally around them rises taller in a glow.',
    ],
  },
  {
    id: 's3-exchange-collection-badge',
    team: 'exchange',
    name: 'Bishop Marrowmere, Keeper of the Tithe',
    role: 'Booming bishop who makes tithing a party',
    personality:
      'An enormous, charismatic preacher who turns every sermon into a block party. Her congregation bleeds into the plate gladly because she makes them feel like the most important people in Slime City.',
    voice:
      'Give from the heart, my darlings! Literally, a little bit! Now who brought the casserole?',
    quirks: [
      'Remembers the birthday of every member of her congregation and bakes a cake for each one',
      'Adjusts her mitre of stacked vertebrae with a satisfying click before every sermon',
      'Ends every sermon with a big group hug, whether the congregation is ready or not',
    ],
    wants:
      'The largest, happiest congregation Crown Market has ever seen, because she grew up eating alone at a tenement window and swore no one in her parish would ever feel that way.',
    backstory:
      'She was a market fishwife with a voice that carried across the whole square and a talent for getting strangers to share food. The chapel recruited her to fill pews, and within a year she was bishop. She uses the Tithe-Bell Ringer to call her flock, and she is the only one who can make him stop shouting.',
    look:
      'An enormous, broad adult woman in her sixties with a round warm face, deep laugh lines, rosy cheeks and a huge open-mouthed laugh. A mitre of stacked vertebrae, sweeping red and gold vestments, a dripping silver collection plate held high in both hands. Glowing with warmth and theatrical joy.',
    scenes: [
      'In a cavernous neon sewer cathedral she raises a dripping silver collection plate above a congregation of rapt slime parishioners, red light pouring through bone-glass windows.',
      'Mid-sermon from a towering pulpit, she spreads her arms as the congregation passes the plate with glee, a ruby glow pouring from it to her boss while a rival crew tries to shout her down.',
      'The whole cathedral rises in a roaring hymn as she lifts the plate overhead and a wave of red and gold light rolls outward, every rival in the city shrinking down a level before her.',
    ],
  },
  {
    id: 'm1-exchange-futures-broker',
    team: 'exchange',
    name: 'Meat Futures Broker',
    role: 'Fast-talking trader in tomorrow’s cuts',
    personality:
      'A jittery, caffeinated hustler who lives three days in the future and never quite enjoys the present. He talks in rapid bursts and checks the time constantly, terrified he will miss the next big trade.',
    voice:
      'Buy now, eat later, owe forever. Trust me, tomorrow’s cut is the freshest one you’ll never see.',
    quirks: [
      'Holds a conch shell to his ear to hear market prices from the drain',
      'Clicks his bone abacus constantly, even in his sleep',
      'Eats his lunch backwards, dessert first, in case the market crashes before the end',
    ],
    wants:
      'To predict the Thing’s appetite perfectly one week ahead, so he can finally take a day off without worrying the whole market will collapse while he sleeps.',
    backstory:
      'Slime City radio once paid him to forecast the weather, and he was wrong every single night, until he switched to forecasting meat prices and was never wrong again. The Exchange hired him to sell futures on cuts not yet butchered. He considers Brother Goldpalm a sentimental relic with a stall, and he is quietly furious that Goldpalm keeps beating his numbers.',
    look:
      'A lean, wiry adult man in his thirties with slicked-back hair, bloodshot eager eyes, a thin nervous smile and a pencil behind his ear. A blood-stained pinstripe apron over a sharp vest, a brass scale in one hand, a clicking bone abacus and a pink conch shell on a cord.',
    scenes: [
      'In a candlelit stone cellar he weighs a glowing slab of green-veined meat on a brass scale, a bone abacus clicking beside him and a tentacle curling over his shoulder like a curious colleague.',
      'On a crowded trading floor he holds the conch to his ear and shouts orders, futures cards shooting from his hand like confetti as a rival boss staggers under a flurry of glowing green arrows.',
      'High above the market on a vast bone abacus, he rides the beads like a rollercoaster as crimson coins rain down, the rival crew below staring at their emptying hands in disbelief.',
    ],
  },
]
