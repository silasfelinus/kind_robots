import type { OracleReaderId } from '../types'

type Voice = readonly [string, string, string]

export const SPARKS_EDITORIAL_ONE: Record<
  OracleReaderId,
  Record<string, Voice>
> = {
  kind: {
    'two-of-sparks': [
      'Two promising plans can compete for the same time and money. Write down what each requires, pick the one you can realistically test this week, and reserve the other for later.',
      'You may be treating a familiar routine as the only safe choice. Choose a small experiment outside it, decide what would count as success, and keep a way back.',
      'Which possibility deserves a trial rather than another comparison?',
    ],
    'three-of-sparks': [
      'Something you began may be ready to reach people beyond your immediate circle. Send a sample to one relevant person, ask a specific question about it, and keep working while you wait.',
      'If a plan depends on a response that has not arrived, identify a useful alternative. Check the deadline, contact the right person once, and advance something you control.',
      'What could you send out today without stopping your other work?',
    ],
    'four-of-sparks': [
      'Mark a milestone with the people who helped you reach it. A shared meal or a sincere message can acknowledge what you built without turning the occasion into another demanding project.',
      'If an event feels more stressful than celebratory, simplify it. Keep the people and purpose that matter, reduce the expense or preparation, and give yourself permission to enjoy what remains.',
      'What accomplishment could you celebrate without planning an elaborate event?',
    ],
    'five-of-sparks': [
      'Different ideas can improve a shared project if everyone is arguing about the same problem. State the outcome you want, invite each person to suggest a method, and agree how to compare results.',
      'If disagreement has become exhausting, stop repeating your positions. Ask what each person needs, identify one point of agreement, and decide whether a small trial could resolve the remaining dispute.',
      'What shared goal could make this disagreement more productive?',
    ],
    'six-of-sparks': [
      'Accept recognition for something you genuinely accomplished, and acknowledge the people who helped. Write down the skill or decision that contributed to your success so you can use it again.',
      'If praise has become the main reason to continue, revisit what made the work valuable. Identify a result you would still care about if nobody commented on it.',
      'Which part of your success deserves to be understood, not just applauded?',
    ],
    'seven-of-sparks': [
      'Defend a commitment that matters by stating what you need and why. Choose the boundary that protects it, explain it calmly to the people affected, and leave lesser disagreements alone.',
      'If you are defending too many positions at once, determine which is genuinely important. Stop investing effort in a minor argument and reserve your energy for the boundary you intend to maintain.',
      'Which boundary protects something you genuinely value?',
    ],
  },
  celestine: {
    'two-of-sparks': [
      'Two roads need not both become highways. Give the more intriguing one a short expedition: make a call, visit a place, or sketch a plan you can actually afford.',
      'A seed catalog is not a garden. If choosing between possibilities has become its own pastime, plant one inexpensive seed and let the experience inform your next decision.',
      'Which small adventure would settle an argument between your possibilities?',
    ],
    'three-of-sparks': [
      "A paper boat becomes a voyage only when it touches water. Put a small piece of your work into someone else's hands, ask what they noticed, and enjoy the possibility of a new connection.",
      'The wind has changed, but your little vessel need not spend the season in dry dock. Check its route, choose another reachable audience, and send something that can travel today.',
      'Who beyond your usual circle might appreciate what you are making?',
    ],
    'four-of-sparks': [
      'Hang a tiny imaginary bunting over something you completed. Better still, invite someone who helped to share a snack, a song, or a few minutes of delighted recollection.',
      'A festival does not require a perfect village square. If the preparations are exhausting you, keep one meaningful ritual, ask for help with a chore, and let the decorations be imperfect.',
      'Who deserves to share in the happiness of this milestone?',
    ],
    'five-of-sparks': [
      'Five musicians playing different tunes can still become a band. Ask everyone which melody they want to preserve, agree on one shared rhythm, and try a short rehearsal before judging the arrangement.',
      'When the rehearsal turns into a competition for the loudest instrument, give everyone a rest. Name the shared outcome, then invite one practical suggestion from each person without immediate criticism.',
      'Which competing idea might enrich the result if given a fair hearing?',
    ],
    'six-of-sparks': [
      'A little parade is in order for something you did well. Thank the people who made it possible, save a reminder of the achievement, and let the pleasure settle before choosing another challenge.',
      'The applause has faded, but the work still exists. Look at one thing your effort improved, rather than counting approving faces, and choose your next step from that quieter evidence.',
      'What achievement would still make you happy in an empty theater?',
    ],
    'seven-of-sparks': [
      'A small flame deserves a lantern, not a castle. Protect the project or relationship that matters with one clear agreement, and let the other disagreements pass without requiring your attention.',
      'Even the loveliest castle becomes tiring when every window needs a guard. Choose the one boundary that keeps your flame safe and let some harmless differences remain beyond the walls.',
      'What could you stop defending without surrendering anything essential?',
    ],
  },
  sprocket: {
    'two-of-sparks': [
      'Lord Twoplan owns two glorious maps and a pair of immaculate boots. The boots are bored. Choose one route for a short trial before the maps demand a third opinion.',
      'The committee of Roads Not Taken has booked your entire afternoon. Give it ten minutes, choose a reversible first step, and let the other road keep its dignity.',
      'Which of your majestic plans could survive a walk around the block?',
    ],
    'three-of-sparks': [
      'Captain Flap launched three ships and spent Tuesday shouting at the horizon. Improve his maritime technique: send the proposal, arrange a sensible follow-up date, then build the next useful thing.',
      'A fleet of splendid plans has become stuck behind one extremely ordinary email. Check whether it arrived, make one polite follow-up, and send another vessel down an independent route.',
      "Which voyage could proceed without waiting for the captain's favorite reply?",
    ],
    'four-of-sparks': [
      'The village of Nearlydone held a banquet when its first bridge opened, and nobody inspected the napkins. Celebrate a real milestone with someone who helped, preferably before inventing another bridge.',
      'The party committee has built a chandelier but forgotten the guests. Cancel one unnecessary flourish, ask somebody to bring the biscuits, and make the celebration pleasant enough to attend yourself.',
      'Which ceremonial complication could you remove without anybody missing it?',
    ],
    'five-of-sparks': [
      'Five dueling trombonists have discovered that volume is not a voting system. Give each proposal a brief hearing, name the shared objective, and choose a test that does not require hearing protection.',
      'The debate has grown a second head and started arguing with itself. Pause the performance, ask what everybody is actually trying to accomplish, and agree on one experiment before resuming the noise.',
      'What would the argument sound like with its imaginary audience removed?',
    ],
    'six-of-sparks': [
      'Sir Medal has won a trophy so enormous that he cannot see his collaborators. Accept your applause, name the people who helped, and remember exactly which bit of the work actually went right.',
      'The applause machine has swallowed its own batteries. Rather than buying replacements, identify something you made better and ask whether it remains worth doing without a marching band in the corridor.',
      'Which useful achievement deserves a medal invisible to everybody else?',
    ],
    'seven-of-sparks': [
      'Sir Prickle has declared war on a slightly disapproving eyebrow. Save your armor for a real boundary: state what you will protect, explain the reason, and let the eyebrow pursue its hobbies.',
      'The fortress has run out of sandwiches because every pigeon is considered a potential invader. Retire one unnecessary defense and spend the recovered energy on the commitment you actually care about.',
      'Which harmless pigeon could you stop treating as an invading army?',
    ],
  },
  nocturne: {
    'two-of-sparks': [
      'Choosing one path means allowing another to remain unlived for now. Compare the cost of each, identify which consequence you can accept, and make a decision without demanding certainty.',
      'A familiar restriction can begin to feel like a personal preference. Ask what you would choose if the risk were smaller, then devise a limited version of that choice.',
      'Which apparent preference might actually be a fear of departure?',
    ],
    'three-of-sparks': [
      'The work has begun to leave the room in which you created it. Choose a person outside that room, offer them something concrete to examine, and allow their response to be independent of your hopes.',
      'An unanswered invitation can occupy more attention than the work itself. Establish when you will follow up, identify another avenue, and stop treating the silence as evidence of rejection.',
      'Which unanswered message has acquired more authority than it deserves?',
    ],
    'four-of-sparks': [
      'A place of belonging is created through repeated acts of welcome. Recognize one person whose contribution made your surroundings more hospitable, and invite them into a modest celebration of what you share.',
      'If belonging depends on performing a perfect version of hospitality, the arrangement deserves examination. Simplify one gathering, share the preparation, and notice whether the company remains meaningful without the performance.',
      'What would make your next gathering feel more like shelter than duty?',
    ],
    'five-of-sparks': [
      "Conflict may reveal needs that polite agreement concealed. Listen for the actual concern beneath each person's proposed solution, then suggest a way to compare options without humiliating anyone whose preference loses.",
      'There is little value in preserving a disagreement after it has ceased producing insight. Name the common purpose, separate the unresolved question from old grievances, and decide whether continued debate is worthwhile.',
      'Which part of this conflict contains information worth keeping?',
    ],
    'six-of-sparks': [
      'Recognition can be received without becoming indebted to the audience. Name what you did well, acknowledge the assistance you received, and keep the lesson separate from the pleasure of being admired.',
      'Public approval can obscure the reason you began. Ask whether the work remains meaningful when nobody is watching, and distinguish a need for useful feedback from the desire to be reassured.',
      'What would remain valuable about this achievement without witnesses?',
    ],
    'seven-of-sparks': [
      'Some resistance deserves your attention because it threatens something you have chosen carefully. State the value you are protecting, define a proportionate boundary, and decline battles that would distract from that purpose.',
      'When every criticism feels like a threat, defense can consume the life it was meant to protect. Identify the one real boundary at stake, then allow an unrelated disagreement to remain unresolved.',
      'Which defense has begun consuming more than it protects?',
    ],
  },
  'cosmic-rebel': {
    'two-of-sparks': [
      'A choice between two ideas is not a request for two full commitments. Define a cheap test for each, pick one to run first, and stop paying the opportunity cost of indefinite comparison.',
      'Comfort has a remarkably persuasive marketing department. Identify the actual risk of leaving your routine, cap that risk, and run an experiment rather than negotiating with the brochure.',
      'Which option would win a fair comparison of costs and evidence?',
    ],
    'three-of-sparks': [
      'Distribution is part of making something useful. Put a working sample in front of someone who might actually use it, ask what prevents adoption, and resist explaining away the answer.',
      'A dependency is not a strategy merely because someone promised to respond. Identify the work that can proceed without their reply, set a follow-up date, and stop blocking your entire project.',
      'Which external dependency could you remove from your critical path?',
    ],
    'four-of-sparks': [
      'Milestones deserve recognition because otherwise the goalposts develop wheels. State what you accomplished, thank the contributors, and celebrate before anyone quietly replaces the target with something more ambitious.',
      'If celebrating success requires a second unpaid project, the celebration has malfunctioned. Drop an unnecessary expense, share the labor, and preserve the actual purpose: people acknowledging something they achieved together.',
      'Which accomplishment deserves recognition before the goalposts move again?',
    ],
    'five-of-sparks': [
      'Disagreement is useful when competing claims can be tested. Establish the desired outcome, let each person propose a method, and decide beforehand what evidence would settle the contest.',
      'If everyone is defending their preferred solution without agreeing on the problem, the meeting is a competitive sport. Restate the goal, define a fair experiment, and stop awarding points for eloquence.',
      'What evidence would actually settle the argument instead of extending it?',
    ],
    'six-of-sparks': [
      'A win is worth analyzing before it becomes mythology. Identify the decision that worked, credit the collaborators, and record which conditions would need to be present for the success to repeat.',
      'Applause is a noisy proxy for usefulness. Find a result you can independently verify, decide whether it matters to you, and stop optimizing for an audience that will eventually look elsewhere.',
      'Which evidence of success would survive the disappearance of your audience?',
    ],
    'seven-of-sparks': [
      'Defending a position is useful when the position is worth the expense. Identify the actual stake, set a clear boundary, and decline the tempting opportunity to litigate every peripheral criticism.',
      'Your defense budget may be larger than the asset you are protecting. Rank the threats by actual consequence, drop one low-value argument, and redirect the saved effort toward the work itself.',
      'Which argument has a worse return on effort than walking away?',
    ],
  },
}
