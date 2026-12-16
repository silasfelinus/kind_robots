import type { OracleReaderId } from '../types'

type Voice = readonly [string, string, string]

export const CURRENTS_EDITORIAL_ONE: Record<
  OracleReaderId,
  Record<string, Voice>
> = {
  kind: {
    'ace-of-currents': [
      'A new feeling need not arrive with a name tag. You might simply find yourself smiling at a certain song or thinking about somebody more often. Let the feeling tell you a little about what matters to you.',
      'Even a cup meant for sharing needs filling sometimes. If you have spent the day giving away your attention, save a little for yourself. You can be fond of people and still enjoy being alone.',
      'What new feeling would you like to make room for?',
    ],
    'two-of-currents': [
      'Think of somebody with whom a conversation feels easy, even when you disagree. That is a lovely thing to find. Share something small and true with them, and leave room for their own small truth.',
      'When one person keeps reaching and the other rarely reaches back, it can feel lonely. If it feels safe, talk about what you need. A connection is something two people make, not something one must carry.',
      'Who makes it feel easy to be yourself?',
    ],
    'four-of-currents': [
      'There are afternoons when nothing sounds especially good. Sometimes that means you need a rest, not a more exciting life. Other times, a walk down a different street is enough to wake up your curiosity.',
      'A thing you turned down last week might sound lovely today. You are allowed to change your mind about small pleasures. The door you did not open before may still be there.',
      'What ordinary pleasure might be worth a second look?',
    ],
    'five-of-currents': [
      'When something hurts, you do not have to count your blessings before you are allowed to feel sad. Let the sadness have its place. There may still be someone or something lovely beside you when you are ready to look.',
      'Getting better does not mean the loss mattered less. You can miss something and enjoy something else on the very same day. Both feelings are allowed to sit at your table.',
      'What comfort would you welcome without needing to feel better first?',
    ],
    'six-of-currents': [
      'What did you love doing before you worried whether you were good at it? Maybe building forts, drawing odd creatures, or singing in the kitchen. One of those old joys might still belong in your life.',
      'The past can feel especially lovely when you remember only its best bits. Find the part you actually miss. Perhaps you can make a little of it happen now without wishing the whole world backward.',
      'What old pleasure would you love to bring into today?',
    ],
    'seven-of-currents': [
      'There are so many things you could do with your life that trying to choose all of them can be tiring. Let yourself imagine the possibilities. Then pick one small thing you can actually enjoy trying.',
      'When everything looks equally tempting, think about what you really want to feel or experience. Some choices will become easier to set aside. You do not have to taste every flavor before ordering an ice cream.',
      'Which dream would you enjoy living, not just imagining?',
    ],
  },
  celestine: {
    'ace-of-currents': [
      'The first drops of rain on a hot sidewalk have a smell all their own. Some feelings announce themselves just as softly. Enjoy a little sweetness today without demanding to know what it will become.',
      'A flower does not apologize for drinking water. If you need some kindness today, let yourself receive it. Perhaps the world would be a lovelier place if giving and receiving took turns.',
      'What little sweetness has found its way into your life?',
    ],
    'two-of-currents': [
      'Two cups can hold entirely different drinks and still make a splendid toast. Celebrate somebody whose tastes are unlike yours. There is a particular kind of magic in discovering what two different people love together.',
      "A duet is not a contest to see who can sing the other person's notes. If one voice has become very faint, make a little room for it. Harmony is lovelier when both singers can be heard.",
      'What lovely thing could you and somebody else share?',
    ],
    'four-of-currents': [
      'Imagine that your familiar room contains one tiny door you have never noticed. What might be behind it? Look for a surprise among the ordinary things today, without insisting that it be magnificent.',
      'A flower can close for the night and open again without making a grand speech. If you feel a little more ready to join the world, welcome one small invitation. You need not welcome them all.',
      'What small surprise could you give an otherwise ordinary afternoon?',
    ],
    'five-of-currents': [
      'Three cups have spilled, and two are still standing. It is all right to grieve the spilled ones. When you are ready, let a friend share what remains. The good things need not erase the sad things.',
      'A broken cup may leave behind a piece of pottery in a beautiful color. Perhaps there is something from a difficult time you wish to keep. You can keep the memory without having to live in the moment again.',
      'What lovely thing remains beside the thing you have lost?',
    ],
    'six-of-currents': [
      'Somewhere inside you is the child who thought a cardboard box was a marvelous spaceship. Give that child a little room today. There are still wonderful adventures hiding in the most ordinary things.',
      'You can love an old photograph without wanting to move into it. Notice the thing that makes you smile when you look at it, and see whether you could create a new memory with that same lovely feeling.',
      'Which old delight would make a wonderful new memory?',
    ],
    'seven-of-currents': [
      'Imagine a shelf full of seven magical jars, each containing a different possible adventure. Enjoy looking at them. Then choose one to open, and discover whether its promise smells as lovely as you imagined.',
      'A sky full of stars can be beautiful without needing to visit every one. If your dreams are crowding each other, follow the one that shines most warmly for you now. The others can twinkle.',
      'What possible adventure would you most enjoy making real?',
    ],
  },
  sprocket: {
    'ace-of-currents': [
      'A fish popped out of my teacup and declared its affection for the saucer. I was touched, although the saucer was less expressive. A small honest feeling is a splendid thing, even before anybody knows what to do with it.',
      'My heart has been serving tea to the whole village and has run out of tea. There is no need to serve hot water and pretend. Close the little shop for a while and refill the pot.',
      'What small affection would you enjoy expressing in a peculiar way?',
    ],
    'two-of-currents': [
      'Two monsters met for tea. One had six eyes, the other had six ears, and each thought the other was marvelously equipped for conversation. Good company does not require two copies of the same monster.',
      'Two skeletons agreed to take turns carrying the picnic basket, but one has been carrying it since Tuesday. He has a splendid point about fairness. Talk about whose turn it is before the basket becomes a family heirloom.',
      'Which shared arrangement could use a friendlier set of turns?',
    ],
    'four-of-currents': [
      'The Duke of Dull inspected twelve puddings and declared them insufficiently puddinglike. Perhaps he needed a nap. If everything seems rather boring, try a little rest before ordering the world to become more interesting.',
      'The duke has discovered a pudding he overlooked while complaining about puddings. He is considering giving it a spoonful. A second look at an old possibility might be surprisingly tasty.',
      'Which pudding deserves a fair chance before you condemn the menu?',
    ],
    'five-of-currents': [
      'The butler has lost three cups and is composing their tragic biographies. He is entitled to his sadness. When the writing is done, there are two cups left, and a friend may be very glad to share one.',
      'The butler has finally stepped away from the puddle. The puddle remains a very sad puddle, but the butler has discovered a warm chair and somebody willing to listen. This is not a betrayal of the puddle.',
      'Which unspilled cup could bring you a little comfort?',
    ],
    'six-of-currents': [
      'Auntie Clank taught me a game involving three socks and a very patient cat. The cat was never consulted about the rules. Remember something that once made you laugh, and give it a new afternoon of its own.',
      'The Museum of When Everything Was Better has removed the exhibit about wet socks and terrible soup. It is a lovely museum, but not entirely honest. Take home your favorite memory and make a new one.',
      'Which old game or delight deserves another glorious afternoon?',
    ],
    'seven-of-currents': [
      "A wizard offered me seven cups: one contained treasure, one a dragon, and five came with instructions longer than the wizard's beard. Look inside your favorite possibility before inviting it to live in your house.",
      "The wizard's menu has grown to eighty pages and the skeleton waiter is beginning to look old. What do you actually fancy? Pick a dish that fits your appetite and let the others remain mysterious.",
      'Which cup would you open if the others stopped shouting?',
    ],
  },
  nocturne: {
    'ace-of-currents': [
      'Some feelings are almost too new for words. Let yours be a small secret of the lovely kind, or share it with someone gentle. You do not have to explain a feeling in order to welcome it.',
      'When you have given more than you have received, even a kindly knock at the door can feel exhausting. You may leave the door closed for a while. Your own heart is worth attending to.',
      'What feeling deserves a quiet place to unfold?',
    ],
    'two-of-currents': [
      'There is something beautiful about being seen without being examined. Spend a little time with a person who lets your real self come into the room. Offer them the same freedom in return.',
      'An uneven friendship can hurt precisely because you care about it. You need not pretend that hurt is absent. Seek a safe conversation or someone trustworthy to help you work out what you need.',
      'What does it feel like when someone meets you halfway?',
    ],
    'four-of-currents': [
      'Sometimes the colors seem to drain from familiar things. It is worth asking whether the world feels dull because you are tired, or because you want something different. Neither answer requires you to pretend to be delighted.',
      'A door that was once too heavy to open may feel a little lighter now. If you wish, open it a crack. You do not owe the whole world your company merely because you want a glimpse.',
      'What would you welcome back into your life, little by little?',
    ],
    'five-of-currents': [
      "There are losses that no beautiful words can put right. Let them be what they are. You do not have to find a hidden gift inside every sorrow; sometimes a friend's quiet presence is gift enough.",
      'A memory can remain precious while your life grows around it. If you find yourself laughing again, let the laughter happen. The things you loved do not require you to remain sad in their honor.',
      'What could you remember with love without asking yourself to stay sad?',
    ],
    'six-of-currents': [
      "There is a kind of tenderness in remembering a small kindness somebody offered you long ago. Perhaps you could pass that kindness to another person today. A good memory can become the beginning of someone else's.",
      'Memory can soften the edges of a difficult time until you wish you could return to it. Honor the beauty that was real, and look for a way to find that beauty in the life you have now.',
      'What did you love then that you can still love now?',
    ],
    'seven-of-currents': [
      'Desire can make a distant thing beautiful in ways it may not be when held. Imagine the ordinary days that would come with a dream, not only its grand arrival. Does it still call to you?',
      'There is a certain peace in allowing some possibilities to remain unlived. When there are too many doors, ask which room you would truly enjoy spending time in. You need not explore the entire house.',
      'Which imagined life still appeals when you picture an ordinary Tuesday?',
    ],
  },
  'cosmic-rebel': {
    'ace-of-currents': [
      'A feeling is not a contract. You can enjoy a sudden affection, a strange delight or a beautiful song without signing up for a lifetime of it. How fortunate that feelings can simply be felt.',
      "The heart is not a bottomless vending machine for other people's comfort. If yours is running low, you may stop dispensing things for a while. Nobody needs to be angry with a machine for needing a refill.",
      'What could you enjoy without promising anything in return?',
    ],
    'two-of-currents': [
      "A friendship is not a contest to find out who is better at guessing the other person's thoughts. Fortunately, humans have invented speech. Ask someone what they would enjoy instead of trying to be wonderfully psychic.",
      "If a seesaw only works when you sit at both ends, you have invented an exhausting new piece of playground equipment. Ask for a little help making things more equal. You needn't carry both sides alone.",
      'What could become easier if both people said what they wanted?',
    ],
    'four-of-currents': [
      'Boredom is a surprisingly poor judge of whether a thing is worth doing, especially when the judge has had no lunch. Rest if you need it. Then try changing one little detail of your day.',
      "A decision you made on a miserable Tuesday need not become a law of the universe. Reconsider one harmless thing you turned down. You are allowed to like things you didn't like yesterday.",
      'Which old no might have become an interesting maybe?',
    ],
    'five-of-currents': [
      'One awful thing happening does not establish that everything else is awful. It establishes that one thing was awful. Give that thing its proper share of sadness, and leave the other possibilities free to surprise you.',
      'Feeling better is not evidence that your earlier sadness was an overreaction. It is evidence that feelings change. You can enjoy a good moment without issuing a formal apology to the bad ones.',
      'What good thing could you welcome without taking anything away from your grief?',
    ],
    'six-of-currents': [
      "Nostalgia is an excellent film editor. It cuts the boring bits, improves the soundtrack and frequently removes the plumbing problems. Enjoy the good scenes, but don't mistake the film for the whole of the past.",
      'You do not need a time machine to recover every good thing you left behind. Find the particular pleasure you miss and bring it into the present. The time machine can remain a drawing.',
      'What wonderful bit of your past could survive a trip into today?',
    ],
    'seven-of-currents': [
      'Some dreams come with excellent posters and rather disappointing instructions. Before devoting your life to one, try a little of the thing itself. You might prefer the actual experience to its advertisement, or vice versa.',
      'The ability to make a choice is not improved indefinitely by adding more choices. Think about what you genuinely want, set aside the ones that do not offer it, and enjoy the rare luxury of deciding.',
      'Which attractive possibility would benefit from a small reality check?',
    ],
  },
}
