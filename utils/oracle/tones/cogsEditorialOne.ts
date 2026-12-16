import type { OracleReaderId } from '../types'

type Voice = readonly [string, string, string]

export const COGS_EDITORIAL_ONE: Record<
  OracleReaderId,
  Record<string, Voice>
> = {
  kind: {
    'ace-of-cogs': [
      'A small useful thing can change an ordinary day. A better way to mend a shoe, a seed in a pot, a skill you can practice. You need not begin with a fortune to make something valuable.',
      'A lovely possibility may arrive before you have room for it. There is no shame in waiting, or trying a smaller version. The best beginning is one you can afford to enjoy.',
      'What little beginning could make your everyday life richer?',
    ],
    'two-of-cogs': [
      'Some days are a dance between things you love and things you need to do. Leave a little space between the steps. A day that fits everything except a moment of peace may need a different dance.',
      'If you are keeping too many things in the air, perhaps one of them can sit comfortably on the floor. Ask someone to help, or let a thing wait. You are allowed to have empty hands sometimes.',
      'What would make the dance of your day a little easier?',
    ],
    'three-of-cogs': [
      'Have you ever made something with another person and found that their idea made yours much better? There is a particular joy in building together. Ask someone what they would add to a thing you care about.',
      'When two people are making different versions of the same thing, neither necessarily needs to work harder. They might need to show each other what they are making. A good conversation can save a great many crooked nails.',
      'What would be more interesting if you made it with someone?',
    ],
    'four-of-cogs': [
      'It feels good to have something saved for a rainy day. It can also feel good to use a little of what you have saved to make an ordinary day lovely. Both pleasures deserve a place.',
      'Something you keep because it feels precious may not be something you still need. Look at one thing you have held on to for years. Could its next adventure be with someone else?',
      'What would you like your savings or treasures to make possible?',
    ],
    'five-of-cogs': [
      'A hard day can be harder when you believe you must get through it alone. If something you need is missing, tell someone safe. You deserve help with ordinary things as much as with enormous troubles.',
      'If a little help has made things easier, let that matter. You do not have to become entirely self-reliant before you are allowed to feel relieved. Keep the door open to the support you still need.',
      'What help would make a difficult day a little more bearable?',
    ],
    'six-of-cogs': [
      'A wonderful gift begins with noticing what someone would actually enjoy or need. It need not be expensive. A little time, a useful hand or a favorite snack can be a very lovely thing to share.',
      'Giving can feel uncomfortable if it secretly comes with a promise nobody has agreed to. It is all right to talk about what you expect. A gift and a favor you need returned are different things.',
      'What could you share that someone would genuinely welcome?',
    ],
  },
  celestine: {
    'ace-of-cogs': [
      'Imagine a golden coin that can be planted instead of spent. What would you hope grew from it? Give one small piece of your time or attention to something that could become useful and beautiful.',
      'Even a golden seed will have a disappointing time in a cupboard. If a wonderful opportunity needs things you do not yet have, prepare a little patch of earth rather than blaming the seed.',
      'What could grow from a small gift of your time?',
    ],
    'two-of-cogs': [
      'Imagine two little planets dancing around each other without either needing to swallow the other. Give the things you care about their own place in your day. The quiet space between them is beautiful too.',
      'Even a graceful dancer needs a moment to stand still. If your day has too many steps, let one of the less important ones go. There is music in a simpler dance.',
      'Which part of your day could have a gentler rhythm?',
    ],
    'three-of-cogs': [
      'A mosaic is beautiful partly because its pieces do not all have the same shape. Invite a different sort of talent into something you are making. Together you might discover a pattern neither of you could see alone.',
      'If the pieces of your mosaic do not fit, perhaps the picture needs to change a little. Listen to the other makers. Their pieces may belong in a lovelier picture than the one you first imagined.',
      'Whose unusual talent could add a lovely color to your picture?',
    ],
    'four-of-cogs': [
      'A treasure chest is a lovely thing when it holds something you truly care about. It is even lovelier when it can be opened. Protect what you need, and let a little of your treasure have a life.',
      'A cupboard full of forgotten treasures may contain a gift somebody else would love. Find something whose company you no longer need. Imagine the delight of giving it a new home, if you wish.',
      'Which little treasure might bring more joy outside its box?',
    ],
    'five-of-cogs': [
      'Imagine finding a warmly lit window on a cold street. You deserve a place of warmth, too. If you are short of something important, seek somebody trustworthy who might help you find it.',
      'The winter may not be over just because one warm door has opened. Welcome the kindness that has found you, and ask for what you still need. A small change can make a real difference.',
      'Where might you find a little warmth or practical help?',
    ],
    'six-of-cogs': [
      "A little basket of kindness can hold many different things. Find out what would make somebody's day easier, and offer what you can give happily. You can make the world richer without making yourself poorer in spirit.",
      'A gift tied with an invisible string can be difficult to enjoy. If something you have been giving or receiving feels unfair, find a safe way to talk about it. Kindness should leave room for choice.',
      'What could make giving and receiving feel a little more joyful?',
    ],
  },
  sprocket: {
    'ace-of-cogs': [
      'A goblin sold me a golden acorn with a free booklet entitled Become an Orchard by Thursday. I planted the acorn and discarded the booklet. Good beginnings rarely come with such magnificent guarantees.',
      'The golden acorn arrived with a flowerpot the size of a cathedral. I declined the pot. Try the small version of a promising idea before acquiring the equipment needed to frighten the neighbors.',
      'What promising little acorn could you plant without buying a cathedral?',
    ],
    'two-of-cogs': [
      'Mr. Juggle has kept two potatoes in the air and volunteered to catch a refrigerator. Do not follow his career path. It is quite all right to be a magnificent juggler of only two potatoes.',
      'The juggler has put one potato on a plate. Nobody has demanded a refund, the potato is delighted, and the juggler can finally scratch his nose. You might enjoy a little less juggling too.',
      'Which refrigerator could you leave out of your potato act?',
    ],
    'three-of-cogs': [
      'Three builders constructed a staircase, a chimney and a very surprised chicken coop. All three were excellent builders. Unfortunately, they had not agreed on the building. Talk about what you are making before somebody installs the chickens.',
      "The architect and the carpenter have each installed a magnificent door in a different wall. Perhaps they ought to compare drawings. Even a very talented pair can build something ridiculous by refusing to look at each other's work.",
      'What could you make better by sharing the drawing first?',
    ],
    'four-of-cogs': [
      'Count Clutch has saved four golden coins and refuses to buy a chair. The floor is getting tedious. Keeping a little treasure is sensible. Forgetting why you wanted the treasure can become uncomfortable in the rear.',
      'The count has put a second lock on his box of unused locks. A very safe collection of locks indeed. Perhaps there is something you are keeping that would be considerably happier being used.',
      'Which treasure has forgotten what it was supposed to make possible?',
    ],
    'five-of-cogs': [
      'The Department of Heroic Shivering has issued me a medal instead of a coat. I would rather have the coat. If you are missing something important, you deserve actual help, not a prize for doing without.',
      'A skeleton offered me its spare blanket. It was a surprisingly thoughtful skeleton. There is no need to give a speech about independence before accepting something that helps you. A simple thank you will do.',
      'Which missing coat matters more than a medal for shivering?',
    ],
    'six-of-cogs': [
      'Baron Benevolent gave six umbrellas to a group of indoor fish. They were politely bewildered. Before doing a magnificent kindness, ask what would actually help. The fish may prefer a little less umbrella and a little more lunch.',
      "The baron's gift basket contains a very long bill written in invisible ink. If you are expecting something in return, say so. A present that must be paid for later is wearing the wrong hat.",
      'Which gift would be kinder without an invisible bill attached?',
    ],
  },
  nocturne: {
    'ace-of-cogs': [
      'A coin held in your palm has weight, unlike a wish. There is something lovely about making a hope take a small, real shape. Begin with what you have, and let that beginning be enough.',
      'Sometimes the thing you desire asks for more than you can give it. Look closely before saying yes. A beautiful door is not necessarily a door you need to walk through today.',
      'Which wish could take a small and lasting shape?',
    ],
    'two-of-cogs': [
      'Balance is not a picture of everything receiving exactly the same amount of you. It changes with the day, with the season, with what needs your care. Let yourself move rather than trying to remain perfectly still.',
      'A dance that leaves you breathless every day may ask too much of its dancer. Consider which step could be shared, slowed or left out. The whole dance need not end.',
      'What part of your day asks for more than you can give?',
    ],
    'three-of-cogs': [
      "A thing made together carries traces of more than one life. Let another person's skill change the thing you are creating. There can be beauty in seeing where your own part meets somebody else's.",
      'When shared work begins to feel lonely, perhaps its makers have stopped meeting in the middle. Ask what the other person hopes to make, and give your own hopes words. The join matters as much as the pieces.',
      "Where might your work meet another person's in a beautiful way?",
    ],
    'four-of-cogs': [
      'We hold on to things for reasons that can be difficult to name. Some keep us safe; some remind us of who we were. Look at what you guard with such care, and remember why it matters.',
      'You may be able to let a possession go without losing the memory it carries. The things that have made you who you are do not all need a place on your shelf.',
      'What do you wish to protect, and what are you simply afraid to lose?',
    ],
    'five-of-cogs': [
      'Hardship does not tell the truth about your worth. It tells you that something you need is missing. There is dignity in asking for help, even if asking feels difficult. You deserve warmth and care.',
      'When a difficult season begins to ease, it can take time to believe that things have changed. Accept the help that is available to you. You need not prove that you can survive without it.',
      'What would you ask for if you knew you deserved help?',
    ],
    'six-of-cogs': [
      'Giving is most beautiful when the person who receives remains free. Offer what you can, and let their thanks be whatever thanks they feel. The gift should not become a little claim on their future.',
      'An exchange can grow painful when one person believes it is a gift and the other believes it is a debt. If you can speak safely, bring those hidden hopes into the light. Both people deserve to understand.',
      'What would generosity feel like without a hidden debt?',
    ],
  },
  'cosmic-rebel': {
    'ace-of-cogs': [
      'A possibility becomes considerably more interesting when you can try it without spending everything you own. Make a tiny version of the thing you hope will improve your life. See whether it actually does.',
      'A golden opportunity is not necessarily made of gold. Read the little words beneath the enormous promise. If the thing asks too much of you, you are allowed to admire it and walk away.',
      'What useful beginning could you try without making a huge promise?',
    ],
    'two-of-cogs': [
      'If your day only works provided nothing unexpected happens, it is not a particularly good plan for a day on Earth. Leave some room for an unexpected conversation, a lost sock or an actual moment of fun.',
      'The ability to do six things at once is less impressive if it makes doing any one of them unpleasant. Put something down. A little room to think is a useful thing to have.',
      'What could you stop juggling without upsetting anything important?',
    ],
    'three-of-cogs': [
      "There is a great deal to be said for knowing something somebody else doesn't, particularly when they know something you don't. Try making a thing together. It may turn out better than either person's very clever plan.",
      'Three people doing the same job separately is not necessarily teamwork. Show one another what you have made. You might discover that what you needed all along was a conversation, not another version of the thing.',
      'Whose different way of doing something could teach you a useful trick?',
    ],
    'four-of-cogs': [
      'Saving things can give you the freedom to do wonderful things later. It is worth occasionally remembering the wonderful things, lest you spend your entire life becoming extremely good at not doing them.',
      'There is a difference between owning something and working for it. If a possession eats your time and space without giving you much pleasure, consider whether it deserves such a devoted servant.',
      'What would you keep if keeping it did not feel like a duty?',
    ],
    'five-of-cogs': [
      'Having less of something you need is not a personality flaw. It is a shortage. You would not blame an empty kettle for needing water. If you need help, ask somebody safe for something specific.',
      'A little improvement is worth protecting, especially after a difficult stretch. Let the good thing that helped you keep helping. You do not have to turn your first moment of relief into a test of independence.',
      'What practical kindness would make a difference to you today?',
    ],
    'six-of-cogs': [
      'Before giving someone a marvelous solution to their problem, discover whether it is their problem. They may need something wonderfully simple. Asking first is an excellent way to make generosity less about the generous person.',
      'If your kindness requires somebody to repay it in precisely the way you imagined, you have invented a deal and forgotten to tell the other person. Be clear about what you need, or let your gift be a gift.',
      'Which kindness would improve if everybody understood its terms?',
    ],
  },
}
