import type { OracleReaderId } from '../types'

type Voice = readonly [string, string, string]

export const MAJOR_EDITORIAL_ONE: Record<
  OracleReaderId,
  Record<string, Voice>
> = {
  kind: {
    'the-quiet-archivist': [
      'Before asking for another opinion, write down what you have already noticed. Separate observations from guesses, then ask someone a question that could reveal whether your first impression was accurate.',
      'Keeping a concern entirely private can make it feel more certain than it is. Choose someone discreet and describe one specific incident without asking them to endorse your conclusion.',
      'What have you noticed but not yet checked with anyone?',
    ],
    'the-gardener': [
      'Care becomes visible in specific acts: a meal, a watered plant, an unhurried conversation. Choose one living thing or person whose needs you can realistically meet today, including yourself.',
      'If you are giving more care than you can sustain, change one expectation before resentment builds. Reserve time for food or rest, and ask someone else to take a clearly named responsibility.',
      'Which act of care would help you as well as someone else?',
    ],
    'the-lighthouse-keeper': [
      'A dependable routine can spare everyone repeated negotiations. Choose one recurring problem, establish a clear responsibility and deadline, and make sure the people involved understand what happens when plans change.',
      'A rule that once helped may now create more work than it saves. Ask the people affected what the rule protects, then try a simpler arrangement with an agreed review date.',
      'What simple agreement would prevent the same confusion next week?',
    ],
    'the-storyteller': [
      'Find someone who has already faced a version of your current problem. Ask what they would do differently, record one useful lesson, and adapt it to your circumstances rather than copying everything.',
      'A familiar lesson may have been useful in another place or time. Identify the value it was meant to protect, then decide whether a different practice would protect it better today.',
      'Which inherited lesson could you test against your actual experience?',
    ],
    'the-wayfarer': [
      'Choose one destination rather than trying to advance every ambition at once. Write down what progress would look like by Friday, remove one competing task, and schedule the first manageable step.',
      'When effort is scattered, speeding up can make the confusion worse. Check the two goals competing for your time, choose which matters this week, and communicate the delay to anyone affected.',
      'Which destination deserves your limited attention for the next week?',
    ],
    'the-gentle-giant': [
      'Strength can mean staying steady when a conversation becomes uncomfortable. Name the behavior you want to address, speak without insults, and offer a specific next step instead of trying to win the whole argument.',
      'If patience has become silent endurance, it may be time to set a limit. Decide what you can reasonably accept and explain what you will do if the situation continues.',
      'Where could calm firmness accomplish more than another angry exchange?',
    ],
    'the-lantern-bearer': [
      "Give yourself time away from other people's opinions. Take a short walk without your phone, write down the decision that keeps returning, and identify what you need to learn before making it.",
      'Solitude can help, but repeated isolation may make a problem harder to examine. Contact one trustworthy person, describe the question you are facing, and ask for a conversation rather than a solution.',
      'What question would benefit from quiet attention before another discussion?',
    ],
    'the-wheel': [
      'Some changes arrive without asking whether you are ready. Separate what you can influence from what you cannot, then choose one preparation that will remain useful under more than one possible outcome.',
      'If a setback keeps repeating, look for the part of the pattern you can change. Track one recurring event, notice what happens just before it, and adjust the response you have control over.',
      'What preparation would help regardless of how the situation changes?',
    ],
  },
  celestine: {
    'the-quiet-archivist': [
      'An overlooked detail can be the brightest star in a rather unremarkable sky. Revisit the notes you took last week and choose one observation worth following up with a real question.',
      'A pearl is lovely, but it cannot conduct an entire conversation from inside its oyster. Tell a trusted person one thing you have been thinking about and listen for a different perspective.',
      'Which overlooked observation deserves its own little investigation today?',
    ],
    'the-gardener': [
      'A garden is a collection of small appointments with the future. Make one today: water the neglected plant, prepare something delicious, or spend twenty minutes helping a project take root.',
      'Even the most devoted gardener cannot water a greenhouse with an empty can. Protect an hour for your own nourishment, and let someone else tend one corner of the world.',
      'What small act of tending would make tomorrow more welcoming?',
    ],
    'the-lighthouse-keeper': [
      'A lighthouse is generous because it stands in one place and does one job reliably. Choose a promise you can keep this week and give it an unmistakable time and place.',
      'A lighthouse that follows every ship is a rather expensive boat. Stop adjusting a boundary for every new demand; explain the reason for it and leave room for reasonable exceptions.',
      'Which dependable promise would make life easier for everyone involved?',
    ],
    'the-storyteller': [
      'A well-loved recipe is a conversation across generations. Ask someone to teach you a technique they learned years ago, then try it yourself and write down what you would change.',
      'Some traditions are beautiful quilts; others are seams that no longer fit. Keep the part that creates belonging and suggest one change that makes room for somebody previously left out.',
      'What tradition would become more generous with a small revision?',
    ],
    'the-wayfarer': [
      'A journey begins to feel wonderful when the signposts stop pointing everywhere. Choose one destination, draw yourself a route with three modest milestones, and make the first stop before collecting more maps.',
      "Even a splendid carriage cannot travel north and south at the same time. Choose the direction that matters most for now and give the other ambition a place on next week's calendar.",
      'What destination would make the next three steps wonderfully obvious?',
    ],
    'the-gentle-giant': [
      'A great oak does not prove its strength by knocking over the flowers beneath it. Use your influence to make one difficult conversation safer: listen first, then state the need plainly.',
      'Even an oak needs room around its roots. Stop treating unlimited patience as the price of being good; name one boundary that lets your kindness remain genuine rather than forced.',
      'How could you be both generous and unmistakably firm today?',
    ],
    'the-lantern-bearer': [
      'A lantern illuminates a few steps, not the whole mountain. Set aside half an hour without notifications and write down the next decision you can actually make; leave the distant terrain unexplored.',
      'A lantern carried into a sealed closet produces very little new scenery. Invite someone thoughtful for a walk and see what the same question looks like in the company of a different mind.',
      'Which question might look different after a peaceful walk outside?',
    ],
    'the-wheel': [
      'A turning season brings different work, not a guarantee of good fortune. Notice what is becoming possible now, choose one opportunity that fits your resources, and give it a modest trial.',
      'When the weather will not cooperate, you can still change your garden plan. Identify one recurring frustration, adjust the part you control, and see whether the next cycle treats you differently.',
      'What possibility becomes available when you stop expecting the old season?',
    ],
  },
  sprocket: {
    'the-quiet-archivist': [
      'Professor Shush has a library of clues and a mouth full of bookmarks. Take his advice: write down the peculiar detail you noticed before the town crier starts selling theories.',
      'A secret in a cupboard has begun interviewing itself for a documentary. Let a trustworthy person hear the plain facts, preferably before the secret gets a three-part television deal.',
      'Which little mystery could benefit from a witness besides yourself?',
    ],
    'the-gardener': [
      'Mrs. Sprout fed her begonias, her neighbors, and an alarming number of beetles. The woman forgot lunch. Be a better gardener: give something care today and put your own sandwich on the list.',
      'The roses have unionized and demand that their gardener take a break. Listen to the roses. Ask somebody to handle one chore, and eat something that did not come from a vending machine.',
      'What would the roses put on your personal maintenance schedule?',
    ],
    'the-lighthouse-keeper': [
      'Captain Certainty installed nine locks on a cupboard containing one biscuit. Before copying his management style, name the real risk, assign a sensible responsibility, and keep the instructions shorter than the cupboard.',
      'The rulebook has swallowed the office and is requesting dessert. Retire one rule whose purpose nobody can explain. Keep the safety requirement, if there is one, and test a less ridiculous method.',
      'Which bureaucratic barnacle could be removed without sinking the ship?',
    ],
    'the-storyteller': [
      'Grandfather Clank taught his pupils to oil a spoon before every meal. Nobody remembered why. Ask a teacher for the reason behind a useful custom, then test the custom rather than the spoon.',
      'The sacred manual was written by a committee whose chairman was a pigeon. Before obeying its seventeenth instruction, find out what problem it solved and whether that problem still has feathers.',
      'Which venerable instruction deserves a respectful but inconvenient question today?',
    ],
    'the-wayfarer': [
      'The magnificent racehorse Sir Zoom has entered six races scheduled for Tuesday at noon. Avoid his calendar. Pick one finish line, give it a time, and send the other five a polite apology.',
      'Your two imaginary horses are pulling a cart toward opposite bakeries. Stop feeding them more oats. Choose a destination, untie the unnecessary rope, and tell the waiting bakers which delivery will arrive.',
      'Which of your competing finish lines could wait until Wednesday?',
    ],
    'the-gentle-giant': [
      'The enormous Mr. Thump once settled an argument by sitting on the furniture. The furniture objected. Try a different demonstration of strength: lower your voice, name the problem, and negotiate one workable change.',
      'The strongest person in town has been holding a door open since Thursday. Everybody has gone home. Set a reasonable limit, explain it kindly, and let the door fulfill its ordinary destiny.',
      'Which display of heroic patience has outlived its practical purpose?',
    ],
    'the-lantern-bearer': [
      'The hermit has achieved perfect silence by unplugging his telephone and accidentally his refrigerator. Try a less ambitious retreat: take twenty minutes without notifications and write down the question that keeps interrupting you.',
      'Mr. Hush has spent a week discussing his troubles with a decorative pumpkin. The pumpkin is out of ideas. Call a thoughtful human and ask for ten minutes of listening, not a verdict.',
      'Who has a better perspective on your problem than the pumpkin?',
    ],
    'the-wheel': [
      'The Wheel of Extremely Unscheduled Events has spun again, and the prize is a Tuesday you did not order. Inventory what you can control, make one useful preparation, and refuse to wrestle the wheel itself.',
      'A fellow named Cog has been surprised by the same revolving door every Thursday. Write down the recurring problem and what happens just before it. Next Thursday, try entering from a different side.',
      'Which recurring surprise has become predictable enough to prepare for?',
    ],
  },
  nocturne: {
    'the-quiet-archivist': [
      'Sit with the detail that disturbed the otherwise orderly account of events. Write it down precisely, without inventing an explanation, and decide what evidence would make your suspicion worth pursuing.',
      "Silence is useful until it becomes an obligation to protect someone else's comfort. Choose a trusted listener and describe the incident you keep replaying, using the plainest words you can find.",
      'Which observation have you been reluctant to give a name?',
    ],
    'the-gardener': [
      'Nurturing is not merely an emotion; it is time, food, attention and shelter. Choose what you can genuinely sustain, and provide one of those things without making the recipient indebted to you.',
      'If your own needs repeatedly vanish beneath the needs of others, name the arrangement that permits it. Ask for a specific contribution and reserve a period of rest you do not have to earn.',
      'What care do you provide that you have trouble accepting?',
    ],
    'the-lighthouse-keeper': [
      'A boundary should clarify what you can offer, not punish someone for asking. State one limit directly, explain the practical reason, and describe what you are still willing to do.',
      'When control becomes a substitute for trust, everyone learns to conceal their mistakes. Replace one unnecessary approval with a clear standard, and allow another person to choose how they meet it.',
      'Which boundary protects a real need rather than an old fear?',
    ],
    'the-storyteller': [
      'There is value in knowledge passed from hand to hand. Seek a person whose experience you respect, ask about a mistake they learned from, and consider how that lesson applies to your situation.',
      'An inherited duty can feel like a promise you never actually made. Name the value underneath it, decide whether you share that value, and find a way to honor it without surrendering yourself.',
      'Which obligation did you inherit without ever choosing it yourself?',
    ],
    'the-wayfarer': [
      'Direction requires the willingness to leave some possibilities behind. Decide which outcome matters most this week, give it a specific measure of progress, and permit the other paths to remain temporarily unexplored.',
      'If you keep arriving exhausted without getting closer to your destination, examine the route rather than your stamina. Remove one conflicting commitment and choose a pace you can sustain beyond today.',
      'Which ambition is consuming effort without moving you toward its destination?',
    ],
    'the-gentle-giant': [
      'There is power in refusing to reproduce the harm that provoked you. Describe the behavior, state its effect, and set a limit without adopting the cruelty you are trying to resist.',
      'Endurance can conceal fear of displeasing someone. Notice where you are tolerating behavior you would defend a friend against; choose one boundary you can communicate and maintain safely.',
      'What would you defend for a friend but not yourself?',
    ],
    'the-lantern-bearer': [
      'Silence can reveal which concerns are yours and which you have inherited from the surrounding noise. Spend half an hour without an audience and write one question you would ask if nobody were judging.',
      'Isolation can become a room whose lock is on the inside. If your thoughts have begun repeating without offering anything new, invite a person you trust to hear them and ask an unfamiliar question.',
      'What might become clearer if you stopped carrying the question alone?',
    ],
    'the-wheel': [
      'Change can expose the limits of even careful planning. Identify what remains worth protecting under several possible outcomes, and make one preparation that does not require knowing which outcome will arrive.',
      'A repeated misfortune is not automatically a personal failing. Examine the pattern carefully, separate chance from a controllable decision, and change one element without accepting responsibility for everything around it.',
      'Which part of a repeating pattern is genuinely within your influence?',
    ],
  },
  'cosmic-rebel': {
    'the-quiet-archivist': [
      'Intuition is a useful informant with a spectacularly inconsistent filing system. Record the actual clue, distinguish it from your interpretation, and ask a question that could prove your favorite theory wrong.',
      'Private speculation can become a one-person conspiracy convention. Invite a skeptical friend to examine the evidence, not to applaud the sophistication of your suspicions or supply the missing villain.',
      'What evidence would persuade you to revise your private theory?',
    ],
    'the-gardener': [
      'Care is infrastructure, not a personality trait. Identify the meal, time, money or labor that keeps a person or project functioning, and contribute something that will still be useful tomorrow.',
      'Being the designated emotional power station is not a renewable energy strategy. Identify one person who can share the work, make a concrete request, and protect the time you recover.',
      'Which form of care has become an unpaid permanent assignment?',
    ],
    'the-lighthouse-keeper': [
      'Authority earns its keep by making coordination cheaper. If everyone needs your permission for ordinary decisions, document the actual constraint, delegate the method, and make yourself available for exceptional cases.',
      'Some rules are fossilized solutions to problems that stopped existing years ago. Ask who benefits, identify the current risk, and propose a measurable trial without the unnecessary restriction.',
      'Which rule would fail an audit of its present usefulness?',
    ],
    'the-storyteller': [
      'Expertise is more useful than prestige. Ask someone with relevant experience to describe a failure, not just a success; borrow the lesson and verify that the conditions still resemble yours.',
      'Tradition deserves neither automatic obedience nor automatic contempt. Identify the original function of a practice, check whether it still works, and propose a replacement only if it does the job better.',
      'Which celebrated rule survives because nobody checks its results anymore?',
    ],
    'the-wayfarer': [
      'Motion is not a metric unless you have chosen a destination. Define a result you can demonstrate by the end of the week, cancel one competing activity, and start with the bottleneck.',
      'Your calendar is not a democracy in which every ambition gets equal airtime. Rank two competing goals, put one on hold, and tell the affected people before they discover your imaginary capacity.',
      'Which goal would win if your calendar had to balance?',
    ],
    'the-gentle-giant': [
      'Self-control is useful when it helps you achieve an outcome, not when it turns you into a silent receptacle for bad behavior. Describe the problem and request a specific change without escalating the conflict.',
      "If your reputation for patience depends on absorbing everyone else's bad decisions, renegotiate the deal. State the limit, explain the consequence you can actually uphold, and let the other person respond.",
      'Which boundary would make your patience a choice again?',
    ],
    'the-lantern-bearer': [
      'Advice from a hundred people often produces a beautifully crowded spreadsheet and no decision. Switch off the feed, write your own criteria, and identify which missing fact would actually change your choice.',
      'Independent thinking does not require becoming the only available source of information. Ask somebody with a different viewpoint to critique one assumption, and resist recruiting them into your internal cheering section.',
      'Which assumption needs a thoughtful opponent rather than another echo?',
    ],
    'the-wheel': [
      'Randomness does not care about your personal development narrative. Build a plan that survives more than one outcome: identify your essential resource, protect it, and take advantage of opportunities without betting everything on them.',
      'If the same supposedly surprising problem keeps arriving, update your model. Record the trigger, your usual response, and its result; then change one variable the next time the pattern appears.',
      'Which recurring surprise should have graduated into your operating assumptions?',
    ],
  },
}
