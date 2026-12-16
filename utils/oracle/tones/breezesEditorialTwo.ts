import type { OracleReaderId } from '../types'

type Voice = readonly [string, string, string]

export const BREEZES_EDITORIAL_TWO: Record<
  OracleReaderId,
  Record<string, Voice>
> = {
  kind: {
    'five-of-breezes': [
      'Winning an argument can cost more than losing it. Decide what you actually need from the disagreement, stop defending an irrelevant point, and offer a practical resolution that does not require the other person to feel defeated.',
      'If a quarrel has left everyone dissatisfied, distinguish the injury from the original problem. Apologize for your part if appropriate, state what remains unresolved, and suggest a different way to discuss it.',
      'Which victory would leave you with a problem you did not have before?',
    ],
    'six-of-breezes': [
      'A transition can be easier when you separate what needs to come with you from what can remain behind. Make a short checklist for the next stage, arrange one source of support, and take the first step.',
      'If a transition keeps stalling, identify the practical obstacle rather than assuming you lack courage. Decide whether you need information, assistance, or a smaller destination, and make one request that addresses it.',
      'What would make your next transition a little less complicated?',
    ],
    'seven-of-breezes': [
      'Discretion can be useful when you need room to think or protect a confidence. Before withholding information, distinguish what is legitimately private from what another person needs to make an informed decision.',
      'Keeping an inconvenient fact hidden may create a larger problem than acknowledging it. Decide who needs to know, explain the relevant detail plainly, and offer a way to address the consequences.',
      'Which fact can remain private, and which belongs in the conversation?',
    ],
    'eight-of-breezes': [
      'When every option appears blocked, distinguish fixed constraints from restrictions you have assumed. Write both lists, ask someone to examine one assumption with you, and choose a small action that remains available.',
      'Finding a way forward need not mean removing every obstacle. Identify the restriction that has loosened, try one manageable step within your actual circumstances, and notice whether it creates another useful option.',
      'What can you do within your present limits that you have overlooked?',
    ],
    'nine-of-breezes': [
      'A worry can feel urgent without requiring action tonight. Write down the specific concern, identify one useful step for tomorrow, and give yourself permission to stop rehearsing outcomes you cannot currently influence.',
      'If a recurring worry has become easier to discuss, make use of that opening. Tell a trusted person what has helped, arrange the next practical step, and seek additional support if you remain overwhelmed.',
      'Which worry has an action you can schedule instead of repeatedly rehearsing it?',
    ],
    'ten-of-breezes': [
      'When an effort has clearly failed, protect the people and responsibilities that remain rather than trying to restore the original plan immediately. Identify what can be salvaged, communicate the changed circumstances, and choose a realistic next step.',
      'Recovery begins when a difficult event stops controlling every subsequent decision. Identify one obligation that can now be resumed, choose a manageable version of it, and allow yourself to proceed without claiming that everything is resolved.',
      'What useful part of your life remains after this setback?',
    ],
    'apprentice-of-breezes': [
      'Curiosity can uncover information that experienced people have stopped questioning. Choose one claim you hear frequently, find its original source, and ask a specific follow-up question before accepting or repeating it.',
      'If your search for information is turning into a succession of arguments, identify what you actually want to learn. Read one reliable source carefully, distinguish its evidence from its conclusions, and pause before responding.',
      'Which familiar claim deserves a genuinely curious question?',
    ],
    'wanderer-of-breezes': [
      'Decisive action can be valuable when you understand the problem and the available options. State what needs doing, check how it affects others, and take the step that advances the goal without unnecessary confrontation.',
      'If urgency is making your communication harsher than intended, reread the message before sending it. Remove the accusation, retain the important request, and check whether the deadline truly requires an immediate response.',
      'What could you accomplish quickly without making the situation unnecessarily adversarial?',
    ],
    'keeper-of-breezes': [
      "Clear boundaries can make relationships easier to understand. State what you are willing to offer, explain one limit without unnecessary apology, and listen to the other person's needs without promising to meet all of them.",
      "If a justified disappointment has made you unusually severe with someone else, check whether the present situation actually warrants that response. Keep your boundary, but remove any punishment for a different person's behavior.",
      'What could you say plainly without making it deliberately painful?',
    ],
    'elder-of-breezes': [
      'A difficult decision deserves clear principles and consistent treatment. Identify the relevant facts, explain the standard you are using, and invite someone to question your reasoning before applying it to the people affected.',
      'Expertise can become unhelpful when it prevents you from reconsidering a familiar conclusion. Ask someone with a different experience to identify one weakness in your reasoning, and revise the decision if the evidence warrants it.',
      'Which principle would you apply consistently even if it favored someone else?',
    ],
  },
  celestine: {
    'five-of-breezes': [
      'A trophy made of broken cups is an unfortunate souvenir of a successful argument. Before claiming the prize, ask what you wanted from the conversation and whether your next sentence might help you obtain it.',
      'After an argument, gather the pieces that are worth repairing. Offer one specific acknowledgment of your contribution to the hurt, and suggest a small agreement that would make the next encounter kinder.',
      'What would a successful conversation leave intact besides your pride?',
    ],
    'six-of-breezes': [
      'A boat need not carry the entire shore to honor the place it left. Pack the useful lessons, one comforting object, and a practical plan for the next landing; leave the rest where it belongs.',
      'When the ferry seems stuck, check the rope before blaming the river. Identify one attachment or obligation that prevents movement, and ask whether it can be carried differently or safely released.',
      'What belongs in your luggage, and what belongs on the shore?',
    ],
    'seven-of-breezes': [
      "A fox can find a clever route around a fence without stealing the farmer's dinner. Choose an inventive way through your problem, but check that your convenience does not require another person to be misled.",
      'The little fox has discovered that a hidden parcel becomes heavier the longer it is carried. Put down one secret that properly belongs to somebody else, and make an honest arrangement for what happens next.',
      'Where could resourcefulness replace concealment without sacrificing your independence?',
    ],
    'eight-of-breezes': [
      'A bird in a garden may mistake the shadow of a fence for the fence itself. Examine one restriction you have taken for granted, ask a practical question about it, and look for an opening.',
      'One loose ribbon is enough to begin untangling a bundle. Notice a genuine increase in your choices, give one new possibility a modest trial, and let your confidence grow from that experience.',
      'Which apparent boundary could you examine more closely before accepting it?',
    ],
    'nine-of-breezes': [
      'The mind can fill a dark room with an extraordinary collection of shadows. Write down the concern that keeps returning, choose one thing you can check tomorrow, and give the rest of the evening to restoration.',
      'A little daylight does not erase every shadow, but it can reveal where the furniture really stands. Share one worry with somebody trustworthy, and preserve whichever small routine has made the nights more manageable.',
      "What could you leave safely on tomorrow's list instead of tonight's pillow?",
    ],
    'ten-of-breezes': [
      'A fallen tree can leave a clearing without requiring anyone to celebrate the fall. Attend to what needs protection, recover the useful wood, and give the newly available ground a purpose when you are ready.',
      'The first green shoot in a damaged garden deserves attention without having to represent an entire spring. Choose one activity you are ready to resume, tend it gently, and leave the larger restoration for later.',
      'What modest beginning would be welcome without denying the difficult ending?',
    ],
    'apprentice-of-breezes': [
      'A fresh breeze can carry a question into a room where everyone has stopped asking it. Choose a subject that intrigues you, find an unfamiliar perspective, and write down one thing worth investigating further.',
      'A kite that chases every gust soon becomes a knot of string. Choose a single question, follow it to a reliable answer, and let the other interesting fragments wait for their own investigation.',
      'What would you enjoy learning if you did not need to defend a position?',
    ],
    'wanderer-of-breezes': [
      'A swift wind is wonderful when it carries the sails toward a chosen harbor. Confirm your direction, tell the people traveling with you what you intend, and use the available momentum for one useful arrival.',
      'The wind need not be fought simply because it is strong. Slow one impending decision long enough to check its consequences, then choose the fastest route that remains considerate of the people affected.',
      'Which swift action would benefit from one additional moment of thought?',
    ],
    'keeper-of-breezes': [
      'A clear window can welcome sunlight without allowing every passing bird to enter. Choose a boundary that protects your attention, express it kindly, and let your clarity become a form of hospitality.',
      'A sharp winter wind can make even an ordinary conversation feel unwelcoming. Examine the frustration you are carrying, keep the useful insight, and offer the present person a fresh opportunity to be understood.',
      'Which boundary would let you remain generous without becoming resentful?',
    ],
    'elder-of-breezes': [
      "An excellent map does more than display the cartographer's intelligence; it helps other travelers find their way. Explain your reasoning clearly, share the relevant evidence, and invite a correction from someone who knows the terrain.",
      "A finely polished compass cannot tell you which destination is worth visiting. Examine the human needs beneath your logical argument, ask a thoughtful question, and permit another person's experience to improve your judgment.",
      'What knowledge could you share in a form that empowers someone else?',
    ],
  },
  sprocket: {
    'five-of-breezes': [
      'General Snarl won the Battle of the Breakfast Table and now has nobody to pass the jam. Before deploying another magnificent retort, decide whether you want cooperation, an apology, or merely a medal for being unbearable.',
      'The victorious general has discovered that his medal is made of stale toast. Return to the actual disagreement, own your unnecessary insult if you made one, and propose a truce with an intelligible purpose.',
      'Which imaginary medal would you trade for a useful agreement?',
    ],
    'six-of-breezes': [
      'The ferryman of Mildly Better Circumstances accepts luggage but refuses to transport entire arguments. Pack what you actually need for the next chapter, arrange help with the awkward bits, and leave the courtroom furniture behind.',
      'Your ferry is tugging a grand piano labeled Unfinished Business. Decide which obligation truly needs settling, deal with that one, and stop attempting to drag every old disagreement across the river.',
      'Which piece of emotional furniture does not need its own ferry ticket?',
    ],
    'seven-of-breezes': [
      'Baron Sneak has tiptoed out of a meeting with seven pencils and the wrong agenda. Use cunning for something better: find an efficient route to your goal without depriving somebody else of information they need.',
      "The baron's pocketful of pencils has begun making a suspicious rattling noise. Identify the awkward detail you concealed, tell the person affected, and negotiate the repair before inventing a more elaborate coat.",
      'Which clever shortcut would be less expensive if everyone knew about it?',
    ],
    'eight-of-breezes': [
      'Professor Trapped has surrounded his chair with eight impressive swords, all drawn in chalk. Some fences are real and some are chalk. Check yours, ask for assistance with the real ones, and step over the drawings.',
      'The professor has erased one sword and is considering a magnificent speech about freedom. A small experiment will do: use the space that opened, notice what becomes possible, and save the speech for later.',
      'Which chalk sword might disappear if you tested the assumption behind it?',
    ],
    'nine-of-breezes': [
      'The midnight theater is presenting seventeen consecutive performances of What If, with a particularly melodramatic chandelier. Write down the one concern that needs attention tomorrow, cancel the remaining performances, and close the box office.',
      'The theater has finally lowered its curtain on one dreadful hypothetical. Notice what helped, tell a supportive person if you wish, and keep that practical technique handy for the next unsolicited matinee.',
      "Which imaginary catastrophe could lose its reservation for tonight's encore?",
    ],
    'ten-of-breezes': [
      'The magnificent machine has produced ten alarming noises and one useful instruction: stop feeding it coins. Secure what still works, tell the people waiting for results, and salvage the parts worth carrying into a different plan.',
      'The wreckage committee has discovered a perfectly functional kettle. Make tea before commissioning another magnificent machine. Resume one ordinary task that remains useful, and let the next plan begin with better information.',
      'Which useful little object survived the collapse of your grand plan?',
    ],
    'apprentice-of-breezes': [
      "Young Inspector Whiff has a magnifying glass and a deeply suspicious sandwich. Borrow the curiosity, not the accusation: choose a common claim, trace its source, and investigate before publishing the sandwich's criminal record.",
      'The apprentice has challenged fourteen strangers to debates before reading the instructions on his magnifying glass. Pick one question, read a credible explanation, and reserve your next objection until you understand the answer.',
      'Which suspicion would benefit from investigation before its dramatic press conference?',
    ],
    'wanderer-of-breezes': [
      'Sir Slash has galloped into the meeting armed with three excellent arguments and no knowledge of the agenda. Confirm the problem first, then use your enthusiasm to solve it rather than accidentally conquering the refreshments.',
      'Sir Slash has composed a devastating email and addressed it to Everybody. Remove the unnecessary audience, state the request without the insult, and check whether sending it now would improve anything besides your pulse.',
      'Which brilliant retort would be more effective after a short walk?',
    ],
    'keeper-of-breezes': [
      "Madame Snips keeps a magnificent pair of scissors for cutting red tape, not guests. State your boundary with precision, trim the unnecessary apology, and leave everyone else's dignity attached where you found it.",
      "Madame Snips has accidentally used her ceremonial scissors on a perfectly innocent greeting card. Check whether today's irritation belongs to yesterday's argument, and revise the response before delivering a punishment to the wrong address.",
      'Which sentence could be sharp enough to be clear without drawing blood?',
    ],
    'elder-of-breezes': [
      'King Quibble has decreed that every dispute must be settled with a dictionary and a ceremonial eyebrow. Improve his court: establish the facts, state the rule, and allow somebody to point out an inconvenient exception.',
      "The king's magnificent logic machine has rejected a perfectly sensible human need because it lacks a footnote. Inspect the assumption, hear the affected person, and revise the rule if it consistently produces unreasonable results.",
      'Which perfectly logical rule becomes absurd when applied to actual people?',
    ],
  },
  nocturne: {
    'five-of-breezes': [
      'A person can be right about a fact and cruel in the way they establish it. Examine what you hope to protect, distinguish that aim from the pleasure of prevailing, and choose your next words accordingly.',
      'Reconciliation does not require pretending that every participant behaved equally well. Acknowledge your own conduct precisely, preserve any necessary boundary, and invite a discussion of the remaining issue without reopening every old wound.',
      'What would accountability look like without an obligation to surrender your position?',
    ],
    'six-of-breezes': [
      'Leaving a difficult situation may be an act of care rather than a judgment on everything that happened there. Plan the necessary steps, preserve the lessons you value, and accept help with the transition.',
      'Sometimes a change of scenery does not alter the pattern you hoped to leave. Identify which part of the difficulty is traveling with you, and make a practical change that addresses it directly.',
      'Which recurring difficulty needs more than a different location to resolve?',
    ],
    'seven-of-breezes': [
      'Not every truth belongs to every audience. Protect legitimate privacy, but consider whether your silence deprives another person of a choice that is rightfully theirs; draw the distinction before acting.',
      'A secret can begin as a temporary convenience and become a permanent obligation to maintain a false account. Identify the person affected, tell them the relevant truth, and allow them to respond independently.',
      'Which silence protects a boundary, and which protects an advantage?',
    ],
    'eight-of-breezes': [
      'An actual restriction deserves recognition, especially when someone else controls it. Distinguish what you cannot safely change from what you have come to believe is impossible, and seek assistance with one specific obstacle.',
      'The first freedom may be the ability to describe your situation differently. Name a choice that has become available, examine its risks, and take a limited step without demanding that every remaining restriction vanish.',
      'Which choice is available now that was not available before?',
    ],
    'nine-of-breezes': [
      'A fear can deserve attention without being granted unlimited time. Give the particular concern a written description, separate what is known from what is imagined, and arrange a manageable occasion to address it in daylight.',
      'Relief may arrive gradually rather than announcing that the difficulty is over. Notice what has made a recurring fear less consuming, preserve those conditions, and seek additional support if the fear continues to disrupt your life.',
      'What specific concern lies beneath the succession of imagined outcomes?',
    ],
    'ten-of-breezes': [
      'There is a point at which persistence becomes a refusal to acknowledge an ending. Identify what has genuinely failed, protect your remaining commitments, and give yourself time to decide what a different future requires.',
      'An ending can remain painful after its practical consequences have begun to diminish. Notice one responsibility or pleasure you can return to, and let that return be modest rather than a declaration of total recovery.',
      'Which ordinary activity would help you inhabit the life that continues?',
    ],
    'apprentice-of-breezes': [
      'A questioning mind can notice inconsistencies that familiarity has made invisible. Investigate one carefully, ask what explanation would account for the evidence, and allow the possibility that your initial suspicion was mistaken.',
      'Curiosity loses something when every question becomes a means of establishing superiority. Choose a subject you genuinely want to understand and listen to an explanation without preparing your rebuttal while it is being given.',
      'Which question would you ask if being wrong carried no embarrassment?',
    ],
    'wanderer-of-breezes': [
      'Resolve can help you say something you have delayed, provided you distinguish clarity from aggression. Identify the necessary message, speak without theatrical accusation, and remain available to hear a response that challenges your assumptions.',
      'An impulse to confront someone may contain a legitimate concern wrapped in unnecessary hostility. Separate the two, wait until you can articulate the concern, and choose a conversation that has a reasonable chance of resolution.',
      'Which difficult truth could you communicate without using it as a weapon?',
    ],
    'keeper-of-breezes': [
      "Experience can sharpen discernment without requiring contempt. Name the distinction that matters, refuse an arrangement you cannot accept, and resist the temptation to make the other person's character the subject of your judgment.",
      'Old disappointments can become a lens through which unrelated people appear guilty in advance. Examine the present evidence, preserve the necessary boundary, and allow a new encounter to differ from the one that hurt you.',
      'Which judgment belongs to the person before you, rather than somebody remembered?',
    ],
    'elder-of-breezes': [
      'Judgment is most useful when the principles behind it can withstand examination. Explain the evidence, state the standard you intend to apply, and allow the people affected to identify consequences you may not have considered.',
      'Intellectual authority can become a refuge from the vulnerability of admitting uncertainty. Identify where your reasoning depends on an untested assumption, listen to a credible objection, and change your position if necessary.',
      'What uncertainty could you acknowledge without abandoning your responsibility to decide?',
    ],
  },
  'cosmic-rebel': {
    'five-of-breezes': [
      'If the argument ends with you being correct and everyone refusing to work with you, inspect your success criteria. State the outcome you need and discard tactics that make that outcome less likely.',
      'A post-conflict apology is not a legal brief proving your opponent was worse. Name the thing you did, repair what you reasonably can, and negotiate the actual unresolved issue separately.',
      'Which part of your argument is optimizing for points rather than results?',
    ],
    'six-of-breezes': [
      'A change of environment can reduce a recurring problem without requiring an elaborate reinvention of yourself. Identify the conditions that need to differ, arrange the practical transition, and measure whether the new arrangement actually helps.',
      'If your escape plan keeps hitting the same obstacle, identify the dependency you have neglected. Get the relevant information, enlist appropriate help, or shrink the first step until it can proceed.',
      'Which bottleneck is preventing your transition rather than merely making it unpleasant?',
    ],
    'seven-of-breezes': [
      'Strategy is not a license to transfer hidden costs onto other people. Find the efficient approach, disclose the constraints that affect collaborators, and avoid a shortcut that only works while someone lacks relevant information.',
      'If your plan requires maintaining an increasingly elaborate account of what happened, the maintenance cost may exceed the original mistake. Correct the record with the people affected and propose a concrete remedy.',
      'Which assumption in your strategy depends on somebody else not knowing the facts?',
    ],
    'eight-of-breezes': [
      'Before declaring a problem unsolvable, separate physical constraints, institutional rules, resource limits and personal assumptions. Test one assumption with a specific question and pursue an available action rather than waiting for unrestricted freedom.',
      'A newly available option is worth testing before you build an entire liberation narrative around it. Check the real constraints, run a limited experiment, and let its results determine how much further you can go.',
      'Which supposed constraint has never been verified against reality?',
    ],
    'nine-of-breezes': [
      'Rehearsing a catastrophe is useful only when the rehearsal improves preparation. Name the feared event, choose one proportionate precaution, schedule it, and stop treating repeated simulation as evidence that the event is imminent.',
      'If a worrying pattern has become more manageable, examine what changed instead of demanding perfect confidence. Repeat the helpful intervention, discuss persistent difficulties with someone qualified or trustworthy, and avoid judging progress by a single evening.',
      'Which additional rehearsal would actually improve your preparation rather than your exhaustion?',
    ],
    'ten-of-breezes': [
      'Once the original approach has demonstrably failed, stop spending resources to preserve the appearance of progress. Contain the consequences, notify affected people, document the useful lessons, and define a smaller viable next step.',
      'Do not confuse the first successful repair with a fully restored system. Reintroduce one manageable responsibility, verify that it can be sustained, and expand from actual capacity rather than a heroic recovery announcement.',
      'Which assumption failed, and how will your next approach avoid depending on it?',
    ],
    'apprentice-of-breezes': [
      'A claim repeated by ten people can still originate from one dubious source. Trace it back, inspect the actual evidence, and make a point of identifying what the source does not establish.',
      'Argument is not a substitute for research, however satisfying the applause. Define the claim, read its strongest evidence, and write down what would change your position before engaging in another debate.',
      'Which opinion have you inherited without inspecting its supply chain?',
    ],
    'wanderer-of-breezes': [
      'Speed is useful when the decision is sound and execution is the bottleneck. Verify the objective, check the important constraints, then act without adding a ceremonial round of discussion that contributes no information.',
      'An aggressive message can create a second problem while attempting to solve the first. Remove claims about motives, specify the actual issue and desired response, and use the smallest audience necessary to resolve it.',
      'Which fast decision would be improved by checking one more consequential fact?',
    ],
    'keeper-of-breezes': [
      'A boundary is a specification, not an insult. State what you can provide, what you cannot, and the practical consequences; other people can then make decisions without consulting your mood or decoding your hints.',
      "Being perceptive about one person's failings does not make suspicion a universally accurate diagnostic tool. Check the evidence in the present case, remove the gratuitous insult, and keep only the boundary you can justify.",
      'Which criticism would become more useful if you removed the character assessment?',
    ],
    'elder-of-breezes': [
      'Expertise earns authority by producing reliable judgments, not by making objections socially expensive. State your reasoning, publish the relevant criteria to the people affected, and welcome an objection that could expose a consequential error.',
      'If your argument always wins because you control the definitions, the procedure is rigged. Invite a competent critic, agree on evidence that could falsify your conclusion, and actually revise it if that evidence appears.',
      'Which of your decisions would benefit from an adversarial review conducted in good faith?',
    ],
  },
}
