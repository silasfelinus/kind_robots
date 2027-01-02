// utils/livingPortrait/cast.ts
//
// The pose map for the living portraits. Every clip starts and ends on a named
// pose, and each pose is one approved still, so any clip that leaves a pose can
// follow any clip that arrives at it without a jump. "front" is the hub: every
// action leaves it and comes back to it.
//
// A slot is one drawing or clip to make:
//   still:<pose>   the drawing a pose is pinned to
//   loop:<name>    a clip that starts and ends on the same pose
//   move:<a>:<b>   a clip that travels from pose a to pose b

export const PORTRAIT_CAST = [
  'serendipity',
  'sabrina',
  'vivienne',
  'ruby',
] as const
export type PortraitWho = (typeof PORTRAIT_CAST)[number]

export const HUB_POSE = 'front'
export const BREATHE = 'loop:breathe'
export const TALK = 'loop:talk'

export type PortraitActionGroup = 'mood' | 'prop'

export type PortraitAction = {
  key: string
  label: string
  group: PortraitActionGroup
  pose: string
  holds: string[]
}

export type PortraitSlot = {
  key: string
  kind: 'still' | 'loop' | 'move'
  from: string
  to: string
  seconds: number
  motion: string
}

export type PortraitCharacter = {
  who: PortraitWho
  name: string
  mature: boolean
  temperament: string
  room: string
  calm: readonly [number, number]
  actions: PortraitAction[]
  slots: Record<string, PortraitSlot>
}

type MoodSpec = { key: string; label: string; face: string }
type PropSpec = {
  key: string
  label: string
  pose: string
  enter: string
  exit: string
  holds: { key: string; motion: string }[]
}
type CharacterSpec = {
  who: PortraitWho
  name: string
  mature?: boolean
  temperament: string
  room: string
  calm: readonly [number, number]
  glance: string
  sway: string
  moods: MoodSpec[]
  props: PropSpec[]
}

