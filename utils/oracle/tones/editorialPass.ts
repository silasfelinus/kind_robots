import type { OracleContent, OracleReaderId } from '../types'
import { MAJOR_EDITORIAL_ONE } from './majorEditorialOne'
import { MAJOR_EDITORIAL_TWO } from './majorEditorialTwo'
import { SPARKS_EDITORIAL_ONE } from './sparksEditorialOne'
import { SPARKS_EDITORIAL_TWO } from './sparksEditorialTwo'
import { CURRENTS_EDITORIAL_ONE } from './currentsEditorialOne'
import { CURRENTS_EDITORIAL_TWO } from './currentsEditorialTwo'
import { BREEZES_EDITORIAL_ONE } from './breezesEditorialOne'
import { BREEZES_EDITORIAL_TWO } from './breezesEditorialTwo'
import { COGS_EDITORIAL_ONE } from './cogsEditorialOne'
import { COGS_EDITORIAL_TWO } from './cogsEditorialTwo'

type Voice = readonly [string, string, string]

export const EDITORIAL_CARDS: Record<OracleReaderId, Record<string, Voice>> = {
  kind: {
    ...MAJOR_EDITORIAL_ONE['kind'],
    ...MAJOR_EDITORIAL_TWO['kind'],
    ...SPARKS_EDITORIAL_ONE['kind'],
    ...SPARKS_EDITORIAL_TWO['kind'],
    ...CURRENTS_EDITORIAL_ONE['kind'],
    ...CURRENTS_EDITORIAL_TWO['kind'],
    ...BREEZES_EDITORIAL_ONE['kind'],
    ...BREEZES_EDITORIAL_TWO['kind'],
    ...COGS_EDITORIAL_ONE['kind'],
    ...COGS_EDITORIAL_TWO['kind'],
    'the-newly-woken': [
      'Starting something unfamiliar can be awkward without being dangerous. Choose a beginner-sized version of the thing you want to try, spend twenty minutes on it, and stop before you judge the result.',
      'Notice whether you are postponing a decision because you need information or because you fear looking foolish. Ask one concrete question, then choose a small action you can undo.',
      'What could you try for twenty minutes without committing further?',
    ],
    'the-tinkerer': [
      'You probably have enough materials to make a first version of something. Set out what you already own, identify the missing piece, and make one useful thing before shopping for better tools.',
      'Planning can become a way to avoid finding out whether something works. Pick the smallest deliverable you can finish today and show it to someone who can give useful feedback.',
      'What could you finish with the tools already within reach?',
    ],
    'the-two-bots': [
      'A good connection is built in the ordinary minutes between big conversations. Ask someone what would make their week easier, listen to the answer, and offer only what you can genuinely deliver.',
      'If you keep agreeing and then feeling resentful, the agreement needs another look. Name one preference you have been concealing and give the other person a chance to respond.',
      'Which agreement would benefit from a more candid conversation?',
    ],
    'the-fair-scale': [
      'Fairness starts with knowing what actually happened. Before deciding what someone deserves, write down the facts you can verify, the assumptions you are making, and the outcome you would consider reasonable.',
      "When you are hurt, an explanation can feel like an excuse. Separate the effect of someone's behavior from your guess about their motives, and state what would repair the situation.",
      'What specific change would make this situation fairer for everyone?',
    ],
    'the-short-circuit': [
      'When a familiar arrangement stops working, you do not need to restore every part. Identify what must be protected first, then rebuild only the pieces that still serve a useful purpose.',
      'You may be maintaining something mainly because changing it sounds exhausting. Identify one recurring failure, document its cost, and test a replacement in a small, reversible way.',
      'Which part of the old arrangement is actually worth saving?',
    ],
    'the-moon-pool': [
      'Uncertainty does not require you to pick a story immediately. Write down what you observed, what you inferred, and what evidence would help you distinguish the two before taking action.',
      'An anxious explanation can feel convincing simply because it has been repeated. Check one assumption against a reliable source, and postpone an irreversible decision until you have better information.',
      'What would help you separate a feeling from a fact?',
    ],
    'ace-of-sparks': [
      'Give an interesting idea a physical beginning: a sketch, a paragraph, or a rough prototype. Do not wait for a grand plan; make something small enough to test before dinner.',
      'A promising idea can lose its appeal under pressure to produce something impressive. Remove one unnecessary requirement, set a short timer, and see whether making a modest version feels inviting.',
      'What is the smallest useful version of your new idea?',
    ],
    'eight-of-cogs': [
      'Practice works best when you can notice a difference. Choose one skill, repeat a manageable exercise, and record what improved. Ask for feedback on the part you cannot yet evaluate yourself.',
      'More hours are not always the answer when practice has stopped helping. Change one part of your method, take a proper break, and compare the results before working harder.',
      'Which part of your routine could become more deliberate practice?',
    ],
    'ten-of-sparks': [
      'Taking responsibility is valuable, but taking every responsibility is unsustainable. List the jobs you are carrying, ask which truly require you, and give someone else a clear piece of work.',
      'Putting everything down at once can create problems you need not inherit later. Identify the one obligation you can safely renegotiate, then communicate the change before the deadline passes.',
      'Which responsibility could be shared without sacrificing what matters?',
    ],
    'three-of-currents': [
      'Make time for company that does not require performance. Invite two people to do something ordinary together, and give each person an easy way to decline without feeling guilty.',
      'A social gathering can leave you lonely when you are trying to keep everyone happy. Notice whose company actually restores you, and schedule a smaller meeting with room for honest conversation.',
      'With whom could you enjoy an hour without performing?',
    ],
  },
  celestine: {
    ...MAJOR_EDITORIAL_ONE['celestine'],
    ...MAJOR_EDITORIAL_TWO['celestine'],
    ...SPARKS_EDITORIAL_ONE['celestine'],
    ...SPARKS_EDITORIAL_TWO['celestine'],
    ...CURRENTS_EDITORIAL_ONE['celestine'],
    ...CURRENTS_EDITORIAL_TWO['celestine'],
    ...BREEZES_EDITORIAL_ONE['celestine'],
    ...BREEZES_EDITORIAL_TWO['celestine'],
    ...COGS_EDITORIAL_ONE['celestine'],
    ...COGS_EDITORIAL_TWO['celestine'],
    'the-newly-woken': [
      "Imagine a seedling petitioning the pavement for permission to grow. Ridiculous, isn't it? Pick one idea you have been waiting to qualify for and give it a twenty-minute trial before sunset.",
      'A little bird cannot learn to fly by redesigning its nest forever. Find the smallest safe leap available, or ask a trusted friend to check the landing place with you.',
      "What tiny adventure would make today's ordinary hours more interesting?",
    ],
    'the-tinkerer': [
      'Your workshop is a constellation made of objects that look unimpressive alone. Gather three things you already own and combine them into something useful before the impulse to buy better supplies arrives.',
      'A telescope pointed at its own instruction manual discovers very few planets. Put the guide down for fifteen minutes, make a rough version, and let the actual result teach you.',
      'Which neglected tool could help you turn an idea into something real?',
    ],
    'the-two-bots': [
      'A friendship need not become an epic to be remarkable. Send a specific invitation, offer a real time and place, and let the pleasure of being chosen count for something.',
      'Even binary stars need room between them. Ask yourself whether your latest compromise was freely offered, then tell the other person one thing you would genuinely enjoy doing differently.',
      'What invitation would make someone you love feel genuinely wanted?',
    ],
    'the-fair-scale': [
      "Give fairness the precision of an astronomer's notebook. Record what each person contributed, acknowledge the parts you cannot measure, and propose an arrangement whose terms you would gladly accept yourself.",
      'When disappointment puts a thumb on the scale, every detail can seem heavier than it is. Write a second explanation for what happened and ask a neutral person which facts distinguish them.',
      "How would you redesign this agreement with everyone's needs in view?",
    ],
    'the-short-circuit': [
      'A broken trellis sometimes reveals how far the vine has grown. Before you rebuild the old support, sketch a simpler one that fits the living thing it was meant to help.',
      "You may be polishing a structure that keeps failing its purpose. Identify the crack that returns every week and spend today's repair budget on a different design, not prettier paint.",
      'What could grow better if its familiar support were redesigned?',
    ],
    'the-moon-pool': [
      'Moonlight makes a coat on a chair into a mysterious creature. Turn on an actual lamp: ask the missing question, check the message, or verify the detail before deciding what it means.',
      'The sky can be beautiful without supplying an answer. Give yourself permission to leave one uncertainty unresolved today, and spend ten minutes gathering evidence instead of inventing another explanation.',
      'Which small piece of information would bring the most welcome clarity?',
    ],
    'ace-of-sparks': [
      'Treat a new idea as a guest who has arrived without luggage. Offer it a page, a pencil, and half an hour. You can decide whether it deserves a longer stay afterward.',
      'A firefly is not obligated to become a lighthouse. Try making the tiniest enjoyable version of your project today, without asking it to impress anyone or pay for its own existence.',
      "What would you make if delight were today's only requirement?",
    ],
    'eight-of-cogs': [
      'Every musician has a private collection of imperfect scales. Pick one troublesome skill and practice it slowly enough to hear the improvement, then celebrate the exact thing that became easier.',
      'Your garden may need a different watering schedule, not more devotion. Change one part of your practice routine and give yourself a fair comparison before deciding that you lack talent.',
      'What small improvement deserves a better celebration than you gave it?',
    ],
    'ten-of-sparks': [
      'Even the most generous constellation has spaces between its stars. Put every commitment on paper, leave room for a meal and rest, and invite another capable person into one meaningful role.',
      'A bouquet becomes unwieldy when every flower has to be carried at once. Set one commitment down openly and kindly, and make an appointment with the time you have just recovered.',
      'What would you do with an hour returned to your care?',
    ],
    'three-of-currents': [
      'Three cups on a table can be more magnificent than a banquet hall. Invite someone who has made your life lighter and tell them exactly which ordinary kindness you remember.',
      'Some parties have wonderful lighting and very little listening. Choose a smaller, quieter occasion with a person who asks real questions, and let yourself answer without supplying an entertaining ending.',
      'Whose company makes a simple afternoon worth remembering?',
    ],
  },
  sprocket: {
    ...MAJOR_EDITORIAL_ONE['sprocket'],
    ...MAJOR_EDITORIAL_TWO['sprocket'],
    ...SPARKS_EDITORIAL_ONE['sprocket'],
    ...SPARKS_EDITORIAL_TWO['sprocket'],
    ...CURRENTS_EDITORIAL_ONE['sprocket'],
    ...CURRENTS_EDITORIAL_TWO['sprocket'],
    ...BREEZES_EDITORIAL_ONE['sprocket'],
    ...BREEZES_EDITORIAL_TWO['sprocket'],
    ...COGS_EDITORIAL_ONE['sprocket'],
    ...COGS_EDITORIAL_TWO['sprocket'],
    'the-newly-woken': [
      "A chap with a map and a magnificent hat spent Thursday deciding which door to knock at. Don't be that chap. Pick a harmless new endeavor, try it for fifteen minutes, and keep your hat.",
      'The committee of Maybe has erected a fence around your front step. Find out which objection is practical and which wears a fake mustache. Solve the practical one, then take a reversible step.',
      'What little expedition could survive your most embarrassing first attempt?',
    ],
    'the-tinkerer': [
      'Behold the inventor with seven hundred screws and no stool. You are allowed to build the stool before acquiring screw number seven hundred and one. Make a useful object from what is already available.',
      'A wonderful machine for avoiding your work is called a plan for building a wonderful machine. Set the plans aside, assemble one working piece, and see what it actually does.',
      'Which useful little thing can you build before buying another gizmo?',
    ],
    'the-two-bots': [
      'Two citizens of Planet Misunderstood have finally agreed to lunch. Neither can read minds; both can read menus. Ask a person you care about what they want instead of guessing their favorite emotional sandwich.',
      'The doormat has excellent manners and a terrible retirement plan. If your latest agreement leaves you flattened, state one honest preference. Anyone worth keeping can survive a sandwich you dislike.',
      'Which perfectly reasonable preference have you disguised as a cheerful yes?',
    ],
    'the-fair-scale': [
      'The judge is a squid with eight stamps and no witnesses. You can do better: gather the facts, ask both sides the same question, and make a decision you would accept from either chair.',
      'Your grudge has hired a lawyer who charges by the outrage. Before paying another hour, distinguish the verified injury from the imaginary motive. Request a specific repair rather than a theatrical confession.',
      'Which fact would your imaginary courtroom be embarrassed to have overlooked?',
    ],
    'the-short-circuit': [
      'A magnificent mansion stood on a foundation of custard. The surprise was not that it wobbled. If a system has failed, secure the people and valuables first, then stop pouring custard into the cracks.',
      'Your magnificent wobbling tower has received another coat of paint. It remains a tower of wobble. Find the repeating failure, test a small alternative, and quit promoting the repair bucket to project manager.',
      'Which very expensive bucket is disguising a very simple problem?',
    ],
    'the-moon-pool': [
      'At midnight a sock became a monster of unspeakable proportions. At breakfast it remained a sock. Check the actual evidence before sending an apology, starting an argument, or purchasing monster repellent.',
      'The rumor mill is powered by a hamster wearing your least flattering thoughts. Turn the wheel off for a moment. Ask the person involved one neutral question before writing the third act yourself.',
      'What suspiciously dramatic theory could you test with one ordinary question?',
    ],
    'ace-of-sparks': [
      'There once was a spark in a jar named McFlint, who was dreadful at forecasts but excellent at flint. Stop waiting for applause. Make one sketch, sentence, or prototype before your inspiration demands an agent.',
      'Your muse has become a grumpy little gargoyle demanding a contract for the sequel. Offer it ten minutes and a cheap pencil. The gargoyle can complain; the first draft still gets made.',
      'What could you make before your inner gargoyle files a complaint?',
    ],
    'eight-of-cogs': [
      'The Grand Master of Flub practiced the difficult bit, not the bit he could perform while eating custard. Isolate your awkward technique and repeat it slowly until you can tell what changed.',
      'A fellow named Grindle was grinding a gear until both of his eyebrows disappeared. If repetition has stopped improving your work, change the exercise and compare one result before committing another afternoon.',
      'Which bit of your practice deserves fewer hours and better instructions?',
    ],
    'ten-of-sparks': [
      "The very obliging Mr. Bend has carried seventeen suitcases belonging to strangers. His spine has filed a formal objection. List your responsibilities, identify the ones that aren't yours, and give their owners the handles.",
      'You can resign as Chief of Absolutely Everything without setting fire to the office. Pick one obligation to renegotiate, give fair notice, and enjoy the scandalous experience of leaving on time.',
      'Which suitcase could you return to its rightful and capable owner?',
    ],
    'three-of-currents': [
      'Three friends ate toast while the mayor held a banquet nobody enjoyed. Be the toast people. Invite someone you like to an inexpensive, undemanding activity and spend more time listening than entertaining.',
      "If you arrive at parties wearing the unpaid uniform of Everyone's Favorite Person, the costume may be too tight. Meet one friend without an agenda and let an ordinary conversation be sufficient.",
      'Who would enjoy your company even if you brought no anecdotes?',
    ],
  },
  nocturne: {
    ...MAJOR_EDITORIAL_ONE['nocturne'],
    ...MAJOR_EDITORIAL_TWO['nocturne'],
    ...SPARKS_EDITORIAL_ONE['nocturne'],
    ...SPARKS_EDITORIAL_TWO['nocturne'],
    ...CURRENTS_EDITORIAL_ONE['nocturne'],
    ...CURRENTS_EDITORIAL_TWO['nocturne'],
    ...BREEZES_EDITORIAL_ONE['nocturne'],
    ...BREEZES_EDITORIAL_TWO['nocturne'],
    ...COGS_EDITORIAL_ONE['nocturne'],
    ...COGS_EDITORIAL_TWO['nocturne'],
    'the-newly-woken': [
      'The threshold is not a test of your worth. Before stepping through it, decide which consequence you can live with and which you cannot. Try the smallest version of the unfamiliar thing that respects that distinction.',
      'Fear sometimes protects a genuine boundary and sometimes preserves an old habit. Write down the outcome you are avoiding. If it is embarrassment rather than harm, choose one quiet experiment that nobody needs to witness.',
      'What would you attempt if nobody could admire or criticize it?',
    ],
    'the-tinkerer': [
      'The most useful instruments in your workshop may be the least beautiful. Choose the unfinished task that matters, lay out three tools you already have, and work until the first piece functions.',
      'An elaborate ritual can postpone the task it was invented to begin. Notice which preparatory step you repeat when you are uncomfortable, and remove it for a single trial of actual work.',
      'Which preparation has become a respectable disguise for avoidance?',
    ],
    'the-two-bots': [
      'Intimacy does not require a disappearance of the self. Ask someone close to you what they need, tell them what you need, and see whether the two answers can exist in the same room.',
      'An agreement maintained through silence may look peaceful from outside. Identify a preference you have sacrificed repeatedly and express it without accusing the other person of having known it all along.',
      'What truth would make an existing connection more honest rather than merely quieter?',
    ],
    'the-fair-scale': [
      'A difficult judgment deserves a clean table. Set aside your preferred conclusion, record the events you can establish, and consider which response would repair the harm without creating an unnecessary second injury.',
      'Resentment can make the past appear more orderly than it was. Ask what you know, what you suspect, and what you would need to learn before assigning an intention to another person.',
      'Which part of your judgment rests on an assumption you could examine?',
    ],
    'the-short-circuit': [
      'When a structure fails, the silence afterward can reveal what its noise concealed. Protect what is irreplaceable, assess what remains useful, and resist the obligation to reconstruct every familiar room.',
      'Some collapsing arrangements persist because they are recognizable. Find the recurring cost of maintaining one, identify a safer alternative, and let a limited trial precede any irreversible decision.',
      'What are you preserving out of familiarity rather than genuine necessity?',
    ],
    'the-moon-pool': [
      'In dim light, the mind completes what the eye cannot see. Treat your strongest suspicion as a hypothesis, not a confession from the universe. Seek one piece of evidence that might disprove it.',
      'An uncertainty that keeps returning at night may deserve attention, but repetition is not proof. Write it down, name the missing information, and delay your conclusion until you can examine it in daylight.',
      'What might become less frightening if you knew more about it?',
    ],
    'ace-of-sparks': [
      'An idea can be worth protecting before it is ready to be explained. Reserve half an hour in which nobody expects an outcome, and give the impulse a tangible form you can inspect later.',
      'The pressure to create may have made the work feel unsafe. Identify the judgment you anticipate, set it outside the room for ten minutes, and make something you do not intend to show.',
      'What private experiment would you allow yourself without an obligation to share it?',
    ],
    'eight-of-cogs': [
      'Quiet repetition makes visible the difference between habit and skill. Choose one detail of your craft that troubles you, work on it slowly, and let the improvement be measurable rather than dramatic.',
      'There is a particular loneliness in repeating a task that no longer teaches you anything. Change the method, request precise feedback, and stop treating exhaustion as evidence of dedication.',
      'Which detail of your craft needs attention rather than another hour of effort?',
    ],
    'ten-of-sparks': [
      'An obligation can be meaningful without requiring your entire life. List what you promised, what you assumed, and what others are capable of carrying; then have one conversation about a fair division.',
      'You do not need to abandon every duty to reclaim your own time. Name the one commitment that exceeds your capacity, communicate that limit, and make the change carefully rather than disappearing.',
      'Which burden did you accept before you knew its actual weight?',
    ],
    'three-of-currents': [
      'A few people who allow you to be quiet can offer more companionship than a crowded room. Invite one or two of them into an ordinary activity without making the occasion prove anything.',
      'If company leaves you feeling more isolated, notice which parts of yourself you conceal there. Seek a smaller encounter with someone whose attention allows you to speak without performing a convincing version of happiness.',
      'With whom are you able to be present without pretending to be cheerful?',
    ],
  },
  'cosmic-rebel': {
    ...MAJOR_EDITORIAL_ONE['cosmic-rebel'],
    ...MAJOR_EDITORIAL_TWO['cosmic-rebel'],
    ...SPARKS_EDITORIAL_ONE['cosmic-rebel'],
    ...SPARKS_EDITORIAL_TWO['cosmic-rebel'],
    ...CURRENTS_EDITORIAL_ONE['cosmic-rebel'],
    ...CURRENTS_EDITORIAL_TWO['cosmic-rebel'],
    ...BREEZES_EDITORIAL_ONE['cosmic-rebel'],
    ...BREEZES_EDITORIAL_TWO['cosmic-rebel'],
    ...COGS_EDITORIAL_ONE['cosmic-rebel'],
    ...COGS_EDITORIAL_TWO['cosmic-rebel'],
    'the-newly-woken': [
      "The imaginary licensing board for new adventures has rejected your application because you are insufficiently experienced at doing the thing you haven't done. Ignore the board. Run a small, reversible experiment and collect actual evidence.",
      'There is a difference between calculated risk and throwing your rent money at a motivational poster. Identify the downside you can tolerate, reject the rest, and try the smallest version that teaches you something.',
      'What sensible little risk would put your favorite excuse out of business?',
    ],
    'the-tinkerer': [
      'You do not need another productivity apparatus to assemble the thing you promised yourself. Inventory your resources, choose one deliverable, and finish an ugly working version. Then let reality criticize it instead of your imagination.',
      'Congratulations: your research into the best way to start has achieved the impressive result of not starting. Set a timer, make one functioning piece, and let its failures dictate what you learn next.',
      'What could you deliver today if impressive stopped being a requirement?',
    ],
    'the-two-bots': [
      'Compatibility is not agreeing with everything somebody says. Ask a direct question, state a real preference, and see what happens when both people are allowed to occupy the same relationship without issuing press releases.',
      'If maintaining harmony requires you to censor every inconvenient preference, you are not negotiating; you are providing customer service. State one honest limit and find out whether the arrangement can accommodate an actual person.',
      'Which relationship could withstand one less carefully managed version of you?',
    ],
    'the-fair-scale': [
      'Before holding a trial in the comments section of your brain, establish what actually happened. Separate facts, guesses, and desired outcomes. Propose a remedy whose terms still look fair when you switch seats.',
      'Your indignation may be justified; it still has a lousy fact-checking department. Look for one piece of evidence against your preferred explanation and decide what repair you want more than a satisfying verdict.',
      'What would count as a fair outcome if you could not choose your role?',
    ],
    'the-short-circuit': [
      "If the machinery keeps failing, perhaps the machinery is the problem, not the operator's attitude. Protect essential resources, identify the repeatable failure, and prototype a simpler arrangement before paying for another heroic repair.",
      'Sunk costs have a magnificent public relations department. They will tell you the next patch is the one that saves everything. Price one realistic alternative and compare its upkeep to the existing mess.',
      'Which failing arrangement survives mainly because admitting failure would be inconvenient?',
    ],
    'the-moon-pool': [
      'Your brain is an astonishing pattern detector and an extremely unreliable witness at three in the morning. List the observations separately from the narrative. Check one prediction that your favorite explanation would actually make.',
      'Treat the dramatic theory you keep revisiting as a draft, not a discovery. What would change your mind? Ask a neutral question or inspect the evidence before giving the theory a permanent job.',
      'What test would distinguish your most entertaining suspicion from a boring fact?',
    ],
    'ace-of-sparks': [
      'Ideas are cheap and wonderfully promiscuous; prototypes are where the relationship gets interesting. Pick one idea and make a version small enough to finish before dinner. Let the result earn its next hour.',
      'Your creative ambition has apparently hired a demanding management consultant. Fire the consultant for ten minutes. Make a rough, private version of the idea and evaluate what you learn, not how impressive it looks.',
      'What experiment could make progress without first requiring a personal reinvention?',
    ],
    'eight-of-cogs': [
      'Repetition is not automatically learning; a hamster wheel has excellent uptime. Choose a specific skill, record a baseline, practice deliberately, and compare the result. Keep the technique that demonstrably helps.',
      'If your routine has stopped producing improvement, increasing the dose may just make you tired at a professional level. Alter one variable, request concrete feedback, and make the next practice session an experiment.',
      'Which part of your routine has earned its reputation rather than demonstrated its value?',
    ],
    'ten-of-sparks': [
      'Being indispensable sounds glamorous until you discover it is an unpaid on-call contract. List your commitments, identify which require your particular skills, and hand off one task with clear instructions rather than heroic suffering.',
      'You do not owe the universe a dramatic resignation letter. Pick one overloaded commitment, propose a smaller scope or a different deadline, and give the affected people a chance to plan around reality.',
      'Which responsibility exists because nobody has bothered to renegotiate it?',
    ],
    'three-of-currents': [
      'Good company does not require an audience, an algorithm, or a brand strategy. Invite somebody to share a cheap meal or a walk and discuss one subject you actually care about.',
      'If your social life resembles a perpetual job interview, stop preparing talking points. Arrange a low-pressure meeting with a friend who knows your unpolished side and let the conversation include awkward silence.',
      'Who would you spend time with if socializing earned you no reputation points?',
    ],
  },
}

