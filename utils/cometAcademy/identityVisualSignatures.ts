import { identityFor } from './identityArcs'
import type { SignaturePowerId } from './specialPowers'

export type IdentityVisualSignature = {
  silhouette: string
  anatomy: string
  signatureProp: string
  movement: string
  transformation: string
  portraitDirection: string
}

/**
 * Canonical physical identity stays unchanged across rookie, hero and heel
 * splashes. The scenes and decisions change, never the person or codename.
 * These authored directions are production inputs, not claims of delivered art.
 */
export const IDENTITY_VISUAL_SIGNATURES = {
  'accident-fire': {
    silhouette: 'Broad shoulders and a permanently shimmering heat halo',
    anatomy: 'Dark skin, heat-cracked fingertips and ember-lit hairline',
    signatureProp: 'Oversized kitchen mitts clipped to a scorched apron belt',
    movement: 'Plants his feet before each deliberate, heat-shielded rescue',
    transformation:
      'Heat bends the air around his hands without changing his face',
    portraitDirection:
      'Dez holds an unburnt paper lunch bag in both padded hands',
  },
  'accident-genius': {
    silhouette: 'Towering beehive hair above a narrow laboratory coat',
    anatomy: 'Freckled face and perpetually raised, questioning eyebrows',
    signatureProp: 'A pocket carousel of impossible prototype tools',
    movement: 'Stops mid-stride to scribble calculations on any surface',
    transformation: 'Her inventions unfold around her, not over her face',
    portraitDirection:
      'Otto balances three sparking prototypes while taking notes',
  },
  'mutant-fire': {
    silhouette: 'Compact fighter with an uneven corona of living cinders',
    anatomy: 'Ash-patterned skin with bright seams along the forearms',
    signatureProp: 'A dented metal thermos used to cool her palms',
    movement: 'Darts sideways before flaring into a defensive stance',
    transformation:
      'Cinders rise from her skin while her recognizable face remains',
    portraitDirection: 'Ruby shields a small seedling from her own heat',
  },
  'mutant-genius': {
    silhouette: 'Long-limbed figure with a web of branching luminous veins',
    anatomy: 'Distinctive angular face and extra-sensitive fingertips',
    signatureProp: 'A battered notebook full of contingency diagrams',
    movement: 'Anticipates danger and moves a heartbeat before it arrives',
    transformation: 'Vein patterns brighten as predictions multiply',
    portraitDirection:
      'Theo watches several domino chains with visible concern',
  },
  'tech-fire': {
    silhouette: 'Angular armored shoulders with twin compact furnace vents',
    anatomy: 'Visible human face framed by heat-resistant mechanical fittings',
    signatureProp: 'Welding visor and a scorched engineer tool roll',
    movement: 'Heavy boot pivots followed by precise short jet bursts',
    transformation: 'Suit panels open into radiant heat baffles',
    portraitDirection: 'Vee welds a broken school gate with her visor lifted',
  },
  'tech-genius': {
    silhouette: 'Short, broad amphibian scientist with enormous webbed hands',
    anatomy: 'Genuine frog muzzle, bulging eyes, mottled skin and throat sac',
    signatureProp: 'A glass reagent bandolier and tiny waterproof spectacles',
    movement:
      'Explosive crouched leaps followed by exacting laboratory gestures',
    transformation: 'Throat sac inflates as chemical reactions change color',
    portraitDirection: 'Dr. Frog examines a bubbling flask with one eye',
  },
  'magic-fire': {
    silhouette: 'Tall layered robes with a hovering ring of lantern flames',
    anatomy: 'Recognizable face and ink-stained fingers beneath the sleeves',
    signatureProp:
      'A crooked hand lantern with several separate flame chambers',
    movement: 'Slow circular gestures that pull flames into protective paths',
    transformation:
      'Runes illuminate the robe hems without replacing the wearer',
    portraitDirection: 'Hollis lights a dark stairwell with a lantern held low',
  },
  'magic-genius': {
    silhouette: 'Narrow magician with orbiting geometric chalk diagrams',
    anatomy: 'Sharp nose and a permanent chalk streak across one cheek',
    signatureProp: 'A folding brass ruler etched with impossible theorems',
    movement: 'Steps between equations drawn in midair',
    transformation: 'Geometric proofs unfold around his hands',
    portraitDirection: 'Lucan argues with a hovering diagram in a classroom',
  },
  'alien-fire': {
    silhouette: 'Radiant nonhuman figure with elongated sunray-like crown',
    anatomy: 'Translucent luminous skin and unfamiliar joint proportions',
    signatureProp: 'A small insulated case containing a fragment of home',
    movement: 'Floats in short arcs with light trailing from the limbs',
    transformation:
      'Solar markings brighten while facial features remain stable',
    portraitDirection: 'Ixi cups a tiny artificial sun above an open palm',
  },
  'alien-genius': {
    silhouette: 'Tall asymmetric alien with multiple articulated sensory fins',
    anatomy: 'Distinctive alien eyes and patterned nonhuman skin',
    signatureProp:
      'A floating translation instrument built from salvaged parts',
    movement: 'Sensory fins turn toward problems before the body does',
    transformation: 'Fins spread into a geometric antenna array',
    portraitDirection: 'Oorin repairs a translator beside a curious student',
  },
  'psychic-fire': {
    silhouette: 'Wiry figure surrounded by hovering ember-shaped memories',
    anatomy: 'Human face with a distinctive pale streak through the hair',
    signatureProp: 'A fireproof keepsake box filled with handwritten names',
    movement: 'Reaches toward danger before a memory-flame appears',
    transformation: 'Projected flames form images without burning the body',
    portraitDirection: 'Cassidy holds a glowing remembered photograph',
  },
  'psychic-genius': {
    silhouette:
      'Still upright posture with a halo of suspended thought fragments',
    anatomy: 'Expressive eyes and an unmistakable asymmetric haircut',
    signatureProp: 'A deck of handwritten question cards',
    movement: 'Barely moves while surrounding objects reveal hidden patterns',
    transformation: 'Thought fragments arrange into branching visible diagrams',
    portraitDirection: 'Ezra studies a levitating puzzle with hands folded',
  },
  'accident-air': {
    silhouette:
      'Compact athletic pilot in a cropped flight jacket with a loose parachute harness',
    anatomy:
      'Wind-tossed short hair, lightning-scarred calves and a recognizable dimpled grin',
    signatureProp:
      'Two bright orange parachute steering toggles on a battered chest strap',
    movement:
      'Pip leaps into open air and arrests the fall with both boots inches above the floor',
    transformation:
      'Small spiral streams of clear air curl around her limbs without concealing her face',
    portraitDirection:
      'Pip catches a dropped helmet while hovering beside an airfield windsock',
  },
  'accident-water': {
    silhouette:
      'Tall swimmer with a long waterproof jacket and looping coils of water around her wrists',
    anatomy:
      'Wet dark hair, subtle cooling-pond markings along the collarbone and strong swimmer shoulders',
    signatureProp:
      'A dented metal cooling-pond sample canister clipped to a diving belt',
    movement:
      'Marisol plants her feet and draws a rolling wave upward through the pavement',
    transformation:
      'Water rises in transparent ribbons across her sleeves while her features remain unchanged',
    portraitDirection:
      'Marisol lifts water from a cracked city hydrant into a clear suspended arch',
  },
  'mutant-air': {
    silhouette:
      'Willowy young man in a long split coat with feathered forearms spreading like narrow wings',
    anatomy:
      'Fine dark feathers along both arms, light hollow-boned posture and pointed shoulder blades',
    signatureProp:
      'An oversized coat with reinforced slits concealing the feathered arms',
    movement:
      'Corvin launches sideways in one quick stroke and lands almost without sound',
    transformation:
      'Individual forearm feathers fan outward while the same face and body remain visible',
    portraitDirection:
      'Corvin folds his feathered arms around a frightened rooftop pigeon in the wind',
  },
  'mutant-water': {
    silhouette:
      'Broad-shouldered dockworker with a wet canvas coat and a narrow breathing collar',
    anatomy:
      'Visible gill slits behind both ears, webbed hands and salt-crusted hair at the temples',
    signatureProp:
      'A small portable saltwater mister clipped beside a fishing-boat key ring',
    movement:
      'Ilya slips low across slick stone and surfaces from water in one fluid movement',
    transformation:
      'Gills open visibly and thin sheets of seawater travel across his forearms',
    portraitDirection:
      'Ilya rests one webbed hand on a harbor bollard while checking the waterline',
  },
  'tech-air': {
    silhouette:
      'Lean drone racer in a compact micro-turbine wingsuit with two angled fabric fins',
    anatomy:
      'Human face behind an open flight visor, cropped hair and scarred mechanic knuckles',
    signatureProp:
      'Paired turbine control grips and an orange battery pack mounted on the suit waist',
    movement:
      'Jun-ho leans into a precise short thruster burst with both wings held level',
    transformation:
      'Mechanical fins unfold and turbine vanes spin without changing his human anatomy',
    portraitDirection:
      'Jun-ho repairs a palm-sized racing drone while his wingsuit rests half unfolded',
  },
  'tech-water': {
    silhouette:
      'Sturdy marine rescue diver with a streamlined blue diving rig and a clear pressure helmet',
    anatomy:
      'Visible human face through the glass, strong shoulders and weathered hands',
    signatureProp:
      'Brass rescue light and two flexible pressure hoses mounted to the diving harness',
    movement:
      'Nalani takes deliberate heavy steps then glides when the water jets engage',
    transformation:
      'Rescue thrusters unfold from the suit and release narrow controlled water streams',
    portraitDirection:
      'Nalani kneels by a pier ladder holding a rescue float beneath the suit lamp',
  },
  'magic-air': {
    silhouette:
      'Long-limbed singer in layered choir robes with a thin ring of storm cloud overhead',
    anatomy:
      'Angular human face, wind-loosened curls and ink-dark markings on both palms',
    signatureProp:
      'A tarnished silver tuning fork tucked into a weathered hymn book',
    movement:
      'Ambrose raises the tuning fork and turns in measured circles as air currents gather',
    transformation:
      'Cloud wisps spiral around his sleeves while the same facial features stay clear',
    portraitDirection:
      'Ambrose sings beside an open library window with rain curling upward outside',
  },
  'magic-water': {
    silhouette:
      'Slender street magician in a fitted waistcoat with a shallow silver basin at one hip',
    anatomy:
      'Recognizable narrow face, steady eyes and water-darkened fingertips',
    signatureProp:
      'A hand-hammered silver scrying bowl with a chipped rim and folding stand',
    movement:
      'Caspian steps around reflections on the ground without breaking their surface',
    transformation:
      'Liquid mirror reflections rise beside him without masking his body',
    portraitDirection:
      'Caspian holds the silver bowl at chest height as two clear reflections gather',
  },
  'alien-air': {
    silhouette:
      'Tall translucent vapor-bodied ambassador contained within an open atmospheric harness',
    anatomy:
      'Distinctive cloud-like facial arrangement and several long floating vapor tendrils',
    signatureProp:
      'A portable pressure-field collar with three amber atmospheric gauges',
    movement:
      'Quillon drifts above the floor while the vapor tendrils turn toward each speaker',
    transformation:
      'The cloud body spreads into a broad arc before condensing to the same outline',
    portraitDirection:
      'Quillon offers a small floating sphere of mist to a grounded city diplomat',
  },
  'alien-water': {
    silhouette:
      'Graceful ocean-world visitor with luminous fin fringes and a flowing translucent mantle',
    anatomy:
      'Nonhuman sea-bright eyes, delicate fin ridges and pearlescent patterned skin',
    signatureProp:
      'A spiral shell bracelet and sealed sea-glass vessel of water from home',
    movement:
      'Thessaly glides forward with slow undulating fin motions and a trailing water ribbon',
    transformation:
      'Bioluminescent fin edges brighten as nearby sea creatures gather around her',
    portraitDirection:
      'Thessaly kneels at the pier holding a tiny crab in cupped shimmering hands',
  },
  'psychic-air': {
    silhouette:
      'Androgynous levitating student in loose street clothes with hair hanging weightlessly',
    anatomy:
      'Recognizable soft facial features, floating hair strands and scuffed hands',
    signatureProp:
      'An old climbing cord looped neatly around a pair of worn high-top shoes',
    movement:
      'Avery rises vertically in careful small increments with shoes never touching the stair',
    transformation:
      'Loose clothing and nearby dust lift into a gentle gravityless halo',
    portraitDirection:
      'Avery hovers beside an apartment staircase holding groceries steady in midair',
  },
  'psychic-water': {
    silhouette:
      'Quiet lighthouse keeper in a wool coat with faint tide circles circling his shoulders',
    anatomy:
      'Soft expressive eyes, wind-chapped cheeks and distinctive wavy dark hair',
    signatureProp:
      'A small lighthouse pendant dangling beside a folded tide-chart notebook',
    movement:
      'Lior holds perfectly still while ripples expand across any nearby water',
    transformation:
      'Transparent rings of seawater echo his gestures without covering his face',
    portraitDirection:
      'Lior stands by a lighthouse window calming a stormy bowl of water with one hand',
  },
  'accident-earth': {
    silhouette:
      'Barrel-chested subway worker with a thick red beard and heavy work vest',
    anatomy:
      'Ruddy pale skin, shaved head and granite patches across knuckles and cheekbones',
    signatureProp: 'Scuffed tunnel helmet with a battery headlamp',
    movement:
      'Tug braces his shoulders beneath a shifting slab, then takes short grounded steps',
    transformation:
      'Granite plates expand along his forearms while his beard and face stay visible',
    portraitDirection:
      'Tug steadies a cracked tunnel arch while a miner steps through',
  },
  'accident-discipline': {
    silhouette:
      'Lean kendo practitioner in a fitted practice jacket and pleated trousers',
    anatomy:
      'Light brown skin, short black topknot and pale starburst scar on the left temple',
    signatureProp: 'A worn wooden practice sword with a wrapped grip',
    movement:
      'Kenji pivots on one foot while falling objects hang in his slowed perception',
    transformation:
      'Concentric time ripples surround his hands and unchanged face',
    portraitDirection:
      'Kenji catches a falling glass shard beside an academy practice mat',
  },
  'accident-birthright': {
    silhouette:
      'Tall slim heir with a broad ancestral cape fused along the upper spine',
    anatomy: 'Pale skin, slicked-back blond hair and narrow face',
    signatureProp: 'A tarnished family medal pinned to the cape clasp',
    movement:
      'Gus turns his back toward flying debris and spreads the cape across the exit',
    transformation:
      'The cape stiffens into protective folds around his familiar profile',
    portraitDirection:
      'Gus holds a rescue photograph beside the trophy-room lightning scars',
  },
  'accident-social': {
    silhouette:
      'Lanky busker in a patched stage jacket with a portable speaker strap',
    anatomy:
      'Pale freckled skin, shaggy dyed-green mullet and silver rings in both ears',
    signatureProp: 'A battered acoustic guitar with a hand-taped pickup',
    movement:
      'Fen rocks on their heels and lifts a chord toward the people nearby',
    transformation:
      'Colored sound waves pulse from the guitar and mouth while their face stays clear',
    portraitDirection:
      'Fen sings to a quiet audience on the broadcasting tower steps',
  },
  'mutant-earth': {
    silhouette:
      'Seven-and-a-half-foot-tall broad figure with massive mineral-plated shoulders',
    anatomy:
      'Deep brown skin, close-cropped natural hair and smooth slate-grey plates on cheeks and forearms',
    signatureProp: 'A reinforced masonry glove with a bright rescue strap',
    movement:
      'Hattie presses one palm to stone before lifting rubble with both arms',
    transformation:
      'Slate plates interlock across her shoulders as her recognizable face remains',
    portraitDirection:
      'Hattie kneels beside broken masonry listening for a heartbeat',
  },
  'mutant-discipline': {
    silhouette:
      'Poised dancer with exactly four arms, arranged as two separate pairs',
    anatomy:
      'Medium brown skin, long black braid, two upper arms and two lower arms with four hands total',
    signatureProp:
      'Four matching cloth wrist wraps embroidered by her grandmother',
    movement:
      'Asha rotates through classical dance steps, each pair of hands following a separate arc',
    transformation:
      'Four arms spread in a balanced protective gesture while her face and braid remain the same',
    portraitDirection:
      'Asha catches four practice balls, one in each hand, beside a dance mirror',
  },
  'mutant-birthright': {
    silhouette: 'Statuesque guardian with two enormous white feathered wings',
    anatomy:
      'Dark brown skin, high crown of silver-white braids and white wings folded at the back',
    signatureProp: 'An old family rescue crest mounted on a leather harness',
    movement:
      'Seraphine sweeps both wings forward to shelter people while maintaining stable footing',
    transformation:
      'The same wings open to full width, framing her recognizable face',
    portraitDirection:
      'Seraphine shelters a rain-soaked hospital entrance beneath one outstretched wing',
  },
  'mutant-social': {
    silhouette:
      'Relaxed young man with an easy smile and a fitted street jacket',
    anatomy:
      'Deep brown skin, neat high-top fade and small beige adhesive patch on the neck',
    signatureProp: 'A pocket notebook of names and independently agreed favors',
    movement:
      'Lucky stands with open palms and steps back to give others space',
    transformation:
      'Subtle amber vapor curls from his collar, leaving his appearance unchanged',
    portraitDirection:
      'Lucky sits across from two wary negotiators at a community center table',
  },
  'tech-earth': {
    silhouette:
      'Sturdy construction engineer seated in a compact walking excavator rig',
    anatomy:
      'Dark brown skin, short locs tied with a bandana and a small eyebrow scar',
    signatureProp:
      'A heavy articulated excavator arm and orange emergency stop pendant',
    movement:
      'Delphine steps the rig carefully across broken ground and lowers its bucket',
    transformation:
      'Hydraulic outriggers spread while her face stays visible in the open cockpit',
    portraitDirection:
      'Delphine checks a building support with a measuring rod from the rig',
  },
  'tech-discipline': {
    silhouette:
      'Athletic runner with two carbon-fiber running blades and a close-cut training jacket',
    anatomy:
      'Dark brown skin, shaved head, trimmed beard and bilateral below-knee prosthetics',
    signatureProp:
      'A compact prosthetic adjustment wrench clipped to the waist',
    movement:
      'Marcus compresses both running blades before a precise rooftop vault',
    transformation:
      'Mechanical spring assemblies flex and rebound while both prostheses and his face remain recognizable',
    portraitDirection:
      'Marcus adjusts a running blade at the community prosthetics clinic',
  },
  'tech-birthright': {
    silhouette:
      'Tall square-jawed heir in a polished industrial rescue exosuit',
    anatomy:
      'Pale skin, chestnut hair and tight anxious smile visible through an opened visor',
    signatureProp:
      'A Sterling Dynamics suit control cuff and worn liability folder',
    movement:
      'Bart lowers the suit into a braced stance before lifting damaged machinery',
    transformation:
      'Armor plating unfolds from the same suit around his visible human face',
    portraitDirection:
      'Bart inspects a dented gauntlet beside a stack of repair bills',
  },
  'tech-social': {
    silhouette:
      'Slender broadcaster wearing angular livestream glasses and a cropped utility coat',
    anatomy:
      'Tan skin, sleek black bob with bleached front streaks and a septum ring',
    signatureProp:
      'Glasses with a tiny side-mounted camera and palm-sized recording controller',
    movement:
      'Dani adjusts the camera angle, turning toward the people speaking',
    transformation:
      'Translucent video panels gather beside their glasses without obscuring their face',
    portraitDirection:
      'Dani holds a recording controller beside a community witness at a street corner',
  },
  'magic-earth': {
    silhouette:
      'Powerful elderly woman in a thick knitted coat beside a yellow rescue school bus',
    anatomy:
      'Rich brown skin, deep smile lines, silver hair braided into two high buns and formidable grin',
    signatureProp:
      'Two ancestral rune-stitching needles and a ball of thick colored yarn',
    movement:
      'Mavis knits with steady elbows as pavement folds into a protective shelter',
    transformation:
      'Luminous stitches spread across masonry while her hands and face remain human',
    portraitDirection:
      'Granny Mayhem stitches a miniature brick arch beside her armored yellow school bus',
  },
  'magic-discipline': {
    silhouette:
      'Tall lean martial mystic in layered training robes with an open waist sash',
    anatomy: 'Deep brown skin, shaved head and small iron rings along one ear',
    signatureProp: 'An old wooden training staff wrapped in worn cloth',
    movement:
      'Ada turns through a low deliberate staff form, leaving an open path for retreat',
    transformation:
      'Bands of luminous wards circle her stance without changing her body',
    portraitDirection:
      'Ada demonstrates a protective staff stance at the entrance to her shelter',
  },
  'magic-birthright': {
    silhouette:
      'Slender witch in a dark layered coat with a silver crescent pendant',
    anatomy:
      'Pale skin, long straight black hair, sharp face and dark plum lipstick',
    signatureProp: 'A weathered ancestral grimoire with metal corner fittings',
    movement: 'Isadora traces a ward above a doorstep while balancing the book',
    transformation:
      'Amber ancestral figures emerge from the book behind her unchanged face',
    portraitDirection:
      'Isadora draws a warm protective ward beside a steaming soup pot',
  },
  'magic-social': {
    silhouette:
      'Cabaret emcee in a fitted burgundy tailcoat and high polished shoes',
    anatomy:
      'Medium brown skin, thin mustache, neat black pompadour and one gold tooth',
    signatureProp:
      'A vintage microphone with a red velvet cable and crossroads token',
    movement:
      'Remy sweeps a hand across the stage while the audience follows the moving lights',
    transformation:
      'Shimmering theatrical doubles gather around his recognizable central figure',
    portraitDirection:
      'Remy holds the microphone beside the backstage evacuation door',
  },
  'alien-earth': {
    silhouette:
      'Broad heavy crystalline alien with angular stone shoulders and a solid upright posture',
    anatomy:
      'Dark grey crystalline stone body, purple quartz veins and glowing violet eyes',
    signatureProp: 'A small museum specimen tag kept on a separate cord',
    movement:
      'Kesh plants both feet as faceted crystal grows outward from his palms',
    transformation:
      'Quartz extensions form supports around his original stone body and glowing eyes',
    portraitDirection:
      'Kesh holds a newly grown crystal span above a flooded museum stair',
  },
  'alien-discipline': {
    silhouette:
      'Short stocky adult koala wanderer in a weathered coat with a compact sword harness',
    anatomy:
      'Round fluffy grey ears, charcoal button nose, amber eyes and compact paws',
    signatureProp:
      'A short sword with a wrapped grip and a sealed extradimensional oath token',
    movement:
      'Zuzu springs between narrow ledges and lands low with his sword held close',
    transformation:
      'Clockwork armor and portal-key lights surround the same round-eared koala body',
    portraitDirection:
      'Zuzu stands on a high-tech rooftop studying a sealed guild contract',
  },
  'alien-birthright': {
    silhouette:
      'Tall royal exile in a long mirrored travel coat with a narrow shoulder mantle',
    anatomy:
      'Pale silvery skin, long platinum hair, violet eyes and tiny forehead scales',
    signatureProp: 'A fractured royal hand mirror with a silver frame',
    movement:
      'Ysolde extends one arm to open a gateway and ushers travelers through with the other',
    transformation:
      'Royal gateway light unfurls behind her stable figure and scaled forehead',
    portraitDirection:
      'Ysolde holds the mirror beside refugees at the old lighthouse',
  },
  'alien-social': {
    silhouette:
      'Slim amber-chitin alien with a narrow hexagon-patterned head and two antennae',
    anatomy:
      'Smooth amber chitin skin, large compound eyes and short paired antennae',
    signatureProp:
      'A disconnected hive transmitter worn on a woven shoulder strap',
    movement:
      'Pellanor Six turns both antennae toward each speaker before joining a group rhythm',
    transformation:
      'Soft linked amber light connects nearby minds while their individual insectlike body remains',
    portraitDirection:
      'Pellanor Six sits beside a rescued civilian learning an ordinary two-person conversation',
  },
  'psychic-earth': {
    silhouette:
      'Stocky geology student in a weathered field vest and sturdy boots',
    anatomy: 'Warm brown skin, short wavy black hair and neat beard',
    signatureProp:
      'A leather geological sample pouch with a city-hall stone fragment',
    movement:
      'Rafa kneels and places his fingertips on the ground before following the remembered path',
    transformation:
      'Translucent historical impressions rise from touched stone around his unchanged body',
    portraitDirection:
      'Rafa listens with one hand against a cracked cornerstone',
  },
  'psychic-discipline': {
    silhouette:
      'Small compact martial artist in a neat library work jacket and flexible trousers',
    anatomy:
      'Light skin, sleek black bob with blunt bangs and calm narrow eyes',
    signatureProp: 'A cloth-bound martial-arts notebook tucked under one arm',
    movement:
      'Mei Lin steps aside before an incoming motion reaches her, then returns to a relaxed stance',
    transformation:
      'Faint overlapping predictive gestures appear around her recognizable profile',
    portraitDirection:
      'Mei Lin demonstrates a measured defensive step between library shelves',
  },
  'psychic-birthright': {
    silhouette:
      'Slight seer in layered pale garments with a long narrow observation shawl',
    anatomy:
      'Pale skin, long pale-blonde hair and faintly glowing milky white irises',
    signatureProp: 'A family prophecy notebook with a pressed silver leaf',
    movement:
      'Celestine pauses and reaches toward an image before the physical event arrives',
    transformation:
      'Translucent possible futures fan out behind her stable figure and white eyes',
    portraitDirection:
      'Celestine studies a reflected ballroom chandelier in a rain-streaked window',
  },
  'psychic-social': {
    silhouette:
      'Curvy student reporter with a colorful cardigan and oversized notebook satchel',
    anatomy: 'Deep brown skin, big round glasses and natural hair in two puffs',
    signatureProp:
      "A reporter's spiral notebook with a small pencil tucked into the binding",
    movement:
      'Juniper tilts her head toward a silent person and lowers her pencil to listen',
    transformation:
      'Soft visible thought fragments gather around her glasses while her face remains clear',
    portraitDirection:
      'Juniper sits at a newsroom desk with a closed notebook and a worried visitor',
  },
} satisfies Record<SignaturePowerId, IdentityVisualSignature>

export function visualSignatureFor(signature: SignaturePowerId) {
  identityFor(signature)
  return (
    IDENTITY_VISUAL_SIGNATURES[
      signature as keyof typeof IDENTITY_VISUAL_SIGNATURES
    ] ?? null
  )
}
