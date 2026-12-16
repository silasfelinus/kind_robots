import type { OracleContent, OracleReaderId } from '../types'
import { NON_DAILY_POSITIONS, positionContextFor } from './positionEditorial'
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
      'Every person who is wonderful at something was once wonderfully bad at it. There is no shame in being new. The first time you try something, the only prize you need is a second time.',
      'You can stand at the edge of a swimming pool for so long that you forget you came to swim. Check the depth. If it is safe, a little splash will do.',
      'What would you try if beginners got a round of applause?',
    ],
    'the-tinkerer': [
      'A cardboard box has been a castle, a rocket and a hiding place. Its greatness was never in the cardboard. Look at something you already have and imagine a use nobody put on the label.',
      'It is easy to spend a whole afternoon sharpening pencils and never draw a picture. You have permission to begin with a blunt pencil, an ugly first line and a little curiosity.',
      'What ordinary thing could become extraordinary in your hands?',
    ],
    'the-two-bots': [
      "There is a lovely kind of friendship in which neither person has to finish the other's sentences. You can be different and still be close. Make a little room for both of your tastes today.",
      'Sometimes we say yes because we are afraid a no will make us less loved. A good friendship has room for two favorite songs, two opinions and two perfectly ordinary human beings.',
      'Where can you be a little more yourself with someone?',
    ],
    'the-fair-scale': [
      'Fair does not always mean everyone gets the same thing. A thirsty person and a hungry person need different gifts. The clever part of kindness is finding out what each person actually needs.',
      'When someone hurts you, it is natural to want them to understand the hurt. You can ask for that without pretending you know what was in their heart. A fair hearing includes yours.',
      'What would make things fairer without making someone smaller?',
    ],
    'the-short-circuit': [
      'A tower falling over does not mean the blocks have lost their worth. Some things need a new shape, not a return to the old one. Keep what matters, and begin again when you are ready.',
      'Sometimes a chair wobbles for so long that you learn to sit sideways. What if you did not have to? A small change, or a little help, might make the whole thing easier.',
      'What could be built differently from the same old pieces?',
    ],
    'the-moon-pool': [
      'A shadow in your room can look like a monster until you switch on a light. Feelings can work that way too. They matter, but you are allowed to check the story they tell.',
      "Worries can make a very convincing movie out of a few seconds of real life. If you can, ask someone you trust what they see. You don't have to believe every scene your mind makes.",
      'What question could turn a shadow into something you understand?',
    ],
    'ace-of-sparks': [
      "Some ideas arrive as tiny sparks rather than great plans. A tune in your head, a strange little drawing, a question you can't shake. Give one of them a place to exist today.",
      'A new idea can be shy. It may not want an audience or a prize yet. Make something small for the simple pleasure of making it. Nobody else needs to see it.',
      'What would you make just for the fun of it?',
    ],
    'eight-of-cogs': [
      "Learning something is a quiet kind of magic. Yesterday your hands could not do it; today they almost can. Let one little improvement be enough to make this day's practice worth having.",
      'Doing a thing badly over and over is not the only way to learn it. Try a slower version, watch someone who knows how, or take a rest. A tired mind deserves kindness too.',
      'What can you do a little better than you could yesterday?',
    ],
    'ten-of-sparks': [
      'Carrying something for someone can be kind. Carrying everything for everyone can make it hard to see where you are going. Let a person help with one of the things you are holding.',
      'Putting down one heavy thing is not the same as giving up. If you have too much to carry, ask someone to share the weight. You are allowed to have hands free for yourself.',
      'What weight could you share with someone you trust?',
    ],
    'three-of-currents': [
      'Some of the best moments in life happen around a table where nobody has anything impressive to say. Invite someone to share an ordinary pleasure. Let it be enough to enjoy their company.',
      'Have you ever felt lonely in a crowded room? You may be happier with one person who listens than ten who want you to perform. Give yourself permission to enjoy quieter company.',
      'Who makes the ordinary moments feel like a little celebration?',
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
      'Somewhere there is a bird making its first flight, with absolutely no idea that flight is a beautiful thing. May you discover one of your own wonders by being brave enough to be a beginner.',
      'The world is full of doors, and not all of them need opening today. But perhaps one little door has been waiting for nothing more mysterious than your hand on the knob.',
      'What unfamiliar little joy might be waiting on the other side?',
    ],
    'the-tinkerer': [
      'An entire song can begin with someone tapping a spoon on a table. The ingredients of your next lovely creation might already be in the room. What wonderful nonsense could two of them make together?',
      'The best tools in the world cannot rescue an idea that never meets the world. Give yours a rough little body. A scrap of paper is a perfectly respectable birthplace.',
      'What could you make before you have all the right tools?',
    ],
    'the-two-bots': [
      'Imagine two flowers growing side by side, neither needing to turn into the other. A relationship can be just that beautiful. Offer someone your real thoughts, and enjoy discovering theirs.',
      "Even the loveliest duet needs two voices. If you have been singing someone else's part, there is no need to shout. Try one small note that sounds like you.",
      'Who makes you feel free to sing your own song?',
    ],
    'the-fair-scale': [
      'If you could trade places with anyone in a disagreement, would your answer still feel fair? The world looks wonderfully different from the other chair. Perhaps there is room for one more view.',
      'A smudge on a window can make the entire garden look gray. Your hurt is real; the story about why it happened may need another look. You need not settle every question today.',
      'What might look different from the other side of the window?',
    ],
    'the-short-circuit': [
      'A crack in a flowerpot can be an excellent place for a seed to find the sun. If something has come apart, you are allowed to mourn it and still wonder what could grow next.',
      'A little vine will keep growing through a gap in a wall rather than wait for someone to mend the wall. Perhaps your best path lies through an opening you have been trying to close.',
      'What unexpected opening could you find in a familiar difficulty?',
    ],
    'the-moon-pool': [
      'The moon can make a puddle look like a doorway into another world. Enjoy the mystery, but remember that a puddle is also a puddle. Wonder and careful looking are excellent friends.',
      'Not every cloud is hiding a message. Sometimes the kindest thing to do with a mystery is to let it be a mystery until morning. There will still be a sky to look at.',
      'Which mystery could you enjoy without having to solve it?',
    ],
    'ace-of-sparks': [
      'If you could put one new color into the world today, what would it be? Follow a little spark of curiosity into a drawing, a story or a game. The first spark need not light a whole city.',
      'Somewhere, a child is drawing a purple elephant without worrying whether the world needs another purple elephant. Borrow that magnificent freedom. Make something today that has absolutely no business being useful.',
      'What splendidly unnecessary thing would you enjoy creating?',
    ],
    'eight-of-cogs': [
      'Every beautiful tune began with somebody making sounds that were not yet beautiful. There is a little music in getting better. Listen for the note that is easier to play than it was last week.',
      'Even a lovely song can become noise if you play it without ever stopping to listen. Give your practice a new rhythm, or let your hands enjoy a rest before returning to it.',
      'What small improvement would you like to celebrate?',
    ],
    'ten-of-sparks': [
      'A bundle of sticks can warm a whole house, but not if one person is too tired to bring it home. Let someone carry a few with you. The fire will be just as lovely.',
      'Even the strongest tree sheds leaves when it needs to. Perhaps something you agreed to carry no longer fits. You can make a kinder plan without forgetting the people who count on you.',
      'What could you put down to make room for something you love?',
    ],
    'three-of-currents': [
      'A little party need not have a birthday attached. Celebrate the excellent existence of a friend, an unexpectedly good piece of toast, or a song you both love. Joy is allowed to invent its own holidays.',
      'A crowd can be beautiful, but so can two cups on a quiet table. Choose company that allows you to be comfortable, not company you think you ought to enjoy.',
      'What tiny holiday could you invent with someone you love?',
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
      "I once went exploring with a map of my own left foot. It was an excellent map of my foot. Adventures are allowed to begin with imperfect knowledge. Just don't confuse a cliff with a doorstep.",
      'There was a young ghost who was frightened of booing, for what if the living disliked what he was doing? His first little boo was a squeak. He is now very fond of Tuesdays.',
      'What adventure would be worth a gloriously awkward first try?',
    ],
    'the-tinkerer': [
      "I built a magnificent machine from three spoons, a sock and a spring. It was supposed to make soup. It made music. An inventor's finest tool is the ability to notice when a mistake is interesting.",
      'My workshop contains seventeen machines for getting ready to build a machine. They are all in excellent working order. Today I am making a spoon. There is something to be said for spoons.',
      'What little invention could escape your glorious mountain of plans?',
    ],
    'the-two-bots': [
      'My friend likes spiders. I like spiders who live at a respectful distance. We have agreed to love each other and disagree about eight-legged houseguests. This is a very fine sort of love.',
      'If your best friend likes mustard and you do not, the friendship need not end in a mustard funeral. Try telling them what you like. Your sandwich, and possibly your whole afternoon, will thank you.',
      'What small disagreement could you enjoy instead of fearing?',
    ],
    'the-fair-scale': [
      'The court of Judge Squid has eight gavels and one rather small brain. Before he stamps his verdict, perhaps somebody should hear what happened. Let us have fewer gavels and a little more listening.',
      'I once accused a sock of stealing its partner. The dryer confessed. Being certain is a very enjoyable feeling, especially when it is wrong. Leave a little room in your story for the missing sock.',
      'What fact has not yet had its day in court?',
    ],
    'the-short-circuit': [
      'I built a tower out of custard and was astounded by its poor sense of duty. When things fall apart, the blocks may be perfectly good. Give the custard a bowl and try a different tower.',
      'The wobbling tower has been painted, polished and promoted to Head of Architecture. It still wobbles. Perhaps it needs new feet. Or perhaps the world has enough towers and could use a bench.',
      'What keeps wobbling no matter how beautifully you paint it?',
    ],
    'the-moon-pool': [
      'At midnight I spotted a beast with three horns, four claws and a terrible thirst for socks. In the morning it turned out to be a laundry basket. My point is not that monsters are untidy.',
      "The Phantom of Perhaps has written a dreadful play entirely out of things that haven't happened. It has no witnesses, no budget and a magnificent curtain. You may leave the theater before the final act.",
      'Which imaginary monster deserves a closer look in daylight?',
    ],
    'ace-of-sparks': [
      'A tiny spark fell into my workshop and demanded to become a grand invention. I offered it a pencil instead. By teatime we had a drawing of a duck with seven boots. A very promising beginning.',
      'My finest invention was a machine that did nothing, but it did nothing beautifully. Unfortunately, I tried to improve it. Beware the temptation to turn every little pleasure into a magnificent undertaking.',
      'Which little pleasure could you leave gloriously unimproved?',
    ],
    'eight-of-cogs': [
      'I spent an afternoon teaching a skeleton to tap-dance. We began with one toe. By evening we had three toes, a terrible rhythm and an excellent time. Progress has an odd little sound.',
      'A fellow once tried to learn the violin by playing the same wrong note very loudly. The neighbors learned something, but he did not. Try a different way of practicing before buying louder neighbors.',
      'What would make your next try a little more fun?',
    ],
    'ten-of-sparks': [
      'Mr. Whisk has ten sticks, three hats and a shopping bag hung from his nose. A neighbor has perfectly good hands. If you recognize Mr. Whisk, please remember that asking for help is not a circus trick.',
      'Mr. Whisk has put one stick down. The sun has not fallen, the village remains standing, and his nose has resumed its usual duties. A small miracle: other people can carry things too.',
      'Which stick would you like to stop carrying with your nose?',
    ],
    'three-of-currents': [
      "A vampire, a librarian and a robot went to a picnic. They did not save the world. They ate three sandwiches and laughed so hard the vampire's hat fell off. It was a very good day.",
      'The party has music, streamers and a magnificent table of people pretending to have fun. You may leave the imaginary contest. Find one friend with whom a silence does not require an emergency joke.',
      'Who would enjoy your company without a single clever joke?',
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
      'The first footprint in fresh snow is a lovely thing. Nobody has walked this particular path in quite this way before. You do not have to leave a perfect trail behind you.',
      'A door may be locked, or you may be afraid to touch its handle. There is a difference worth knowing. You can ask someone to come with you while you find out.',
      'Which threshold would feel less lonely with someone beside you?',
    ],
    'the-tinkerer': [
      'There is a quiet power in the moment when an idea becomes a thing you can hold. Take a forgotten scrap, a piece of clay, a few words, and discover what your hands know.',
      'A room full of perfect plans can be terribly lonely. Somewhere beneath the drawings is a thing that wants to exist. Let it be crooked, incomplete and real.',
      'What idea would you like to rescue from the page?',
    ],
    'the-two-bots': [
      'Two lanterns can light the same room without sharing a flame. Let someone be close to you without asking them to become you, or offering to become them in return.',
      'There are silences that come from peace, and silences that come from fear. If speaking your mind feels unsafe, you deserve support. Being loved should not require you to disappear.',
      'Where do you feel most free to be fully yourself?',
    ],
    'the-fair-scale': [
      'Fairness begins when you allow the truth to be more important than the ending you wanted. Listen carefully. A quiet fact can weigh more than the loudest voice in the room.',
      'An injury deserves to be heard. It does not require you to know every hidden reason for it. Keep the truth you can see, and let the parts you cannot see remain unknown.',
      'What do you know for sure about what happened?',
    ],
    'the-short-circuit': [
      'When a familiar structure falls, take care of what is precious before worrying about its shape. The room may never look quite the same again. That does not mean it can never be a room you love.',
      'You can grow so used to a crooked floor that walking straight feels strange. If something is wearing you down, ask for help with the real problem. You need not become better at limping.',
      'What part of the old structure do you actually need?',
    ],
    'the-moon-pool': [
      'Darkness changes the shape of familiar things. A shadow can hide something real, or it can be cast by an ordinary chair. You need not decide which until you can see more clearly.',
      'Some fears grow louder when there is no one else in the room. Tell a safe person about one of yours if you can. Let another lantern help you see what is there.',
      'What might look different when someone brings another lantern?',
    ],
    'ace-of-sparks': [
      'A flame can be small and still change a dark room. Keep a little time for the thing that has caught your interest, before the noise of the world tells you what it ought to become.',
      'Some sparks go out when too many people gather around to inspect them. Let your new idea live in private for a while. Not everything beautiful needs to be seen.',
      'What tiny flame would you like to shelter from the wind?',
    ],
    'eight-of-cogs': [
      'The things your hands learn slowly can stay with you long after the applause has faded. Give your attention to a small detail. There is satisfaction in noticing a skill become your own.',
      'If the work feels empty, perhaps you need to change the way you are learning rather than abandon the thing you love. Rest your hands. A different lesson may be waiting.',
      'What would you like to learn without needing to impress anyone?',
    ],
    'ten-of-sparks': [
      'Some burdens are chosen with love. Others are handed to you until you forget you were allowed a choice. Notice the difference. The things you care for need not consume every part of you.',
      'You need not drop everything in order to make space for yourself. One honest request for help, made to someone safe, may be enough to lighten a day that has become too heavy.',
      'Which burden feels heavier because you have carried it alone?',
    ],
    'three-of-currents': [
      'The comfort of being known is often found in the smallest gathering. Someone remembers how you take your tea, or notices when you have gone quiet. Let that kind of company matter.',
      'Sometimes loneliness is not the absence of people but the absence of room to be yourself. A quiet moment with someone safe may be more precious than a whole evening of applause.',
      'With whom do you feel welcome even when you are quiet?',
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
      'Nobody gets a certificate in doing something for the first time before doing it. This is a magnificent flaw in the system. Try something small. Being terrible at it is entirely legal.',
      'Fear is not always wrong. It is simply a terrible fortune teller. Find out what the risk really is before letting an imaginary disaster cancel an actual possibility.',
      'What would you attempt if looking silly were not a crime?',
    ],
    'the-tinkerer': [
      'The distance between an idea and a thing is surprisingly short, provided you stop buying things to help you think about it. Make the ugly version. It can tell you things the beautiful plan cannot.',
      'People have invented thousands of ways to avoid starting something while looking extremely busy. Congratulations if you recognize any of yours. You may now quit rehearsing and make one real mark.',
      'What could you make before you start making excuses?',
    ],
    'the-two-bots': [
      "The best company is not a mirror with legs. A person who sees the world differently can give yours an extra window. Ask someone a question whose answer you haven't already written for them.",
      "If your friends only like you when you agree with them, they're fans of a character you're playing. Try being a little more yourself today. You deserve friends who welcome the real you.",
      'What part of yourself would you like to stop hiding?',
    ],
    'the-fair-scale': [
      "A rule that looks fair only when you are winning is not a particularly good rule. Imagine the same rule with your name in the losing column. Still like it? Excellent. Perhaps you've found something worth keeping.",
      'Being angry is not a crime, and being angry is not proof. Those are two different facts. Do not let a good grudge convince you that it has passed an exam it never took.',
      'What would still seem fair if you changed places?',
    ],
    'the-short-circuit': [
      'A broken machine is not a moral failure on the part of the person who built it. Find what failed, save the good parts, and resist the temptation to rebuild the exact same problem.',
      "If you keep fixing the same broken thing, perhaps it is time to question the thing. There is no medal for being the world's most skilled keeper of a terrible arrangement.",
      'What problem have you become too good at living with?',
    ],
    'the-moon-pool': [
      'Your brain can turn three dots into a face and one unread message into a seven-volume tragedy. It is very talented. It is not always correct. Ask what you actually know.',
      'The unknown is not a blank space in which your worst idea automatically gets to live. You are allowed to leave that space empty while you find out a little more.',
      'What do you know, and what has your imagination added?',
    ],
    'ace-of-sparks': [
      "An idea doesn't owe you a masterpiece. It doesn't even owe you a finished sentence. See where your curiosity takes you when nobody is keeping score, then decide whether you want to go farther.",
      'The world has enough impressive people doing things they secretly hate. Disappoint the imaginary audience. Make something you actually like, even if it never gets a single round of applause.',
      'What would you make if there were no imaginary audience?',
    ],
    'eight-of-cogs': [
      'A hamster wheel provides endless proof that effort and progress are not the same thing. Pick something you want to get better at. Notice what you can do now that you could not do before.',
      'More practice is not always better practice. If you have spent an hour getting the same thing wrong, you have learned something valuable: the way you are trying may need to change.',
      'What could a different way of learning teach you?',
    ],
    'ten-of-sparks': [
      "Being the person who does everything sounds heroic until everyone else gets a day off and you don't. A useful question: which of these jobs truly has your name on it?",
      'There is no trophy for finishing every task while making yourself miserable. Give someone else a chance to help. If something can wait, it is allowed to wait without a dramatic speech.',
      'Which job could wait while you do something for yourself?',
    ],
    'three-of-currents': [
      'Friendship is one of the few excellent inventions that does not need to be measured in numbers. Spend a little time with somebody you actually like. You are not required to become more popular.',
      'If every conversation feels like an audition, consider looking for a different stage. A real friend can enjoy your company even on a day when you have absolutely nothing interesting to announce.',
      'Who makes you feel like a person rather than a performance?',
    ],
  },
}

