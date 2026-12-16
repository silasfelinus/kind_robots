import type { OracleReaderId } from '../types'

type Voice = readonly [string, string, string]

export const MAJOR_EDITORIAL_ONE: Record<
  OracleReaderId,
  Record<string, Voice>
> = {
  kind: {
    'the-quiet-archivist': [
      'Have you ever known something was different before you could say what? Your mind notices more than you realize. Give that feeling a name, then look for the detail that made you feel it.',
      'A thought kept entirely to yourself can start to feel more certain than it really is. Share it with someone you trust, if you feel safe doing so. Another pair of eyes can be a gift.',
      'What have you noticed that you have not quite understood?',
    ],
    'the-gardener': [
      'Someone once made a sandwich for you, or tucked a blanket around you, or remembered your favorite color. Such ordinary acts are a kind of magic. You can make a little of that magic today.',
      "Even the person who remembers everyone's favorite color has a favorite of their own. Give yourself some of the care you give away so freely. Being kind includes being kind to you.",
      'What small kindness would feel lovely to give or receive?',
    ],
    'the-lighthouse-keeper': [
      'The kindest rules often make life easier to understand. Everyone knows whose turn it is, what happens next, and where they can ask for help. A good promise can give someone that same comfort.',
      'Rules are meant to help people, not the other way around. When a rule makes life needlessly hard, ask why it exists. There may be a better way to protect what matters.',
      "What promise could make someone else's day easier to count on?",
    ],
    'the-storyteller': [
      'Somebody knows something you would love to know, and may be delighted you asked. Learn how a friend makes their favorite food or how a relative learned a skill. You might discover more than the recipe.',
      'You can respect the person who taught you something without agreeing with everything they ever said. Keep the lessons that help you grow. There is room in a good story for a new ending.',
      'Whose story would you love to hear in their own words?',
    ],
    'the-wayfarer': [
      'A journey is easier when you know where you would like to go. It is all right to have several dreams, but today one of them can have your full attention. The others will still be there.',
      'Trying to go in two directions at once can leave you tired without taking you anywhere. Give yourself permission to travel one road at a time. You can return to the crossroads later.',
      'Where would you most enjoy finding yourself a little farther along?',
    ],
    'the-gentle-giant': [
      'It takes strength to open your hand when you would rather make a fist. The strongest person in a room may be the one who can stay kind without pretending that nothing is wrong.',
      'Being gentle does not mean letting someone hurt you. A strong voice can be a quiet no. If saying it alone feels unsafe, find someone you trust to stand beside you.',
      'Where could being gentle and being strong mean the same thing?',
    ],
    'the-lantern-bearer': [
      "The world can be very noisy, even when everyone means well. Give yourself a moment without someone else's words in your ears. You might discover an opinion or a wish you had not heard properly.",
      'Being alone can feel wonderful until it stops feeling wonderful. You do not need to have an interesting reason to call someone. Sometimes company is a very good reason all by itself.',
      'What do you enjoy thinking about when nobody else is talking?',
    ],
    'the-wheel': [
      'Not everything that happens to you is something you could have prevented. Some days turn out strangely despite excellent plans. Take care of the things you can, and leave yourself room to enjoy a surprise.',
      'If the same trouble keeps turning up, you may be able to change one part of the story. Look for the part that is yours to change. The rest does not have to be your fault.',
      'What could you do that would help even if plans change?',
    ],
  },
  celestine: {
    'the-quiet-archivist': [
      "Try collecting three beautiful things most people walk past: a pattern in a leaf, a crooked brick, a stranger's lovely laugh. The world has a secret library of small wonders, and you already have a card.",
      'Some secrets are lovely surprises. Others are too heavy to carry alone. If yours is the second kind, you deserve a safe person who will listen without making you feel small.',
      'What might you discover if you gave the quiet things more attention?',
    ],
    'the-gardener': [
      "A tree makes shade for strangers it will never meet. What a wonderful invention! Today, you might create something that makes another person's day softer, whether or not they ever know you made it.",
      'A garden that receives only sunshine and no water will not flourish. If you have been pouring all your care into the world, remember that you are part of the world too.',
      'What could you grow that somebody else might enjoy?',
    ],
    'the-lighthouse-keeper': [
      'A lighthouse offers the same friendly light whether the ship is grand or small. There is something beautiful about being dependable. Keep one promise that matters, and let someone enjoy the certainty of it.',
      'A lighthouse need not chase every passing boat. You can be steady without trying to control every person around you. Give somebody the freedom to find their own way by your light.',
      'What kind of steadiness would make the people around you feel safer?',
    ],
    'the-storyteller': [
      'The world is full of invisible treasures passed from one person to another: songs, tricks, recipes, silly sayings. Find one you never want to lose, and pass it along to someone who might love it too.',
      'A family recipe can be delicious without every ingredient being sacred. Perhaps an old custom could change just enough to welcome someone new. That may be a lovely way to keep it alive.',
      'What old treasure could you give a wonderful new life?',
    ],
    'the-wayfarer': [
      'Some days a map is a treasure hunt rather than a list of instructions. Give one of your wishes a direction and see how much of the journey you can enjoy before you arrive.',
      'If you ride two horses going different ways, even the loveliest countryside becomes hard to enjoy. Choose which adventure is calling you most strongly today. The other may have a splendid season of its own.',
      'Which adventure deserves a day of its very own?',
    ],
    'the-gentle-giant': [
      'A mighty oak can hold a nest without trying to prove how mighty it is. Let your strength make something else feel safe today. The smallest creature might notice a kindness nobody else sees.',
      'A lion does not need to roar every time it is afraid, and you do not need to smile every time you are hurt. Give your feelings room. They can be honest without being cruel.',
      'What kind of courage would make the world a little softer?',
    ],
    'the-lantern-bearer': [
      'A lantern does not illuminate the whole forest, and that is part of its charm. There is enough light to see the next tree. Wander a little inside your own thoughts and see what you notice.',
      'Even the moon has the company of the stars. If your quiet time has turned into lonely time, invite somebody into it. A shared walk can hold both conversation and comfortable silence.',
      'Who could share a quiet moment without needing to fill it?',
    ],
    'the-wheel': [
      'The world turns, and the view from the same window is never quite the same. A different season brings different delights. Look for something that is possible now that was not possible a little while ago.',
      'A turning wheel sometimes brings you back to a familiar view. This time you may notice something you missed before. A small change in where you stand can reveal an entirely different way around.',
      'What new delight might be hiding in a familiar place?',
    ],
  },
  sprocket: {
    'the-quiet-archivist': [
      'The librarian in my head wears slippers and refuses to shout over the trumpets. She has some rather interesting books. Give yourself five quiet minutes and see which one she opens.',
      'I once kept a question in a locked drawer for a month. When I opened it, the question had grown a beard and acquired three incorrect answers. Asking someone would have saved considerable beard.',
      'What question has been growing a beard in your drawer?',
    ],
    'the-gardener': [
      'My aunt watered her roses, her tomatoes and a small stone she mistook for a turtle. Everything appreciated the attention except the stone, which remained magnificently unchanged. Some things need care; others need leaving alone.',
      'The gardener has baked a pie for the village, polished the moon and forgotten to eat. The moon will survive a day without polish. Please make sure the gardener gets a slice.',
      'What would a sensible rose suggest you do for yourself?',
    ],
    'the-lighthouse-keeper': [
      'The king of a tiny island decreed that every sandwich must wear a hat. The bread was baffled. A good rule has a reason better than the king enjoyed writing it. Remember this when wearing a crown.',
      'A dragon guarding a cupboard began asking the spoons for permission to leave. At some point a guard becomes a nuisance. If a rule has forgotten its purpose, perhaps it needs a smaller dragon.',
      'Which rule would make more sense with a smaller dragon?',
    ],
    'the-storyteller': [
      'Grandma Gloom taught me the secret of a perfect pie and how to properly greet a gargoyle. Only one of these has come in handy. Ask somebody older what they know. You may be pleasantly astonished.',
      'My great-uncle insisted that a door must be thanked before opening it. I have retained the manners and shortened the ceremony. You can keep the good part of an old lesson without adopting its entire wardrobe.',
      'Which old custom could keep its charm and lose its silly hat?',
    ],
    'the-wayfarer': [
      'Sir Gallop once rode toward the sunrise and arrived at a bakery facing west. The pastry was excellent, but the journey was poorly planned. Point your horses in the same direction before shouting an impressive giddyup.',
      'Two horses, two roads, and a rider named Fred, who tried to go both ways and stayed there instead. If your dreams are pulling in opposite directions, let one horse have a quiet afternoon.',
      'Where would you go if your horses finally agreed?',
    ],
    'the-gentle-giant': [
      'The giant had muscles the size of melons and a voice that frightened the spoons. His finest trick was learning to whisper to a frightened mouse. Some feats of strength require a remarkably small sound.',
      'A giant who lets everyone stand on his toes is not necessarily a friendly giant. He may simply have very sore feet. Be kind, but tell somebody when you need your toes back.',
      'Which gentle giant could use a little more room for their toes?',
    ],
    'the-lantern-bearer': [
      'The hermit sat in a cave to discover the meaning of life. He discovered that he liked caves, cheese and an occasional afternoon without an appointment. Three excellent discoveries. Give yourself permission to make yours.',
      'The hermit has been asking his pet skull for advice. The skull is a superb listener and a disappointing conversationalist. If you need a fresh thought, perhaps borrow somebody with a tongue.',
      'What could you learn by leaving a little silence in your day?',
    ],
    'the-wheel': [
      'The Wheel of Odd Events has spun and delivered an umbrella, a Tuesday and a very confused duck. You do not have to understand the prize to make something useful of it. Start with the umbrella.',
      'A fellow named Round has been tripping over the same garden hose every morning. The hose appears to have no plans to change its habits. Mr. Round could move the hose, or continue his interesting dance.',
      'Which predictable surprise could become an amusing story instead?',
    ],
  },
  nocturne: {
    'the-quiet-archivist': [
      'There are things you know from looking, things you know from listening, and things you only suspect. Let them sit on separate shelves. The quiet room inside your mind is worth keeping in order.',
      'A closed book can protect a story, but it can also keep it from the reader who needs it. If a secret weighs on you, seek someone safe who can help you carry it.',
      'Which thought would you trust someone else to hold with care?',
    ],
    'the-gardener': [
      'A dark winter garden holds things we cannot see growing. Care is often like that: an act whose beauty will not be known at the time. Offer it where you can, without needing to be thanked.',
      'You are not required to keep everyone warm by sitting outside in the cold. If you have given all you can, ask for help or rest. There is no dishonor in needing shelter yourself.',
      'Where in your life could care flow both ways?',
    ],
    'the-lighthouse-keeper': [
      'A steady light can make a difficult night easier to cross. Be clear about what others can count on from you, and do not make promises that require you to disappear into their needs.',
      'Power can feel safer than trust, especially when you have been hurt before. But a locked door is not always the answer. Find the difference between a boundary that protects and a wall that confines.',
      'What boundary protects something you truly care about?',
    ],
    'the-storyteller': [
      'Some words remain with us for years because somebody offered them at exactly the right time. Think of a lesson that helped you through a difficult season. You may be able to give it to someone else.',
      'A voice from your past can sound very much like your own. Listen carefully to the things you tell yourself. Are they truths you believe, or rules someone else left in your keeping?',
      'Which lesson would you keep if you were free to choose it?',
    ],
    'the-wayfarer': [
      'There are paths you can follow only by leaving others unexplored. That need not diminish their beauty. Decide what you want your steps to mean today, and let the other roads remain part of the landscape.',
      'Exhaustion can make a journey feel pointless even when the destination still matters. Stop long enough to ask whether you have lost your direction, or simply need a gentler pace.',
      'Which direction matters more to you than the speed of travel?',
    ],
    'the-gentle-giant': [
      'There is a quiet strength in refusing to become cruel simply because somebody has been cruel to you. You may be angry and still choose your words. You may also walk away and ask for help.',
      'You do not have to endure everything quietly to prove that you are brave. The things you would protect a friend from matter when they happen to you, too. Let someone trustworthy know.',
      'What kindness would you defend for someone you love?',
    ],
    'the-lantern-bearer': [
      'A room lit by a single candle asks nothing of you except that you look. Spend a moment away from the crowd and notice what feels important when nobody is asking you to explain yourself.',
      'A locked room can be a refuge, or it can be a prison. If the quiet has grown painful, let someone knock. You deserve the sort of company that leaves you free to be quiet.',
      'What would you like to hear from yourself or someone you trust?',
    ],
    'the-wheel': [
      'Change can be welcome, frightening, or both at once. The wheel turns without asking what you would prefer. You can still hold on to what matters, and let the changing view teach you something.',
      'A recurring difficulty is not always a punishment or a lesson. It may simply be a difficulty. Look for the piece you can change, and do not blame yourself for the ones you cannot.',
      'Which part of this turning wheel is actually yours to move?',
    ],
  },
  'cosmic-rebel': {
    'the-quiet-archivist': [
      'Your hunch is an interesting witness, but it has a habit of arriving without its notes. Hear what it has to say. Then see whether the world can provide a second witness.',
      'A private theory can grow quite grand without anyone bothering to ask it a rude question. Give somebody trustworthy a chance to ask that question. You might save yourself a great deal of worry.',
      'What would help you find out whether your hunch is right?',
    ],
    'the-gardener': [
      'A surprising amount of civilization depends on somebody remembering to bring a sandwich. The glamorous work gets the statues; the useful work keeps people fed. Give a thought to the person who remembered your sandwich.',
      'If you take care of everybody except yourself, your kindness has developed a curious blind spot. You are also somebody. The math is not especially difficult, though remembering it can be.',
      'What kindness would you offer yourself if you were someone else?',
    ],
    'the-lighthouse-keeper': [
      'A good leader is somebody whose absence does not cause the entire room to stop functioning. Teach someone how a thing works. The world needs more people who can do things and fewer people guarding the buttons.',
      'If a rule has no sensible answer to the question why, it may be a bad rule wearing a very impressive uniform. Ask the question kindly. A worthwhile rule should survive it.',
      'Which rule deserves an explanation better than because I said so?',
    ],
    'the-storyteller': [
      'Experience is worth borrowing, especially when it comes with an honest account of what went wrong. Ask somebody how they learned something rather than how they became wonderful at it. The first story is often better.',
      'People have been wrong for centuries about a remarkably large number of things. Longevity is not proof. Respect a tradition enough to ask what it does, and keep it if the answer is worth keeping.',
      'Which old idea deserves a friendly but inconvenient question?',
    ],
    'the-wayfarer': [
      'Running very fast is not especially impressive if you are running toward the wrong thing. Pick a direction that makes sense to you. An inch toward something you want beats a mile around the block.',
      'You can be busy going nowhere with astonishing efficiency. If every dream is demanding attention at once, give one of them a turn at the wheel. The rest can survive being passengers.',
      'Where are you actually trying to go with all that effort?',
    ],
    'the-gentle-giant': [
      'Anybody can make a louder noise. It takes considerably more talent to make a difficult conversation useful. Say what needs saying without turning the other person into an enemy merely for disagreeing with you.',
      'Patience is an excellent quality, except when people use yours as an unlimited supply of theirs. You are allowed to say enough. A boundary can be kinder than quietly growing to hate somebody.',
      'Where would a simple no be kinder than another reluctant yes?',
    ],
    'the-lantern-bearer': [
      'It is astonishing how many opinions a person can acquire before discovering their own. Turn off the noise for a while. Ask yourself what you like when there is no one around to applaud your taste.',
      "Thinking for yourself is an excellent idea. Thinking with absolutely nobody else is a great way to miss all the interesting bits you don't know. Find somebody who will kindly disagree with you.",
      'Which idea would enjoy meeting a mind that works differently?',
    ],
    'the-wheel': [
      'The universe is quite capable of producing coincidences without writing you a personal letter. Enjoy the strange ones. Make plans flexible enough to survive the annoying ones. You are allowed to be both delighted and sensible.',
      'If the same unexpected thing has happened five times, it may be time to retire the word unexpected. Prepare for the sixth time. You can be pleasantly surprised if it fails to show up.',
      'What recurring surprise could you make a little less surprising?',
    ],
  },
}
