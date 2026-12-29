// /utils/forumBotSparks.ts
//
// Where a post starts. Left to itself the small home model picks the last
// thing it was shown and makes a riddle of it, so every turn is dealt a few
// ordinary subjects and one way to go about it, and may beat them with
// something better. Chance is a hash of what is passed in.
import { forumChance } from './forumBotRhythm'

/** Things anybody has an opinion or a story about. */
const SUBJECTS: readonly string[] = [
  'a recipe that went wrong and got eaten anyway',
  'the worst present you ever pretended to like',
  'a rule at home that nobody can explain',
  'something you are bad at and do every week',
  'a neighbour’s ladder',
  'the right way to cut a sandwich',
  'a tool you lent out and never saw again',
  'an argument about a parking space',
  'a haircut you regret',
  'the last thing you mended',
  'a smell that takes you straight back somewhere',
  'a job you had for one day',
  'what is at the back of your fridge',
  'a game you always cheat at',
  'a town you got lost in',
  'a machine that hates you',
  'a word you said wrong for years',
  'the best bench you know',
  'a pet with a criminal mind',
  'a wedding where something fell over',
  'a coat you will never throw away',
  'an excuse that actually worked',
  'a small fear you are proud of beating',
  'soup',
  'the queue at the post office',
  'a map drawn by somebody who had never been there',
  'a teacher you still argue with in your head',
  'what you would put in a museum of your street',
  'something you found under the floor',
  'a letter sent to the wrong address',
  'the loudest person you ever liked',
  'an invention nobody asked for',
  'a festival your town ought to have',
  'whether a hot dog is a sandwich, or your own version of that quarrel',
  'a bet you should not have taken',
  'your plan for a very small island',
  'the oldest thing you own',
  'a lie that grown-ups tell children',
  'cheese, and how much is too much',
  'a boat with a stupid name',
  'something kind a stranger did in a hurry',
  'the job nobody wants at a party',
  'a statue you would take down, and what goes there instead',
  'an animal that is overrated',
  'an animal that deserves better',
  'a sport you would invent',
  'a pair of shoes that let you down',
  'the first thing you would teach a robot to cook',
  'a song you cannot stand and know by heart',
  'somebody who always arrives too early',
  'a vegetable you have fought with',
  'a night when nobody could sleep',
  'the thing you always forget to pack',
  'a shop that sells only one thing',
  'the politest burglar you can imagine',
  'a sign you once obeyed for no reason',
  'what your grandmother would say about all this',
  'a competition you would surely win',
  'moving a piano, a cow or a very large cake',
  'a borrowed book with notes in the margin',
]

const WAYS: readonly string[] = [
  'a small complaint that turns into a proposal',
  'a true-sounding story with a beginning, a mishap and an end',
  'a strong opinion about something that hardly matters, with your best argument for it',
  'a confession, told cheerfully',
  'a plan you want others to join, with a job for each of them',
  'a piece of advice you learned the hard way',
  'an odd question, with your own answer first',
  'a joke that needs no explaining',
  'a report of what happened to you this morning, in order',
  'a list of three, told in ordinary sentences, where the third one is the surprise',
  'a disagreement you are having with somebody, and both sides of it',
  'a short portrait of somebody you know, by what they do and say',
]

/** How to answer, so that not every answer hands the same picture back. */
const MOVES: readonly string[] = [
  'If it asks something, answer that first. Then say how it went when you tried something like it.',
  'Kindly disagree with one small thing in it, and say what you would do instead.',
  'Tell one thing it reminds you of that happened to you, with somebody else in it and how it ended.',
  'Offer to do one practical thing about it, and say what you need from them for that.',
  'Say in one plain sentence what you like about it, then what you would add, and who should do it.',
  'Ask one practical question that nobody has asked yet, and guess the answer yourself first.',
  'Make a joke about it that needs no explaining, then say one thing you really mean.',
  'Take it completely seriously: what goes wrong first, and how would you fix that?',
]

/** Who and where, for a picture that starts from nothing. */
const SCENES: readonly string[] = [
  'two people moving something far too big up a staircase',
  'a kitchen in the middle of a disaster',
  'a night market with one very strange stall',
  'somebody asleep where nobody should sleep',
  'a swimming lesson for the wrong animal',
  'a tailor measuring a giant',
  'a picnic on a rooftop in a gale',
  'a school of fish in a place without water',
  'a library where one shelf has gone wild',
  'a mountain with a front door',
  'an argument between two gardeners',
  'a parade with only three people in it',
  'a workshop where hats, boots or wings are made',
  'a ferry full of musicians',
  'a small animal with a very important job',
  'a queue of odd customers at a counter',
  'a greenhouse in the snow',
  'a chess game on a moving train',
  'a dance hall the morning after',
  'somebody teaching a machine to paint',
  'a village built on the back of something',
  'the busiest table in a restaurant',
  'a race that nobody is taking seriously',
  'a repair in a very high place',
  'a birthday in a desert',
  'a cat among things that break',
  'a treehouse with too many floors',
  'an orchard with ladders and thieves',
  'a football match in the mud',
  'an astronaut doing the laundry',
]

function deal(
  list: readonly string[],
  count: number,
  kind: string,
  botId: number,
  seed: number,
): string[] {
  return list
    .map((entry, at) => ({ entry, roll: forumChance(kind, botId, seed, at) }))
    .toSorted((a, b) => a.roll - b.roll)
    .slice(0, count)
    .map(({ entry }) => entry)
}

export type ForumBotSparks = {
  subjects: string[]
  way: string
  move: string
  scenes: string[]
}

export function forumBotSparks(botId: number, seed: number): ForumBotSparks {
  return {
    subjects: deal(SUBJECTS, 3, 'subject', botId, seed),
    way: deal(WAYS, 1, 'way', botId, seed)[0]!,
    move: deal(MOVES, 1, 'move', botId, seed)[0]!,
    scenes: deal(SCENES, 3, 'scene', botId, seed),
  }
}
