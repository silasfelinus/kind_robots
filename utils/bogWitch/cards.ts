// The thirty-six cards. Words and numbers live here and nowhere else: `{...}` in
// a text is filled from the card's own effect, so a rebalanced card can't
// disagree with itself, and no picture ever has either painted into it.
import type { Category, Cost, DraftCard, Ingredient } from './types'
import { BASIC_INGREDIENTS } from './types'

export const CARDS: readonly DraftCard[] = [
  {
    id: 'his-royal-toadness',
    name: 'His Royal Toadness',
    category: 'familiar',
    theme: 'toad',
    cost: { needs: { toad: 2 } },
    effect: { kind: 'firstCountsTwice', ingredient: 'toad' },
    text: 'The first toad you gather each night counts as two.',
    flavor: 'He has never ruled anything. Nobody has had the heart to say so.',
    picture:
      'An enormous, sour-faced toad in a slightly too small golden crown, enthroned on a lily pad, being fanned with a reed by a much smaller frog.',
  },
  {
    id: 'the-dramatic-opossum',
    name: 'The Dramatic Opossum',
    category: 'familiar',
    cost: { needs: { bogweed: 2, bone: 1 } },
    effect: { kind: 'nineLives', renown: 3 },
    text: 'Once per game, survive a Bogburst and keep half your ingredients. Gain {renown} Renown for the performance.',
    flavor: 'Has died four hundred times. The reviews keep getting better.',
    picture:
      'An opossum in a velvet cape, collapsed on a mossy log with one paw to its brow, peeking with one eye to see who is watching.',
  },
  {
    id: 'the-hat-that-knows-too-much',
    name: 'The Hat That Knows Too Much',
    category: 'familiar',
    cost: { needs: { bone: 1, wisp: 1 } },
    effect: { kind: 'peek' },
    text: 'Once each night, peek at the next foraging card before you decide.',
    flavor: 'It knows what you did. It also knows what you are about to do.',
    picture:
      'A tall crooked witch hat standing up on its own brim like legs, many small knowing eyes half open in its folds, a wisp glowing at the tip.',
  },
  {
    id: 'the-toad-of-a-thousand-faces',
    name: 'The Toad of a Thousand Faces',
    category: 'familiar',
    theme: 'toad',
    cost: { needs: { toad: 2, bone: 1 } },
    effect: { kind: 'toadsAreWild' },
    text: 'Your toads count as any ingredient.',
    flavor: 'Nine hundred and ninety-eight of them are toads.',
    picture:
      'A theatrical toad surrounded by its own collection of papier-mache masks, holding up a very unconvincing mushroom mask.',
  },
  {
    id: 'the-toad-choir',
    name: 'The Toad Choir',
    category: 'familiar',
    theme: 'toad',
    cost: { needs: { toad: 2, bogweed: 1 } },
    effect: { kind: 'toadChoir', each: 1, most: 3 },
    text: 'When you keep a harvest, gain {each} Renown for each toad in it, up to {most}.',
    flavor: 'They know one song. It is about flies. It has eleven verses.',
    picture:
      'A tiered choir of toads of every size on a rotten stump, mouths wide open, led by a very serious toad with a twig baton.',
  },
  {
    id: 'toadstool-attorney-at-bog',
    name: 'Toadstool, Attorney at Bog',
    category: 'familiar',
    theme: 'toad',
    cost: { needs: { mushroom: 2 } },
    effect: { kind: 'firstCountsTwice', ingredient: 'mushroom' },
    text: 'The first mushroom you gather each night counts as two.',
    flavor: 'Bills by the hour. Cannot read a clock.',
    picture:
      'A portly toad with a red-capped mushroom growing out of its head like a judge’s wig, in a waistcoat, behind a stack of damp legal papers.',
  },
  {
    id: 'the-crow-who-told-you-so',
    name: 'The Crow Who Told You So',
    category: 'familiar',
    cost: { needs: { bone: 1, mushroom: 1 } },
    effect: { kind: 'gloat', renown: 2 },
    text: 'Whenever a rival Bogbursts, gain {renown} Renown.',
    flavor: 'It did tell you so. It told everyone else first.',
    picture:
      'A smug crow in tiny spectacles leaning on a crooked signpost, wing raised mid-lecture, swamp smoke rising behind it.',
  },
  {
    id: 'an-extremely-rude-goose',
    name: 'An Extremely Rude Goose',
    category: 'familiar',
    cost: { needs: { bogweed: 2 } },
    effect: { kind: 'hexProof', renown: 2 },
    text: 'Hexes played on you do nothing, and each one gains you {renown} Renown.',
    flavor: 'Magic slides off it. So does criticism.',
    picture:
      'A muddy white goose mid-hiss with neck stretched out, a purple curse bouncing off its chest, a stolen witch’s ribbon in its beak.',
  },
  {
    id: 'the-moss-that-followed-you-home',
    name: 'The Moss That Followed You Home',
    category: 'familiar',
    cost: { needs: { bogweed: 1, mushroom: 1 } },
    effect: { kind: 'startWith', ingredient: 'bogweed', count: 1 },
    text: 'Start each night with {count} bogweed already in your harvest.',
    flavor: 'You fed it once. Now it has opinions about the curtains.',
    picture:
      'A shaggy, dog-shaped heap of moss with two hopeful eyes sitting on a cottage doorstep, a trail of green footprints behind it.',
  },
  {
    id: 'the-newt-who-does-the-books',
    name: 'The Newt Who Does the Books',
    category: 'familiar',
    cost: { needs: { mushroom: 1, bogweed: 1, bone: 1 } },
    effect: { kind: 'richStew', renown: 1 },
    text: 'Whenever you make a stew, gain {renown} more Renown.',
    flavor: 'Two sets of books. Both of them are wet.',
    picture:
      'A prim newt with sleeve garters and an abacus of snail shells, balancing a swollen ledger on a barrel by candlelight.',
  },
  {
    id: 'the-eel-with-poor-judgment',
    name: 'The Eel With Poor Judgment',
    category: 'familiar',
    cost: { needs: { toad: 1, bone: 1 } },
    effect: { kind: 'daring', renown: 2 },
    text: 'When you keep a harvest with two curses, gain {renown} Renown.',
    flavor: 'Every plan it has ever had began with the word “technically.”',
    picture:
      'A grinning eel looping out of black water between two glowing eyes, wearing a dented bucket as a helmet.',
  },
  {
    id: 'the-cauldron-that-hums',
    name: 'The Cauldron That Hums',
    category: 'familiar',
    cost: { needs: { mushroom: 1, toad: 1, bogweed: 1 } },
    effect: { kind: 'cheapPotions', less: 1 },
    text: 'Your potions cost {less} ingredient less.',
    flavor: 'It only knows the one tune. It is about you.',
    picture:
      'A pot-bellied iron cauldron with a contented face in its rust, waddling on three stubby legs, musical bubbles rising from it.',
  },
  {
    id: 'a-cat-of-several-grudges',
    name: 'A Cat of Several Grudges',
    category: 'familiar',
    cost: { needs: { bone: 1, bogweed: 1 } },
    effect: { kind: 'petAndPetty', renown: 2 },
    text: 'Whenever you play a hex, gain {renown} more Renown.',
    flavor: 'She keeps a list. You have just been moved up it.',
    picture:
      'A scruffy one-eared black cat on a fence post, sharpening a claw against a long scroll of names, most of them crossed out.',
  },
  {
    id: 'moonshine-of-the-damned',
    name: 'Moonshine of the Damned',
    category: 'potion',
    cost: { needs: { mushroom: 2, wisp: 1 } },
    effect: { kind: 'withTwoCurses', renown: 5, bonus: 2 },
    text: 'Gain {renown} Renown. Gain {bonus} more if you stopped foraging with two curses.',
    flavor: 'Aged for one hundred years, or since Tuesday.',
    picture:
      'A round bottle of glowing violet liquor with a captured crescent moon floating in it, a small ghost passed out beside the cork.',
  },
  {
    id: 'extremely-questionable-tea',
    name: 'Extremely Questionable Tea',
    category: 'potion',
    cost: { different: 3 },
    effect: { kind: 'plain', renown: 4 },
    text: 'Gain {renown} Renown. No questions asked.',
    flavor: 'Steep for four minutes. Do not make eye contact.',
    picture:
      'A cracked bone-china teacup with a single suspicious eye floating in it, steam curling into question marks of smoke.',
  },
  {
    id: 'bone-broth-of-the-ancients',
    name: 'Bone Broth of the Ancients',
    category: 'potion',
    cost: { needs: { bone: 3 } },
    effect: { kind: 'plain', renown: 6 },
    text: 'Gain {renown} Renown.',
    flavor: 'The Ancients have asked for it back.',
    picture:
      'A great steaming pot with a polite skeletal hand reaching out over the rim, holding an empty bowl.',
  },
  {
    id: 'grandmothers-regret',
    name: 'Grandmother’s Regret',
    category: 'potion',
    cost: { needs: { mushroom: 1, bone: 1 } },
    effect: { kind: 'ifTrailing', renown: 3, bonus: 2 },
    text: 'Gain {renown} Renown. Gain {bonus} more if no witch has less Renown than you.',
    flavor: 'She regrets nothing. That is the problem with the recipe.',
    picture:
      'A dusty heirloom decanter with a sour old woman’s portrait on it, the portrait clearly scowling at whoever pours.',
  },
  {
    id: 'elixir-of-staying-up-late',
    name: 'Elixir of Staying Up Late',
    category: 'potion',
    cost: { needs: { mushroom: 3 } },
    effect: { kind: 'perNight', renown: 2 },
    text: 'Gain {renown} Renown, and 1 more for every night so far.',
    flavor: 'Warning: contains tomorrow.',
    picture:
      'A jittery bottle with wide bloodshot eyes on its label, vibrating so hard the candle beside it has fallen over.',
  },
  {
    id: 'love-potion-slightly-off',
    name: 'Love Potion, Slightly Off',
    category: 'potion',
    cost: { needs: { toad: 1, bogweed: 1 } },
    effect: { kind: 'perFamiliar', renown: 2, each: 1 },
    text: 'Gain {renown} Renown, and {each} more for each of your familiars.',
    flavor: 'He will love you forever. He is a heron.',
    picture:
      'A heart-shaped pink bottle gone green at the edges, with a besotted heron gazing at it over a wilted bouquet of reeds.',
  },
  {
    id: 'eau-de-bog',
    name: 'Eau de Bog',
    category: 'potion',
    cost: { needs: { bogweed: 2 } },
    effect: { kind: 'ifStoppedFirst', renown: 3, bonus: 3 },
    text: 'Gain {renown} Renown. Gain {bonus} more if you stopped foraging first tonight.',
    flavor: 'Notes of peat, bravery and an earlier cow.',
    picture:
      'An elegant perfume bottle with a rubber squeeze bulb, sunk to its shoulders in mud, a wilting dragonfly on the stopper.',
  },
  {
    id: 'liquid-courage',
    name: 'Liquid Courage',
    category: 'potion',
    cost: { needs: { toad: 2 } },
    effect: { kind: 'perBanked', renown: 1, most: 8 },
    text: 'Gain {renown} Renown for each ingredient you kept tonight, up to {most}.',
    flavor: 'The liquid is brave. You are merely near it.',
    picture:
      'A battered tankard with its fists up, foam like a wild mane, squaring off against its own reflection in the water.',
  },
  {
    id: 'soup-of-consequence',
    name: 'Soup of Consequence',
    category: 'potion',
    cost: { any: 6 },
    effect: { kind: 'plain', renown: 7 },
    text: 'Gain {renown} Renown.',
    flavor: 'Everything goes in. Something comes out. We do not discuss it.',
    picture:
      'An overfull tureen of thick green soup with boots, bones and mushrooms surfacing, a ladle standing upright without help.',
  },
  {
    id: 'a-bottled-argument',
    name: 'A Bottled Argument',
    category: 'potion',
    cost: { needs: { bone: 1, toad: 1, mushroom: 1 } },
    effect: { kind: 'fromEachRival', renown: 3, each: 1 },
    text: 'Gain {renown} Renown, then take {each} from each rival.',
    flavor: 'Shake well. It was already shaking.',
    picture:
      'A corked bottle with two furious little storm clouds inside shouting at each other, cracks running up the glass.',
  },
  {
    id: 'cordial-of-four-regrets',
    name: 'Cordial of Four Regrets',
    category: 'potion',
    cost: { different: 4 },
    effect: { kind: 'plain', renown: 6 },
    text: 'Gain {renown} Renown.',
    flavor: 'The fifth regret is drinking it.',
    picture:
      'A crystal decanter of four unmixed layers, each layer holding a tiny sighing face, on a tray with four mismatched glasses.',
  },
  {
    id: 'perfectly-good-swamp-water',
    name: 'Perfectly Good Swamp Water',
    category: 'potion',
    cost: { any: 2 },
    effect: { kind: 'plain', renown: 2 },
    text: 'Gain {renown} Renown.',
    flavor: 'It is water. Two of those four words are lies.',
    picture:
      'A smudged jam jar of murky water with a tadpole giving an encouraging thumbs-up, a handwritten-looking blank label peeling off.',
  },
  {
    id: 'obsession-bottled',
    name: 'Obsession, Bottled',
    category: 'potion',
    cost: { same: 4 },
    effect: { kind: 'plain', renown: 7 },
    text: 'Gain {renown} Renown.',
    flavor: 'One note. The same note. Listen. There it is again.',
    picture:
      'A tall bottle packed with row upon row of identical tiny mushrooms, all facing the viewer, one of them winking.',
  },
  {
    id: 'the-inconvenient-boot',
    name: 'The Inconvenient Boot',
    category: 'hex',
    cost: { needs: { bone: 1, bogweed: 1 } },
    effect: { kind: 'loseFirst' },
    text: 'A rival must throw away the first ingredient they gather next night.',
    flavor: 'It is always the left one. It is always full.',
    picture:
      'A huge waterlogged left boot stomping down out of the fog by itself, laces flailing, bog water pouring from the top.',
  },
  {
    id: 'sticky-fingers',
    name: 'Sticky Fingers of the Deceased',
    category: 'hex',
    cost: { needs: { bone: 2 } },
    effect: { kind: 'steal', renown: 2 },
    text: 'Take {renown} Renown from a rival.',
    flavor: 'He was a pickpocket in life, too. He has improved.',
    picture:
      'A skeletal hand creeping out of a grave-dirt sleeve on its fingertips, dragging a glittering medal by the ribbon.',
  },
  {
    id: 'eyes-in-the-duckweed',
    name: 'Eyes in the Duckweed',
    category: 'hex',
    cost: { needs: { bone: 1, mushroom: 1 } },
    effect: { kind: 'startCursed' },
    text: 'A rival starts next night with one curse.',
    flavor: 'They only want to watch. That is what is wrong with it.',
    picture:
      'A still green pond surface with dozens of pale eyes opening among the duckweed, all looking at the same spot.',
  },
  {
    id: 'the-very-slow-queue',
    name: 'The Very Slow Queue',
    category: 'hex',
    cost: { needs: { bogweed: 1, mushroom: 1 } },
    effect: { kind: 'draftLast' },
    text: 'A rival drafts last next night, however early they stop.',
    flavor: 'You are number four hundred. Now serving: number three.',
    picture:
      'A line of patient snails with little parcels winding away into the mist toward one tiny lit window with its shutter closing.',
  },
  {
    id: 'something-in-the-pot',
    name: 'Something in the Pot',
    category: 'hex',
    cost: { needs: { toad: 1, mushroom: 1 } },
    effect: { kind: 'weakPotion', less: 4 },
    text: 'A rival’s first potion next night scores {less} Renown less.',
    flavor: 'It is not poison. It is worse. It is a hair.',
    picture:
      'A rival’s cauldron seen from above with one long grey hair curling across the surface of a perfect golden brew.',
  },
  {
    id: 'butterfingers',
    name: 'A Case of the Butterfingers',
    category: 'hex',
    cost: { needs: { toad: 1, bogweed: 1 } },
    effect: { kind: 'spill', count: 2 },
    text: 'When a rival next keeps a harvest, they drop {count} ingredients back in the bog.',
    flavor: 'The butter is real. So, sadly, are the fingers.',
    picture:
      'Two warty hands glistening with melted butter, fumbling mushrooms and toads that leap in every direction.',
  },
  {
    id: 'the-familiars-union',
    name: 'The Familiars’ Union',
    category: 'hex',
    cost: { needs: { toad: 1, bone: 1 } },
    effect: { kind: 'familiarsRest' },
    text: 'A rival’s familiars do nothing next night.',
    flavor: 'What do they want? Fewer newts. When do they want it? Dusk.',
    picture:
      'A picket line of familiars, a toad, a crow and a cat, marching with blank wooden placards around a cold cauldron.',
  },
  {
    id: 'somebody-elses-problem',
    name: 'Somebody Else’s Problem',
    category: 'hex',
    cost: { needs: { bogweed: 2 } },
    effect: { kind: 'handOverCurse' },
    text: 'Your first curse next night goes to a rival instead. It can’t be their third.',
    flavor: 'Gift-wrapped. No receipt.',
    picture:
      'A glaring purple curse stuffed into a gift box with a crooked bow, being nudged across a doorstep with a broom.',
  },
  {
    id: 'go-on-one-more',
    name: 'Go On, One More',
    category: 'hex',
    cost: { needs: { mushroom: 2 } },
    effect: { kind: 'oneMore' },
    text: 'When a rival stops foraging next night, they must draw once more.',
    flavor: 'It would be rude not to. She has already cut you a slice.',
    picture:
      'An overbearing old witch’s arm offering a trembling slice of dreadful green cake over the water, other hand holding a sleeve.',
  },
  {
    id: 'the-tall-witch-problem',
    name: 'The Tall Witch Problem',
    category: 'hex',
    cost: { needs: { toad: 1, mushroom: 1, bone: 1 } },
    effect: { kind: 'humble', renown: 4 },
    text: 'A rival with more Renown than you loses {renown} Renown.',
    flavor: 'The higher the hat, the wider the splash.',
    picture:
      'A very tall, very proud witch’s hat and shoulders tipping sideways into the bog as the jetty plank beneath gives way.',
  },
]