const SPECS: CharacterSpec[] = [
  {
    who: 'serendipity',
    name: 'Serendipity',
    temperament: 'Curious, quick and warm. She fidgets with an idea.',
    room: 'a round observatory at night, a brass telescope, star charts pinned to dark wood shelves, a green desk lamp and a tall window full of stars',
    calm: [2, 3],
    glance:
      'Something past the window catches her eye, she follows it with a small curious smile and looks back',
    sway: 'She shifts her weight, tucks a loose curl behind her ear and settles again',
    moods: [
      {
        key: 'delighted',
        label: 'Lights up with delight',
        face: 'a bright open smile, raised cheeks and shining eyes',
      },
      {
        key: 'amused',
        label: 'Holds back a laugh',
        face: 'lips pressed together over a laugh, one eyebrow up',
      },
      {
        key: 'surprised',
        label: 'Gets a surprise',
        face: 'wide eyes, lifted brows and softly parted lips',
      },
      {
        key: 'thinking',
        label: 'Thinks it over',
        face: 'eyes turned up and away, brows gently drawn together, one fingertip resting on her chin',
      },
      {
        key: 'tender',
        label: 'Softens',
        face: 'a small gentle smile, lowered lashes and her head tilted to one side',
      },
      {
        key: 'worried',
        label: 'Worries',
        face: 'inner brows raised, the corners of her mouth turned down and her shoulders drawn in',
      },
    ],
    props: [
      {
        key: 'book',
        label: 'Reads her star atlas',
        pose: 'holding a large open star atlas in both hands at chest height, thumbs on the pages, her eyes on the page',
        enter:
          'She reaches down, lifts a large star atlas into both hands, opens it and lowers her eyes to the page',
        exit: 'She closes the star atlas, lowers it out of sight and looks up again',
        holds: [
          {
            key: 'read',
            motion:
              'Her eyes travel along the lines of the page while she breathes, both hands steady on the book',
          },
          {
            key: 'page',
            motion:
              'She turns one page of the atlas from right to left with her fingertips and keeps reading',
          },
        ],
      },
      {
        key: 'nails',
        label: 'Checks a chipped nail',
        pose: 'holding one hand up in front of her with the fingers gently curled, studying a fingernail',
        enter:
          'She raises one hand in front of her, curls the fingers and studies a fingernail',
        exit: 'She gives up on the nail with a small shrug and lowers her hand',
        holds: [
          {
            key: 'nails',
            motion:
              'She turns her hand a little to catch the light and rubs at one nail with her thumb',
          },
        ],
      },
      {
        key: 'compact',
        label: 'Finds ink on her cheek in a compact',
        pose: 'holding a small round brass compact open at cheek height, looking into its mirror with interest',
        enter:
          'She brings up a small round brass compact, flips it open and looks into the mirror',
        exit: 'She snaps the compact shut, lowers it and looks up again',
        holds: [
          {
            key: 'compact',
            motion:
              'She tilts the compact, leans closer and wipes an ink smudge from her cheek with one fingertip',
          },
        ],
      },
      {
        key: 'tinker',
        label: 'Tunes a brass star finder',
        pose: 'holding a palm-sized brass star finder with small gears, one fingertip on its dial',
        enter:
          'She lifts a palm-sized brass star finder into view and sets one fingertip on its dial',
        exit: 'She nods at the star finder, lowers it out of sight and looks up again',
        holds: [
          {
            key: 'tinker',
            motion:
              'She turns the dial a click at a time and the little gears move under her fingertip',
          },
        ],
      },
      {
        key: 'tea',
        label: 'Drinks her tea',
        pose: 'holding a steaming teacup in both hands just below her chin',
        enter:
          'She lifts a steaming teacup in both hands until it rests just below her chin',
        exit: 'She lowers the teacup out of sight with a contented look and settles again',
        holds: [
          {
            key: 'tea',
            motion:
              'She blows softly across the cup, takes a small sip and lets the steam curl past her face',
          },
        ],
      },
    ],
  },
  {
    who: 'sabrina',
    name: 'Sabrina',
    mature: true,
    temperament: 'Theatrical and sly. She plays to an audience of one.',
    room: 'a cabaret dressing room, a mirror ringed with warm bulbs, burgundy velvet curtains, feathered costumes on a rail and roses in a glass vase',
    calm: [1, 2],
    glance:
      'She looks sidelong toward the curtain, hears her cue and turns back with a knowing look',
    sway: 'She rolls one shoulder, tips her chin up and lets her hair settle',
    moods: [
      {
        key: 'knowing',
        label: 'Gives a knowing look',
        face: 'a slow crooked smile, lowered lids and one arched eyebrow',
      },
      {
        key: 'laughing',
        label: 'Laughs out loud',
        face: 'head tipped back in an open laugh, eyes crinkled',
      },
      {
        key: 'shocked',
        label: 'Plays shocked',
        face: 'mouth open in mock outrage, brows high, one hand spread on her collarbone',
      },
      {
        key: 'scheming',
        label: 'Plots something',
        face: 'eyes narrowed and turned aside, a small closed smile',
      },
      {
        key: 'bored',
        label: 'Gets bored',
        face: 'heavy eyelids, cheek resting on one hand, mouth pulled to one side',
      },
      {
        key: 'wistful',
        label: 'Drifts off somewhere',
        face: 'a faraway look past the viewer, lips softly closed, brows relaxed',
      },
    ],
    props: [
      {
        key: 'book',
        label: 'Devours a paperback romance',
        pose: 'holding a small worn paperback open in one hand at chest height, the other hand resting on its edge, her eyes on the page',
        enter:
          'She plucks a small worn paperback from beside her, thumbs it open in one hand and lowers her eyes to the page',
        exit: 'She claps the paperback shut, drops it out of sight and looks up as if nothing happened',
        holds: [
          {
            key: 'read',
            motion:
              'Her eyes race along the page and her eyebrows climb as the story gets good',
          },
          {
            key: 'page',
            motion:
              'She flips one page with her gloved thumb and leans in to read',
          },
        ],
      },
      {
        key: 'nails',
        label: 'Admires her nails, gloves and all',
        pose: 'holding one gloved hand out at arm’s length with the fingers fanned, admiring her own fingertips',
        enter:
          'She stretches one gloved hand out in front of her, fans the fingers and admires her fingertips',
        exit: 'She wiggles her fingers, satisfied, and lowers her hand',
        holds: [
          {
            key: 'nails',
            motion:
              'She tilts her fanned gloved fingers in the light, then blows lightly across the tips as if the polish were wet',
          },
        ],
      },
      {
        key: 'compact',
        label: 'Touches up in her compact',
        pose: 'holding a gold compact open at cheek height in one hand, looking into its mirror with her chin raised',
        enter:
          'She brings up a gold compact, flicks it open with her thumb and raises her chin to the mirror',
        exit: 'She winks at the mirror, snaps the compact shut and lowers it',
        holds: [
          {
            key: 'compact',
            motion:
              'She turns her face from side to side in the mirror and dabs powder on her nose',
          },
        ],
      },
      {
        key: 'cards',
        label: 'Fans a deck of cards',
        pose: 'holding a fan of playing cards spread in one hand beside her face, backs toward the viewer',
        enter:
          'She slides a deck of cards into view and sweeps it open into a fan beside her face',
        exit: 'She folds the fan shut in one motion and makes the deck vanish below',
        holds: [
          {
            key: 'cards',
            motion:
              'She peeks over the fan of cards, closes it slightly and opens it again with one thumb',
          },
        ],
      },
      {
        key: 'toast',
        label: 'Raises a glass',
        pose: 'holding a wide stemmed glass of sparkling drink at shoulder height',
        enter:
          'She lifts a wide stemmed glass of sparkling drink to shoulder height',
        exit: 'She lowers the glass out of sight and settles with a pleased look',
        holds: [
          {
            key: 'toast',
            motion:
              'She swirls the glass, tips it toward the viewer and takes one small sip while bubbles rise',
          },
        ],
      },
    ],
  },
  {
    who: 'vivienne',
    name: 'Vivienne',
    temperament: 'Composed and dry. She moves once, and means it.',
    room: 'a moonlit private library, black carved shelves, violet stained glass, silver candlesticks and a high-backed velvet chair',
    calm: [3, 4],
    glance:
      'Her eyes alone slide toward a sound in the dark, rest there and return',
    sway: 'She lifts her chin, smooths one lapel with two fingers and is still again',
    moods: [
      {
        key: 'pleased',
        label: 'Allows herself a smile',
        face: 'a slow closed smile that reaches her eyes',
      },
      {
        key: 'skeptical',
        label: 'Is not convinced',
        face: 'one eyebrow raised high, lips pursed to one side',
      },
      {
        key: 'intrigued',
        label: 'Becomes intrigued',
        face: 'head lowered slightly, eyes fixed on the viewer, lips just parted',
      },
      {
        key: 'displeased',
        label: 'Disapproves',
        face: 'a level cold look, brows low and mouth straight',
      },
      {
        key: 'moved',
        label: 'Is quietly moved',
        face: 'softened eyes, lowered lashes and a faint trembling smile',
      },
      {
        key: 'startled',
        label: 'Is startled, briefly',
        face: 'eyes wide and one hand lifted to her pendant',
      },
    ],
    props: [
      {
        key: 'book',
        label: 'Reads an old leather book',
        pose: 'holding an old leather book open in both hands at chest height, a ribbon hanging from it, her eyes on the page',
        enter:
          'She draws an old leather book from beside her, opens it at the ribbon and lowers her eyes to the page',
        exit: 'She lays the ribbon in place, closes the book and lowers it out of sight',
        holds: [
          {
            key: 'read',
            motion:
              'Only her eyes move along the lines, and the candlelight shifts on her face',
          },
          {
            key: 'page',
            motion:
              'She turns one heavy page with a single finger and continues reading',
          },
        ],
      },
      {
        key: 'nails',
        label: 'Inspects her dark nails',
        pose: 'holding one hand before her with the back of the hand toward her face, inspecting long dark nails',
        enter:
          'She raises one hand with the back of it toward her face and inspects her long dark nails',
        exit: 'She finds them perfect, and lowers her hand without hurry',
        holds: [
          {
            key: 'nails',
            motion:
              'Her fingers ripple slowly one after another and her rings catch the light',
          },
        ],
      },
      {
        key: 'compact',
        label: 'Consults a silver compact',
        pose: 'holding an engraved silver compact open at eye level in one hand, regarding herself in its mirror',
        enter:
          'She raises an engraved silver compact, opens it with one thumb and regards herself',
        exit: 'She closes the compact with a soft click and lowers it',
        holds: [
          {
            key: 'compact',
            motion:
              'She regards her reflection, corrects one strand of her fringe and approves',
          },
        ],
      },
      {
        key: 'letter',
        label: 'Opens a sealed letter',
        pose: 'holding an unfolded letter in both hands, a broken violet wax seal at its edge',
        enter:
          'She brings up a sealed letter, breaks the violet wax and unfolds the page',
        exit: 'She folds the letter along its creases and tucks it out of sight',
        holds: [
          {
            key: 'letter',
            motion:
              'Her eyes move down the letter and one corner of her mouth lifts at a line she likes',
          },
        ],
      },
      {
        key: 'tablet',
        label: 'Reviews her tablet',
        pose: 'holding a slim dark tablet in the crook of one arm, one fingertip resting on its glass, its glow on her face',
        enter:
          'She lifts a slim dark tablet into the crook of her arm and its glow lights her face',
        exit: 'She dims the tablet and lowers it out of sight',
        holds: [
          {
            key: 'tablet',
            motion:
              'She draws one fingertip slowly down the glass, pauses and taps once',
          },
        ],
      },
    ],
  },
  {
    who: 'ruby',
    name: 'Ruby',
    temperament: 'Sunny, cheeky and never quite still.',
    room: 'a roadside diner garage at golden hour, a glowing jukebox, a red convertible behind the counter, chrome stools and enamel signs',
    calm: [1, 3],
    glance:
      'She spots someone she knows outside, grins, gives a tiny nod and turns back',
    sway: 'She bounces once on her heels to the jukebox, curls swinging, and settles',
    moods: [
      {
        key: 'beaming',
        label: 'Beams',
        face: 'a huge toothy grin, freckled cheeks lifted, eyes nearly closed',
      },
      {
        key: 'winking',
        label: 'Winks',
        face: 'one eye closed in a wink, mouth in a lopsided grin',
      },
      {
        key: 'gasping',
        label: 'Gasps at good gossip',
        face: 'mouth in a round gasp, eyes wide, one hand hovering by her cheek',
      },
      {
        key: 'pouting',
        label: 'Pouts',
        face: 'lower lip pushed out, brows raised in the middle, looking up through her lashes',
      },
      {
        key: 'determined',
        label: 'Gets determined',
        face: 'jaw set, brows low, a confident half smile',
      },
      {
        key: 'bashful',
        label: 'Turns bashful',
        face: 'pink cheeks, eyes lowered to one side and a shy smile',
      },
    ],
    props: [
      {
        key: 'book',
        label: 'Studies a motor manual',
        pose: 'holding a grease-marked motor manual open in both hands at chest height, a pencil behind one ear, her eyes on the page',
        enter:
          'She grabs a grease-marked motor manual, opens it in both hands and lowers her eyes to the page',
        exit: 'She slaps the manual shut, sets it down out of sight and grins up again',
        holds: [
          {
            key: 'read',
            motion:
              'She follows a diagram with her eyes, chewing her lip, then nods along',
          },
          {
            key: 'page',
            motion:
              'She flips one page over with her thumb and tilts her head at the next diagram',
          },
        ],
      },
      {
        key: 'nails',
        label: 'Buffs her nails on her collar',
        pose: 'one hand raised to her collar with the fingers curled, looking down at her nails with pride',
        enter:
          'She raises one hand, breathes on her curled fingers and brings them to her collar',
        exit: 'She shows the nails off with a flick of her hand and lowers it',
        holds: [
          {
            key: 'nails',
            motion:
              'She buffs her nails on her collar, checks the shine and buffs them again',
          },
        ],
      },
      {
        key: 'compact',
        label: 'Fixes her lipstick in a compact',
        pose: 'holding a red enamel compact open at cheek height, leaning toward its mirror with her lips pursed',
        enter:
          'She pops open a red enamel compact at cheek height and leans toward the mirror',
        exit: 'She blows the mirror a kiss, clicks the compact shut and lowers it',
        holds: [
          {
            key: 'compact',
            motion:
              'She presses her lips together, checks each corner with a fingertip and pats her bow',
          },
        ],
      },
      {
        key: 'record',
        label: 'Picks out a record',
        pose: 'holding a shiny black vinyl record by its edges in both hands at chest height',
        enter:
          'She slides a shiny black vinyl record from its sleeve and holds it up by the edges',
        exit: 'She sets the record down out of sight and starts to nod to the beat',
        holds: [
          {
            key: 'record',
            motion:
              'She tilts the record so light runs around the grooves and blows away a speck of dust',
          },
        ],
      },
      {
        key: 'milkshake',
        label: 'Sips a milkshake',
        pose: 'holding a tall frosted milkshake glass with a striped straw just below her chin',
        enter:
          'She slides a tall frosted milkshake glass into view and lifts it to just below her chin',
        exit: 'She lowers the milkshake out of sight and wipes her lip with one knuckle',
        holds: [
          {
            key: 'milkshake',
            motion:
              'She takes a long sip through the striped straw and hums happily with her cheeks drawn in',
          },
        ],
      },
    ],
  },
]

