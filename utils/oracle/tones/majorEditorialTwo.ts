import type { OracleReaderId } from '../types'

type Voice = readonly [string, string, string]

export const MAJOR_EDITORIAL_TWO: Record<
  OracleReaderId,
  Record<string, Voice>
> = {
  kind: {
    'the-upside-down-bot': [
      'Have you ever looked under a table and discovered a whole world the people sitting at it cannot see? A pause can offer that kind of view. You need not force an answer out of every difficult day.',
      'Waiting is useful when there is something worth waiting for. If you have been waiting for a sign that you are allowed to begin, perhaps you can give yourself a small one.',
      'What might look different if you changed where you stood?',
    ],
    'the-shedding': [
      'The clothes you wore as a small child do not have to fit you forever. Neither do all the ideas you once had about yourself. Growing can mean thanking something for its time and letting it go.',
      'You may be holding on to something because it once meant a great deal to you. It can keep that meaning even if you stop carrying it everywhere. Memories do not need to become luggage.',
      'What have you outgrown that you can still remember fondly?',
    ],
    'the-mender': [
      'A good life has room for both getting things done and enjoying the things you do. If one keeps swallowing the other, try making a small place for each. Neither has to win the whole day.',
      'There is no perfect amount of everything. Some days call for more rest, some for more play, and some for a good cry. Listen to the part of you that has been getting the least room.',
      'What has been getting too little space in your days?',
    ],
    'the-tangle': [
      'Some habits are comfortable even when they make our lives harder. Be curious about what yours gives you. Perhaps there is another way to find that same comfort, without the part that leaves you feeling worse.',
      'The first time you manage to break an old habit, even for a few minutes, is worth noticing. You have found a possible way through. You can ask for help making that path easier to follow.',
      'What comfort could you find in a kinder way?',
    ],
    'the-night-sky-bot': [
      'You do not have to see the whole road to see one star. Look for something that has become a little better, or somebody who has made a difficult day easier. Small reasons for hope are real reasons.',
      'You are allowed to have a day when hope feels far away. You do not need to pretend otherwise. A meal, some rest, or a conversation with someone kind may be enough for today.',
      'What small light has helped you through a difficult time?',
    ],
    'the-sunrise-engine': [
      'Here is an excellent reason to do something nice today: it is nice. Go outside, play a favorite song, or enjoy a good piece of fruit. The pleasure does not have to lead anywhere else.',
      'If you are saving happiness for the day when everything is finished, you may be waiting for a very peculiar day. There is room for a little joy among the things you have not finished.',
      'What would you enjoy if enjoyment were its own good reason?',
    ],
    'the-reboot': [
      'You know things now that the person you were yesterday did not know. That is good news. You can learn from a mistake, make things right where you can, and try again without becoming the mistake.',
      'If you have been telling yourself the same unkind story about something you did, ask what it is still teaching you. An apology or a better choice may be more useful than another telling.',
      'What have you learned that could help you make a different choice?',
    ],
    'the-whole-world': [
      'Something you once hoped to finish may now be part of the world. Take a moment to enjoy that. Think of the people who helped, and of the person you were when you began. You have traveled somewhere.',
      'Sometimes the last part of finishing is deciding that something is finished. If you have done what you set out to do, give it a place in the world. It does not have to become everything.',
      'What have you finished that deserves a moment of celebration?',
    ],
  },
  celestine: {
    'the-upside-down-bot': [
      'Imagine looking at a pond from beneath the water. The trees would become a ceiling and the sky a lovely strange floor. Try looking at a familiar trouble through the eyes of someone who sees it differently.',
      'An acorn cannot become an oak by being told to hurry. But it does need soil. If you have been waiting for something to change, give the change somewhere to begin.',
      'Which familiar thing might become new when seen from another angle?',
    ],
    'the-shedding': [
      'An empty nutshell is proof that something once grew there. It is also a beautiful invitation to something new. There is room in your life for things you have not met yet.',
      'Sometimes we keep a lovely old coat long after it has stopped fitting. You can treasure the season you wore it in without insisting that every future season look the same.',
      'What new thing would you have room for if you let something go?',
    ],
    'the-mender': [
      'Mix blue with yellow and the world acquires green. Two things that seem quite different may make something beautiful together. Look for an unlikely pair of pleasures, ideas or friends that might delight you.',
      'A song can be lovely even when one instrument plays too loudly. You need not throw out the whole song. Try turning down the loud part so you can hear the quieter music.',
      'What two things could make something lovely if brought together?',
    ],
    'the-tangle': [
      'A vine can make a beautiful arch, but it can also grow around a door until the door will not open. Which of your familiar pleasures leaves you feeling free, and which leaves you wanting to escape?',
      'The most wonderful part of untying a knot is discovering that the string is still yours. Notice one small choice you have managed to make differently. A new freedom can begin there.',
      'Which pleasure makes you feel more free rather than less?',
    ],
    'the-night-sky-bot': [
      'Stars look tiny from here, yet they are enormous fires. Some of the hopes you almost overlook may be larger than they seem. Give one a moment of your attention and see how it feels.',
      'Clouds do not erase the stars, but nobody needs to pretend they can see through clouds. If the sky feels dark today, find a little light close to home. Even a borrowed lantern counts.',
      'Which small hope would you like to keep a light on for?',
    ],
    'the-sunrise-engine': [
      'For a moment, pretend that sunlight on the floor is a beautiful gift somebody left just for the room. Notice how many other gifts you could find today without buying anything at all.',
      'A cloudy day can still contain a wonderful breakfast, a ridiculous conversation or a favorite song. You do not need a perfect sky to enjoy the bit of light that finds you.',
      'What ordinary thing would you like to enjoy as though it were new?',
    ],
    'the-reboot': [
      'Imagine being able to send a gentle note to your younger self. You might tell them something you have learned, or thank them for something they got right. Perhaps you can offer that kindness to yourself today.',
      'A picture can be painted over without pretending the earlier picture never existed. If you wish you had done something differently, use what you learned to add a better color to the next one.',
      'What kind thing would you tell an earlier version of yourself?',
    ],
    'the-whole-world': [
      'Imagine putting the final piece into a jigsaw puzzle and seeing the whole picture for the first time. Pause long enough to enjoy the picture. The next box can wait until you have admired this one.',
      'A beautiful circle does not become more beautiful because you keep drawing around it. If a chapter is nearly done, finish what matters. Then enjoy the room that opening a new page gives you.',
      'What completed thing would you like to admire before beginning another?',
    ],
  },
  sprocket: {
    'the-upside-down-bot': [
      'A man hung upside down to see the world differently. His first discovery was that all his loose change had been keeping secrets. Sometimes a change of view is worth considerably more than the change in your pockets.',
      'The man has remained upside down for forty-seven Tuesdays and is becoming a popular hat stand. If a pause has finished teaching you what it can, you may now come down.',
      'What have you learned from waiting that you can use now?',
    ],
    'the-shedding': [
      'I have kept a magnificent collection of trousers that no longer fit. They are very loyal trousers. Unfortunately, loyalty is not a substitute for an elastic waistband. Some things are better loved as memories.',
      'A ghost once haunted a perfectly nice chair because it remembered sitting there. The chair was occupied by a cat. If an old story has ended, you need not keep interrupting the cat.',
      'Which old story might be ready for a happier place on the shelf?',
    ],
    'the-mender': [
      'The wizard mixed one spoonful of courage, two of kindness and a rather alarming quantity of jam. The spell was delicious. A little of one good thing can make another good thing much better.',
      'My soup contains a thousand peas and one very lonely carrot. The peas have had a marvelous time. If one good thing is crowding everything else out, let the carrot have a chance.',
      'Which part of your day deserves more than one lonely carrot?',
    ],
    'the-tangle': [
      'I was invited to dinner by a goblin who offered unlimited pudding, on condition that I never leave his dining room. The pudding was excellent. A wonderful offer should usually include a way to say enough.',
      "One of the goblin's prisoners found that the door opened from the inside. This was splendid news, although the goblin did complain. If you have found a way out of an old habit, ask someone to help you keep it open.",
      "Which goblin's bargain would you like to change?",
    ],
    'the-night-sky-bot': [
      'A tiny star applied for a job as the sun and was turned down for being too small. It went on to make an excellent constellation. A small light has no obligation to illuminate the entire sky.',
      'The Bureau of Eternal Cheerfulness has sent me a glowing smile and a very rude instruction to wear it. I have returned both. Find something that actually helps rather than something you are supposed to feel.',
      'What little light would be welcome without having to brighten everything?',
    ],
    'the-sunrise-engine': [
      'The sun rose this morning without asking whether I had completed my chores. An admirable attitude. Enjoy something merely because it is enjoyable. Should anybody demand a better reason, refer them to the sun.',
      'The mayor of Happiness has ordered the entire town to smile until further notice. The town has instead made cocoa. Sometimes a modest pleasure is better than a grand announcement that everything is splendid.',
      'What small pleasure could you have without waiting for permission?',
    ],
    'the-reboot': [
      'I have reviewed the minutes of my Great Mistake and discovered that the person who made it had a very small supply of information and a splendid supply of confidence. The confidence remains; the information has improved.',
      'The court in my head has been trying the same case for years. The jury is exhausted and the judge has grown moss. Make amends if you can, learn the lesson, and let the poor judge go home.',
      'What old mistake could become a useful lesson instead of a sentence?',
    ],
    'the-whole-world': [
      'I have completed a machine for announcing the completion of machines. It makes a splendid noise. Unfortunately, I am tempted to build a larger one. Let us celebrate the thing we have actually finished instead.',
      'The Grand Finale has grown a second finale, three encore acts and a chorus of skeletons demanding a sequel. Finish the show. The skeletons may audition again tomorrow.',
      'What could you call finished if you sent the encore home?',
    ],
  },
  nocturne: {
    'the-upside-down-bot': [
      'A still moment can reveal what a hurried one conceals. For a while, let the question remain unanswered. You may notice that the answer you were seeking was not quite the one you needed.',
      'There is a difference between a silence that heals and a silence that delays the difficult truth. If you have been waiting too long, consider one small step toward what you want.',
      'What might become clear if you stopped demanding an answer?',
    ],
    'the-shedding': [
      'An ending does not erase the beauty of what came before it. A flower pressed between pages can be precious without needing to bloom again. Let something change without pretending it never mattered.',
      'It can be hard to let go of a familiar sorrow, even when a gentler life is possible. There is no hurry. Begin by allowing yourself one moment that does not belong to the past.',
      'What can you carry in memory without carrying it every day?',
    ],
    'the-mender': [
      'Some wounds mend slowly, not because the healing is failing, but because healing has its own rhythm. Give the difficult parts of your life room beside the beautiful ones. You need not feel only one thing at a time.',
      'A candle that burns too brightly will run out of wax. If you have given a great deal of yourself to one part of life, offer a little warmth to the parts that have been left cold.',
      'Which part of yourself deserves a little more warmth?',
    ],
    'the-tangle': [
      'A chain can begin as something that brings comfort. That is part of what makes it difficult to loosen. Be gentle with the need beneath the habit, and seek support if the chain is too strong to undo alone.',
      'An open door can be frightening when you have spent a long time in one room. Take your freedom in steps that feel safe. You need not prove anything by walking through it alone.',
      'What would make an old habit a little easier to leave behind?',
    ],
    'the-night-sky-bot': [
      'In a dark room, a distant light can be enough to keep you facing the right direction. You are allowed to hope quietly, without promises about what tomorrow will bring.',
      'There are nights when the stars cannot be seen. If hope feels hard to find, you do not have to search alone. Let somebody safe sit with you until the darkness feels less lonely.',
      'What small light could you share with someone in a dark place?',
    ],
    'the-sunrise-engine': [
      'Warmth is worth noticing because it does not remain forever. Enjoy the people, places and moments that feel good while they are here. You need not make them prove that every other part of life is good.',
      'Happiness can be quiet enough that nobody would recognize it in a photograph. If you cannot feel the bright joy you expected, you may still welcome a soft one. Both belong to you.',
      'Which kind of joy do you rarely give yourself permission to feel?',
    ],
    'the-reboot': [
      'There is courage in seeing clearly what you wish you had done differently. You can own a wrong choice without allowing it to become your whole name. Let what you know now guide what you do next.',
      'Regret has a place, but it need not have every chair in the room. If there is a way to put something right, consider it. If not, let the lesson change the person who remains.',
      'What repair would mean more than another hour of regret?',
    ],
    'the-whole-world': [
      'There is a stillness at the end of a long journey that belongs neither to the beginning nor the next road. Let yourself inhabit it. A finished thing deserves to be held for a while.',
      'An unfinished detail can keep a whole chapter from feeling over. Give the detail its proper size. Finish what needs finishing, but do not let a tiny loose thread keep the entire tapestry from being seen.',
      'What would help you honor the end of a long chapter?',
    ],
  },
  'cosmic-rebel': {
    'the-upside-down-bot': [
      'A problem can be solved by moving the furniture, or by discovering that the furniture was never the problem. Consider whether your question needs a better answer or an entirely different question.',
      'Doing nothing can be a wise decision. Doing nothing because you have decided not to decide is rather less impressive. Give yourself a point at which you will reconsider.',
      'What would have to happen for your waiting to be worthwhile?',
    ],
    'the-shedding': [
      'You are not required to remain the person you were when you made every old promise to yourself. People change. Shoes stop fitting. Even excellent plans occasionally deserve retirement.',
      'Keeping something because you spent years on it is a bit like eating an entire burnt dinner because you paid for the ingredients. Respect what you put into it. You may still choose something else.',
      'Which old choice would you make differently if you were free to choose today?',
    ],
    'the-mender': [
      "More of a good thing is not automatically a better thing. Try eating nothing but cake for a week in your imagination. Even cake deserves the company of something that isn't cake.",
      'If your plan for a wonderful life leaves you no time to enjoy it, the plan has missed a rather important point. Make room for the actual living part.',
      'What good thing would be better in a slightly smaller dose?',
    ],
    'the-tangle': [
      'A habit that makes you feel good for five minutes and miserable for five hours has a very suspicious timetable. Look at the whole bargain, not just the five minutes in which it is advertising itself.',
      'If you have managed to do things differently once, that matters. Find out what made that moment easier. You do not have to rely on being heroic every time; help and better surroundings can make a difference.',
      'Which change would make a better choice easier to make?',
    ],
    'the-night-sky-bot': [
      'Hope is not the same as being certain everything will work out. It is the rather interesting idea that things could be better, followed by the discovery of something that might actually help.',
      'You do not have to declare the world wonderful in order to enjoy one wonderful thing in it. Notice what is good, if you can. Leave the rest of the universe out of the argument.',
      'What good thing is real even on an otherwise difficult day?',
    ],
    'the-sunrise-engine': [
      'Not every delightful thing needs to become a hobby, a talent, a side job or a thing you are better at than everybody else. You are allowed to enjoy something magnificently and get absolutely nowhere with it.',
      'Being happy on command is a very awkward sort of happiness. Do something you like without measuring how happy it makes you. There are better uses for a ruler.',
      'What would you do if there were no prize for doing it well?',
    ],
    'the-reboot': [
      'Being wrong is an incredibly useful part of learning, provided you notice it before you start writing a book explaining why you were right. Admit what changed your mind. It is evidence that your mind works.',
      'Feeling awful about an old mistake is not the same as fixing it. If there is something you can repair, do that. If the lesson has already been learned, stop making yourself sit the same exam.',
      'Which mistake could teach you something without owning the rest of your life?',
    ],
    'the-whole-world': [
      'The world has an unfortunate habit of inventing new finish lines whenever somebody reaches an old one. Before agreeing to the next one, look back at the distance you actually traveled. That was real.',
      'A thing does not need to be perfect to be done. Otherwise no book would ever reach its reader and no cake would ever leave the kitchen. Let something you have made meet the world.',
      'What would become possible if you allowed something to be done?',
    ],
  },
}
