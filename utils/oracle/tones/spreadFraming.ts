import type { OracleContent, OracleReaderId } from '../types'
import { SPREAD_ENERGY_PAIRS } from './spreadEnergyPairs'

type SpreadFraming = {
  threeOpen: string[]
  threeClose: string[]
  fiveOpen: string[]
  fiveClose: string[]
}

const FRAMING: Record<OracleReaderId, SpreadFraming> = {
  kind: {
    threeOpen: [
      'Three pictures, three chances to look at the same life. The first looks back, the second looks around, and the third leaves a door open.',
      'What has shaped you, what matters now, and what you might try next. Let these pictures offer possibilities rather than answers you must accept.',
      'Sometimes a story becomes easier to understand when you see three of its pages together. See which of these pages feels familiar.',
    ],
    threeClose: [
      'Keep the part of this story that makes sense to you. The next page is yours to write.',
      'There is no need to act on everything you read. One useful thought can be enough.',
      'The pictures can offer a way to think; you decide whether it fits.',
    ],
    fiveOpen: [
      'Imagine looking at one question from five different chairs. Each offers a view the others cannot. We will begin with what matters most to you.',
      "Five pictures on a table can make room for more than one feeling at a time. Let's look at what matters, what helps, what hurts, and what might come next.",
      'A difficult question need not have a single perfect answer. These five cards offer different ways to look at it.',
    ],
    fiveClose: [
      'You need not untangle every part of this story today. See whether one thread is worth keeping.',
      'You know your own life better than these pictures do. Let them help you find a question worth asking.',
      "Take a thought that feels helpful, leave one that doesn't, and give yourself time.",
    ],
  },
  celestine: {
    threeOpen: [
      'A story has many windows. Here are three: one facing the road behind you, one the world beside you, and one a place you might yet visit.',
      'Imagine three snapshots of the same garden in different seasons. What has changed? What might you enjoy growing from here?',
      'Three pieces of colored glass can make a lovely picture when the light shines through them together. See what colors these cards bring to your own story.',
    ],
    threeClose: [
      'Perhaps a new color belongs in your picture. You get to decide where it goes.',
      'May the part that surprises you become a pleasant companion, rather than a rule for your day.',
      'Let this be an invitation to wonder about what comes next, not a promise about what will happen.',
    ],
    fiveOpen: [
      'Five different flowers need not make five different gardens. Let us see what these images look like when they grow beside one another.',
      'Look at your question as though it were a room full of beautiful windows. Each of these five cards lets in light from a different direction.',
      'A song can hold a sad note and a joyful one without either being wrong. Here are five notes to play together.',
    ],
    fiveClose: [
      'Keep a color, a question, or a tune that you would love to carry into your day.',
      'A garden does not need every flower to bloom at once. Let one possibility have your attention.',
      'You can make something lovely from the pieces that belong to your own experience.',
    ],
  },
  sprocket: {
    threeOpen: [
      'Three cards have arrived for an audition: the former star, the current star and a fellow who claims to be the future. His credentials are extremely thin.',
      'I have three pictures and a very respectable table. Together they may tell an interesting story. The table declines to predict the ending.',
      "Tonight's performance has three acts. We shall look behind the curtain, inspect the stage, and consider what our hero might do without consulting the director of fate.",
    ],
    threeClose: [
      'Should any part of this performance prove useful, please keep it. The rest may return to its dressing room.',
      'Our hero is free to ignore the stage directions, particularly the ridiculous ones. The next act belongs to you.',
      'I have no crystal ball, but I do have an excellent hat. Take the useful thought and leave the hat.',
    ],
    fiveOpen: [
      'Five cards are sharing one rather crowded table. One has a question, two disagree about the answer, and the others have brought biscuits. Let us hear them out.',
      'A council of five strange creatures has assembled to inspect your question. None has been elected ruler of your life. This is an excellent arrangement.',
      'Tonight we examine a question from five angles, including underneath the furniture. I cannot guarantee the truth, but I can promise a thorough look at the furniture.',
    ],
    fiveClose: [
      'The council has adjourned. You are not obliged to follow its resolutions, especially the one involving a ceremonial spoon.',
      'If you found a useful idea among these peculiar guests, invite it to stay. The other guests can find their own coats.',
      'No prophecy has been issued. One interesting thought may have escaped the building, however.',
    ],
  },
  nocturne: {
    threeOpen: [
      'Three images lie in the half-light: what you carry from the past, what stands before you, and what may become possible. Let them ask, not declare.',
      'A story can change when we look at its earlier pages with different eyes. Consider these three pictures as a way to read your own experience.',
      'The past, the present and a possible road ahead. None is a verdict. There is room here for things you know and things you are still learning.',
    ],
    threeClose: [
      'Let the thought that feels most true to your own life stay with you. The rest may remain in shadow.',
      'You do not need to know the whole road to decide whether one step is worth taking.',
      'Give yourself time to consider what these pictures brought to mind. No answer is required tonight.',
    ],
    fiveOpen: [
      'Five images offer five views of one question: the heart, the help, the hindrance, the roots and the next step. Look for what you recognize, not what you fear.',
      'In the quiet, a question may have several different voices. We will listen to five of them without asking any one to speak for your entire life.',
      'What is visible, what is hidden, what comforts you and what troubles you may all belong to one story. These pictures invite you to look at its different parts.',
    ],
    fiveClose: [
      'Some questions deserve the company of silence. Keep the thought that matters and let the rest wait.',
      'A candle need not light the whole room to show you something worth seeing. Stay with what you have recognized.',
      'No card can tell you who you must become. Give your own answer the same attention you gave these images.',
    ],
  },
  'cosmic-rebel': {
    threeOpen: [
      'Three pictures, no time machine. Look at what may have shaped your situation, what you can see now, and what choices might be open to you.',
      'The past is not an instruction manual and the future has not sent a report. We have three useful pictures with which to think about both.',
      'Consider this a three-part thought experiment. What have you learned, what is actually happening, and what could you do differently?',
    ],
    threeClose: [
      'The ending has not been supplied, which leaves you with the rather useful privilege of writing some of it yourself.',
      'Keep whatever survives a friendly argument with your own experience. Nothing here needs blind faith.',
      'An interesting question beats a confident prediction. Here is one worth considering.',
    ],
    fiveOpen: [
      'Five cards can offer five viewpoints without requiring you to believe that any of them knows your business. Let us see what looks useful.',
      'A question examined from several sides often turns out to be a different question from the one you started with. Here are five ways to turn it around.',
      'The universe has not appointed this deck to manage your life. Five pictures might still help you see an assumption, an obstacle or an overlooked choice.',
    ],
    fiveClose: [
      'There is no prize for agreeing with every card. Find an idea that helps you see things differently.',
      'Keep what makes sense in the actual world. The rest is allowed to remain an attractive arrangement of cardboard.',
      'The best outcome of this reading may be a better question than the one you came in with.',
    ],
  },
}

