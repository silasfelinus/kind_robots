// /utils/filmSparks.ts
//
// What a writer starts a film pitch from. Left to itself the small home model
// pitches one idea over and over (in December 2026: three bananas in a row),
// so every pitch turn is dealt a few ordinary things and two kinds of
// surprise, and may beat them with better ones.

/** Things anybody recognises at once, already in the middle of something. */
const THINGS: readonly string[] = [
  'a garden gnome fishing in a birdbath',
  'a snow globe on a shelf',
  'a goldfish in a round bowl',
  'a wedding cake being cut',
  'a jack-in-the-box, slowly wound up',
  'a vending machine in an empty hallway',
  'a scarecrow in a cornfield',
  'a knight in full armour',
  'a washing machine on its last spin',
  'a cuckoo clock about to strike',
  'a toaster about to pop',
  'a dog waiting by a front door',
  'a cat stalking something in tall grass',
  'a fisherman with a bending rod',
  'a magician reaching into a hat',
  'a hot air balloon lifting off',
  'a bathtub full of foam',
  'an egg starting to crack',
  'a grandmother knitting',
  'a sandcastle and one incoming wave',
  'a street sweeper at dawn',
  'a chess game in the park',
  'a marching band turning a corner',
  'a parcel shaking on a doorstep',
  'a weightlifter gripping the bar',
  'a sleeping dragon on its gold',
  'an ice cream van in the desert',
  'a lighthouse in a storm',
  'a baby in a high chair, spoon in hand',
  'a museum guard beside a dinosaur skeleton',
  'a mousetrap with a piece of cheese',
  'a potted cactus on an office desk',
  'a submarine periscope in a duck pond',
  'an astronaut opening a hatch',
  'a carousel at night',
  'a barber lifting the towel',
  'a pumpkin the size of a car',
  'a manhole cover, rattling',
  'an octopus in a tide pool',
  'a tightrope walker halfway across',
  'a row of penguins at the edge of the ice',
  'a bowling ball rolling down the lane',
  'a chef lifting a silver lid',
  'a king on a very high throne',
  'a teapot starting to whistle',
  'a surfer under a huge wave',
  'a sofa in the middle of a forest',
  'a bus stop in heavy rain',
  'an elevator, doors opening',
  'a ventriloquist and the dummy',
]

/** Ways the second half can turn, each one something a camera can see. */
const TURNS: readonly string[] = [
  'it bursts open, and what tumbles out is alive and delighted',
  'something far, far bigger leans into the picture',
  'the hunter gets caught by the last one you would expect',
  'what it was standing on wakes up, and it is something enormous',
  'the tiniest one in the picture turns out to be the strong one',
  'it stands up and walks off, because it was an animal all along',
  'everybody else in the picture turns out to be in on it',
  'it does the one thing it should never be able to do, and does it brilliantly',
  'the wrong one comes out, and it is much better than the right one',
  'the danger arrives and only wants to join in',
  'it swallows somebody whole, and they come out the other side in fancy dress',
  'a hundred more of them arrive',
  'a puff of glitter, and the two of them have swapped places',
  'the background was the real animal',
]

function take(list: readonly string[], count: number, seed: number): string[] {
  const left = [...list]
  let state = seed >>> 0 || 1
  return Array.from({ length: Math.min(count, left.length) }, () => {
    state = Math.imul(state ^ (state >>> 15), 0x2c1b3c6d) >>> 0
    state = (state ^ (state >>> 12)) >>> 0 || 1
    return left.splice(state % left.length, 1)[0]!
  })
}

export function filmSparks(seed: number): {
  things: string[]
  turns: string[]
} {
  return {
    things: take(THINGS, 3, seed),
    turns: take(TURNS, 2, seed ^ 0x9e3779b9),
  }
}

export function filmPitchAsk(seed: number): string {
  const { things, turns } = filmSparks(seed)
  return [
    'Pitch one film that lasts five seconds. Five seconds is one surprise you can see, in two halves:',
    'First half: something everybody recognises at once, already moving.',
    'Second half: the last thing anybody expected happens to it, big, sudden and funny or wonderful.',
    'Both halves happen on the same spot, in front of a camera that stands still and never cuts away.',
    'Two that worked, so they are taken: "Children whack a piñata. It bursts, and real baby pandas tumble out and join the party." and "A Venus flytrap snaps at a fly. A spider as big as a dog leans in and eats the flytrap."',
    `Start from one of these: ${things.join('; ')}. For the turn, try one of these: ${turns.join('; or ')}. Or beat them with something better.`,
    'If a stranger could guess the second half from the first, throw it away and think again.',
    'The body is two or three short sentences that say plainly what we see: who or what, what it does, then exactly what happens. No moods, memories, secrets, sounds, spoken words or writing, and nobody waits. Made-up characters only. Mischief is welcome, but nobody is hurt or frightened, and it ends with somebody delighted. The title gives nothing away.',
  ].join('\n')
}
