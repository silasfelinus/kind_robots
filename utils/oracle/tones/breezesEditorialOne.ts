import type { OracleReaderId } from '../types'

type Voice = readonly [string, string, string]

export const BREEZES_EDITORIAL_ONE: Record<
  OracleReaderId,
  Record<string, Voice>
> = {
  kind: {
    'ace-of-breezes': [
      'A clear question can improve a complicated conversation. Write the decision you need to make in one sentence, identify the strongest evidence available, and ask for the missing fact before considering any further opinions.',
      'If your thoughts are competing for attention, write them down without trying to resolve them all. Identify the one question whose answer would change your next action, and concentrate on that first.',
      'Which single question would make the rest of your thinking easier?',
    ],
    'two-of-breezes': [
      'A choice can feel impossible when both options have costs. Write down what each would require, identify which consequence you can live with, and make a small preliminary decision while gathering any genuinely missing information.',
      'If postponing the choice has become another source of stress, give yourself a decision date. Ask for the one missing fact that matters most, then choose based on the information you reasonably have.',
      'Which consequence are you more willing to accept than continued indecision?',
    ],
    'three-of-breezes': [
      'A hurtful experience deserves to be acknowledged without immediately turning it into a lesson. Name what happened, arrange a conversation or some private time to process it, and choose one manageable source of support.',
      "Recovery does not require forgetting what happened or accepting another person's explanation. Notice a small sign that you are coping differently, make room for it, and keep any boundary that remains necessary.",
      'What support would make this particular hurt easier to carry today?',
    ],
    'four-of-breezes': [
      'Rest can be a deliberate part of finishing something rather than a reward for finishing it. Block out a period without demands, put one recurring concern on paper, and return to it when you have recovered some attention.',
      'If you have been postponing rest because the work never ends, choose a stopping time before starting another task. Arrange coverage for anything essential and leave the remaining work for a specific later appointment.',
      'What would make a period of rest feel genuinely protected today?',
    ],
  },
  celestine: {
    'ace-of-breezes': [
      'A clean gust of wind can clear the dust from an old window. Choose one muddled question, write it in plain language, and find a fact that lets you see the situation more clearly.',
      'A beautiful kite cannot fly when its string is tangled around six other kites. Untangle one question from the surrounding worries and give it an afternoon of undivided attention before chasing another.',
      'What would you see differently if you asked a more precise question?',
    ],
    'two-of-breezes': [
      'Two equally lovely paths can leave a traveler standing in the rain. Choose the criterion that matters most to you, take a short step down one path, and leave yourself room to reconsider.',
      'The clouds will not necessarily part to reveal a signpost. Give yourself a reasonable deadline, ask one question that could illuminate the choice, and permit a good enough decision beneath an imperfect sky.',
      'Which small decision would help you stop waiting for a perfect sign?',
    ],
    'three-of-breezes': [
      'A thorn can hurt without making the entire rose worthless. Give the injury your attention, ask for the company you would welcome, and leave the larger meaning of the experience undecided for now.',
      'A seam in a repaired piece of fabric need not disappear before the fabric becomes useful again. Recognize one way your days have become easier, and protect the small conditions that helped.',
      'What small sign of repair would you recognize without demanding complete recovery?',
    ],
    'four-of-breezes': [
      'A still pond reflects more of the sky than one disturbed by constant stones. Give yourself a stretch without notifications or new obligations, and leave your next task written down so you need not rehearse it.',
      'Even a lovely quiet garden can become a place to hide from a necessary appointment. Decide whether you need more restoration or a gentle return, and choose one manageable activity that respects your energy.',
      'What would allow your next quiet hour to be truly restorative?',
    ],
  },
  sprocket: {
    'ace-of-breezes': [
      'Professor Snip has invented a sword that cuts through speeches but leaves the biscuits intact. Borrow it for one meeting: state the actual question, ask for relevant evidence, and trim the ceremonial preamble.',
      "The brain's brass band is performing seven arguments in different keys. Ask each argument what it would change if proven correct, dismiss the irrelevant trumpets, and investigate the one consequential claim.",
      "Which question would survive Professor Snip's editorial scissors?",
    ],
    'two-of-breezes': [
      'Lady Neither has been sitting between two chairs and finds both remarkably uncomfortable. Compare the actual disadvantages, pick the chair that serves your purpose, and stop treating the carpet as a permanent seating arrangement.',
      'The committee of One More Opinion has issued its twelfth report, containing eleven opinions and a recipe. Set a deadline, obtain the missing fact that matters, and choose before the committee starts catering conferences.',
      'Which choice has made the carpet less comfortable than either chair?',
    ],
    'three-of-breezes': [
      'The heart has requested a hearing, not a commemorative lecture from the Department of Everything Happens for a Reason. Name the actual hurt, find a sympathetic listener, and leave the lecture in its envelope.',
      'The tiny undertaker of grievances is trying to preserve every old argument in formaldehyde. You can keep the useful lesson without maintaining the entire museum. Notice a genuine improvement and give it some attention.',
      'What would help you without requiring a cheerful explanation for what hurt?',
    ],
    'four-of-breezes': [
      'Sir Slumber has declared a temporary ceasefire with his own to-do list. Put the next task on paper, switch off the ceremonial trumpet, and grant yourself an interval of peace without convening a productivity tribunal.',
      'The coffin-shaped chaise longue was intended for a nap, not a permanent office. Check whether you need more rest or a small return to activity, and schedule one manageable step without demanding a grand resurrection.',
      'Which unfinished task can survive an afternoon without your supervision?',
    ],
  },
  nocturne: {
    'ace-of-breezes': [
      'Clarity sometimes begins with a sentence you have avoided saying. Write the underlying question in plain words, distinguish evidence from expectation, and consider what answer would require you to change your mind.',
      'Confusion can grow when you try to solve several different problems with one explanation. Separate the questions, choose the one with practical consequences, and seek evidence rather than another compelling interpretation.',
      'Which question have you obscured by asking a more comfortable one?',
    ],
    'two-of-breezes': [
      'Indecision can protect you from having to acknowledge a sacrifice. Name what each option requires you to relinquish, decide which loss you can accept, and avoid pretending that a perfect third choice must exist.',
      'Avoiding a decision may now have consequences of its own. Identify the cost of further delay, ask for any essential missing information, and choose a point at which you will act despite uncertainty.',
      'What are you preserving by refusing to choose, and at what cost?',
    ],
    'three-of-breezes': [
      'Pain can reveal what mattered without providing an instruction for what comes next. Identify the particular loss or injury, allow yourself to acknowledge it, and seek support that does not demand a premature reconciliation.',
      'There is a difference between remembering an injury and continuing to live inside its first moment. Notice what has become more manageable, preserve any necessary boundary, and let a trusted person witness that change.',
      'Which part of your hurt needs recognition rather than an explanation?',
    ],
    'four-of-breezes': [
      'Retreat can restore the ability to think clearly when demands have become relentless. Choose a quiet interval, write down the concern you fear forgetting, and allow it to remain unresolved until you can return with attention.',
      'Stillness is useful when it restores something, but it can also conceal the reluctance to return. Examine your present capacity, then choose either further rest or one limited activity with permission to stop.',
      'What would distinguish restorative solitude from a retreat you cannot leave?',
    ],
  },
  'cosmic-rebel': {
    'ace-of-breezes': [
      'A good question is a precision instrument, not a decorative sword. Define the decision, specify what information could change it, and stop gathering opinions that have no bearing on the answer.',
      'If your argument needs six caveats before anybody understands the claim, rewrite the claim. Identify one proposition you can actually test, gather relevant evidence, and leave the rhetorical fireworks in storage.',
      'What evidence would actually change your decision instead of decorating it?',
    ],
    'two-of-breezes': [
      'Decision paralysis is sometimes a refusal to assign weights to competing priorities. Choose your most important constraint, eliminate options that violate it, and run a reversible test of the strongest survivor.',
      'You may have reached diminishing returns on consultation. Define what a new piece of information would need to change, stop soliciting irrelevant opinions, and set a deadline for making the choice.',
      'Which unresolved question justifies delaying the decision for another day?',
    ],
    'three-of-breezes': [
      'A painful outcome is not automatically evidence of a personal defect or universal rule. Establish what happened, distinguish the injury from the extra conclusions, and ask for a specific form of support.',
      'You do not owe an old injury perpetual attention to prove it was real. Identify what practical repair remains possible, maintain the boundaries that work, and recognize any improvement without pretending the past was acceptable.',
      'Which conclusion about yourself goes beyond the facts of what happened?',
    ],
    'four-of-breezes': [
      'Rest is maintenance, not a bonus issued after the system crashes. Schedule a period without incoming requests, document the next unfinished action, and stop pretending constant availability is a measure of effectiveness.',
      'A perpetual pause needs a purpose just as much as perpetual activity does. Check your capacity, choose a manageable return if you are ready, or protect a defined interval of further rest without apology.',
      'Which obligation could be delayed without making your situation worse?',
    ],
  },
}
