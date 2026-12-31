// What the cauldron says when a pair makes nothing. The same pair always gets
// the same answer, so a line can be shared, and a failed mix never costs
// anything.
import type { RecipeBook } from './engine'
import { catalogHash } from './hash'

/** Pairs people are bound to try. Keys are written the way pairKey writes them. */
export const SPECIAL_FAILURES: Readonly<Record<string, string>> = {
  'fire+ice': 'You have made water. You already had water. The ice is upset.',
  'fire+snow': 'A small puddle, and a lingering sense of guilt.',
  'fire+life':
    'It ran around the laboratory twice and asked never to do that again.',
  'fire+steam': 'The steam is now extremely steam.',
  'book+fire': 'No. We do not do that here.',
  'fire+library':
    'The candles all went out at once. The library is not amused.',
  'fire+fish': 'Dinner, technically. Not a discovery.',
  'fire+gold': 'Shiny soup. It has set again. Nobody needs to know.',
  'air+fish': 'It flapped for a moment. It was glorious. It was not flying.',
  'cat+fish': 'There is no longer a fish. The cat has no comment.',
  'bird+cat': 'You looked away for one second. There is a feather.',
  'cat+cat':
    'You now have a certain number of cats. The certain number is going up.',
  'cat+water': 'The cat has left. The cat will remember this.',
  'cat+ocean':
    'The cat has seen the size of that bath and is on top of the bookcase.',
  'cat+house': 'The cat feels that this was already settled.',
  'cat+tool':
    'The tool is on the floor now. It was on the table, and now it is on the floor.',
  'cat+glass': 'Slowly, and with eye contact, the cat pushed it off the edge.',
  'cat+hourglass':
    'The cat has decided that it is a litter tray. Time has been buried.',
  'cat+cheese': 'The cheese has been licked. All of it. Strategically.',
  'cat+robot': 'The cat is riding the robot. The robot has never been happier.',
  'cat+chess': 'Checkmate. All of the pieces are under the sofa.',
  'cat+monday': 'The cat does not recognize the concept.',
  'cat+taxes': 'The cat is a dependent. It disagrees about which of you is.',
  'dog+house': 'The dog is in it. Whatever it did, it is sorry.',
  'dog+fire': 'The dog says this is fine.',
  'dog+robot':
    'The robot threw the ball. It cannot stop. It does not want to stop.',
  'horse+water': 'You led it there. That is as far as this ever goes.',
  'horse+ocean':
    'It is standing in the shallows, thinking about becoming something else.',
  'cow+sky': 'Not without help from the beam.',
  'human+sun': 'Sunburn. Next time, a hat.',
  'human+snow':
    'A very fine snowman. By lunchtime it was only a very fine carrot.',
  'human+steam': 'Pink, relaxed and unwilling to leave.',
  'car+human': 'Now it needs somewhere to park.',
  'car+car': 'A small argument, and an exchange of insurance details.',
  'car+family': 'Are we there yet? No. Are we there yet?',
  'fish+water': 'What is water, asked the fish.',
  'bird+fish': 'They fell in love. There was nowhere to live.',
  'bird+glass': 'Bonk. It is all right. It is embarrassed.',
  'flower+water': 'A vase! No, it is only wet.',
  'flower+music': 'It leaned toward the violins. You are almost sure.',
  'dust+steam': 'Grey soup. The laboratory apologizes.',
  'dust+human': 'Achoo.',
  'dust+machine': 'It has jammed. It is always the dust.',
  'metal+water': 'Rust, very slightly. Give it a decade.',
  'ice+steam': 'They met in the middle. Water again.',
  'snow+sun': 'You had about four seconds of it.',
  'rain+sand': 'Damp sand. It has got into the grimoire.',
  'moon+moon': 'The tides have filed a complaint.',
  'sun+sun': 'Too much. Several plants have fainted.',
  'black-hole+house': 'It is very tidy in there now.',
  'black-hole+cat': 'The cat looked at it. It backed down.',
  'black-hole+earth': 'Please stop.',
  'black-hole+human':
    'He has not hit the bottom yet. He says to tell you that the view is lovely.',
  'graveyard+joke': 'Dead silence.',
  'human+taxes':
    'Next year you will start in January. You will not start in January.',
  'dragon+gold':
    'It has curled up on it. It is purring. The gold is gone, socially speaking.',
  'dragon+house': 'There was a house here.',
  'dragon+dragon': 'They circled each other, sneezed, and exchanged hoards.',
  'cat+dragon':
    'They have the same opinion about warm laps. There is only one lap.',
  'magic+rabbit': 'It came back out of the hat holding a different hat.',
  'magic+magic':
    'Everything smelled of oranges for a moment. That is probably fine.',
  'coffee+coffee':
    'You can hear colors. The colors are telling you to alphabetize the shelves.',
  'coffee+dream': 'You are awake. You have been awake since Thursday.',
  'cat+coffee': 'The cat has knocked it over. The cat was quite awake enough.',
  'fear+fear': 'They hid from each other.',
  'nothing+nothing': 'Double or nothing. Nothing.',
  'infinity+infinity': 'Still the same size. It is very annoying about it.',
  'paradox+paradox': 'They canceled out, and also they did not.',
  'mime+wind': 'He is walking into it. Very slowly. Very well.',
  'mime+music': '(applause)',
  'mirror+vampire':
    'An empty mirror, and somebody adjusting his collar by guesswork.',
  'candle+wind': 'It went out. Somebody, somewhere, began to sing about it.',
  'internet+philosophy': 'Everybody is wrong, at length.',
  'internet+love':
    'It has your number. It has not replied. It is typing. It has stopped typing.',
  'internet+internet': 'Nobody has slept.',
  'computer+water': 'Try rice.',
  'computer+fire':
    'Thank you for calling support. Your call is very warm to us.',
  'rubber-duck+water': 'Bliss.',
  'octopus+tool': 'It has all the tools now. It has also locked the drawer.',
  'bird+ice': 'A penguin? There is no penguin. Who told you about the penguin?',
}