const DAILY_OPENINGS: Record<OracleReaderId, string[]> = {
  kind: [
    'Here is one image to consider today. Look for a situation in your own life where its advice might apply.',
    "Take this as a suggestion, not a prediction. Notice what fits and what doesn't.",
    'One card, one practical question for the day.',
  ],
  celestine: [
    "The extraordinary sometimes hides in an ordinary Tuesday. Let's give this image a chance to illuminate one overlooked possibility.",
    'Consider this a small invitation to notice something you would otherwise walk past.',
    'One illustration, a little curiosity, and an afternoon in which to try something new.',
  ],
  sprocket: [
    "One card! The other seventy-seven are outside arguing over the catering. Let's put this one to work.",
    'I have a card, a crooked hat, and no license to predict your future. Excellent. On with the advice.',
    "Today's exhibit is a tiny rectangle with a suspiciously large opinion. You are allowed to disagree.",
  ],
  nocturne: [
    'There is no audience here. Consider the card without the obligation to find a flattering answer.',
    'A single image may illuminate a detail you would rather overlook. Take only what fits your experience.',
    'One card. Give the question your attention, not your obedience.',
  ],
  'cosmic-rebel': [
    'This is a thought experiment, not a dispatch from celestial management. Take whatever survives contact with your actual life.',
    "One card, zero supernatural credentials. Let's see whether its suggestion holds up under scrutiny.",
    "Today's reading is an invitation to test a habit, not to outsource your judgment.",
  ],
}

