import type { OracleReaderId } from '../types'

type Voice = readonly [string, string, string]

export const SPARKS_EDITORIAL_TWO: Record<
  OracleReaderId,
  Record<string, Voice>
> = {
  kind: {
    'eight-of-sparks': [
      'When several opportunities arrive together, identify the one that genuinely needs a prompt response. Answer it clearly, confirm the next step, and leave the other messages for a planned time.',
      'Too many rapid decisions can create more work than progress. List what is actually time-sensitive, pause one avoidable commitment, and confirm the details before agreeing to anything else.',
      'Which opportunity needs a quick answer rather than a bigger plan?',
    ],
    'nine-of-sparks': [
      'You have learned something from the difficulties already encountered. Use that knowledge to protect your remaining energy: identify the next necessary step, arrange help if available, and leave an adequate margin for rest.',
      'If persistence has turned into constant vigilance, examine what actually remains to be done. Drop an unnecessary precaution, ask someone to share the load, and decide when continued effort is worth reassessing.',
      'Which precaution could you relax without risking what matters?',
    ],
    'apprentice-of-sparks': [
      'Let curiosity guide a small project without requiring mastery first. Choose one technique you have never tried, find a beginner-friendly example, and spend twenty minutes making your own version of it.',
      'When new ideas arrive faster than you can investigate them, choose one question for today. Put the others on a list, finish a small experiment, and decide what you learned before switching subjects.',
      'What would you enjoy learning by making something imperfect?',
    ],
    'wanderer-of-sparks': [
      'Enthusiasm can help you begin something you have postponed. Choose one meaningful action you can complete today, check that it fits your other responsibilities, and use your energy to do it.',
      'A burst of excitement is not proof that a commitment fits your life. Before volunteering, check your available time, define a manageable first step, and delay any larger promise until you understand the work.',
      "Where could today's enthusiasm become one completed action?",
    ],
    'keeper-of-sparks': [
      'Confidence can help you create an environment where other people contribute freely. Share a skill, welcome a different approach, and make one decision that reflects what you value rather than what might win approval.',
      "If comparison is discouraging you from doing something you enjoy, stop examining other people's finished results for a while. Choose one personal standard and make a small piece of work that meets it.",
      'What would you create if your own judgment were enough?',
    ],
    'elder-of-sparks': [
      'Turn a broad vision into an arrangement people can work with. Explain the outcome, assign clear responsibilities, and invite collaborators to suggest methods that may work better than the ones you initially imagined.',
      'If leadership has become a need to approve every detail, choose one decision another person can make. Agree on the result you need and allow them to determine how to achieve it.',
      'Which decision could you delegate without sacrificing the shared goal?',
    ],
  },
  celestine: {
    'eight-of-sparks': [
      'A sudden tailwind is delightful when you know where you are going. Choose the invitation worth answering today, send a clear reply, and enjoy moving without having to reinvent the entire journey.',
      'When the sky fills with shooting stars, you need not chase every streak of light. Choose one genuine opening, check the details, and let the rest pass without becoming appointments.',
      'Which bright opening deserves your attention before the moment passes?',
    ],
    'nine-of-sparks': [
      'A traveler with scuffed boots has something a new pair cannot provide: knowledge of the terrain. Use what you learned to plan one manageable stretch, and reserve enough energy to enjoy arriving.',
      "A lantern does not prove its devotion by burning through all its oil. Check which task still needs your attention, share a responsibility, and let tonight's rest belong to the journey too.",
      'What would make the final stretch more sustainable and less heroic?',
    ],
    'apprentice-of-sparks': [
      'A new skill is a lovely excuse to become a beginner again. Pick one intriguing technique, collect the simplest materials, and give yourself an hour to discover what happens when you try it.',
      'A butterfly can visit many flowers, but an apprentice needs time to examine one. Choose the idea you most want to understand and finish a tiny experiment before following another bright distraction.',
      'Which curiosity would reward an hour of patient attention?',
    ],
    'wanderer-of-sparks': [
      'The road looks particularly inviting when an idea has given you fresh energy. Choose a small destination, take the first step while you feel eager, and leave enough space to enjoy the journey.',
      'A spirited horse deserves a rider who notices the road. Before galloping into another commitment, check what you have already promised and choose a trial that will not trample your other plans.',
      'Which adventure could begin today without borrowing time from tomorrow?',
    ],
    'keeper-of-sparks': [
      'A warm fire makes room for other people to bring their own sparks. Invite someone to share an idea, encourage the part that excites them, and let your enthusiasm make the room more welcoming.',
      "Another person's brilliant fireworks need not make your own lantern seem inadequate. Step away from the comparison, make something that delights you, and notice what your particular taste contributes to the world.",
      'Which part of your creativity would you miss if you imitated someone else?',
    ],
    'elder-of-sparks': [
      'A grand festival needs a host who understands why the guests came. Describe the experience you want to create, invite others to contribute their own talents, and give each person a real part to own.',
      'A conductor who plays every instrument leaves the orchestra rather underemployed. Share the desired melody, let another musician lead one rehearsal, and listen for a result you could not have produced alone.',
      'Whose creative contribution would grow if you offered more room?',
    ],
  },
  sprocket: {
    'eight-of-sparks': [
      'The Express Postal Bat has delivered eight invitations before breakfast and is demanding a biscuit. Answer the one that expires first, write the next step clearly, and send the bat home.',
      "The town's eight messenger bats have flown into the same umbrella. Sort the messages by actual deadlines, reply to the urgent one, and stop opening new umbrellas until the bats have dispersed.",
      'Which message needs your reply before the next messenger bat arrives?',
    ],
    'nine-of-sparks': [
      'Sir Dent has survived nine adventures and acquired a helmet with the silhouette of a potato. Trust what the dents taught him: prepare for the remaining obstacle, pack lunch, and stop volunteering for extra dragons.',
      'The watchman has been guarding the castle against a suspiciously stationary shrub. Identify the actual remaining threat, arrange a shift change, and let the shrub continue its quiet career in horticulture.',
      'Which shrub can you finally remove from your list of emergencies?',
    ],
    'apprentice-of-sparks': [
      'Young Professor Fizz invented an excellent machine that produced toast with all the enthusiasm of a volcano. Try one unfamiliar technique on a harmless scale, and write down what the first attempt teaches you.',
      'The apprentice has enrolled in the schools of juggling, engraving, and experimental pudding simultaneously. Pick one intriguing lesson, finish the smallest exercise, and let the other pudding wait until tomorrow.',
      'Which little invention deserves to become more than a shopping list?',
    ],
    'wanderer-of-sparks': [
      'Sir Gallop has leapt onto a horse and discovered that the horse is facing the bakery. Check your direction, choose one destination, and let your enthusiasm carry you somewhere you actually intended to go.',
      'Your inner adventurer has volunteered to climb three mountains and cater a picnic by Thursday. Check the calendar, withdraw one premature promise, and try a hill before ordering the commemorative expedition hat.',
      'Which heroic promise should be a modest expedition instead?',
    ],
    'keeper-of-sparks': [
      'Madame Blaze has a splendid hat and enough confidence to lend the spare feathers to beginners. Offer someone a useful encouragement, then make something reflecting your own peculiar and entirely legitimate taste.',
      'The Society of Superior Fireworks has issued you an imaginary ranking and a very real headache. Cancel the subscription, choose one thing you enjoy making, and judge it by the pleasure or usefulness it provides.',
      'What would you make if the fireworks judges went home early?',
    ],
    'elder-of-sparks': [
      'King Flambé has commissioned a glorious parade and personally appointed himself tambourine inspector. Resist the tambourine tyranny: explain the goal, hand someone a meaningful responsibility, and let the parade acquire a few surprises.',
      'The emperor of scissors will not let anyone cut a ribbon without his signature. Choose one task another person can handle, agree what finished means, and put the imperial scissors away for an afternoon.',
      'Which collaborator deserves custody of the royal scissors?',
    ],
  },
  nocturne: {
    'eight-of-sparks': [
      'Speed can be useful when it serves a deliberate choice. Identify the opportunity whose timing matters, respond with a specific commitment, and protect yourself from the pressure to answer everything at once.',
      "Urgency can make another person's priorities feel indistinguishable from your own. Find the decision with a real deadline, verify what happens if you wait, and give the remaining decisions their own time.",
      'Which urgency is real, and which merely feels contagious?',
    ],
    'nine-of-sparks': [
      'Experience can sharpen judgment without requiring you to remain permanently on guard. Distinguish the danger you have already survived from the challenge still ahead, and reserve your effort for the latter.',
      'An old wound can persuade you that every unfamiliar situation demands the same defenses. Identify what is genuinely different this time and adjust one precaution without abandoning the boundary that still protects you.',
      'What old defense might no longer fit your present circumstances?',
    ],
    'apprentice-of-sparks': [
      'A beginner can notice possibilities that expertise has learned to dismiss. Choose an unfamiliar technique, try it privately on a manageable scale, and record what surprised you without judging your aptitude prematurely.',
      'Novelty can become a refuge from the discomfort of learning. Notice which subject you abandon when it becomes difficult, and complete one modest exercise before deciding whether your curiosity has truly faded.',
      'Which difficulty deserves one more attempt before you leave it behind?',
    ],
    'wanderer-of-sparks': [
      'Desire can be a source of momentum when you give it a definite destination. Choose a concrete action that respects the commitments already in your life and let the experience guide your next move.',
      'The excitement of departure can conceal an unwillingness to remain with difficulty. Before committing to a new pursuit, consider whether you are escaping an old obligation that needs an honest conclusion.',
      'What distinguishes this new adventure from an escape route?',
    ],
    'keeper-of-sparks': [
      'Confidence is most convincing when it does not require controlling the attention in a room. Express your preferences clearly, allow others their own interests, and encourage one person without making their achievement a comparison.',
      "When another person's success feels like evidence against you, examine the standard you have borrowed. Identify something you value in your own work and choose a private act of creation that honors it.",
      'Which borrowed measure of success makes your own work harder to enjoy?',
    ],
    'elder-of-sparks': [
      'Vision becomes leadership when other people can recognize their place within it. Explain what matters, acknowledge the limits of your own perspective, and give someone genuine authority over a part of the undertaking.',
      'A desire to protect the original vision can become a desire to prevent other people from influencing it. Identify the principle that must remain, then delegate a choice about how that principle is expressed.',
      "Which part of your vision could become stronger through another person's judgment?",
    ],
  },
  'cosmic-rebel': {
    'eight-of-sparks': [
      'A fast response is valuable when delay has a cost. Rank incoming requests by actual deadlines, answer the consequential one, and specify the next action instead of generating three more discussion threads.',
      'Do not confuse a full inbox with a mandate to act. Identify which messages lose value with delay, batch the rest, and refuse to create commitments merely to clear your notification count.',
      'Which response would matter more than achieving inbox zero?',
    ],
    'nine-of-sparks': [
      'Past setbacks are useful data, not an instruction to keep every alarm switched on. Identify the remaining risk, choose a proportionate safeguard, and budget enough energy to finish without inventing a second ordeal.',
      'Perseverance is not a requirement to maintain a failed operating mode indefinitely. Review the remaining work, remove an unnecessary safeguard, and set a clear condition for reassessing whether the effort still pays off.',
      'Which precaution has become costlier than the risk it addresses?',
    ],
    'apprentice-of-sparks': [
      'Curiosity is cheap research if you turn it into a test. Pick an unfamiliar method, define what you want to learn, and run a tiny experiment before buying the full equipment catalog.',
      'Collecting new interests can become an elaborate way to avoid becoming competent at any of them. Pick one question, finish a small test, and make your next choice based on the result.',
      'Which intriguing question can you answer without purchasing another hobby?',
    ],
    'wanderer-of-sparks': [
      'An exciting idea becomes useful when it creates an outcome. Pick one action you can complete while the energy is available, define what it delivers, and do not confuse the launch announcement with delivery.',
      'Excitement has excellent sales skills and poor capacity planning. Check your existing commitments, cancel an unrealistic promise before it causes trouble, and test the new idea without staking your entire schedule on it.',
      'Which enthusiastic commitment needs a reality check before you make it?',
    ],
    'keeper-of-sparks': [
      'A confident person can help others succeed without treating every achievement as a threat to market share. Share a useful technique, invite a dissenting idea, and make something that reflects your actual priorities.',
      'Comparison is a lousy design brief if you want an original result. Stop monitoring the competition long enough to define your own criterion, make a small artifact, and evaluate it against that criterion.',
      'What would your work look like without an imaginary leaderboard?',
    ],
    'elder-of-sparks': [
      'A vision nobody else can execute is still mostly a presentation. Define the result, communicate the constraints, give collaborators ownership of specific decisions, and judge success by what the group delivers rather than your involvement.',
      'Micromanagement is what happens when a leader outsources work but refuses to outsource decisions. Choose one clearly bounded deliverable, specify acceptance criteria, and stop requiring permission for every reasonable method of reaching them.',
      'Which approval step exists mainly to reassure you that you are in charge?',
    ],
  },
}