const DAILY_OPENINGS: Record<OracleReaderId, string[]> = {
  kind: [
    'Here is one picture for your day. It may remind you of something you had not put into words.',
    "Take this as a suggestion, not a prediction. Notice what fits and what doesn't.",
    'One card, and a moment that belongs to you.',
  ],
  celestine: [
    "The extraordinary sometimes hides in an ordinary Tuesday. Let's give this image a chance to illuminate one overlooked possibility.",
    'Consider this a small invitation to notice something you would otherwise walk past.',
    'A small window has opened. Enjoy whatever view it offers.',
  ],
  sprocket: [
    'One card! The other seventy-seven are outside arguing over the catering. This one has something to say.',
    'I have a card, a crooked hat, and no license to predict your future. Excellent. On with the advice.',
    "Today's exhibit is a tiny rectangle with a suspiciously large opinion. You are allowed to disagree.",
  ],
  nocturne: [
    'There is no audience here. Consider the card without the obligation to find a flattering answer.',
    'A single image can hold more than one meaning. Notice which, if any, belongs to you.',
    'One card. Give the question your attention, not your obedience.',
  ],
  'cosmic-rebel': [
    'This is a thought experiment, not a dispatch from celestial management. Take whatever survives contact with your actual life.',
    "One card, zero supernatural credentials. Let's see whether its suggestion holds up under scrutiny.",
    'Today we have a picture and a question, neither of which has authority over your life.',
  ],
}