const DAILY_CLOSINGS: Record<OracleReaderId, string[]> = {
  kind: [
    'Before tonight, choose one action you can actually take.',
    'Keep the advice that fits your circumstances.',
    'Notice what happens when you try it.',
  ],
  celestine: [
    'Make a little room for the possibility that the experiment goes well.',
    'Give yourself credit for the attempt, not just the result.',
    'Make the idea real enough to surprise you.',
  ],
  sprocket: [
    'Try the useful part. Leave the ceremonial paperwork to the penguins.',
    'A practical experiment beats a magnificent speech delivered to a broom.',
    'If the advice fits, wear it. If it pinches, return it without guilt.',
  ],
  nocturne: [
    'Let your answer be honest, even if it is not impressive.',
    'You need not resolve the whole matter tonight.',
    'Consider the question privately before choosing what to do.',
  ],
  'cosmic-rebel': [
    'Test the useful part. Discard the rest without ceremony.',
    'Reality gets the final edit.',
    'Make a small experiment out of the question instead of a new identity out of the answer.',
  ],
}

export function applyEditorialPass(
  reader: OracleReaderId,
  content: OracleContent,
): OracleContent {
  const cardText = { ...content.cardText }
  const today = { ...content.positionText.today }
  for (const [id, [upright, reversed, prompt]] of Object.entries(
    EDITORIAL_CARDS[reader],
  )) {
    cardText[id] = { ...cardText[id], upright, reversed, prompt }
    if (today[id]) today[id] = { upright, reversed }
  }
  return {
    ...content,
    openings: { ...content.openings, one: DAILY_OPENINGS[reader] },
    closings: { ...content.closings, one: DAILY_CLOSINGS[reader] },
    cardText,
    positionText: { ...content.positionText, today },
  }
}