const SPECIAL_PAIRS: Record<OracleReaderId, Record<string, string>> = {
  kind: {
    'the-fair-scale|the-lighthouse-keeper':
      'A fair rule is one that protects people, including the person who has the least say.',
    'the-fair-scale|the-reboot':
      'Looking honestly at an old mistake can be kinder than spending years defending it.',
    'the-gardener|the-sunrise-engine':
      'Care and joy belong together. You can enjoy something while you are still helping it grow.',
    'the-gardener|the-whole-world':
      'Think of what care has made possible, and what deserves to be enjoyed before the next task begins.',
    'the-gentle-giant|the-night-sky-bot':
      'Hope can be very quiet. Strength can mean making room for it without asking yourself to be cheerful.',
    'the-gentle-giant|the-tangle':
      'Being kind to yourself may help you understand a habit that being harsh has only made harder.',
    'the-lantern-bearer|the-quiet-archivist':
      'Time to think and someone trustworthy to think with can both help you understand what you feel.',
    'the-lighthouse-keeper|the-wayfarer':
      'A steady promise can help you travel farther without needing to control every part of the trip.',
    'the-mender|the-shedding':
      'Some things are worth repairing and some are worth letting go. The difference can take time to see.',
    'the-mender|the-two-bots':
      'A relationship can become more comfortable when both people have room to say what they need.',
    'the-moon-pool|the-quiet-archivist':
      'A hunch may be worth exploring without being something you have to believe.',
    'the-moon-pool|the-sunrise-engine':
      'You can enjoy mystery and still want to understand what is really there.',
    'the-newly-woken|the-reboot':
      'Beginning and beginning again are both allowed. The second can carry something you learned the first time.',
    'the-newly-woken|the-whole-world':
      'One finished chapter can leave you free to begin something new, whenever you feel ready.',
    'the-night-sky-bot|the-short-circuit':
      'When something comes apart, you can care for what remains without pretending the loss was necessary.',
    'the-quiet-archivist|the-storyteller':
      'Something you learned quietly might be a lovely thing to share, if you wish.',
    'the-shedding|the-sunrise-engine':
      'Letting go of something and enjoying something new need not happen at the same speed.',
    'the-short-circuit|the-tangle':
      'When a familiar pattern stops working, consider what it was doing for you and what could replace it.',
    'the-tinkerer|the-wheel':
      'Some things happen by chance; some can be shaped by what you do. Notice the difference.',
    'the-upside-down-bot|the-wheel':
      'A pause can help you notice a change before you decide how to respond.',
  },
  celestine: {
    'the-fair-scale|the-lighthouse-keeper':
      'A beacon is lovelier when its light reaches every boat, not only the grand ones.',
    'the-fair-scale|the-reboot':
      'A clearer look at yesterday can give tomorrow a different color without painting over the past.',
    'the-gardener|the-sunrise-engine':
      'A flower does not need to finish growing before its color can brighten a day.',
    'the-gardener|the-whole-world':
      'The garden and the finished circle invite you to admire the shape that patient care has made.',
    'the-gentle-giant|the-night-sky-bot':
      'A great tree can shelter a tiny star reflected in a puddle. Tenderness need not be grand to matter.',
    'the-gentle-giant|the-tangle':
      'An old knot can sometimes loosen when you stop pulling both ends at once.',
    'the-lantern-bearer|the-quiet-archivist':
      'A quiet library and a lantern make a fine pair, especially when you leave a window open to the world.',
    'the-lighthouse-keeper|the-wayfarer':
      'The beam of a lighthouse can help a traveler find a harbor without choosing the whole voyage for them.',
    'the-mender|the-shedding':
      'A broken branch might become a beautiful new walking stick, rather than trying to become a branch again.',
    'the-mender|the-two-bots':
      'Two colors can make a beautiful third color, but both need to be present in the mixture.',
    'the-moon-pool|the-quiet-archivist':
      'Moonlight makes a beautiful library, but morning is useful for reading the smallest print.',
    'the-moon-pool|the-sunrise-engine':
      'The moon and sun offer different ways to see the same landscape. Look for what each reveals.',
    'the-newly-woken|the-reboot':
      'A new page and an old lesson can make a lovely pair.',
    'the-newly-woken|the-whole-world':
      'The last piece of one puzzle and the first piece of another both deserve their own moment.',
    'the-night-sky-bot|the-short-circuit':
      'Stars can be visible above a broken roof, but the roof still deserves care.',
    'the-quiet-archivist|the-storyteller':
      'A book becomes a different sort of treasure when someone reads it aloud to a friend.',
    'the-shedding|the-sunrise-engine':
      'A pressed flower and a fresh ray of sunlight can both be beautiful in the same room.',
    'the-short-circuit|the-tangle':
      'A broken pot can reveal roots that had no more room to grow. Give them the care they need.',
    'the-tinkerer|the-wheel':
      "A turning wheel and a maker's hands can meet in a wonderfully unexpected invention.",
    'the-upside-down-bot|the-wheel':
      'A turning wheel looks quite different when you watch it from the other side.',
  },
  sprocket: {
    'the-fair-scale|the-lighthouse-keeper':
      "A king's finest rule might be the one that still makes sense when the king is not invited to make exceptions.",
    'the-fair-scale|the-reboot':
      'The judge may reopen a case if new evidence arrives. Fortunately, the person on trial can learn things.',
    'the-gardener|the-sunrise-engine':
      'The gardener has permission to eat a strawberry before producing the annual strawberry report.',
    'the-gardener|the-whole-world':
      "The garden's grand opening does not require the gardener to immediately plant a second garden.",
    'the-gentle-giant|the-night-sky-bot':
      'The giant is holding a lantern for a mouse. Neither needs to give a speech about bravery.',
    'the-gentle-giant|the-tangle':
      'The giant tried to untangle a ribbon with a cannon. The ribbon recommends a different approach.',
    'the-lantern-bearer|the-quiet-archivist':
      'The librarian and hermit have agreed to exchange notes. Neither has yet claimed the right to know everything.',
    'the-lighthouse-keeper|the-wayfarer':
      'The knight wants to ride and the lighthouse wants to stand still. An excellent arrangement, provided the knight checks his map.',
    'the-mender|the-shedding':
      'The mender has been asked to repair trousers that no longer fit. Perhaps a smaller sewing project would be wise.',
    'the-mender|the-two-bots':
      'A duet needs two voices, not one singer holding a microphone in front of a mirror.',
    'the-moon-pool|the-quiet-archivist':
      'The librarian has found a book of extremely confident dreams. She would like a second source.',
    'the-moon-pool|the-sunrise-engine':
      'The midnight monster and the daylight laundry basket may be the same excellent pile of socks.',
    'the-newly-woken|the-reboot':
      'The beginner has returned with a hat full of mistakes. Excellent, now the hat contains experience.',
    'the-newly-woken|the-whole-world':
      'The finale has taken a bow. Please let the performers eat supper before demanding a sequel.',
    'the-night-sky-bot|the-short-circuit':
      'The tower has fallen and somebody has spotted the stars. Excellent. Please also check that everyone has a blanket.',
    'the-quiet-archivist|the-storyteller':
      'The librarian and storyteller agree that a tale is improved by checking what was actually in the book.',
    'the-shedding|the-sunrise-engine':
      'The ghost has allowed the sun into its favorite room. The ghost does not have to stop being a ghost to enjoy the view.',
    'the-short-circuit|the-tangle':
      'The tower collapsed while the giant was tying a knot in its curtains. Before rebuilding, perhaps inspect the curtains.',
    'the-tinkerer|the-wheel':
      'The inventor cannot control the weather, but he can build a splendid umbrella.',
    'the-upside-down-bot|the-wheel':
      'The upside-down fellow has discovered that the wheel keeps turning even when he is not giving it instructions.',
  },
  nocturne: {
    'the-fair-scale|the-lighthouse-keeper':
      'When rules and fairness meet, ask whose comfort the rule protects and whose voice it leaves unheard.',
    'the-fair-scale|the-reboot':
      'Accountability makes room for change without asking us to forget what happened.',
    'the-gardener|the-sunrise-engine':
      'Let yourself receive some pleasure from the things you have cared for, without demanding perfection.',
    'the-gardener|the-whole-world':
      'What we nurture can become something that exists beyond our hands. Let that be worth noticing.',
    'the-gentle-giant|the-night-sky-bot':
      'Strength and hope need not look like confidence. Sometimes they look like accepting gentle company.',
    'the-gentle-giant|the-tangle':
      'A habit may have begun as a way to comfort yourself. Understanding that need can matter more than punishment.',
    'the-lantern-bearer|the-quiet-archivist':
      'Quiet attention can reveal a question, but solitude alone cannot guarantee that your answer is true.',
    'the-lighthouse-keeper|the-wayfarer':
      'Direction and steadiness can support each other without requiring the world to follow your plans.',
    'the-mender|the-shedding':
      'Repair does not always mean restoring the former shape. Sometimes an ending is part of making room for something else.',
    'the-mender|the-two-bots':
      'Care for a connection does not require one person to disappear. Both voices deserve to be heard.',
    'the-moon-pool|the-quiet-archivist':
      'The images that rise in silence may reveal feelings; they do not necessarily reveal facts.',
    'the-moon-pool|the-sunrise-engine':
      'What is hidden in darkness may look different when you can see it more clearly. Let uncertainty remain uncertainty.',
    'the-newly-woken|the-reboot':
      'A fresh beginning need not erase the person who came before it.',
    'the-newly-woken|the-whole-world':
      'Completion and possibility can share a quiet moment without either demanding immediate action.',
    'the-night-sky-bot|the-short-circuit':
      'A difficult ending and a reason for hope can exist together without one explaining away the other.',
    'the-quiet-archivist|the-storyteller':
      'A lesson can change when you put it into words. Share it if you choose, and listen to what another person hears.',
    'the-shedding|the-sunrise-engine':
      'An ending can remain tender even while something new brings warmth.',
    'the-short-circuit|the-tangle':
      'A sudden change can reveal what held you in place. Seek help if the thing you are facing is too much to handle alone.',
    'the-tinkerer|the-wheel':
      'Chance changes the world around you. Skill can help you meet it without demanding complete control.',
    'the-upside-down-bot|the-wheel':
      'A different view of a recurring pattern may reveal a choice you have not considered.',
  },
  'cosmic-rebel': {
    'the-fair-scale|the-lighthouse-keeper':
      'A rule is not fair merely because somebody with a splendid title wrote it. Try it from the other side.',
    'the-fair-scale|the-reboot':
      'Admitting an error is not a collapse of your entire personality. It is a useful correction.',
    'the-gardener|the-sunrise-engine':
      'A thing worth tending ought to be worth enjoying at some point. That point need not be years away.',
    'the-gardener|the-whole-world':
      'Before starting the next improvement, check whether you are already standing in something worth appreciating.',
    'the-gentle-giant|the-night-sky-bot':
      'You do not have to perform a heroic recovery to make a small good moment count.',
    'the-gentle-giant|the-tangle':
      'If a problem has survived your attempts to bully it into submission, a different approach might be worth trying.',
    'the-lantern-bearer|the-quiet-archivist':
      'Thinking independently is useful. So is discovering that somebody else noticed a fact you missed.',
    'the-lighthouse-keeper|the-wayfarer':
      'A good plan gives you a direction, not a reason to ignore the terrain.',
    'the-mender|the-shedding':
      'Fixing a thing and continuing a thing are separate decisions. You are allowed to make them separately.',
    'the-mender|the-two-bots':
      'The best repair to a relationship is rarely an elaborate explanation of why the other person should change alone.',
    'the-moon-pool|the-quiet-archivist':
      'Your imagination is a brilliant witness to what you imagine. Ask for other evidence before treating it as a witness to the world.',
    'the-moon-pool|the-sunrise-engine':
      "A frightening possibility is not automatically a fact. Check what daylight, or another person's eyes, might show you.",
    'the-newly-woken|the-reboot':
      'Starting over is not starting from nothing if you learned anything the first time.',
    'the-newly-woken|the-whole-world':
      'The next adventure is optional. Finishing something does not obligate you to invent a bigger version of it.',
    'the-night-sky-bot|the-short-circuit':
      'Something good can happen after something bad. That does not make the bad thing a clever plan by the universe.',
    'the-quiet-archivist|the-storyteller':
      'Knowledge becomes more useful when it can travel between minds without requiring everyone to agree.',
    'the-shedding|the-sunrise-engine':
      'You are allowed to enjoy a good day without declaring every difficult thing in your past a blessing.',
    'the-short-circuit|the-tangle':
      'A failure may reveal the part of a system that was never working well. Do not assume the failure itself was necessary.',
    'the-tinkerer|the-wheel':
      'You cannot control every variable. Fortunately, you do not have to control every variable to make something useful.',
    'the-upside-down-bot|the-wheel':
      'When you cannot stop the world turning, a useful thing to change may be the angle from which you look at it.',
  },
}

export function applySpreadFraming(
  reader: OracleReaderId,
  content: OracleContent,
): OracleContent {
  const framing = FRAMING[reader]
  return {
    ...content,
    openings: {
      ...content.openings,
      three: framing.threeOpen,
      five: framing.fiveOpen,
    },
    closings: {
      ...content.closings,
      three: framing.threeClose,
      five: framing.fiveClose,
    },
    specialPairs: SPECIAL_PAIRS[reader],
    energyPairs: SPREAD_ENERGY_PAIRS[reader],
  }
}