const DAILY_CLOSINGS: Record<OracleReaderId, string[]> = {
  kind: [
    'Whatever this brings to mind, give it the time it deserves.',
    'Keep the thought that feels helpful. The rest can stay here.',
    'Perhaps a question is enough for today.',
  ],
  celestine: [
    'May you find something beautiful that asks nothing in return.',
    'Let the part that delights you have a place in your day.',
    'A new thought can be a gift all by itself.',
  ],
  sprocket: [
    'Keep whatever made you think or smile. The penguins will handle the paperwork.',
    'The card is excused from further duties. You are excused from any duties it invented.',
    'If the advice fits, wear it. If it pinches, return it without guilt.',
  ],
  nocturne: [
    'Let your answer be honest, even if it is not impressive.',
    'You need not resolve the whole matter tonight.',
    'Some thoughts are worth keeping company with, rather than turning into decisions.',
  ],
  'cosmic-rebel': [
    'Keep the interesting part. The rest does not require a formal dismissal.',
    'Reality gets the final edit.',
    'A thought need not become a belief, a hobby, or a new personality.',
  ],
}

export function applyEditorialPass(
  reader: OracleReaderId,
  content: OracleContent,
): OracleContent {
  const cardText = { ...content.cardText }
  const today = { ...content.positionText.today }
  const positionText: OracleContent['positionText'] = {
    ...content.positionText,
    today,
  }
  for (const position of NON_DAILY_POSITIONS) {
    positionText[position] = {}
  }
  for (const [id, [upright, reversed, prompt]] of Object.entries(
    EDITORIAL_CARDS[reader],
  )) {
    cardText[id] = { ...cardText[id], upright, reversed, prompt }
    if (today[id]) today[id] = { upright, reversed }
    for (const position of NON_DAILY_POSITIONS) {
      const passages = positionText[position]!
      passages[id] = {
        upright: `${positionContextFor(reader, id, 'upright', position)} ${upright}`,
        reversed: `${positionContextFor(reader, id, 'reversed', position)} ${reversed}`,
      }
    }
  }
  return {
    ...content,
    openings: { ...content.openings, one: DAILY_OPENINGS[reader] },
    closings: { ...content.closings, one: DAILY_CLOSINGS[reader] },
    cardText,
    positionText,
    editorialReader: reader,
  }
}
