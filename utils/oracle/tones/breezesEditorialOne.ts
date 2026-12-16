import type { OracleReaderId } from '../types'

type Voice = readonly [string, string, string]

export const BREEZES_EDITORIAL_ONE: Record<
  OracleReaderId,
  Record<string, Voice>
> = {
  kind: {
    'ace-of-breezes': [
      'There is a particular pleasure in finally finding the words for something you have been trying to say. Give a tangled thought one clear sentence. It might be the beginning of a very different conversation.',
      "When your mind is full of questions, you don't have to answer them in the order they arrived. Find the one that would make the others easier to understand. Begin there.",
      'What would you love to be able to say clearly?',
    ],
    'two-of-breezes': [
      'Sometimes two choices each contain something you would rather not lose. That is why choosing can be hard. You need not call one choice terrible to make the other one right for you.',
      'Waiting for the perfect answer can become more tiring than making a good enough choice. If you know enough to take a small, safe step, you are allowed to begin there.',
      'Which choice could you make without pretending it was perfect?',
    ],
    'three-of-breezes': [
      'Some things hurt because they mattered to us. You do not have to turn the hurt into a lesson today. Find a little comfort, perhaps with someone who will listen without asking you to be cheerful.',
      'A heart can mend without forgetting why it hurt. Notice any small moment that feels easier than it did before. You are allowed to enjoy that moment without saying the whole trouble is over.',
      'What kind of comfort would help you feel less alone?',
    ],
    'four-of-breezes': [
      'You do not have to finish everything before you are allowed to rest. Set down what can wait, and give yourself a little time that nobody is asking you to fill. Quiet can be useful all by itself.',
      'A good rest may leave you wanting to do something again. If you feel ready, begin with a small thing you enjoy. If you need more rest, that is a perfectly good answer too.',
      'What would make a quiet moment feel truly yours?',
    ],
  },
  celestine: {
    'ace-of-breezes': [
      'A shaft of light through a dusty window can make an ordinary room look entirely new. Perhaps a good question could do that for something you know well. Let your curiosity shine somewhere unexpected.',
      'Even a lovely kite can become tangled in its own string. If your thoughts are going round and round, give one a little space on a piece of paper. See what it looks like there.',
      'Which question might open a window in your thinking?',
    ],
    'two-of-breezes': [
      'Imagine two beautiful paths disappearing around different bends. You cannot see the whole of either one. Choose the one that calls to you now, and let the other remain a lovely possibility.',
      'A little mist may never lift entirely from the road. You can still see a few steps in front of you. Take the small step that feels safe, rather than asking the mist for a complete map.',
      'What small step would help you discover which way to go?',
    ],
    'three-of-breezes': [
      'Even a rose can have a thorn, and a thorn does not make the whole rose a mistake. Let yourself care for the hurt. There will be time to think about the rest of the rose later.',
      'Imagine a little cloth with a visible stitch where someone has mended it. The stitch does not pretend the tear never happened. It simply makes the cloth strong enough to hold something lovely again.',
      'What small sign of healing would be welcome to notice?',
    ],
    'four-of-breezes': [
      'A pond needs a little stillness before it can reflect the stars. Give yourself an interval of quiet today. The world can be quite lovely when you are not busy trying to do something with it.',
      'A garden can be a wonderful place to rest, and eventually a wonderful place to leave by the gate. Listen to what your energy tells you. Perhaps you are ready for one small adventure.',
      'What kind of stillness would help you feel refreshed?',
    ],
  },
  sprocket: {
    'ace-of-breezes': [
      'I invented a sword that cuts through a great deal of nonsense but leaves sandwiches untouched. It is called a good question. Try asking one before the people who enjoy nonsense finish their speeches.',
      'The brass band in my head is playing seven tunes at once. I have asked the trumpets which tune they actually wanted to play. We may have a song before supper.',
      'What muddle could you cut through with one excellent question?',
    ],
    'two-of-breezes': [
      'Lady Neither wanted two chairs and could not choose between them, so she spent a week sitting on the carpet. The chairs were both perfectly comfortable. Remember Lady Neither when a small choice becomes an enormous event.',
      'The Committee of One More Opinion has delivered another report and a very good recipe for soup. If you have enough information, make your choice. The committee can retire to the kitchen.',
      'Which choice has become less comfortable than either of its answers?',
    ],
    'three-of-breezes': [
      'The heart has received a pamphlet from the Department of Cheerful Explanations. It has returned the pamphlet and requested a friend and a blanket. Some hurts deserve comfort long before they deserve a clever explanation.',
      'A ghost is collecting old hurts in jars, and has discovered that the jars leave no room for jam. You need not throw away your memories. You can make a little room for sweetness again.',
      'What comfort could you welcome without having to explain the hurt?',
    ],
    'four-of-breezes': [
      'Sir Snooze has declared peace with his enormous list of things to do. The list is sulking quietly in a drawer. I approve of this arrangement. Give yourself a little holiday from the list.',
      'The royal chaise longue has begun to suspect it is your entire kingdom. If you feel rested enough, take a small trip beyond its borders. The cushions will be delighted to see you again later.',
      'What could you leave in the drawer while you enjoy a rest?',
    ],
  },
  nocturne: {
    'ace-of-breezes': [
      'A clear thought can arrive with the quiet sound of a blade leaving its sheath. There is no need to swing it at anybody. Sometimes the most powerful use of truth is simply to see.',
      'Confusion can become a room in which everything casts the same shadow. Give one question your attention. You may find that what looked like a single great mystery was several small ones.',
      'Which thought would become clearer if you separated it from the others?',
    ],
    'two-of-breezes': [
      'Indecision can be a way of keeping two possible futures alive. It is natural to grieve the one you do not choose. Give yourself room for that feeling without demanding a third, perfect future.',
      'There comes a moment when waiting begins to shape your life as much as choosing would. Consider whether you know enough to make a small decision. You need not wait until you have no doubts.',
      'What do you fear losing by making a choice?',
    ],
    'three-of-breezes': [
      'A painful truth does not become less painful because you understand it. You are allowed to sit beside the ache without trying to make it beautiful. Seek the company of someone who can sit beside it too.',
      'The mark left by an old wound can be real even when the wound no longer hurts every day. Let a good moment be good. You need not return to the pain to prove it mattered.',
      'Which hurt would you like someone to understand without trying to fix it?',
    ],
    'four-of-breezes': [
      'The silence of a room can hold you gently when the world has asked too much. Let a thought remain unfinished. Rest is not a failure to answer the world; it can be the way you return to it.',
      'A refuge may eventually become a place from which you would like to emerge. You need not return all at once. Give yourself a little time in the world, if that feels welcome, and see.',
      'What kind of rest makes you feel more like yourself?',
    ],
  },
  'cosmic-rebel': {
    'ace-of-breezes': [
      'An interesting question can do more useful work than a magnificent collection of answers to the wrong question. Before explaining anything further, find out what you actually want to know. The distinction is surprisingly important.',
      'You do not need a better explanation of everything. You need a clear explanation of something. Pick the bit that matters and find out what is true about it.',
      'What question would make all the other questions a little less urgent?',
    ],
    'two-of-breezes': [
      'Choosing between two good things can be difficult because neither supplies the convenient service of being obviously dreadful. Find out which matters more to you today. You do not need to disprove the other one.',
      'If another opinion would not change your mind, you probably do not need another opinion. Decide what information is still worth finding. Otherwise you may be waiting for a permission slip that nobody is going to issue.',
      'What would you need to know before you were ready to choose?',
    ],
    'three-of-breezes': [
      'Being hurt does not prove that you were foolish to care. It proves that caring sometimes hurts. Resist the temptation to invent a grand rule about yourself from one difficult thing that happened.',
      'You do not owe your old sadness an annual parade. Remember what you need to remember, keep yourself safe, and enjoy the moments that have become easier. Feeling better is not a betrayal.',
      'What belief about yourself might be unfairly based on one painful experience?',
    ],
    'four-of-breezes': [
      'Rest is not a medal awarded after the last task in the universe has been completed. That would be an extremely inconvenient arrangement. Take a little time off before you need rescuing from your own schedule.',
      'A pause can be very useful. A pause with no purpose can be a rather long way of avoiding a choice. Ask yourself whether you need more rest or are ready to try something small.',
      'What can wait while you give yourself a little peace?',
    ],
  },
}
