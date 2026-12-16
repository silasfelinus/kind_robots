import type { OracleReaderId } from '../types'

type Voice = readonly [string, string, string]

export const SPARKS_EDITORIAL_TWO: Record<
  OracleReaderId,
  Record<string, Voice>
> = {
  kind: {
    'eight-of-sparks': [
      "Sometimes the answer arrives, the door opens, and you have a little wind at your back. Take the chance that feels right to you. You don't have to race every other thing that happens today.",
      'When everything seems to need an answer at once, remember that a ringing bell is not necessarily an important bell. Take a moment to sort the things that genuinely cannot wait from the ones that can.',
      'What would you enjoy doing while the wind is in your favor?',
    ],
    'nine-of-sparks': [
      'The person who has tried before brings something precious to the next attempt: knowing what the first attempt felt like. Let that experience help you, and remember that resting is part of continuing.',
      'You may have learned to expect a difficult thing because it happened before. Look carefully at what is happening now. You can keep the protection you need without treating every new moment as the old one.',
      'What has experience taught you that can make today easier?',
    ],
    'apprentice-of-sparks': [
      'Think of a thing you would love to know how to do. Now think of the smallest, silliest version of it that you could try today. Being curious is already a perfectly good reason to begin.',
      'New interests can arrive faster than you can try them. Give one of them a little longer to surprise you before you race off after the next. There is pleasure in getting past the first awkward bit.',
      'What would you love to learn by playing with it?',
    ],
    'wanderer-of-sparks': [
      'There are days when a good idea gives your feet a little extra spring. Enjoy that feeling. Take one small adventure while you have the energy, and let yourself discover how it feels to be moving.',
      'Excitement is wonderful company, but it is not always good at telling time. Before making a large promise, give your idea a little trial. You can be enthusiastic without promising the entire afternoon.',
      "Where would today's extra spark like to take you?",
    ],
    'keeper-of-sparks': [
      'Have you noticed how some people make it easier for everyone else to be themselves? That is a lovely kind of confidence. Share something you enjoy without needing anybody else to enjoy it in quite your way.',
      "Another person's brilliant idea need not make yours less interesting. There is room in the world for your own strange tastes, your own jokes and your own crooked drawings. Let something you make sound like you.",
      'What would you make if being yourself were enough?',
    ],
    'elder-of-sparks': [
      'A big dream can become something even better when other people bring their dreams to it. Tell someone what you hope to make, and give them room to add a little of themselves. You need not build it alone.',
      "Sometimes caring about how a thing turns out makes it hard to let anyone else touch it. Try trusting somebody with a small part. They may surprise you in a way you couldn't have planned.",
      'Whose idea could help your dream become something new?',
    ],
  },
  celestine: {
    'eight-of-sparks': [
      'Have you ever thrown a paper plane and watched it fly farther than you expected? Give something you care about a little push today. There is pleasure in seeing where an ordinary beginning can go.',
      'Eight bright arrows in the sky can be quite a sight, but you do not need to follow all eight. Pick the one that interests you most and let the rest enjoy their own flight.',
      'Which little possibility is ready to take flight?',
    ],
    'nine-of-sparks': [
      'A tree that has survived many winds knows something about bending. Its strength is not a refusal to move. Take a little pride in what you have weathered, and leave yourself room to sway.',
      'A lantern does not prove its devotion by burning all its oil. Give yourself time to refill. The next part of the journey deserves the light you will have after a good rest.',
      'What would make your next stretch of road a little gentler?',
    ],
    'apprentice-of-sparks': [
      'Somewhere in the world there is a sound you have never made, a color you have never mixed, a question you have never asked. What a delightful amount of world you have left to discover.',
      'A butterfly visits many flowers, but sometimes it stays long enough to drink. Give one of your bright ideas a little attention beyond the moment when it first catches your eye.',
      'Which curiosity would you enjoy following a little farther?',
    ],
    'wanderer-of-sparks': [
      'A lively horse and an open road make a lovely pair. Let a new enthusiasm carry you somewhere you have been wanting to go. The journey itself may be the part you remember most fondly.',
      'A beautiful adventure does not need to trample the other lovely things in your life. Give your newest enthusiasm a little space to run without asking it to carry you away from everything else.',
      'Which adventure could you enjoy without rushing the whole way?',
    ],
    'keeper-of-sparks': [
      "The loveliest fire is sometimes the one that warms enough people for everyone to start telling stories. Bring your own spark to a gathering. Let someone else's spark be bright without worrying about yours.",
      'Fireflies do not have to compete with fireworks. Your little light can be beautiful on its own terms. Make something that pleases you, without looking over your shoulder to see what the other lights are doing.',
      'What makes your own particular light worth enjoying?',
    ],
    'elder-of-sparks': [
      'Imagine an orchestra in which everyone has a different instrument and nobody has to play every note. A wonderful idea can be led with that kind of grace. Make room for a sound you could not make alone.',
      'A conductor who insists on playing every instrument will eventually discover that their arms are outnumbered. Let another person carry part of the music. You can still love the song without controlling every note.',
      'What music could you make together that neither could make alone?',
    ],
  },
  sprocket: {
    'eight-of-sparks': [
      'Eight bats delivered eight invitations before breakfast. One was for a picnic, seven for a meeting about bats. I chose the picnic. When everything moves quickly, it helps to know what is worth catching.',
      'My messenger bats have collided in a chandelier. There is much flapping and very little progress. Give one thing your attention at a time, and let the other bats untangle their own wings.',
      'Which invitation deserves to escape the chandelier first?',
    ],
    'nine-of-sparks': [
      "Sir Dent's helmet has been flattened into the shape of a potato. He regards each dent as an educational experience. He also wears a helmet. Take the useful lesson from your last adventure without needing another dent.",
      'The watchman has been guarding the castle against a suspiciously stationary shrub. Identify the actual remaining threat, arrange a shift change, and let the shrub continue its quiet career in horticulture.',
      'Which shrub could you finally stop standing guard against?',
    ],
    'apprentice-of-sparks': [
      'The apprentice magician turned a spoon into a slightly different spoon and received absolutely no applause. He was delighted. The world contains many small wonders that are worth trying before you attempt to levitate the sofa.',
      'I have signed up to learn gargoyle polishing, cake carving and the secret language of spoons. My schedule has become a work of horror. The spoons can wait while I finish one interesting lesson.',
      'Which little skill could you learn before enrolling in seven more?',
    ],
    'wanderer-of-sparks': [
      'Sir Zoom galloped toward the horizon, discovered a bakery and changed his quest to finding a bun. An excellent afternoon. Sometimes the spark that gets you moving is less important than what you discover along the way.',
      'I have volunteered to ride three dragons by Thursday and forgotten that I already promised to feed the cat. A smaller adventure will do. The dragons have plenty of other things to be enormous about.',
      'Which grand adventure could begin with a rather smaller horse?',
    ],
    'keeper-of-sparks': [
      'Madame Blaze wears a hat with seven feathers. When someone else wears a wonderful hat, she compliments it. The feathers remain undiminished. Confidence can be quite friendly when it has stopped counting its feathers.',
      'The annual competition for Most Impressive Human has been canceled due to the judges being imaginary. Wear the peculiar hat. Draw the peculiar dragon. You may discover you were having rather a nice time before the competition began.',
      'What would you enjoy doing if the imaginary judges went home?',
    ],
    'elder-of-sparks': [
      'The King of Fireworks has a splendid vision for a parade and has personally appointed himself Chief Inspector of Tambourines. A little advice for the king: tell the musicians where the parade is going, then enjoy the music.',
      'The emperor insists on signing every ribbon before the scissors are allowed to approach it. The ribbons have grown very old. Give somebody else a pair of scissors. You may get a splendid parade instead of a cupboard full of ribbons.',
      'Which small part of the parade could you trust somebody else to lead?',
    ],
  },
  nocturne: {
    'eight-of-sparks': [
      'An opportunity sometimes arrives with the suddenness of a bird crossing an open window. If it matters to you, meet it while it is here. Not every swift thing needs to be caught, however.',
      "Haste can make other people's wishes sound louder than your own. Let the noise settle long enough to hear what you actually want. A moment of thought need not spoil a good opportunity.",
      'What deserves a swift answer, and what deserves a quiet moment?',
    ],
    'nine-of-sparks': [
      'Some difficult experiences leave us standing a little differently in the world. The knowledge you gained is worth keeping. You need not return to every old difficulty in order to prove that you survived it.',
      'There is a difference between protecting a wound and refusing to let it see the light. If it feels safe, let somebody trustworthy share a little of what you have been carrying alone.',
      'What old protection still serves you, and what might you gently loosen?',
    ],
    'apprentice-of-sparks': [
      'There is a beauty in the first attempt that the finished work can never quite recover. You do not yet know which rules you will learn to follow. Let yourself enjoy the strange freedom of being new.',
      'Curiosity sometimes fades when a thing becomes difficult. Before you decide you no longer love it, give yourself a little time with the difficult part. You may discover a different sort of pleasure there.',
      'What would be worth trying even if your first attempt looked peculiar?',
    ],
    'wanderer-of-sparks': [
      'A sudden wish to move can be worth listening to. There may be a part of your life that has been waiting for your attention. Give it a little room, and see what the journey teaches you.',
      'A new adventure can be a beautiful thing, or it can be a way of avoiding an old difficulty. Ask yourself what you hope to find, rather than only what you hope to leave behind.',
      'What are you moving toward that you truly want to meet?',
    ],
    'keeper-of-sparks': [
      'There is power in being comfortable enough with yourself to let another person shine. You do not have to fill every silence or occupy every spotlight. Your warmth can make room for other kinds of beauty.',
      "When comparison has made your own interests feel dull, spend a little time away from the crowd. Remember why you loved the thing before you learned how it looked beside somebody else's work.",
      "What do you love that belongs to you, regardless of anyone's opinion?",
    ],
    'elder-of-sparks': [
      'A person can light many candles from one flame without losing the first. Share what inspires you, and allow others to carry it in ways you did not imagine. That is one of the pleasures of leading.',
      'A dream can become a lonely thing if nobody else is allowed to help shape it. Keep the part that truly matters. Give someone you trust freedom to discover a different way of bringing it to life.',
      'What would become richer if you shared the making of it?',
    ],
  },
  'cosmic-rebel': {
    'eight-of-sparks': [
      'A deadline is not improved by adding panic to it. When the right moment arrives, do the thing that actually matters and enjoy the unusual pleasure of a plan moving faster than expected.',
      'A crowd of urgent messages can make you feel important while preventing you from doing anything important. Answer the one that genuinely cannot wait. The others may be surprised to discover the world continues.',
      'Which urgent thing is actually worth hurrying for?',
    ],
    'nine-of-sparks': [
      'Experience is a useful teacher with an unfortunate habit of setting the same exam twice. Take what you learned last time. There is no additional prize for making the next attempt equally exhausting.',
      'If you are spending all your strength preparing for the next disaster, there may be none left for an ordinary good day. Check which dangers are real. The rest need not receive your full attention.',
      'Which precaution has become a habit rather than a necessity?',
    ],
    'apprentice-of-sparks': [
      'The wonderful thing about being a beginner is that nobody sensible expects you to be brilliant at it. Take advantage of this extraordinary loophole. Try something you are interested in, without first becoming an expert.',
      'Collecting hobbies can become a very elaborate hobby of its own. Pick one thing from your collection of interesting possibilities and spend a little time actually doing it. No further equipment is required.',
      'What could you discover by trying it rather than reading about it?',
    ],
    'wanderer-of-sparks': [
      'Enthusiasm is an excellent engine and an unreliable map. Point it at something worth doing and enjoy the speed. You can learn an awful lot from an idea that has actually left the house.',
      'The person who promised the moon will have an awkward morning when the moon remains in the sky. Try the small version of your wonderful idea before telling everybody you can deliver the large one.',
      'Which exciting promise would be better as a small adventure?',
    ],
    'keeper-of-sparks': [
      'You do not become less interesting when somebody else is interesting. This is one of the more useful features of the universe. Encourage a person whose ideas differ from yours, and enjoy having two good ideas instead of one.',
      "If you make everything according to what impresses other people, you may end up surrounded by things you don't particularly like. Let your own taste have a vote. It is, after all, your life.",
      'What would your own taste vote for if you asked it?',
    ],
    'elder-of-sparks': [
      'A good leader creates something that works even when the leader goes to lunch. Share the idea, give people real freedom to help, and be delighted if they find a better way than the one you imagined.',
      'If everybody has to ask you before doing anything interesting, you have invented a queue, not a team. Let somebody make a decision. The world may continue with considerably less supervision than you expected.',
      'Where could you give somebody more freedom to surprise you?',
    ],
  },
}
