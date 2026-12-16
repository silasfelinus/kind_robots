import type { OracleReaderId } from '../types'

type Voice = readonly [string, string, string]

export const COGS_EDITORIAL_ONE: Record<
  OracleReaderId,
  Record<string, Voice>
> = {
  kind: {
    'ace-of-cogs': [
      'A tangible opportunity deserves a practical beginning. Choose the skill, tool or small purchase that would genuinely improve your everyday life, establish what you can afford, and try it before committing more resources.',
      'An appealing opportunity can be poorly timed. Check the costs, the work required and the benefit you expect; if the numbers do not fit, try a smaller version rather than forcing the original plan.',
      'Which small investment of time or materials could improve your ordinary week?',
    ],
    'two-of-cogs': [
      'When two obligations compete, give both a place in a realistic schedule instead of relying on memory. Identify which has the less flexible deadline, and ask for an adjustment before either becomes urgent.',
      'If juggling commitments requires constant improvisation, reduce the number in motion. Choose one task to postpone or delegate, confirm the change with anyone affected, and protect a little spare capacity.',
      'Which competing responsibility needs a clearer place in your schedule?',
    ],
    'three-of-cogs': [
      'Good collaboration begins with an agreed result and respect for different skills. Ask a teammate what they need from your part, show them an early version, and make one improvement based on their feedback.',
      "If shared work keeps generating duplicated effort, clarify who owns each piece and what finished looks like. Agree on one handoff before making further changes to somebody else's work.",
      'Whose expertise could improve a specific part of your work?',
    ],
    'four-of-cogs': [
      'Security can be supported by clear limits. Set aside the resources needed for your essentials, decide what you can freely share or spend, and make a plan that leaves some room for enjoyment.',
      'Holding on to everything can make useful resources inaccessible. Identify one possession or commitment you no longer need, consider its real value, and choose a safe way to put it to better use.',
      'Which resource are you protecting, and what purpose does that protection serve?',
    ],
    'five-of-cogs': [
      'A shortage of money, time or support deserves practical attention rather than shame. Identify the most urgent need, check what assistance is available, and contact a person or service that might help meet it.',
      'If your circumstances are improving, reinforce the part that helped. Check which practical need remains unmet, ask for appropriate support, and give any new stability time to become dependable.',
      'Which practical need could you name clearly enough to ask for help?',
    ],
    'six-of-cogs': [
      'Generosity works best when it meets a need the recipient actually has. Ask what would help, decide what you can give without resentment, and offer it without requiring a particular performance of gratitude.',
      'If an exchange has become unequal, clarify the terms rather than silently accumulating grievances. Identify whether the arrangement is a gift, a loan or shared work, and agree what each person can expect.',
      'What could you give or receive on terms that feel genuinely fair?',
    ],
  },
  celestine: {
    'ace-of-cogs': [
      'A seed is a promise with a very modest storage requirement. Choose one useful thing you can begin with the resources already available, give it a little regular attention, and notice what grows.',
      'Even a beautiful seed needs suitable soil. Check whether your new project has room in your calendar and budget, then prepare a smaller patch if the original garden is too ambitious.',
      'What practical possibility deserves a little room to grow?',
    ],
    'two-of-cogs': [
      'Two spinning plates are lovely until dinner becomes a circus. Make a simple rhythm for your competing duties, and leave one quiet interval where neither requires your attention.',
      'The second plate has become a third, fourth and fifth. Put one safely on the table, renegotiate its deadline, and enjoy discovering how much easier the remaining dance becomes.',
      'What could you set down temporarily without losing the balance you want?',
    ],
    'three-of-cogs': [
      'A mosaic owes its beauty to pieces that do not all resemble one another. Invite somebody with a different skill to examine one part of your creation, and make room for their contribution to change it.',
      'When the mosaic pieces will not fit, inspect the shared design rather than blaming the colors. Ask each contributor what they understand their task to be, and agree on the join between them.',
      "Which piece of your project would benefit from a different maker's hands?",
    ],
    'four-of-cogs': [
      'A little treasure chest can make future adventures possible. Give your essentials a secure place, then choose one modest pleasure you can enjoy without disturbing the reserve you intend to keep.',
      'A locked cupboard full of unused teacups is not necessarily a prosperous cupboard. Choose something that no longer serves you, give it a new purpose, and notice the room it leaves behind.',
      'What could be shared or enjoyed without weakening your sense of security?',
    ],
    'five-of-cogs': [
      'A cold street can look endless when you have been walking it alone. Look for one accessible place of warmth, assistance or companionship, and let yourself accept a real offer rather than waiting for perfect conditions.',
      'A small open door matters even if the whole winter has not ended. Notice the assistance that has made something easier, follow up on it, and keep the next step manageable.',
      'What reachable source of support might make your day less difficult?',
    ],
    'six-of-cogs': [
      'A basket of fruit becomes a better gift when you know what its recipient enjoys. Offer something within your means, listen to what they would welcome, and allow their response to be their own.',
      'A gift with an invisible string can become a surprisingly complicated kite. Examine one exchange that feels uncomfortable, make its expectations explicit, and choose whether to continue under clearer terms.',
      'Which generous act would feel freer with its expectations made clear?',
    ],
  },
  sprocket: {
    'ace-of-cogs': [
      'The goblin of Opportunity has delivered a golden acorn, complete with an extremely long maintenance manual. Read the useful page. Choose one affordable experiment before buying a forest of expensive accessories.',
      'The golden acorn has arrived with a mortgage-sized flowerpot. Decline the pot. Find a smaller container, check the real requirements, and try growing something before acquiring the ceremonial gardening tractor.',
      'Which shiny opportunity could you test without buying its entire accessory catalog?',
    ],
    'two-of-cogs': [
      'Mr. Juggle has kept two potatoes in the air and volunteered to catch a refrigerator. Do not follow his career path. Check your actual capacity, schedule the two necessary jobs, and decline the appliance.',
      'The municipal juggling act is dropping its own schedule. Put down one optional commitment, tell its owner where you left it, and stop awarding yourself circus prizes for preventable emergencies.',
      'Which refrigerator have you mistakenly accepted into your potato act?',
    ],
    'three-of-cogs': [
      'Three master builders have constructed a staircase, a chimney, and a very surprised chicken coop. Agree on the building first. Assign the pieces, show each other the drawings, and settle the awkward joins before lunch.',
      'The architect and the bricklayer have both installed a magnificent door in different walls. Establish who owns the next decision, compare the plans, and make one common drawing before purchasing another doorknob.',
      'Which shared project needs fewer brilliant solo performances and one common plan?',
    ],
    'four-of-cogs': [
      'Count Clutch has accumulated four magnificent coins and refuses to buy a chair. The floor is getting tedious. Protect the funds you actually need, then decide what reasonable use the remaining coins might serve.',
      'The count has installed a second lock on his box of unused locks. Identify something you are maintaining without benefit, release it responsibly, and resist buying a commemorative third lock.',
      'Which treasured reserve has forgotten what it was supposed to make possible?',
    ],
    'five-of-cogs': [
      'The Department of Heroic Shivering has issued you a badge instead of a coat. Return the badge. Name the practical help you need, ask someone who might provide it, and accept a useful answer.',
      'A kindly skeleton has opened the coat cupboard. Excellent; this is not the moment to give a speech about self-sufficiency. Accept what helps, check what remains missing, and plan the next practical request.',
      'Which missing coat deserves more attention than your heroic shivering?',
    ],
    'six-of-cogs': [
      'Baron Benevolent donated six umbrellas to the Society of Indoor Fish. Ask before giving. Find out what would genuinely help somebody, offer what you can spare, and leave the fish to their sensible objections.',
      "The baron's gift basket contains a very long invoice printed in invisible ink. If an exchange has acquired hidden conditions, name them, renegotiate the arrangement, and decline to call an obligation a present.",
      'Which gift would become kinder if its invisible invoice disappeared?',
    ],
  },
  nocturne: {
    'ace-of-cogs': [
      'Material beginnings become meaningful through what they allow you to sustain. Identify one useful opportunity that fits your present resources, and make a modest commitment whose consequences you understand before accepting it.',
      'Desire can make an opportunity seem more substantial than its terms warrant. Examine the actual costs and conditions, and decline a commitment whose burden would undermine the very security you seek.',
      'Which possibility would remain desirable if its material requirements were fully visible?',
    ],
    'two-of-cogs': [
      'Balance is not the appearance of equal effort; it is an arrangement that respects competing necessities. Identify the obligation with the least flexibility, reserve its time, and adjust the others openly.',
      'An exhausting equilibrium may conceal a shortage rather than a failure of discipline. Name the resource that is missing, renegotiate one demand on it, and stop treating constant recovery as ordinary functioning.',
      'Which demand makes your current balance possible only through exhaustion?',
    ],
    'three-of-cogs': [
      "Trust in collaborative work grows when each person's contribution can be understood and relied upon. Name the standard you are working toward, invite informed criticism, and honor the expertise that alters your initial plan.",
      'Unspoken expectations can turn capable collaborators into apparent obstacles. Clarify the responsibility each person accepted, distinguish the disagreement from personal judgment, and agree on a concrete way to continue.',
      'What expectation of a collaborator has not yet been made explicit?',
    ],
    'four-of-cogs': [
      'The wish to preserve security can be reasonable even when others find it excessive. Determine what you genuinely need to protect, name the limit that serves that purpose, and distinguish it from unnecessary deprivation.',
      'Possessions can offer a feeling of permanence that their actual usefulness does not justify. Examine one thing you maintain from fear of losing it, and decide whether releasing it would serve your present needs.',
      'Which possession has acquired more emotional responsibility than it can reasonably bear?',
    ],
    'five-of-cogs': [
      'Hardship can make asking for assistance feel like admitting something about your worth. It is not a measure of worth. Identify the specific need, seek an appropriate source of help, and preserve your dignity.',
      'When a period of scarcity begins to ease, you may still find yourself expecting its old restrictions. Examine what has actually changed, protect the stability you have, and accept support where it remains needed.',
      'Which unmet need has been made harder to address by shame?',
    ],
    'six-of-cogs': [
      'Giving does not establish ownership over the person receiving. Offer help that respects their choices, acknowledge the limits of your own resources, and accept that gratitude cannot be collected as a debt.',
      'An unequal exchange can persist because neither person has named its terms. Describe the imbalance, distinguish chosen generosity from obligation, and ask for an arrangement that leaves both parties free to decline.',
      'Which exchange would benefit from an explicit agreement about its expectations?',
    ],
  },
  'cosmic-rebel': {
    'ace-of-cogs': [
      'An opportunity is not a bargain until you understand its total cost. Define the benefit, include maintenance and time, and run the cheapest useful experiment before investing in the full proposal.',
      'A promising offer is allowed to fail a basic feasibility check. Calculate the actual requirements, compare a smaller alternative, and reject the notion that declining a bad deal demonstrates insufficient ambition.',
      'Which attractive prospect survives an honest accounting of its requirements?',
    ],
    'two-of-cogs': [
      'If everything is urgent, your scheduling system has lost its ability to distinguish anything. Rank the deadlines by consequence, assign actual time to each, and keep a buffer for predictable unpredictability.',
      'A schedule that succeeds only when nothing unexpected happens is already over capacity. Remove or defer one commitment, communicate the change, and stop relying on future you to absorb the discrepancy.',
      'Which commitment could you reschedule before it becomes an emergency?',
    ],
    'three-of-cogs': [
      'Collaboration is not multiple people independently completing their preferred version of a project. Agree on acceptance criteria, assign ownership, and expose a rough working result early enough for feedback to matter.',
      "If your team's integration costs exceed the work itself, inspect the interfaces. Specify who owns the decision, agree what each component delivers, and test the handoff before another round of parallel effort.",
      'Which handoff would improve if both sides agreed on what finished means?',
    ],
    'four-of-cogs': [
      'A reserve is useful because it protects you from specific disruptions. Define the disruption you are preparing for, keep the resources it warrants, and stop confusing accumulation with an independent measure of success.',
      'Hoarding capacity can be just as wasteful as spending it carelessly. Identify an underused resource, calculate its maintenance cost, and put it to work or release it if doing so meets your actual needs.',
      'Which resource is idle because nobody has defined what it is for?',
    ],
    'five-of-cogs': [
      'A shortage is a resource problem, not a character diagnosis. Identify the immediate gap, find the relevant assistance or expertise, and ask a specific question instead of spending your remaining energy defending your dignity.',
      'An improvement is worth consolidating before expanding your commitments again. Verify which essential need is now covered, maintain the arrangement that made it possible, and address the next gap without assuming the entire problem is solved.',
      'Which source of practical support could help close a real gap?',
    ],
    'six-of-cogs': [
      "If you want to help, optimize for the recipient's actual needs rather than the photogenic quality of the gift. Ask what is useful, set a realistic budget of resources, and respect the answer.",
      'Unstated conditions turn generosity into a badly documented contract. Identify what you expected in return, clarify the terms with the other person, and stop treating imagined obligations as mutually accepted agreements.',
      'Which exchange contains a condition only one participant knows about?',
    ],
  },
}