function slot(
  kind: PortraitSlot['kind'],
  key: string,
  from: string,
  to: string,
  seconds: number,
  motion: string,
): PortraitSlot {
  return { key, kind, from, to, seconds, motion }
}

function build(spec: CharacterSpec): PortraitCharacter {
  const rows: PortraitSlot[] = [
    slot(
      'still',
      'still:' + HUB_POSE,
      HUB_POSE,
      HUB_POSE,
      0,
      'facing the viewer at a slight angle, shown from the hips up, shoulders relaxed, both hands lowered, relaxed and holding nothing, lips closed in a calm friendly expression',
    ),
    slot(
      'loop',
      BREATHE,
      HUB_POSE,
      HUB_POSE,
      4,
      'She breathes in and out once, her chest and shoulders rising and falling gently, and blinks softly with her lips closed',
    ),
    slot('loop', 'loop:glance', HUB_POSE, HUB_POSE, 4, spec.glance),
    slot('loop', 'loop:sway', HUB_POSE, HUB_POSE, 4, spec.sway),
    slot(
      'loop',
      TALK,
      HUB_POSE,
      HUB_POSE,
      4,
      'She talks to the viewer in an easy conversational way, lips and jaw moving naturally, with small nods and one small gesture, and closes her lips at the end',
    ),
  ]
  const actions: PortraitAction[] = []

  for (const mood of spec.moods) {
    rows.push(
      slot('still', 'still:' + mood.key, mood.key, mood.key, 0, mood.face),
      slot(
        'move',
        moveKey(HUB_POSE, mood.key),
        HUB_POSE,
        mood.key,
        2,
        'Her expression changes naturally into ' + mood.face,
      ),
      slot(
        'loop',
        'loop:' + mood.key,
        mood.key,
        mood.key,
        3,
        'She holds the feeling with small natural movements of her eyes and brows, breathes and blinks once',
      ),
      slot(
        'move',
        moveKey(mood.key, HUB_POSE),
        mood.key,
        HUB_POSE,
        2,
        'The feeling passes and her face and shoulders ease back to calm',
      ),
    )
    actions.push({
      key: mood.key,
      label: mood.label,
      group: 'mood',
      pose: mood.key,
      holds: ['loop:' + mood.key],
    })
  }

  for (const prop of spec.props) {
    rows.push(
      slot('still', 'still:' + prop.key, prop.key, prop.key, 0, prop.pose),
      slot(
        'move',
        moveKey(HUB_POSE, prop.key),
        HUB_POSE,
        prop.key,
        3,
        prop.enter,
      ),
      ...prop.holds.map((hold) =>
        slot('loop', 'loop:' + hold.key, prop.key, prop.key, 4, hold.motion),
      ),
      slot(
        'move',
        moveKey(prop.key, HUB_POSE),
        prop.key,
        HUB_POSE,
        3,
        prop.exit,
      ),
    )
    actions.push({
      key: prop.key,
      label: prop.label,
      group: 'prop',
      pose: prop.key,
      holds: prop.holds.map((hold) => 'loop:' + hold.key),
    })
  }

  return {
    who: spec.who,
    name: spec.name,
    mature: spec.mature === true,
    temperament: spec.temperament,
    room: spec.room,
    calm: spec.calm,
    actions,
    slots: Object.fromEntries(rows.map((row) => [row.key, row])),
  }
}

export function moveKey(from: string, to: string) {
  return 'move:' + from + ':' + to
}

export const LIVING_PORTRAITS = Object.fromEntries(
  SPECS.map((spec) => [spec.who, build(spec)]),
) as Record<PortraitWho, PortraitCharacter>

export function parsePortraitWho(value: unknown): PortraitWho | null {
  return PORTRAIT_CAST.find((who) => who === value) ?? null
}

export function portraitSlot(who: PortraitWho, key: unknown) {
  const { slots } = LIVING_PORTRAITS[who]
  return typeof key === 'string' && Object.hasOwn(slots, key)
    ? (slots[key] ?? null)
    : null
}

/** The clips that play one action, in order: in, hold, out. */
export function actionClips(action: PortraitAction): string[] {
  return [
    moveKey(HUB_POSE, action.pose),
    ...action.holds,
    moveKey(action.pose, HUB_POSE),
  ]
}

/** What a slot is drawn from, so a clip waits for both of its poses. */
export function slotNeeds(entry: PortraitSlot): string[] {
  if (entry.kind === 'still')
    return entry.to === HUB_POSE ? [] : ['still:' + HUB_POSE]
  return [...new Set(['still:' + entry.from, 'still:' + entry.to])]
}
