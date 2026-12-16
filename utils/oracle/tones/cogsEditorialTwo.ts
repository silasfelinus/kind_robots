import type { OracleReaderId } from '../types'

type Voice = readonly [string, string, string]

export const COGS_EDITORIAL_TWO: Record<
  OracleReaderId,
  Record<string, Voice>
> = {
  kind: {
    'seven-of-cogs': [
      'Before putting another week into a project, examine the results of the weeks already spent. Compare the progress with what you hoped for, then decide whether patience, a different approach, or a smaller goal is appropriate.',
      'A disappointing return does not necessarily mean you chose badly at the start. Check the assumptions that guided your effort, identify what has changed, and redirect one portion of your resources toward a more promising approach.',
      'Which result would justify another week of your attention?',
    ],
    'nine-of-cogs': [
      'Enjoy something that your own effort has made possible. Set aside an afternoon, a small convenience, or a favorite meal without treating the enjoyment as another achievement that needs to be earned or displayed.',
      'Independence can become exhausting when you insist on doing everything yourself. Identify one responsibility you can share without sacrificing your autonomy, and arrange help that lets you keep the part you actually enjoy.',
      'What comfort has your effort earned that you seldom let yourself use?',
    ],
    'ten-of-cogs': [
      'A resource becomes a lasting gift when others can use it without depending on your presence. Document a useful skill or arrangement, share it with the people it affects, and make its upkeep understandable.',
      'A family or shared project may inherit obligations that no longer match its resources. Discuss one recurring cost or expectation openly, and revise the arrangement so that its benefits do not require hidden sacrifices.',
      'What could you leave easier to maintain for the people who follow you?',
    ],
    'apprentice-of-cogs': [
      'A new practical skill is worth learning through direct experience. Choose one beginner-sized task, gather the necessary materials, and ask a knowledgeable person to help you identify the part that needs practice rather than perfection.',
      'If an ambition keeps remaining on your list without reaching the workbench, reduce its first requirement. Choose an exercise you can finish with available resources, complete it, and decide what you need to learn afterward.',
      'Which useful skill could you begin practicing with what you already have?',
    ],
    'wanderer-of-cogs': [
      'A dependable effort repeated regularly can accomplish more than occasional heroic bursts. Identify one routine that supports an important goal, give it a realistic place in your week, and make it easy to resume after interruptions.',
      'If your routine has stopped serving its original purpose, examine the results rather than praising your consistency. Change one part of the method, test it for a defined period, and keep what makes the work more useful.',
      'Which small routine deserves a dependable place in your week?',
    ],
    'keeper-of-cogs': [
      'Practical care can make a difficult week more manageable. Prepare a meal, organize a shared resource, or create a reliable routine that supports both you and somebody else without requiring unlimited time or expense.',
      "If maintaining everyone's comfort has left your own essentials unattended, choose one responsibility to share. Reserve time for your own food, rest or practical needs before taking on another discretionary task.",
      'What ordinary provision would make your surroundings kinder to inhabit?',
    ],
    'elder-of-cogs': [
      'Stewardship means using resources in ways that sustain their purpose over time. Review one budget, project or shared possession, identify the essential maintenance, and choose a responsible improvement that benefits the people who rely on it.',
      "Control over a resource can make it tempting to treat other people's choices as personal decisions. Clarify the limits of your responsibility, share relevant information, and invite input from the people affected before setting the terms.",
      'Which resource could you manage more responsibly by sharing its decisions?',
    ],
  },
  celestine: {
    'seven-of-cogs': [
      'A gardener who digs up a seed every morning to inspect its progress is not helping the seed. Choose a reasonable review date, record one visible sign of growth, and tend the conditions in the meantime.',
      'Sometimes the garden needs a different crop rather than another season of waiting. Examine the yield, identify what is consuming resources without producing a benefit, and prepare one small patch for something new.',
      'What evidence would tell you whether to keep tending this particular garden?',
    ],
    'nine-of-cogs': [
      'An afternoon in a garden you helped create is a lovely kind of abundance. Choose one result of your patient effort, experience it rather than improving it, and let the time belong entirely to you.',
      'A garden surrounded by an elegant wall can still feel lonely. Invite a person whose company you enjoy, or share one task that has become tedious, without giving away the independence you value.',
      'What would make the life you have cultivated more enjoyable to inhabit?',
    ],
    'ten-of-cogs': [
      'A house becomes a home across generations through the recipes, stories and useful habits people pass along. Choose one thing you know how to do and teach it to somebody who would genuinely welcome it.',
      'The family silver is not worth polishing if nobody wants to use it. Ask what your people actually value, preserve the tradition that nourishes them, and reconsider the duties that survive merely through repetition.',
      'Which inheritance would be more valuable as shared knowledge than as an object?',
    ],
    'apprentice-of-cogs': [
      'A little workshop awaits inside any ordinary afternoon with a curious person and a few materials. Choose one tangible thing to learn, try a simple example, and keep the first imperfect object as evidence of beginning.',
      "The apprentice's beautiful notebook has become a museum of projects not yet attempted. Pick one page, gather only its essential materials, and let a modest finished example become the notebook's first working exhibit.",
      'What could your hands learn that another hour of planning would not teach?',
    ],
    'wanderer-of-cogs': [
      'A patient traveler gathers distance from ordinary footsteps. Give one worthwhile effort a regular, manageable place in your days, and let its accumulated progress surprise you when you look back.',
      'The traveler has discovered that his faithful footsteps have worn a perfect circle into the road. Check the destination, change one part of the route, and keep the steady pace that still serves you.',
      'Which steady practice would become more rewarding with a slightly different route?',
    ],
    'keeper-of-cogs': [
      'A welcoming table is made through small practical details: something nourishing, a clear place to sit, and an invitation that does not demand a performance. Offer one such kindness, and include yourself among its recipients.',
      'The lovely kitchen is not meant to consume its cook. Ask someone to share the preparation, simplify what you provide, and set a place for yourself instead of serving indefinitely from the doorway.',
      'Which practical kindness would become more sustainable if you shared its preparation?',
    ],
    'elder-of-cogs': [
      'A fruitful orchard is a pleasure because somebody planned for its seasons, not just its harvest. Choose one valuable resource you care for, attend to its future needs, and share some of its usefulness with others.',
      'A prosperous garden can become remarkably unwelcoming when its owner insists on controlling every flower. Decide what truly needs protection, invite a trusted person to make a meaningful choice, and let the garden grow beyond your preferences.',
      'Which resource would flourish under wiser stewardship rather than tighter control?',
    ],
  },
  sprocket: {
    'seven-of-cogs': [
      'The Count of Impatience has planted a turnip and scheduled its graduation ceremony. Check the actual growing time, give your project a sensible review date, and stop excavating the turnip for hourly progress reports.',
      "The count's splendid turnip enterprise has produced nothing but commemorative stationery. Compare the original expectation with the actual yield, change one important condition, and refuse to water the stationery for another season.",
      'Which project deserves patience, and which is merely expensive stationery?',
    ],
    'nine-of-cogs': [
      'Lady Velvet has cultivated nine excellent grapevines and refuses to eat a grape because the harvest statistics look so impressive. Eat the grape. Enjoy one useful result of your work before devising another improvement project.',
      'Lady Velvet has employed herself as gardener, accountant, gatekeeper and ceremonial grape inspector. Hire or enlist a little help where practical, then take an afternoon to enjoy the garden rather than supervise its existence.',
      'Which grape have you been saving for a more deserving version of yourself?',
    ],
    'ten-of-cogs': [
      'The ancestors have bequeathed a splendid mansion, a recipe for soup, and seventeen confusing keys. Label the keys. Preserve one practical piece of knowledge so the next person can use it without summoning a committee.',
      'The ancestral umbrella collection requires three custodians and a ceremonial ladder. Ask which inherited responsibility still serves the people involved, keep the useful parts, and retire the rest without staging a feud among the portraits.',
      'Which inherited arrangement needs instructions rather than another generation of confusion?',
    ],
    'apprentice-of-cogs': [
      'The apprentice has bought a magnificent apron embroidered with Master of Everything. Excellent wardrobe, questionable evidence. Pick one useful technique, practice it on a modest example, and let the apron wait for its promotion.',
      'The apprenticeship has completed three courses on purchasing hammers and not one nail has moved. Choose a simple task, use a tool you already possess, and let its result suggest your next lesson.',
      'Which useful thing could you make before your ceremonial apprenticeship badge arrives?',
    ],
    'wanderer-of-cogs': [
      'Sir Plod rides a magnificent tortoise named Tuesday. They are excellent at arriving because they actually leave the house. Choose a small recurring task, give it a regular appointment, and make consistency more important than spectacle.',
      'Sir Plod and Tuesday have completed their four hundredth circuit of the wrong fountain. Check the result your routine produces, adjust the route if necessary, and stop awarding the tortoise medals for mileage alone.',
      'Which reliable routine deserves a destination check before another lap?',
    ],
    'keeper-of-cogs': [
      'Madame Hearth has arranged twelve beautiful dinners and forgotten to acquire a chair for herself. Provide one useful comfort, enlist a willing helper, and make certain the person doing the providing gets a seat.',
      "The household's magical pantry has been replenishing itself through one increasingly tired person. Identify a task somebody else can do, give clear instructions, and protect the time you need for your own maintenance.",
      'Which helpful household task deserves a second pair of hands rather than more wizardry?',
    ],
    'elder-of-cogs': [
      'King Pocket presides over a splendid treasury and an extremely squeaky front gate. Inspect the practical maintenance before commissioning another golden portrait. Spend your resources on one improvement that will still be useful after the applause.',
      'His Majesty has installed locks on the spare keys and appointed himself Minister of Every Biscuit. State the actual constraint, give another capable person a reasonable decision to make, and let the biscuits regain their civil liberties.',
      'Which treasure requires useful maintenance more urgently than an impressive owner?',
    ],
  },
  nocturne: {
    'seven-of-cogs': [
      'Waiting can be a deliberate commitment when the work is developing beyond immediate observation. Establish what progress would look like at a reasonable interval, and distinguish patient care from an obligation to continue indefinitely.',
      'An earlier investment can exert pressure on your present judgment. Examine the value you expect from additional effort rather than the value you have already spent, and consider whether continuing still serves the original purpose.',
      'What evidence would let you release a commitment without condemning its past?',
    ],
    'nine-of-cogs': [
      'Self-sufficiency can be a genuine pleasure when it gives you freedom over your time and surroundings. Notice one freedom your work has earned, and use it without making your enjoyment a demonstration of success.',
      'Autonomy need not mean refusing companionship or assistance. Examine which responsibility you keep solely to prove you can manage alone, and consider an arrangement that supports your independence rather than exhausting it.',
      'Which form of help would increase rather than diminish your freedom?',
    ],
    'ten-of-cogs': [
      'Legacy is expressed not only through possessions but through arrangements that remain useful when you are absent. Identify one practice worth preserving, explain how it works, and give another person the means to continue it.',
      "A family's expectations can outlive the conditions that once made them reasonable. Examine one inherited obligation, discuss who carries its cost, and seek a revision that honors present relationships rather than merely preserving appearances.",
      'Which tradition deserves continuity because it serves living people?',
    ],
    'apprentice-of-cogs': [
      'An unfamiliar craft can teach patience by making mistakes visible rather than abstract. Select a manageable exercise, allow yourself to be inexperienced, and ask for feedback specific enough to guide the next attempt.',
      'A desire to be competent may prevent you from tolerating the ordinary evidence of being a beginner. Complete one small exercise privately, identify the detail that needs improvement, and allow the next attempt to be better.',
      "Which beginner's mistake would be worth making for what it could teach you?",
    ],
    'wanderer-of-cogs': [
      'There is quiet integrity in continuing a useful task after its novelty has disappeared. Choose a responsibility whose repeated fulfillment matters, establish a sustainable rhythm, and make provision for the days when motivation is unavailable.',
      "Persistence can conceal a reluctance to question the work itself. Compare the routine's present result with its intended purpose, and change one recurring action if the evidence suggests that familiarity has displaced effectiveness.",
      'What remains worth doing regularly even when nobody finds it remarkable?',
    ],
    'keeper-of-cogs': [
      'Care takes material form through the daily arrangements that make life possible. Examine which small provision would genuinely help the people around you, offer it within your capacity, and include your own needs in that calculation.',
      "A person's reputation for competence can make their exhaustion difficult for others to notice. Name the responsibility you need to share, ask for a concrete contribution, and allow your own practical needs to become visible.",
      'Which need of your own has disappeared beneath your reputation for being capable?',
    ],
    'elder-of-cogs': [
      'Material authority creates responsibilities that extend beyond the pleasure of possession. Identify who depends on a resource you control, examine its long-term needs, and make a decision you can explain without appealing to your status.',
      'Possession can become confused with entitlement to determine the lives of others. Examine one condition you impose through control of a resource, decide whether it protects a genuine necessity, and remove restrictions that serve only your authority.',
      'Which decision about a shared resource should involve the people who depend on it?',
    ],
  },
  'cosmic-rebel': {
    'seven-of-cogs': [
      'Your past investment is not an argument for the next investment. Measure the current rate of progress, estimate what another cycle could produce, and decide whether the expected improvement justifies its actual cost.',
      'When returns are consistently below expectations, stop calling the discrepancy a test of faith. Check the assumptions, identify the variable you can change, and cap the next experiment before spending another unrestricted month.',
      'Which investment of effort needs a review date and an honest stop condition?',
    ],
    'nine-of-cogs': [
      'The point of building independence is to have options, not to become a full-time employee of your own accomplishments. Use one benefit you worked to obtain and stop treating its maintenance as the only legitimate activity.',
      'If your independence depends on performing every mundane task personally, its operating costs deserve a review. Identify one task another person or simpler system can handle, and spend the recovered time on something you value.',
      'Which task could you stop doing without giving up meaningful control?',
    ],
    'ten-of-cogs': [
      'A durable asset is something useful that survives the departure of its most knowledgeable maintainer. Document the essential process, distribute access responsibly, and make one handoff to a person who will actually need it.',
      'A legacy system is not exempt from scrutiny because the original builders were admirable. Identify the current benefits and costs, ask the people maintaining it what needs to change, and preserve its function rather than its ceremony.',
      'What useful thing would become more durable if it no longer depended entirely on you?',
    ],
    'apprentice-of-cogs': [
      'A useful skill is not acquired by purchasing all the objects associated with people who possess it. Pick a narrow task, complete a working example, and record what you need to learn for version two.',
      'If you keep postponing the practical work until the learning environment is ideal, your preparation has become a competing hobby. Use the available tools, finish a tiny exercise, and improve the environment only when it demonstrably matters.',
      'Which practical exercise would produce more information than another tutorial?',
    ],
    'wanderer-of-cogs': [
      'Consistency is valuable when the repeated action has a measurable benefit. Define the outcome, make the routine small enough to survive busy days, and review its results rather than celebrating an unbroken streak in isolation.',
      'A process with excellent uptime and disappointing output needs a process review, not a motivational speech. Identify the ineffective step, change one variable, and compare the result before recommitting to another month of repetition.',
      'Which habit earns its place through results rather than its impressive age?',
    ],
    'keeper-of-cogs': [
      "A well-run household or project is not evidence of one person's infinite capacity. Identify the routine that delivers real comfort, distribute its maintenance sensibly, and protect the resources that keep it reliable.",
      'If everyone enjoys the benefits of an arrangement and only you maintain it, the cost allocation is defective. Make the work visible, assign a reasonable share, and stop funding the hidden subsidy with your own exhaustion.',
      'Which invisible maintenance job needs an actual owner besides you?',
    ],
    'elder-of-cogs': [
      'Good stewardship is measured by the sustained usefulness of the asset, not the grandeur of the person managing it. Review maintenance costs, protect essential capacity, and direct available resources toward an improvement with a demonstrable benefit.',
      'Having the final say does not make every decision yours to make. Define the actual resource constraint, delegate choices that do not threaten it, and evaluate stewardship by outcomes rather than the number of approvals you control.',
      'Which resource decision would improve if the people doing the work had more authority?',
    ],
  },
}
