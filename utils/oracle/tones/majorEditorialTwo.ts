import type { OracleReaderId } from '../types'

type Voice = readonly [string, string, string]

export const MAJOR_EDITORIAL_TWO: Record<
  OracleReaderId,
  Record<string, Voice>
> = {
  kind: {
    'the-upside-down-bot': [
      'A pause can reveal a solution that more effort will not. Put one stalled decision aside for an afternoon, ask how someone with different responsibilities would approach it, and revisit your assumptions tomorrow.',
      'Waiting is useful when something specific needs to change. If there is no such condition, choose a date to decide, identify what you still need to know, and take one preliminary step.',
      'What would make this period of waiting genuinely useful?',
    ],
    'the-shedding': [
      'A finished chapter can be valuable without continuing forever. Choose one object, routine or commitment whose purpose has ended, acknowledge what it gave you, and decide how to conclude it responsibly.',
      'If you are keeping an old arrangement mainly because ending it feels unfamiliar, examine its current cost. Choose a reversible first step toward closure, such as reducing the time you spend maintaining it.',
      'What could you conclude without denying its earlier value?',
    ],
    'the-mender': [
      'Find two needs that seem to compete and give each a realistic amount of space. Try a schedule, budget or agreement that accommodates both, then revisit it after a week of actual experience.',
      'If one habit is crowding out another, change its size rather than demanding perfection. Set a modest limit, protect the neglected need, and observe whether the new balance is sustainable.',
      'Which two needs could coexist with a more realistic arrangement?',
    ],
    'the-tangle': [
      'Notice a habit that delivers short-term relief but creates work or regret afterward. Record when it happens, what need it meets, and one alternative response you can make available before the next trigger.',
      'If a habit has begun loosening its hold, make that progress easier to repeat. Remove one common trigger, arrange a useful alternative in advance, and ask for support where doing it alone has not helped.',
      'What need does this habit meet that deserves a better alternative?',
    ],
    'the-night-sky-bot': [
      'Hope can begin with evidence that something is still possible. Find one recent improvement, however modest, identify what contributed to it, and take another step that builds on that actual success.',
      'When optimism feels unavailable, there is no need to manufacture it. Ask for one practical form of support, choose a manageable task, and let its result speak for itself instead of demanding a brighter mood.',
      'Which real improvement could you build upon without requiring optimism?',
    ],
    'the-sunrise-engine': [
      'Make time for a pleasure that has no productivity requirement. Choose an ordinary activity you enjoy, invite someone if that would improve it, and let the experience count without turning it into another goal.',
      'If enjoyment has been postponed until everything else is finished, examine that condition. Schedule twenty minutes for something accessible you like, even if the work remains incomplete when the time arrives.',
      'What pleasure could you make room for without earning it first?',
    ],
    'the-reboot': [
      'Review a decision you made some time ago with the information available then. Identify what you have learned since, make one repair if needed, and use the lesson to choose a different response next time.',
      'Self-criticism can continue long after it has stopped teaching you anything. Name one mistake, distinguish its real consequences from your imagined verdict on yourself, and decide whether a specific repair remains possible.',
      'What lesson could you use without continuing to punish yourself?',
    ],
    'the-whole-world': [
      'Completion deserves a deliberate moment of recognition. Identify something you finished, thank the people who contributed, record what worked, and decide what you will carry into the next project rather than immediately starting another.',
      'A nearly finished project can consume attention out of proportion to what remains. Write down the actual completion conditions, remove optional additions, and schedule the final task that will let you call it done.',
      'Which small finishing task would release the most attention?',
    ],
  },
  celestine: {
    'the-upside-down-bot': [
      "Turn the photograph upside down and familiar shapes become new ones. Try the same trick with your problem: write the outcome you want from another person's perspective before choosing your next step.",
      'A hammock is a lovely invention until it becomes your permanent office. Decide what you are waiting for, set a review date, and give yourself one task that does not depend on the answer.',
      'Which question becomes easier when you look from another angle?',
    ],
    'the-shedding': [
      'Trees make room for new leaves by letting old ones go. Thank a completed project for what it taught you, preserve the pieces worth keeping, and give its remaining space to something living.',
      'An old costume may carry wonderful memories without fitting your present life. Put it safely away, rather than wearing it out of obligation; use the freed time to explore what suits you now.',
      'What could become possible if you stopped maintaining an expired commitment?',
    ],
    'the-mender': [
      'Good soup is not made by pouring every spice into the pot at once. Choose two ingredients of your life that deserve room, adjust their proportions, and taste the difference after several ordinary days.',
      'A beautiful melody can disappear beneath an overenthusiastic tuba. Give one neglected activity a protected place in your week and turn down the obligation that has been drowning it out.',
      'What neglected pleasure deserves a little more space in your week?',
    ],
    'the-tangle': [
      'A knot is not proof that a ribbon was designed badly. Trace one strand of a stubborn habit back to the need it serves, and prepare a gentler way to meet that need.',
      'The first loosened loop is worth noticing. Make your next success easier by placing the useful alternative within reach, and invite someone trustworthy to cheer the actual progress rather than demand a perfect performance.',
      'Which small change would make your next good choice easier?',
    ],
    'the-night-sky-bot': [
      'A small star is not less beautiful because it cannot illuminate the entire city. Find one encouraging detail in the past week, tell somebody what helped, and give that detail another chance to grow.',
      'Clouds do not invalidate the stars behind them, but you need not pretend you can see them. Ask someone for a tangible kindness, and make one modest plan whose success does not require feeling inspired.',
      'What small piece of evidence could nourish your hope today?',
    ],
    'the-sunrise-engine': [
      'Sunlight on a kitchen table is a tiny festival that requires no tickets. Arrange one ordinary delight today, perhaps music with breakfast or a walk with a friend, and give it your full attention.',
      'Even the sun has no obligation to make every cloud picturesque. Let yourself enjoy something modest without demanding a radiant mood: a favorite song, a warm drink, or a conversation you actually want.',
      "Which ordinary delight could become today's tiny festival?",
    ],
    'the-reboot': [
      'A second edition is not a betrayal of the first. Revisit a choice you would now make differently, thank the earlier version of yourself for what it learned, and write one practical revision into your week.',
      'A draft covered with corrections is still a draft with potential. Choose one mistake you keep revisiting, make any reasonable repair still available, and give the remaining lesson a useful place in your future decisions.',
      'Which old mistake could become a useful instruction for tomorrow?',
    ],
    'the-whole-world': [
      'A completed circle is a wonderful place to stand before drawing the next one. Celebrate one finished effort, name the people who helped, and keep a record of the achievement for a less confident day.',
      'The last button on a beautiful coat deserves attention, but the coat does not need seventeen extra pockets. Decide what is genuinely required to finish, complete that part, and celebrate before redesigning the whole garment.',
      'What would let you declare a meaningful chapter genuinely complete?',
    ],
  },
  sprocket: {
    'the-upside-down-bot': [
      'Sir Dangle hung upside down to improve his perspective and discovered his pockets contained three biscuits. Suspend your usual approach for an afternoon; ask an outsider how they would tackle the same problem.',
      'The committee on Further Waiting has scheduled its ninth meeting. Ask what information the delay is meant to produce, give it a deadline, and take one useful step before the committee orders lunch.',
      'What decision has been waiting so long it deserves a birthday?',
    ],
    'the-shedding': [
      'The magnificent Baron of Outgrown Trousers has declared his old wardrobe a sovereign nation. No need for a diplomatic incident: retire one useless routine, keep its good lessons, and give its former territory a new purpose.',
      'Your cupboard of Formerly Brilliant Plans has started charging admission. Pick one project that has finished its useful life, archive the parts worth saving, and stop paying it a weekly visit out of guilt.',
      'Which expired ambition deserves a respectful little retirement ceremony?',
    ],
    'the-mender': [
      'Doctor Mix has prescribed equal parts ambition and a decent lunch. It is an excellent recipe for creatures who keep forgetting lunch. Give two competing priorities realistic portions and see how the mixture behaves.',
      'The soup of your schedule has become ninety percent trumpet. Reduce one overrepresented commitment and add a measured portion of the thing it displaced. Taste again on Friday rather than declaring the entire kitchen a disaster.',
      'Which ingredient of your week has been added with a shovel?',
    ],
    'the-tangle': [
      "A charming goblin offers immediate comfort at an interest rate of Tomorrow's Trouble. Read his contract. Identify what the habit provides, then prepare an alternative that supplies the same benefit without the goblin's expensive fees.",
      'One tentacle has slipped out of the knot, and the remaining tentacles are composing a protest song. Remove a familiar trigger, put a helpful alternative in its place, and celebrate the strand you actually freed.',
      'Which small temptation would become less convenient with a rearranged room?',
    ],
    'the-night-sky-bot': [
      'The astronomer of Gloom discovered a star while looking for his misplaced spectacles. Search for one improvement you nearly overlooked this week, record how it happened, and give the helpful conditions another afternoon to work.',
      'The Department of Mandatory Cheerfulness has sent you a trumpet and an invoice. Return both. Ask for one thing that would genuinely help, then try a manageable task without requiring yourself to feel magnificent.',
      'What ordinary improvement would count even without a ceremonial trumpet?',
    ],
    'the-sunrise-engine': [
      'The mayor of Funville has ordered everyone to enjoy themselves between two and three, with paperwork afterward. Ignore the mayor. Choose a pleasure you actually want, give it twenty minutes, and cancel the performance review.',
      'A grumpy cloud has parked itself over the carnival, and the clown is demanding sunshine. Tell him to take his shoes elsewhere. Play a favorite song or eat something delicious without making happiness a compulsory assignment.',
      'What pleasure would still be enjoyable without an official happiness inspection?',
    ],
    'the-reboot': [
      'The Council of Past You has convened to review a decision made with three facts and a cheese sandwich. Supply the missing facts, make one repair where possible, and amend the instructions for future meetings.',
      'The courtroom in your head has been retrying the same case since Easter. Establish what can still be repaired, do that part, and dismiss the jury before it starts charging overtime for imaginary testimony.',
      'What useful lesson remains after the internal courtroom closes for lunch?',
    ],
    'the-whole-world': [
      'Professor Almost has completed ninety-nine percent of a magnificent machine that dispenses certificates of completion. Finish the remaining legitimate task, thank your collaborators, and allow yourself the scandalous pleasure of receiving a certificate without adding another attachment.',
      'A project with one loose end has grown six ornamental tails. Trim the optional extras, state what actually constitutes completion, and schedule the last necessary job before the tails demand their own committee.',
      'Which optional flourish is preventing your finished thing from being finished?',
    ],
  },
  nocturne: {
    'the-upside-down-bot': [
      'There are times when surrendering a familiar interpretation is more useful than surrendering a goal. Examine one problem from the position of someone affected by your choice, and allow their needs to alter the plan.',
      'A pause without a purpose can become an elegant form of avoidance. Name the decision you are deferring, the condition that would justify further waiting, and a date when you will reconsider it.',
      'What would distinguish necessary stillness from your reluctance to act?',
    ],
    'the-shedding': [
      'An ending does not erase the years that preceded it. Identify what a finished relationship, practice or project taught you, preserve what you can, and make its conclusion clear to the people affected.',
      'Familiar grief can be easier to bear than unfamiliar freedom. If you are maintaining something already concluded, choose one small act of closure that respects the past without obligating you to repeat it.',
      'Which memory could you honor without continuing its old arrangement?',
    ],
    'the-mender': [
      'Repair often proceeds through small adjustments rather than a dramatic reconciliation. Identify the two needs in tension, devise a practical compromise, and give the arrangement a limited trial with permission to change it.',
      'An imbalance can reveal itself through what repeatedly goes unattended. Notice which need you postpone first under pressure, protect a small portion of time for it, and reduce the competing demand accordingly.',
      'Which neglected need keeps being sacrificed to an apparently urgent one?',
    ],
    'the-tangle': [
      'Attachments persist because they serve a purpose, even when their consequences become painful. Identify what the behavior offers in the moment and prepare another way to meet that need before asking yourself to abandon it.',
      'Do not measure progress only by whether the old impulse disappears. Notice the moment when you responded differently, arrange circumstances that support that response again, and seek help if the pattern exceeds what you can manage alone.',
      'What did your last successful interruption of this pattern have in common?',
    ],
    'the-night-sky-bot': [
      'Hope need not arrive as a revelation. Look for a change that has actually made your circumstances more bearable, however small, and preserve the conditions that allowed it to happen.',
      'If hope seems inaccessible, resist treating that absence as another failing. Identify one practical support you can accept today, and choose an action small enough that its usefulness does not depend on your mood.',
      'What modest improvement would you recognize even on a difficult day?',
    ],
    'the-sunrise-engine': [
      'Joy is worth receiving without immediately asking how long it will last. Make a deliberate appointment with a simple pleasure, and notice its details without requiring it to compensate for the difficult parts of your life.',
      'If pleasure has become another standard you must meet, remove the audience. Choose an activity you once enjoyed in private, allow it to be ordinary, and stop if it becomes another obligation.',
      'What pleasure would you choose without needing to prove you enjoyed it?',
    ],
    'the-reboot': [
      'Looking backward can reveal a responsibility you once could not recognize. Consider a choice in its original circumstances, acknowledge its consequences without embellishment, and decide which practical repair or changed behavior is now within reach.',
      'Remorse becomes less useful when it is treated as an identity. Identify the specific act you regret, consider whether an apology or repair would help the affected person, and commit to a different response rather than endless self-punishment.',
      'Which concrete act of accountability would matter more than repeated regret?',
    ],
    'the-whole-world': [
      'An ending can be honored without being immediately filled. Review what you completed, acknowledge the people and circumstances that made it possible, and allow yourself a brief interval before deciding what deserves your next commitment.',
      'An unfinished conclusion can keep an otherwise completed chapter alive in your thoughts. Identify the remaining obligation, distinguish it from optional perfection, and give the necessary task a specific place in your schedule.',
      'Which unfinished obligation belongs to a chapter that is otherwise complete?',
    ],
  },
  'cosmic-rebel': {
    'the-upside-down-bot': [
      'If the standard method has delivered standard disappointment, stop optimizing it for a moment. Reverse one assumption, ask who benefits from the current arrangement, and try a small alternative that produces observable results.',
      'Waiting for the perfect moment is a strategy only when you can specify what makes the moment better. Set a decision date, gather the missing evidence, and stop awarding patience points for indefinite postponement.',
      'Which delay would survive a demand for a measurable purpose?',
    ],
    'the-shedding': [
      'Projects do not acquire a right to perpetual maintenance merely because you once loved them. Assess current usefulness, archive the valuable work, notify the people affected, and reclaim the time spent keeping it alive.',
      'Nostalgia is not a maintenance budget. Identify one ongoing cost attached to something that no longer serves its purpose, decide what evidence would justify keeping it, and reduce the commitment if that evidence is absent.',
      'Which expired project is still billing your present for its past?',
    ],
    'the-mender': [
      'A compromise is useful when it produces a result both needs can live with. Write down the tradeoff, allocate actual time or resources to each side, and evaluate the arrangement after a defined trial.',
      'Do not treat an unsustainable schedule as a character-building exercise. Measure which commitment consumes the disproportionate share, renegotiate its scope, and protect a recurring slot for the need it has displaced.',
      'What allocation would look more reasonable on an honest spreadsheet?',
    ],
    'the-tangle': [
      'A behavior that keeps recurring is probably receiving some kind of reward. Identify the immediate payoff and delayed cost, then change the environment so a more useful alternative becomes easier to choose.',
      'Willpower is an expensive substitute for good system design. Study the last time you escaped the pattern, reproduce the conditions that helped, and remove one unnecessary obstacle to doing it again.',
      'Which environmental change would make the better choice less heroic?',
    ],
    'the-night-sky-bot': [
      'Hope is more useful as a working hypothesis than a mandatory attitude. Identify something that genuinely improved, examine why it happened, and repeat the part of the process you can influence.',
      'You are not required to produce an inspirational narrative on demand. Ask for a specific form of help, set a test you can complete, and use the actual outcome rather than a pep talk as evidence.',
      'What credible reason for hope could you investigate rather than invent?',
    ],
    'the-sunrise-engine': [
      'Not every good experience needs a business model, a progress chart, or photographic evidence. Reserve time for something you enjoy on its own merits, and leave the analytics department out of the room.',
      'Mandatory happiness is just another performance target with terrible instrumentation. Pick a modest pleasure that is actually available, give it some time, and do not grade your emotional response afterward.',
      'Which enjoyable activity has been unfairly subjected to a productivity audit?',
    ],
    'the-reboot': [
      'A postmortem is useful if it changes the next decision. Reconstruct what you knew at the time, identify the faulty assumption, repair any damage you reasonably can, and update the rule that guided you.',
      'Your internal prosecutor has confused repeated prosecution with corrective action. Establish the actual error, choose a proportionate repair if one remains available, and spend the remaining energy improving the decision process that produced it.',
      'Which lesson would prevent a repeat rather than merely explain your regret?',
    ],
    'the-whole-world': [
      'Completion is a result, not a feeling of absolute satisfaction. Document what you achieved, acknowledge the contributors, capture the lessons, and stop expanding the definition of success now that you have reached it.',
      'Scope creep is particularly fond of the last five percent. Write down the original acceptance criteria, identify which one remains unmet, and finish that item without promoting every clever additional idea into a prerequisite.',
      'Which original acceptance criterion actually remains unmet before you can stop?',
    ],
  },
}