/** For a pair where at least one side comes from this collection. */
const COLLECTION_FAILURES: Readonly<Record<string, readonly string[]>> = {
  primordial: [
    'The elements shook hands and went their separate ways.',
    'A warm puff, a cold draft, and then the usual soup.',
    'It fizzed as if it had an idea, and then forgot the idea.',
    'You have made it slightly damp.',
  ],
  cosmos: [
    'The stars rearranged themselves to spell no.',
    'It is much too big for the pot. The pot is being brave.',
    'A tiny weather system formed, rained on your sleeve and left.',
    'The horizon tilted, thought better of it, and tilted back.',
  ],
  flora: [
    'Something sprouted, looked around, and went back in.',
    'It smells wonderful. It is not anything, but it smells wonderful.',
    'A single leaf floated up. It says to try again in the spring.',
    'You have made compost. The garden approves. The grimoire does not.',
  ],
  fauna: [
    'There was a brief scuffle. Everybody is fine. Nobody is friends.',
    'It licked the spoon and wandered off.',
    'Something bit the ladle. We will not be repeating that one.',
    'Fur. Just a great deal of fur.',
  ],
  civilization: [
    'A committee has been formed to look into it.',
    'They held a vote. The vote was to go home.',
    'It has been done before, says the cauldron, by people with better hats.',
    'Planning permission was denied.',
  ],
  invention: [
    'It whirred, beeped twice and asked for an update.',
    'There were three screws left over. There are always three screws left over.',
    'The patent office has returned your drawing with a sad face on it.',
    'It worked perfectly until you looked at it.',
  ],
  mind: [
    'The cauldron went quiet, and had a feeling, and did not want to talk about it.',
    'A lovely thought rose to the surface and popped.',
    'That is less a recipe than a very good question.',
    'The soup hummed a few bars and lost its place.',
  ],
  magic: [
    'The spell went off, but only slightly, and only in the next room.',
    'Purple smoke, dramatic music, one confused newt.',
    'The grimoire has written "really?" in the margin.',
    'Somewhere a door that does not exist slammed shut.',
  ],
  absurd: [
    'Even the cauldron has standards. You have found them.',
    'There is a precedent for this, and the precedent is a lawsuit.',
    'That would be silly, says the shelf with the buttered cat on it.',
    'It got a laugh. It did not get a globe.',
  ],
  cosmic: [
    'For one instant everything made sense. It has stopped.',
    'You did this in another universe and it worked beautifully.',
    'The candles all leaned the other way, and then pretended they had not.',
    'Something enormous turned over in its sleep.',
  ],
}

const TWIN_FAILURES: readonly string[] = [
  'Two of them. Side by side. Refusing to discuss it.',
  'You have made exactly as much as you started with, which is efficient.',
  'They nodded to each other like strangers wearing the same coat.',
  'More of it. It was already quite enough of it.',
  'They are now arguing about which one is the original.',
]

const PLAIN_FAILURES: readonly string[] = [
  'Blorp.',
  'The cauldron gave it some thought and gave it back.',
  'A bubble rose, burst and said something under its breath.',
  'Nothing. But it was a stylish nothing.',
  'The cauldron would like you to know that it tried.',
  'It turned green, then beige, then into two globes back on their shelves.',
  'A small bang. The curtains are fine. The curtains are mostly fine.',
  'Not everything has to be something.',
  'The spoon stood up on its own for a moment. Then it lay down.',
  'One for the notebook, under "interesting, but no".',
  'They got on very well. They simply have nothing in common.',
  'The cauldron burped, and looked at you as if you had done it.',
]

export function failureLine(pair: string, book: RecipeBook): string {
  const special = SPECIAL_FAILURES[pair]
  if (special) return special
  const [first = '', second = ''] = pair.split('+')
  const pool =
    first === second
      ? TWIN_FAILURES
      : [first, second]
          .flatMap(
            (id) =>
              COLLECTION_FAILURES[book.byId.get(id)?.collection ?? ''] ?? [],
          )
          .concat(PLAIN_FAILURES)
  return pool[catalogHash(pair) % pool.length]!
}
