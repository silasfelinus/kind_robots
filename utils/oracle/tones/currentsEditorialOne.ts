import type { OracleReaderId } from '../types'

type Voice = readonly [string, string, string]

export const CURRENTS_EDITORIAL_ONE: Record<
  OracleReaderId,
  Record<string, Voice>
> = {
  kind: {
    'ace-of-currents': [
      'A feeling deserves attention before it becomes a decision. Name what you are experiencing, consider what it asks of you, and offer one honest expression of appreciation or affection to someone you trust.',
      'When you have little emotional energy, even a welcome invitation can feel demanding. Make room for your own needs first, and explain one limit instead of pretending you have more to give.',
      'What feeling could you acknowledge without immediately acting on it?',
    ],
    'two-of-currents': [
      "A partnership becomes clearer when both people can name what they want. Arrange a conversation about one shared concern, listen to the other person's answer, and agree on a next step together.",
      'If an agreement feels increasingly one-sided, describe the imbalance rather than guessing at motives. Ask what each person can realistically contribute and decide whether a revised arrangement would meet both needs.',
      'Which shared expectation deserves a conversation rather than an assumption?',
    ],
    'four-of-currents': [
      'When familiar options no longer feel interesting, notice whether you need a different activity or simply more rest. Try one modest change to your routine before deciding that nothing available is worthwhile.',
      'A period of withdrawal may be ending, or you may be ready to reconsider something you dismissed. Revisit one invitation or activity without promising more than a short, manageable attempt.',
      'What have you dismissed without giving it a fair chance recently?',
    ],
    'five-of-currents': [
      'A disappointment can deserve grief without making every remaining possibility irrelevant. Identify what you lost, allow yourself time to feel it, and notice one relationship or responsibility that still needs your attention.',
      'Moving forward does not require denying that something hurt. Decide what remains worth keeping, make one practical repair if possible, and let yourself accept support without pretending the loss no longer matters.',
      'What remains available to you even while this disappointment matters?',
    ],
    'six-of-currents': [
      'A familiar pleasure can remind you of something you still value. Revisit an old hobby, share a specific memory with someone, or bring one childhood kindness into your present relationships.',
      'An earlier chapter may seem appealing because its difficult details have faded. Identify the quality you miss, then find a way to create it now rather than attempting to restore the whole period.',
      'What quality from your past could you recreate in your present?',
    ],
    'seven-of-currents': [
      'Several appealing possibilities may be competing for your attention. Write down what each would actually require, eliminate options that do not fit your resources, and choose one to investigate rather than trying everything.',
      'When a choice feels overwhelming, reduce the number of options before evaluating them further. Identify your most important constraint, set aside anything that violates it, and make a small reversible decision.',
      'Which attractive option becomes less appealing when you examine its real cost?',
    ],
  },
  celestine: {
    'ace-of-currents': [
      'A cup can hold the first drops of rain without knowing what kind of river they will become. Notice an emerging affection or pleasure, and give it a small, honest expression today.',
      'The cup is not defective because it needs refilling. Reserve time for something that nourishes you, and decline one unnecessary obligation before offering another person more of your attention.',
      'Which little source of pleasure deserves to be replenished rather than rationed?',
    ],
    'two-of-currents': [
      'Two cups can make a wonderful toast without containing exactly the same drink. Share one hope with someone important to you, invite their honest answer, and look for the part you can pursue together.',
      "A duet need not continue in a key that strains both singers. Name the part of your agreement that feels awkward, listen to the other person's experience, and try a more comfortable arrangement.",
      'What could you agree on while allowing yourselves to want different things?',
    ],
    'four-of-currents': [
      'An ordinary afternoon sometimes contains a door we have mistaken for wallpaper. Try a different route, accept a low-pressure invitation, or return to an abandoned interest and see what changes.',
      'The shutters need not open all at once. Let in one small possibility you previously declined, and allow yourself to enjoy it without requiring the experience to transform your whole season.',
      'Which modest invitation could add something unexpected to your afternoon?',
    ],
    'five-of-currents': [
      'An overturned cup can leave a stain that deserves care, but it has not emptied every vessel on the table. Give your disappointment a name and turn toward one remaining source of companionship.',
      'A repaired bowl can carry a visible seam and still hold something wonderful. Preserve the lesson from what broke, reach toward one source of support, and give the next chapter room to differ.',
      'Which remaining source of warmth deserves attention alongside your sadness?',
    ],
    'six-of-currents': [
      "Memory is a little greenhouse full of seeds collected in other seasons. Choose one that still suits your life, perhaps a game, recipe, or kindness, and give it a place in today's garden.",
      'You can treasure an old photograph without moving into its frame. Notice what you miss about the scene and arrange a present-day experience that offers something similar under your current circumstances.',
      'Which old delight would fit beautifully into the life you have now?',
    ],
    'seven-of-currents': [
      'Seven beautiful invitations can make a single afternoon impossible to enjoy. Choose the possibility whose real requirements fit your time, and give it a small place in your calendar instead of imagining every outcome.',
      'A collection of lovely daydreams can become a crowded waiting room. Pick the one that can be tried with your current resources, and let the others remain possibilities instead of unfinished obligations.',
      'Which dream could become a modest experiment rather than another possibility?',
    ],
  },
  sprocket: {
    'ace-of-currents': [
      'Baron von Teacup has composed an entire opera about his first drop of rain. You need only name the feeling, send a sincere message, or make something that expresses it.',
      'The emotional tea service has been pouring from an empty pot, which is quite a trick and a terrible beverage. Refill your own reserves before accepting another invitation to serve.',
      'Which feeling could receive a small expression instead of an entire opera?',
    ],
    'two-of-currents': [
      "The committee of two has spent all morning interpreting each other's eyebrows. Retire the eyebrow telegraph. Ask the actual question, listen to the actual answer, and make one agreement you both understand.",
      'The romantic seesaw has acquired a sandbag on one end. Rather than assigning the sandbag a tragic backstory, describe what feels unequal and ask the other participant to help adjust the arrangement.',
      'Which expectation could you turn from an eyebrow signal into a sentence?',
    ],
    'four-of-currents': [
      'The Duke of Meh has inspected twelve excellent puddings and declared them all insufficiently puddinglike. If his standards sound familiar, try one accessible pleasure before commissioning an entirely new menu.',
      'The Duke has noticed a fourth pudding behind his newspaper. Excellent progress. Reconsider one invitation you waved away, and give it a short trial without demanding a parade of personal transformation.',
      'Which previously rejected pudding deserves a second spoonful of consideration?',
    ],
    'five-of-currents': [
      'The melancholy butler has counted three spilled cups and is composing their biographies. Let him have a chapter. Then count the two cups still standing and invite somebody to share their contents.',
      'The butler has put away the mop and discovered that the pantry contains other beverages. Keep the lessons from the spill, ask for some company, and stop charging yourself rent for the puddle.',
      "Which unspilled cup could you offer a little of today's attention?",
    ],
    'six-of-currents': [
      'Auntie Clank has retrieved a childhood recipe involving six marshmallows and a questionable hat. Borrow the delight, not necessarily the recipe. Revive one innocent pleasure you stopped making time for.',
      'The Museum of When Everything Was Better has omitted several inconvenient exhibits. Keep a favorite memory, but identify the actual quality you miss and recreate it without purchasing a ticket to the entire museum.',
      'Which nostalgic exhibit would be better enjoyed outside its glass case?',
    ],
    'seven-of-currents': [
      "The wizard's seven cups contain a castle, a crocodile, and five subscriptions with automatic renewal. Read the labels. Choose the option that offers a real benefit at a cost you can actually afford.",
      'The magical menu has become seventy pages long and the waiter is a skeleton with an exceptionally patient expression. State your budget, cross out the unsuitable options, and order one manageable experience.',
      'Which glittering cup contains more subscription fees than magic?',
    ],
  },
  nocturne: {
    'ace-of-currents': [
      'Something tender may be present before you have found language for it. Give the feeling a private name, then decide whether sharing it with someone trustworthy would allow it to develop honestly.',
      'When giving has become a way of avoiding your own needs, receiving can feel strangely difficult. Identify one form of care you would welcome, and ask for it without offering repayment in advance.',
      'What would you welcome if you did not have to earn it?',
    ],
    'two-of-currents': [
      'Mutual recognition does not require identical desires. Tell someone what you genuinely hope for, make room for a different answer, and consider whether your connection can accommodate both without requiring either person to disappear.',
      'When harmony requires one person to remain silent, the agreement may conceal more than it resolves. Name a need you have withheld and notice whether it can be discussed without punishment or dismissal.',
      'Which part of this connection depends on you concealing a preference?',
    ],
    'four-of-currents': [
      'Disinterest can be a useful signal, but its source deserves attention. Distinguish fatigue from dissatisfaction, then choose either restorative solitude or one unfamiliar experience rather than forcing yourself to enjoy the usual routine.',
      'A period of emotional distance can make an ordinary invitation feel unexpectedly significant. Examine whether you are genuinely ready to engage, then accept one opportunity on terms that leave room to withdraw.',
      'What kind of engagement would feel welcome rather than obligatory now?',
    ],
    'five-of-currents': [
      'Some losses cannot be repaired, and acknowledging that is more honest than insisting they contain a hidden reward. Give the absence its proper name, then notice what remains without making it compete with your grief.',
      'The past can remain important without demanding the same daily attention forever. Identify one action that would honor what mattered, and allow a living connection to receive some of the care you still have.',
      'How might you remember what mattered while returning to what remains?',
    ],
    'six-of-currents': [
      'A memory may reveal what once made you feel safe, curious or welcome. Identify the quality beneath the remembered scene and consider whether you can offer something similar to yourself or another person today.',
      'Nostalgia can make an earlier version of your life seem simpler than it was. Distinguish what you genuinely miss from what memory has softened, and seek the former without repeating the latter.',
      'What are you remembering accurately, and what has time quietly edited?',
    ],
    'seven-of-currents': [
      'A desire can become persuasive long before you have examined its consequences. Write down the real work each possibility requires, then distinguish what you want to experience from what you want merely to imagine.',
      'The number of available possibilities can conceal an unwillingness to accept the limits of any single choice. Name your most important constraint and allow it to eliminate options before choosing among those that remain.',
      'Which fantasy loses its appeal when you imagine its ordinary maintenance?',
    ],
  },
  'cosmic-rebel': {
    'ace-of-currents': [
      'Feelings are information, not executive orders. Identify the new feeling, decide whether it reflects a real need or passing circumstance, and try one proportionate expression rather than reorganizing your life around it.',
      'You cannot sustainably distribute a resource you refuse to replenish. Check where emotional obligations are consuming your attention, decline one optional demand, and reserve some of that capacity for yourself.',
      'Which emotional commitment would be more sustainable with an honest limit?',
    ],
    'two-of-currents': [
      'Compatibility is easier to assess through agreements than through elaborate theories about destiny. State a concrete expectation, ask what the other person wants, and see whether the two answers support a workable arrangement.',
      'If a relationship requires continual mind reading, the communication protocol is probably broken. Make one expectation explicit, ask for a response, and evaluate the actual willingness to cooperate rather than the imagined version.',
      'Which agreement would benefit from being stated in plain language?',
    ],
    'four-of-currents': [
      'Boredom is a poor verdict until you know whether the problem is the activity, the repetition, or your available energy. Change one variable, test the result, and avoid declaring the entire menu obsolete.',
      'If your default answer has become no before the question finishes, inspect the filter. Choose one previously rejected option with low cost and clear boundaries, and reconsider it based on present circumstances.',
      'Which option have you been rejecting on outdated information?',
    ],
    'five-of-currents': [
      'Disappointment deserves acknowledgment, not promotion into a universal theory about your future. Separate the specific loss from unrelated possibilities, name what actually changed, and choose one remaining avenue worth investigating.',
      'Revisiting a failure is useful when it produces new information or a repair. If neither remains available, record what you learned, accept reasonable support, and stop rerunning the same unproductive analysis.',
      'Which conclusion about your future goes further than the evidence warrants?',
    ],
    'six-of-currents': [
      'Your past contains useful data alongside an aggressively curated highlight reel. Identify one old activity that genuinely made your life better, determine why it worked, and build an updated version into your current routine.',
      'Nostalgia is a biased sample, not a reliable product roadmap. Extract the specific feature you miss, check whether its conditions still exist, and reproduce the benefit without reviving the entire obsolete arrangement.',
      'Which feature of your former life deserves a modern implementation?',
    ],
    'seven-of-currents': [
      'Options have value until evaluating them becomes the project. Define the outcome you need, eliminate candidates that fail your constraints, and test the strongest remaining possibility before opening another comparison spreadsheet.',
      'Decision fatigue is not evidence that the decision is impossible. Reduce the candidate list using one nonnegotiable criterion, choose a reversible test, and refuse to keep researching options you have already ruled out.',
      'Which requirement would remove the most noise from your decision?',
    ],
  },
}