const BY_ID = new Map(CARDS.map((card) => [card.id, card]))

export function cardOf(id: string): DraftCard {
  const card = BY_ID.get(id)
  if (!card) throw new Error(`No Bog Witch card called ${id}`)
  return card
}

export function cardText(card: DraftCard): string {
  const numbers = card.effect as unknown as Record<string, unknown>
  return card.text.replace(/\{(\w+)\}/g, (_, key: string) =>
    String(numbers[key]),
  )
}

export const CATEGORY_LABEL: Record<Category, string> = {
  familiar: 'Familiar',
  potion: 'Potion',
  hex: 'Hex',
}

export const INGREDIENT_NAME: Record<Ingredient, [string, string]> = {
  mushroom: ['mushroom', 'mushrooms'],
  toad: ['toad', 'toads'],
  bogweed: ['bogweed', 'bogweed'],
  bone: ['bone', 'bones'],
  wisp: ['wisp', 'wisps'],
}

export function costText(cost: Cost): string {
  if (cost.different) return `Any ${cost.different} different ingredients`
  if (cost.same) return `Any ${cost.same} of the same ingredient`
  if (cost.any) return `Any ${cost.any} ingredients`
  return [...BASIC_INGREDIENTS, 'wisp' as const]
    .filter((kind) => cost.needs?.[kind])
    .map((kind) => {
      const count = cost.needs?.[kind] ?? 0
      return `${count} ${INGREDIENT_NAME[kind][count === 1 ? 0 : 1]}`
    })
    .join(', ')
}

export function costSize(cost: Cost): number {
  if (cost.needs)
    return Object.values(cost.needs).reduce((sum, count) => sum + count, 0)
  return cost.different ?? cost.same ?? cost.any ?? 0
}
