import type { OracleReaderId } from '../types'

type Voice = readonly [string, string, string]

export const COGS_EDITORIAL_TWO: Record<
  OracleReaderId,
  Record<string, Voice>
> = {
  kind: {
    'seven-of-cogs': [
      'Some good things grow at a pace you cannot hurry. Think of something you have been tending for a while. Is it growing, even slowly? Give it the kind of attention it needs, not simply more attention.',
      'If you have been watering something for a long time and nothing is growing, you are allowed to try a different seed. The care you gave was real, even if the result was not what you hoped.',
      'What deserves more patience, and what deserves a different approach?',
    ],
    'nine-of-cogs': [
      'Think of something your own effort made possible. A space you like, a skill you enjoy, a little freedom over your afternoon. Spend some time enjoying it. The pleasure is part of what you made.',
      'Doing things for yourself can feel wonderful until you find yourself doing absolutely everything for yourself. Let somebody share a little of the work, if you can. You can remain independent and enjoy good company.',
      'What comfort have you made that you would enjoy using today?',
    ],
    'ten-of-cogs': [
      'Some of the best things people leave us are not things at all. A recipe, a silly story, a way to fix something. Share something useful you have learned with a person who would enjoy knowing it.',
      'A family custom can be lovely and still need to change as the people change. If it feels safe, talk about what everybody actually enjoys or needs. A tradition can grow without losing its heart.',
      'What would you love someone else to learn from you?',
    ],
    'apprentice-of-cogs': [
      'There is something special about making a thing with your own hands for the first time. Pick a small skill you would like to learn. A crooked stitch or a wobbly drawing can be a lovely beginning.',
      'You do not need to become the sort of person who owns every tool before you try a new craft. Begin with what you have. The first attempt can tell you what you might enjoy learning next.',
      'What useful little thing would you like to learn to make?',
    ],
    'wanderer-of-cogs': [
      'A small thing done regularly can become a large and beautiful thing without ever feeling heroic. A few pages, a little practice, a daily kindness. Give something you care about a small place in your ordinary days.',
      'Doing something every day is lovely when the thing still matters to you. If your routine has become a burden without much purpose, change a little part of it. Being steady does not mean refusing to change.',
      'What little thing would you enjoy getting better at over time?',
    ],
    'keeper-of-cogs': [
      'A little ordinary care can make a place feel like home. A meal, a warm blanket, a clear spot for someone to sit. Make room for the kind of comfort you would love to receive, as well as give.',
      'If you are the person who remembers what everyone needs, somebody should remember what you need too. Ask for a little help if you can. You deserve a seat at the table you help set.',
      'What small comfort would make today feel a little more welcoming?',
    ],
    'elder-of-cogs': [
      'Having something valuable gives you a chance to make life a little better, not only for yourself. Care for the things people depend on, and share what you know about keeping them useful. That is a lovely kind of wealth.',
      'Being responsible for something does not mean you must decide everything about it. Let the people who share it tell you what they need. The best kind of care makes room for their choices too.',
      'What could you care for in a way that helps somebody else?',
    ],
  },
  celestine: {
    'seven-of-cogs': [
      'A seed is not a disappointing tree. It is a splendid little thing at the beginning of its own story. Look for a sign of growth in something you have patiently loved, and celebrate that sign.',
      'Sometimes a garden tells you that a different plant would be happier in this particular patch of earth. Listen to the garden. Changing what you grow can be another way of honoring all the care you gave.',
      'What small sign of growth would be lovely to notice?',
    ],
    'nine-of-cogs': [
      'Imagine a little garden full of things you have learned to grow. Today you could sit in it instead of planting another flower. Enjoy the wonderful company of something you helped bring into the world.',
      'A beautiful garden can be a lonely place if the gate never opens. Invite someone whose company you enjoy, if you wish. Your own little corner of the world need not become less yours by being shared.',
      'What would make the life you have grown more delightful to inhabit?',
    ],
    'ten-of-cogs': [
      'Imagine a house built from the little gifts people have passed to one another over many years. A song would be a window; a recipe, a warm kitchen. What small and lovely piece could you add?',
      'The old house may need a new room to welcome the people who live there now. Keep the parts that bring warmth, and consider what might be changed. A living tradition need not remain a museum.',
      'What small treasure of knowledge could you pass along?',
    ],
    'apprentice-of-cogs': [
      'A little piece of clay can become a cup, a creature or something that has no name yet. Your hands may know a way of learning your mind has not tried. Give them something interesting to do.',
      'A beautiful book of ideas is even lovelier when one idea has escaped into the world. Pick a small thing you could make from its pages. Let your first creation have the charm of being new.',
      'What would your hands enjoy learning that your eyes cannot teach them?',
    ],
    'wanderer-of-cogs': [
      'A path is made by the little steps that people take again and again. Give a wish that matters to you a few ordinary footsteps. You may be surprised one day by how far you have traveled.',
      'The traveler has discovered that his faithful feet have worn a perfect circle into the road. There is no need to abandon the joy of walking. Look for a new direction and enjoy the familiar rhythm there.',
      'Which small habit could lead somewhere lovely?',
    ],
    'keeper-of-cogs': [
      'A beautiful table need not be expensive or grand. A piece of fruit, a favorite cup and a welcome can be enough. Give someone, including yourself, the pleasure of feeling that a place was made for them.',
      'Even a lovely kitchen becomes less lovely if its cook never gets to sit down. Share a little of the work, if possible, and simplify the rest. Your company at the table is part of the feast.',
      'What practical kindness could you give and enjoy receiving?',
    ],
    'elder-of-cogs': [
      'Imagine an orchard that gives people shade long before its fruit is ready. Take care of one thing whose usefulness could last beyond today. There is a wonderful pleasure in growing something that other people can enjoy.',
      'A prosperous garden can be surprisingly lonely if its keeper decides how every flower ought to grow. Give someone else a little patch to tend their own way. You may discover a flower you never would have planted.',
      'What could you tend so that its goodness reaches beyond you?',
    ],
  },
  sprocket: {
    'seven-of-cogs': [
      "Count Turnip has scheduled his turnip's graduation and checks beneath the soil every hour. The turnip would prefer to remain underground. Give something worthwhile the time it needs, without digging it up to ask how it is doing.",
      'The count has watered a picture of a turnip for six months and is understandably disappointed with the harvest. Check whether your effort is reaching something that can grow. A real seed might make a nice change.',
      'What would your turnip say about the attention you give it?',
    ],
    'nine-of-cogs': [
      'Lady Velvet has cultivated nine excellent grapevines and refuses to eat a grape because the harvest statistics look so impressive. Eat the grape. There is a great deal to be said for the invention of grapes.',
      'Lady Velvet has become her own gardener, gatekeeper, cook and official inspector of grapes. She has not had a holiday since the grapes were raisins. Perhaps somebody else could inspect a grape while she enjoys the garden.',
      'Which grape have you been saving for a more deserving day?',
    ],
    'ten-of-cogs': [
      'My ancestors left a magnificent mansion, a recipe for soup and seventeen unlabeled keys. I shall keep the soup recipe and label the keys. A useful gift is one that the next person can actually use.',
      'The ancestral collection of umbrellas requires three caretakers and a ceremonial ladder. Nobody remembers why. If an old custom has stopped making anybody happy, perhaps keep one excellent umbrella and retire the ladder.',
      'Which inherited treasure would benefit from a little less ceremony?',
    ],
    'apprentice-of-cogs': [
      'The apprentice bought an apron embroidered Master of Everything and then discovered the useful end of a hammer. An excellent day. The world contains a wonderful amount of things you can learn without first buying an impressive apron.',
      'I have completed three courses on choosing nails and have not yet hung my picture. Today I shall attempt a nail. There is something charming about learning by discovering what actually happens when you try.',
      'Which tiny creation could escape from your splendid book of plans?',
    ],
    'wanderer-of-cogs': [
      'Sir Plod rides a splendid tortoise named Tuesday. They are excellent at arriving because they actually leave the house. A little steady effort is often more useful than an enormous speech about the journey you intend to take.',
      'Sir Plod and Tuesday have completed their four hundredth circuit of the wrong fountain. The tortoise is very fit. Perhaps it is time to check the map rather than award another medal for mileage.',
      'Which faithful old routine might enjoy a more interesting destination?',
    ],
    'keeper-of-cogs': [
      'Madame Hearth has prepared twelve beautiful dinners and forgotten to acquire a chair for herself. This seems an unfortunate arrangement for a person so skilled at chairs. Help somebody feel comfortable, and include the person doing the helping.',
      'The magical pantry has been filling itself through one very tired witch. There is no reason the other witches cannot learn where the beans are kept. A little shared magic might give everybody a nicer afternoon.',
      'Which helpful thing could use a second pair of hands?',
    ],
    'elder-of-cogs': [
      'King Pocket has a splendid treasury, a golden portrait and an extremely squeaky gate. I recommend the gate. It may not look very grand on a coin, but everybody who comes and goes will appreciate it.',
      'His Majesty has appointed himself Minister of Every Biscuit and insists on inspecting all the crumbs. Perhaps another person could be trusted with the biscuits. A good king need not personally approve every mouthful.',
      'Which treasure would benefit more from care than from another golden portrait?',
    ],
  },
  nocturne: {
    'seven-of-cogs': [
      'There is a beauty in continuing to care for something whose full shape you cannot yet see. Look for the quiet signs that your effort matters. Patience need not mean waiting without ever looking.',
      'The years you gave to something cannot tell you whether to give it another year. Let the past keep its meaning, and look honestly at what is growing now. You may discover a different thing worth tending.',
      'What do you hope will grow from the care you give today?',
    ],
    'nine-of-cogs': [
      'There is a quiet delight in being able to choose how to spend a moment of your own life. Take one such moment. Let it belong to you, without requiring it to prove the value of your work.',
      'Independence can be a beautiful thing, but it need not be a solitary one. Ask yourself which tasks you keep simply to prove you can manage alone. There may be more freedom in sharing one of them.',
      'Which freedom would grow if you allowed yourself a little help?',
    ],
    'ten-of-cogs': [
      'What remains after we are gone is often something we did not think was remarkable: the words somebody remembers, the skill they learned, the place they felt welcome. Give a little of that kind of lasting wealth today.',
      'An old family rule can outlive the circumstances that once made it useful. You are allowed to love the people who came before you while making room for those who are here now.',
      'What kind of wealth would you be proud to pass on?',
    ],
    'apprentice-of-cogs': [
      'A craft teaches us by leaving evidence of our learning in the things we make. Do not be ashamed of the imperfect object. Its little flaws are the marks of a person discovering something for the first time.',
      "Being a beginner can feel more difficult when you already know how beautiful the finished thing could be. Let your first version be a beginner's version. It has a beauty all its own, if you allow it.",
      "What beginner's mistake would be worth making for what it teaches?",
    ],
    'wanderer-of-cogs': [
      'There is a quiet dignity in doing a useful thing after its novelty has faded. A little care given steadily can become part of the beauty of a life. Choose a rhythm that leaves you room to breathe.',
      'An old routine can become a place to hide from the question of what you really want. Ask what the repeated action gives you now. You may be ready for a gentler or more meaningful rhythm.',
      'What remains worth doing when nobody finds it remarkable?',
    ],
    'keeper-of-cogs': [
      'The warmth of a life often comes from things that do not look grand: a door unlocked for you, food when you are hungry, a place to rest. Let ordinary care be precious, and remember to receive it.',
      'Being good at caring for people can make it difficult for them to see when you need care. If you can, tell somebody what would help you. Your needs are not a blemish on your generosity.',
      'What need of your own deserves the care you give others?',
    ],
    'elder-of-cogs': [
      'The things we hold in our care can shelter more than our own lives. Consider who depends on something you have the power to protect. A wise keeper makes room for the wishes of the people who live beneath that shelter.',
      'Possession can turn into a desire to control what other people do. Look at the difference between keeping something safe and keeping somebody under your thumb. The first may be necessary; the second deserves a question.',
      'Which shared thing would benefit from more generous care?',
    ],
  },
  'cosmic-rebel': {
    'seven-of-cogs': [
      'A garden is an excellent reminder that effort is not always followed immediately by applause, vegetables or any other convincing evidence. Find out what your little garden is actually doing before deciding whether to water it again.',
      'If the same approach has produced the same disappointing result for a very long time, giving it a more inspirational name may not help. Try changing something that matters. Even patience deserves a little imagination.',
      'What would tell you whether your patience is being well spent?',
    ],
    'nine-of-cogs': [
      'The point of making a comfortable life is occasionally to be comfortable in it. Enjoy a thing you have worked for without immediately inventing a new way to improve it. This is a respectable use of an afternoon.',
      'Doing every job yourself is a curious way to celebrate being free. Consider which part of your day you actually enjoy and which part merely keeps the other parts running. A little help can be an excellent bargain.',
      'What have you made possible that you rarely allow yourself to enjoy?',
    ],
    'ten-of-cogs': [
      'A wonderful invention that nobody else knows how to use is a rather precarious inheritance. Teach somebody the trick, write down the recipe, or show them where the important thing is kept. Knowledge travels better that way.',
      'The fact that people have done something for generations proves that they have done it for generations. It does not automatically prove that it is worth doing forever. Keep what is good, and let the rest change.',
      'What could you leave easier for the next person to understand?',
    ],
    'apprentice-of-cogs': [
      'Buying the objects associated with a skill is not the same as acquiring the skill, although the objects are often very attractive. Make one small thing with what you already have. Find out what you actually need next.',
      'A tutorial can teach you all about making a thing except the part where you make the thing. Try it. A small and gloriously imperfect result may teach you more than another excellent hour of watching somebody else.',
      'What could you learn by making a tiny, imperfect version?',
    ],
    'wanderer-of-cogs': [
      'A spectacular burst of effort is often followed by a spectacular absence of effort. Try a small thing you can do again tomorrow without needing an inspiring speech or an unusually favorable arrangement of the planets.',
      'Being very dependable at doing the wrong thing is an achievement of limited usefulness. Check what your habit gives you. If the answer is mostly a very impressive habit, perhaps change the thing you do.',
      'Which steady effort is actually taking you somewhere you want to go?',
    ],
    'keeper-of-cogs': [
      'Civilization has rather a lot to thank the people who remember to buy soap. Give a little appreciation to an ordinary helpful act, including one of your own. Useful kindness is a surprisingly beautiful sort of wealth.',
      'If a comfortable arrangement depends on one person quietly becoming uncomfortable, somebody has missed an important detail. Share the work if you can. The person who makes the tea ought to get some tea.',
      'Which everyday kindness deserves a little more thanks or help?',
    ],
    'elder-of-cogs': [
      'A person who owns a splendid thing and lets it fall apart is not necessarily richer than a person who keeps an ordinary thing working beautifully. Take care of the things that make your life and other lives better.',
      'Having the ability to make a decision does not mean every decision needs to pass through you. Give somebody a little room to look after something in their own way. The world has room for more than one sensible person.',
      'What useful thing could flourish without your constant supervision?',
    ],
  },
}
