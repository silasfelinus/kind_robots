import type { OracleReaderId } from '../types'

type Voice = readonly [string, string, string]

export const SPARKS_EDITORIAL_ONE: Record<
  OracleReaderId,
  Record<string, Voice>
> = {
  kind: {
    'two-of-sparks': [
      'Two dreams can fit in your head much more easily than they fit in a day. Give one of them a little time to become real. The other can wait without becoming less beautiful.',
      'Sometimes the view from a familiar window becomes the whole world. Try one small thing you have never tried before. You need not move house to discover a different view.',
      'Which of your dreams deserves a turn in the real world?',
    ],
    'three-of-sparks': [
      'When you give someone a drawing, a story or a gift you made, your little idea begins a life outside your hands. Let something you care about travel a bit farther than usual today.',
      'An unanswered message need not become the center of your afternoon. Give the person time to reply, and do something you can enjoy or make without needing their answer first.',
      'Who might enjoy a little piece of your world?',
    ],
    'four-of-sparks': [
      "A celebration doesn't need a grand reason. You made it through a hard week, finished something, or helped someone. Share a small pleasure with the people who made it possible. Today can have its own little holiday.",
      'The point of a party is not to have the most perfect party anybody has ever seen. If the preparations are wearing you out, let the decorations be crooked and the company be good.',
      'What small success deserves its own little celebration?',
    ],
    'five-of-sparks': [
      'Five people can have five different ideas and still want the same good thing. Listen for the part everyone agrees on. You may discover that two of those ideas fit together in a way nobody expected.',
      'Sometimes an argument has been going on so long that everybody has forgotten why they started it. A little quiet can help. When you return, try asking what each person actually wants.',
      'Which disagreement could become more interesting if everyone listened?',
    ],
    'six-of-sparks': [
      'Let yourself enjoy being good at something. You need not pretend your effort was nothing, or forget the people who helped. There is room in a moment of pride for both gratitude and a grin.',
      'A thing you did well does not become less wonderful because nobody noticed. If you have been waiting for applause, take a moment to appreciate the work itself. Your own delight counts.',
      'What are you proud of even when nobody is watching?',
    ],
    'seven-of-sparks': [
      'Some things are worth standing up for, even when nobody else sees why they matter. You do not have to fight about every little difference to protect the few important things you truly care about.',
      'It can be tiring to feel you must defend every choice you make. Save your strength for what matters. Someone disliking your favorite song is not the same as someone refusing to let you sing.',
      'Which thing matters enough to stand up for?',
    ],
  },
  celestine: {
    'two-of-sparks': [
      "Imagine the globe in your hands is a marble filled with places you have yet to know. You don't have to visit them all. Pick one little corner of the unknown and make it yours.",
      "The road outside your door contains things your map cannot show you: smells, sounds, surprising people. If you've been drawing maps all day, perhaps a short walk is in order.",
      'What adventure could you begin without packing a suitcase?',
    ],
    'three-of-sparks': [
      'Somewhere a paper boat is carrying a wish down a stream. Its maker cannot see every bend in the water. There is a lovely freedom in sending something into the world and letting it travel.',
      'The wind does not owe your boat a particular direction. If your first plan has stalled, another little voyage may be waiting. You can try a different shore without giving up the sea.',
      'Where else could something you have made find a welcome?',
    ],
    'four-of-sparks': [
      'Let the world have one tiny festival today. Perhaps a picnic on the floor, a toast to a friend, or a song played at precisely the right moment. Some occasions are beautiful because we invented them.',
      'Four splendid poles can hold a lovely garland without also holding up an enormous palace. Keep the part of a gathering that gives you joy. The rest can be pleasantly simple.',
      'What would a festival of your own invention celebrate?',
    ],
    'five-of-sparks': [
      "A room full of different ideas can be as lovely as a garden full of different flowers. Let somebody else's unusual idea sit beside yours for a while. The two might make a splendid new color.",
      'If every instrument in an orchestra tries to be the loudest, the music gets lost. Give a little room to the quieter voices. You may find the tune you were all trying to play.',
      'What beautiful thing could grow out of two very different ideas?',
    ],
    'six-of-sparks': [
      'Give yourself a little imaginary parade. Perhaps the marching band can play the tune you finally learned, and the banners can carry the names of your helpers. It is lovely to notice how far you have come.',
      'A flower does not become less beautiful when its admirers go home. Let something you have done well be pleasing in its own right. Your garden need not depend on a constant supply of visitors.',
      'Which little victory would you love even without an audience?',
    ],
    'seven-of-sparks': [
      "A single little flame can be worth sheltering with both hands. Protect the thing that brings you life, and let the rest of the world's opinions blow past without having to catch every one.",
      'A garden fence is meant to protect the flowers, not keep the gardener imprisoned. If your defenses have become tiring, see whether you could let a harmless visitor through without losing anything precious.',
      'What beautiful thing is your courage meant to protect?',
    ],
  },
  sprocket: {
    'two-of-sparks': [
      'I own two maps to treasure. One leads to a mountain, the other to a biscuit. Both are excellent destinations, but the mountain biscuit route is proving difficult. Perhaps I shall enjoy one adventure at a time.',
      'The Great Explorer of My Armchair has discovered four continents without moving his slippers. He is considering a fifth. Give one of your imagined journeys the chance to get its feet dirty.',
      'Which adventure could use fewer maps and a pair of shoes?',
    ],
    'three-of-sparks': [
      'Captain Nib sent a fleet of three paper boats down a stream and became very worried about the paperwork. The boats had no such concerns. Sometimes the next splendid thing to do is let your creation go.',
      'The captain is waiting for a reply from the ocean. The ocean has excellent waves and very poor handwriting. Send one sensible follow-up, then find something worth doing while the tide takes its time.',
      'What can you send into the world and then stop watching?',
    ],
    'four-of-sparks': [
      'The village of Snug held a parade to celebrate finding its missing corkscrew. There were two banners and a very pleased duck. They had a lovely time. The important thing about celebrations is the celebrating.',
      'The party planner has built a palace of cupcakes and forgotten to invite the friends. Eat a cupcake. Invite a friend. The palace may continue its distinguished existence without an additional turret.',
      'Which celebration would improve if it lost a little decoration?',
    ],
    'five-of-sparks': [
      'Five witches argued over which way to stir the soup. The soup, being remarkably open-minded, suggested that somebody ought to taste it. When your ideas disagree, a little experiment can be more useful than a bigger argument.',
      'The arguing machine has grown five mouths and is now arguing with its own elbows. Turn it off for a moment. Ask what you are all trying to achieve before giving the elbows another turn.',
      'What would settle your disagreement better than another louder sentence?',
    ],
    'six-of-sparks': [
      'Sir Grin won a medal so enormous he could not see the people who helped him earn it. He has since had the medal resized. Enjoy your triumph, but leave enough room to see your friends.',
      'The applause has stopped, which is awkward if you have been using it as a source of electricity. Fortunately, the thing you made still exists. Enjoy its little light without asking the crowd to plug it in.',
      'Which achievement is still splendid after the trumpets go home?',
    ],
    'seven-of-sparks': [
      'A knight challenged a slightly rude eyebrow to single combat. The eyebrow declined. Save your armor for the occasions that actually require armor; most opinions can go about their business without a sword being involved.',
      'The castle guards are exhausted from fighting an invasion of daisies. The daisies are delighted. Before you mount another splendid defense, check whether the thing outside your gate is actually a threat.',
      'Which harmless daisy could you stop spending your courage on?',
    ],
  },
  nocturne: {
    'two-of-sparks': [
      'Every path you choose leaves another path unexplored. That is one of the quiet sorrows of freedom, and also its beauty. Let an unchosen road remain lovely without needing to walk it.',
      'A familiar place can offer comfort until the comfort becomes a fence. You do not have to climb it all today. Look through a gap and see whether the world outside still interests you.',
      'Which possibility would you like to give a little more room?',
    ],
    'three-of-sparks': [
      'There is a curious moment when something you made stops belonging entirely to you. Another person finds their own meaning in it. Give one small piece of your work that chance, without demanding a particular response.',
      'Silence from someone else is not always an answer. You can leave a door open without spending your whole day standing beside it. Turn your attention to something else that still matters to you.',
      'What might grow beyond the room where you began it?',
    ],
    'four-of-sparks': [
      'A place becomes home in part through the people who make room for you there. Remember a moment when someone welcomed you. You might offer that same feeling to another person in a very ordinary way.',
      'When a gathering becomes a performance, it can lose the comfort that made you want to gather. Give yourself permission to enjoy a quieter kind of welcome, with fewer expectations and more honest company.',
      'Where do you feel welcome without having to be impressive?',
    ],
    'five-of-sparks': [
      'Disagreement can reveal something that polite silence has kept hidden. You need not enjoy the conflict to learn from it. Listen for the wish or fear beneath the words, including your own.',
      'An argument can keep burning long after it has finished giving light. If nothing new is being said, you are allowed to step away. A little distance may make the important part easier to see.',
      'What is worth learning from this disagreement even if nobody wins?',
    ],
    'six-of-sparks': [
      'Recognition can be a lovely thing to receive without becoming a thing you must continually earn. Let someone praise you. Accept the pleasure of being seen, and remember the work you did before anyone was looking.',
      'There is a special kind of freedom in making something you love without knowing whether anyone will admire it. Return to the part of your achievement that mattered before the applause began.',
      'What would still feel meaningful if the room fell silent?',
    ],
    'seven-of-sparks': [
      'There are moments when standing your ground means speaking very quietly. You know what matters to you. Let that knowledge guide you, and seek an ally if the ground you are standing on feels unsafe.',
      'Keeping every door locked can protect you from trouble, but it can also shut out the things you love. Notice which defense you still need and which one has simply become familiar.',
      'Where could you feel safe without having to stay on guard?',
    ],
  },
  'cosmic-rebel': {
    'two-of-sparks': [
      'The menu is not the meal. You can spend an impressive amount of time comparing possible lives without living any of them. Try a little of one before ordering another book about the possibilities.',
      'Safety and familiarity are not always the same thing. Check whether the new thing is actually risky, or simply new. You might find that the world has more doors than you thought.',
      'Which choice would become easier after a small real experiment?',
    ],
    'three-of-sparks': [
      "A wonderful idea that never leaves its owner's head has a remarkably small audience. Let somebody try the thing you made, read the page or hear the song. Their surprise might be more useful than your own guesses.",
      "Waiting is sometimes necessary. Making waiting your only activity is a rather odd hobby. If a reply has not arrived, find something worthwhile that doesn't require it. The reply can catch up later.",
      'What could move forward while another thing stands still?',
    ],
    'four-of-sparks': [
      'A milestone is worth celebrating before somebody invents a more difficult milestone and makes the first one disappear. Take credit for what actually happened. Thank the other people who helped make it happen.',
      'If the effort required to celebrate an achievement exceeds the effort required to achieve it, something has gone wrong. A snack with people you like is a perfectly legitimate victory parade.',
      'What finished thing deserves applause before the next thing begins?',
    ],
    'five-of-sparks': [
      'The purpose of disagreeing is occasionally to find out what is true, a detail people often forget in the excitement of disagreeing. Try two different ideas and see which one actually works. Nobody needs a trophy.',
      'When an argument becomes more interesting than the problem it was meant to solve, it may be time to stop entertaining yourself. Find the shared goal, if there is one, and return to it.',
      'What would count as a good result besides winning the argument?',
    ],
    'six-of-sparks': [
      'Congratulations are nice. Knowing why something went well is even nicer, because you might manage to do it again. Enjoy your win, thank your helpers, and resist the idea that you have suddenly become infallible.',
      'Popularity is a peculiar measure of worth, since it requires the crowd to keep looking in your direction. Find something you are glad you did even if the crowd wanders off to look at a squirrel.',
      'What success would you still value if nobody gave it a score?',
    ],
    'seven-of-sparks': [
      'You can be right about something without attending every argument that the world organizes about it. Save your energy for the people and choices that genuinely matter. An unattended argument can be a beautiful sight.',
      'If you defend your opinions until you have no time left to enjoy your life, you may have defended the wrong thing. Some battles deserve your courage. Some deserve a cup of tea and no reply.',
      'Which battle would leave you happier if you simply did not attend?',
    ],
  },
}
