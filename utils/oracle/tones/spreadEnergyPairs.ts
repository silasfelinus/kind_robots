import type { OracleReaderId } from '../types'

export const SPREAD_ENERGY_PAIRS: Record<
  OracleReaderId,
  Record<string, string>
> = {
  kind: {
    'begin|begin:echo':
      'Two beginnings invite you to notice what you would enjoy starting.',
    'begin|begin:contrast':
      'One beginning may feel inviting and another uneasy. Give each its own pace.',
    'begin|build:echo':
      'A first idea and the care it takes to grow can belong to the same story.',
    'begin|build:contrast':
      'You might be eager to begin while wondering how much work the beginning will ask of you.',
    'begin|end:echo':
      'A new beginning can sit beside an ending without making either less important.',
    'begin|end:contrast':
      'You may be ready for something new before you feel ready to say goodbye.',
    'begin|flow:echo':
      'Starting something and discovering where it goes can both be part of the pleasure.',
    'begin|flow:contrast':
      'A first step may need a plan, even if the rest of the journey remains open.',
    'begin|hold:echo':
      'A fresh idea can have a safe place to grow beside the things you already value.',
    'begin|hold:contrast':
      'You can protect what matters while taking a small step toward something unfamiliar.',
    'begin|open:echo':
      'Curiosity can give a beginning a direction you would not have thought of otherwise.',
    'begin|open:contrast':
      'You may want to start before you quite know what you are hoping to find.',
    'begin|shift:echo':
      'A change in your life may offer a chance to begin differently.',
    'begin|shift:contrast':
      'You may be excited about a fresh start while still finding your feet after a change.',
    'build|build:echo':
      'Two cards about making things invite you to enjoy the progress you can actually see.',
    'build|build:contrast':
      'One part of the work may need patience while another needs a different method.',
    'build|end:echo':
      'Making something and bringing it to a close are both parts of making it well.',
    'build|end:contrast':
      'You may still enjoy adding things when what you have made is already enough.',
    'build|flow:echo':
      'Steady care and the willingness to respond to change can help each other.',
    'build|flow:contrast':
      'The plan you are making may need room for the things you discover along the way.',
    'build|hold:echo':
      'Building something and caring for what you already have can be part of the same effort.',
    'build|hold:contrast':
      'You may need to choose between adding something new and tending what is already precious.',
    'build|open:echo':
      'What you make can teach you something you would not discover by thinking alone.',
    'build|open:contrast':
      'An idea may be worth revisiting before you give it a permanent shape.',
    'build|shift:echo':
      'The skill you have learned may help you find a new way to do something familiar.',
    'build|shift:contrast':
      'A change can make old work harder; it may be worth trying a different shape or method.',
    'end|end:echo':
      'Two endings can invite you to notice what is worth remembering and what can be put down.',
    'end|end:contrast':
      'One chapter may be finished while another still needs a gentler farewell.',
    'end|flow:echo':
      'An ending can change the shape of your days without requiring every feeling to change at once.',
    'end|flow:contrast':
      'Something may be over while your feelings about it are still finding their way.',
    'end|hold:echo':
      'You can put down an old responsibility and keep the good lesson it taught you.',
    'end|hold:contrast':
      'Something you value may remain worth protecting even when its former shape is ending.',
    'end|open:echo':
      'The end of one thing can leave room to look at the world in a different way.',
    'end|open:contrast':
      'You may have room for a new thought before you feel ready for a new chapter.',
    'end|shift:echo':
      'A change may ask you to let go of something and care for what remains.',
    'end|shift:contrast':
      'You may welcome part of a change while wishing another part had not happened.',
    'flow|flow:echo':
      'Two moving pictures invite you to notice what changes when you give yourself room to respond.',
    'flow|flow:contrast':
      'Things may be moving at different speeds. You need not rush the slower part.',
    'flow|hold:echo':
      'A steady place to return to can make change feel easier.',
    'flow|hold:contrast':
      'You may need something dependable even while the rest of your day is changing.',
    'flow|open:echo':
      'Let what happens teach you something, rather than insisting it follow your first idea.',
    'flow|open:contrast':
      'You can be curious about where things are going without having to go along with everything.',
    'flow|shift:echo':
      'A change in direction need not mean the whole journey was wrong.',
    'flow|shift:contrast':
      'If things are moving in a way you did not expect, give yourself time to decide how to respond.',
    'hold|hold:echo':
      'Two steady pictures invite you to consider what gives you a dependable place to stand.',
    'hold|hold:contrast':
      'One thing you are protecting may still matter; another may simply have become familiar.',
    'hold|open:echo':
      'You can keep what you value and still listen to a new idea.',
    'hold|open:contrast':
      'Being careful and being curious can take turns without either losing its place.',
    'hold|shift:echo':
      'A familiar source of support can help you find your feet when something changes.',
    'hold|shift:contrast':
      'You may need to rethink what you hold on to without giving up what matters.',
    'open|open:echo':
      'Two fresh views may help you see something you had not considered.',
    'open|open:contrast':
      'You need not follow every new possibility at once. Give the interesting one time.',
    'open|shift:echo':
      'A different way of looking at a change may help you decide what it means to you.',
    'open|shift:contrast':
      'You can let change surprise you without feeling you must accept every part of it.',
    'shift|shift:echo':
      'Two changes can make it hard to tell what remains familiar. Notice one thing you can still count on.',
    'shift|shift:contrast':
      'One change may be welcome and another difficult. They do not have to feel the same.',
  },
  celestine: {
    'begin|begin:echo':
      'Two seeds are asking for a patch of earth. Which would you enjoy tending?',
    'begin|begin:contrast':
      'One seed may be ready for sunlight while another needs a sheltered place.',
    'begin|build:echo':
      'A spark and a pair of working hands can make a wonderful thing together.',
    'begin|build:contrast':
      'The spark is dancing ahead of the hands. Let them find a pace they can share.',
    'begin|end:echo':
      'The last page of one book and the first of another can both be treasures.',
    'begin|end:contrast':
      'The sun can set on one place while you are still deciding where to greet the dawn.',
    'begin|flow:echo':
      'A paper boat needs a launch, and then the stream can surprise its maker.',
    'begin|flow:contrast':
      'You can choose where to launch the boat without insisting on every bend of the stream.',
    'begin|hold:echo':
      'A new flame is lovely when somebody gives it a shelter from the wind.',
    'begin|hold:contrast':
      'One part of you may want to open the door while another makes sure the room stays warm.',
    'begin|open:echo':
      'A fresh window and a new road invite you to enjoy the view before choosing a destination.',
    'begin|open:contrast':
      'The road is open, but you need not rush through every beautiful doorway.',
    'begin|shift:echo':
      'A sudden breeze and a new kite can make a beautiful pair.',
    'begin|shift:contrast':
      'Let the new wind settle before asking your kite to cross the entire sky.',
    'build|build:echo':
      'Two craftspeople can make something beautiful by adding their different colors.',
    'build|build:contrast':
      'One hand is eager to make more; the other may need a rest or a new tool.',
    'build|end:echo':
      'The last stitch is part of the beauty of a handmade thing.',
    'build|end:contrast':
      'One part of the picture wants another color; another might be ready to meet the world.',
    'build|flow:echo':
      'A bridge and a river can make a lovely landscape without either becoming the other.',
    'build|flow:contrast':
      'A careful drawing of a river is no substitute for looking at how the water really moves.',
    'build|hold:echo':
      'A growing garden needs new shoots and the quiet work of tending its roots.',
    'build|hold:contrast':
      'Before planting another flower, see whether the ones you love have enough water.',
    'build|open:echo':
      'A new color can appear while two paints are being mixed. Let your work surprise you.',
    'build|open:contrast':
      'Leave a space in the drawing where a new idea could fit.',
    'build|shift:echo':
      'A winding path can lead the maker to a material they have never tried before.',
    'build|shift:contrast':
      'Your old tools may still be useful even when the landscape calls for a different design.',
    'end|end:echo':
      'Two setting suns can make a magnificent sky. Let each ending have its own color.',
    'end|end:contrast':
      'One last page may feel easier to turn than the other. Give the difficult one its own time.',
    'end|flow:echo':
      'The river can carry the last petals of a flower without forgetting that spring was beautiful.',
    'end|flow:contrast':
      'A leaf floats onward even while you are still watching the tree it came from.',
    'end|hold:echo':
      'A pressed flower can keep its color after the season has changed.',
    'end|hold:contrast':
      'Let go of the vase if you need to; you can keep the memory of the flowers.',
    'end|open:echo':
      'A finished painting can reveal a color you would love to use differently next time.',
    'end|open:contrast':
      'The frame of the old picture may still be beautiful even as your eyes turn toward a new view.',
    'end|shift:echo':
      'A fallen leaf and a changing season can belong to the same beautiful landscape.',
    'end|shift:contrast':
      'A season can change before you have finished enjoying the last one. Let both feelings belong.',
    'flow|flow:echo':
      'Two streams can meet without either having to carry the whole river alone.',
    'flow|flow:contrast':
      'One current may be swift while another circles a quiet pool. Enjoy the different rhythms.',
    'flow|hold:echo':
      'A stream and a stone make a lovely sound together.',
    'flow|hold:contrast':
      'Let the water move without asking the stone to become water.',
    'flow|open:echo':
      'An open window and a breeze can turn an ordinary room into a lovely place.',
    'flow|open:contrast':
      'Enjoy the breeze, but remember that you can close the window when you wish.',
    'flow|shift:echo':
      'A river can curve without losing its lovely forward motion.',
    'flow|shift:contrast':
      'A sudden bend may reveal a different view; you can slow down to enjoy or understand it.',
    'hold|hold:echo':
      'Two strong branches can shelter a quiet place between them.',
    'hold|hold:contrast':
      'A pair of closed hands may be protecting treasure or forgetting to let the treasure breathe.',
    'hold|open:echo':
      'An old tree and an open sky can be beautiful together.',
    'hold|open:contrast':
      'Open a window without needing to pull down the whole house.',
    'hold|shift:echo':
      'A strong root can help a tree bend through a changing wind.',
    'hold|shift:contrast':
      'The old shelter may need a new door as the weather changes.',
    'open|open:echo':
      'Two open windows can make the whole room feel new.',
    'open|open:contrast':
      'A sky full of possible stars need not become a list of places to visit.',
    'open|shift:echo':
      'A turning path and a new window might reveal something wonderfully unexpected.',
    'open|shift:contrast':
      'When the scenery changes, give your eyes time to discover what you are looking at.',
    'shift|shift:echo':
      'Two turning seasons can show you more colors than a single still picture.',
    'shift|shift:contrast':
      'The winds may be blowing in different directions. Find a place where you can enjoy a moment of calm.',
  },
  sprocket: {
    'begin|begin:echo':
      'Two new adventures have arrived wearing identical boots. They need not walk the same road.',
    'begin|begin:contrast':
      'One adventurer is already at the gate; the other is checking for dragons. Both have a point.',
    'begin|build:echo':
      'The inventor has a grand idea and the carpenter has a hammer. An encouraging introduction.',
    'begin|build:contrast':
      'One wants a palace by tea; the other is counting bricks. Begin with a room.',
    'begin|end:echo':
      'The farewell party and welcome party have booked the same room. There will be cake for both.',
    'begin|end:contrast':
      'The newcomer is ringing the bell while the former guest is still finding their coat.',
    'begin|flow:echo':
      'The paper boat has departed. It has declined to submit a detailed travel diary.',
    'begin|flow:contrast':
      'The captain is trying to order the river to behave. The river has other ideas.',
    'begin|hold:echo':
      'The new adventure has brought a picnic basket; the old routine has supplied the sandwiches.',
    'begin|hold:contrast':
      'The explorer and the keeper of the keys are negotiating a very small expedition.',
    'begin|open:echo':
      'An expedition begins with a map and an astonishing number of things the map leaves out.',
    'begin|open:contrast':
      'The explorer wants a destination; the window wants to be looked through. Allow time for both.',
    'begin|shift:echo':
      'The old map has caught fire. The new map is being drawn on a napkin. Proceed thoughtfully.',
    'begin|shift:contrast':
      'The new adventure has arrived before the furniture has stopped moving. Give it a chair.',
    'build|build:echo':
      'Two builders have arrived. Before purchasing more bricks, perhaps agree on the building.',
    'build|build:contrast':
      'One builder is polishing the roof and the other is looking for the foundation. Compare notes.',
    'build|end:echo':
      'The builder has finished the house and is eyeing the unused pile of bricks. Please enjoy the house.',
    'build|end:contrast':
      'The artist and the editor disagree about whether the picture needs a seventeenth hat.',
    'build|flow:echo':
      'The architect has asked the river to arrive at nine precisely. The river declined the calendar invitation.',
    'build|flow:contrast':
      'The plan may need a door for the unexpected visitor instead of a taller wall.',
    'build|hold:echo':
      'The workshop has built a splendid new cupboard and forgotten to repair its old hinges.',
    'build|hold:contrast':
      'The builder wants another floor; the keeper of the building would like the stairs to work.',
    'build|open:echo':
      'The machine has made a sound the inventor did not expect. A promising discovery, if the machine is safe.',
    'build|open:contrast':
      'Before adding another bolt, ask whether the machine was meant to do this in the first place.',
    'build|shift:echo':
      'The carpenter has been asked to build a boat instead of a chair. Several excellent planks remain available.',
    'build|shift:contrast':
      'The instructions have changed halfway through the assembly. Check what still fits before throwing out the furniture.',
    'end|end:echo':
      'The finale has been joined by a second finale. Please allow both performers their bows.',
    'end|end:contrast':
      'One ghost has packed its suitcase and another is still haunting the coat rack. No need to hurry either.',
    'end|flow:echo':
      'The farewell party has ended, but the feelings have stayed for another cup of tea. That is permitted.',
    'end|flow:contrast':
      'The boat has left the dock and the captain is still waving. Let the wave finish.',
    'end|hold:echo':
      'The ghost has retired from haunting the mansion but retained a very comfortable chair.',
    'end|hold:contrast':
      'The museum keeper wants to preserve the exhibit; the exhibit would quite like to go home.',
    'end|open:echo':
      'The book has ended. The librarian recommends an afternoon of staring happily out the window.',
    'end|open:contrast':
      'The final curtain and the open window are both rather interesting. You may look through either.',
    'end|shift:echo':
      'The old show has ended and the theater has become a bakery. The costumes smell wonderful.',
    'end|shift:contrast':
      'The farewell party is being held during renovations. Nobody quite knows where the coats go.',
    'flow|flow:echo':
      'Two rivers have agreed to share a valley. Neither has applied to become a railway.',
    'flow|flow:contrast':
      'One boat wants a race and the other wants a picnic. The river contains room for both.',
    'flow|hold:echo':
      'The anchor and sail have formed a committee. For once, both members have useful jobs.',
    'flow|hold:contrast':
      'The anchor insists on attending the voyage in its current position. Perhaps take turns anchoring and sailing.',
    'flow|open:echo':
      'The river has delivered an unexpected hat. The captain is considering a new fashion.',
    'flow|open:contrast':
      'The boat is moving and the map is still being drawn. Look at the actual river.',
    'flow|shift:echo':
      'The boat has turned left without consulting its magnificent captain. He recommends inspecting the map.',
    'flow|shift:contrast':
      'The river is moving and the weather has changed its mind. Tea before heroics seems wise.',
    'hold|hold:echo':
      'Two guards have arrived to protect a very small biscuit. Ask what is actually worth guarding.',
    'hold|hold:contrast':
      'One guard is needed at the gate; the other has been guarding the teapot for seven years.',
    'hold|open:echo':
      'The librarian has locked the door to protect the books and forgotten that books enjoy readers.',
    'hold|open:contrast':
      'The keeper and explorer have agreed to open one window before removing the roof.',
    'hold|shift:echo':
      'The castle is having a renovation. The occupants would like one staircase to remain attached.',
    'hold|shift:contrast':
      'The guard is protecting a door that has been moved. Check where the door actually is.',
    'open|open:echo':
      'Two windows have opened and the curtains are having an excellent time. Look outside before buying another window.',
    'open|open:contrast':
      'The explorer has collected seven questions and forgotten which one was interesting. Pick a good one.',
    'open|shift:echo':
      'The revolving room has acquired a window. This is either progress or a very peculiar view.',
    'open|shift:contrast':
      'The scenery has changed before the explorer finished describing it. Allow a short interval for looking.',
    'shift|shift:echo':
      'Two wheels have started turning and the machinery is doing a rather unexpected dance.',
    'shift|shift:contrast':
      'The machine is changing two things at once. Before naming the problem, find out which lever did what.',
  },
  nocturne: {
    'begin|begin:echo':
      'Two beginnings can bring the same question into focus: what is worth becoming?',
    'begin|begin:contrast':
      'The wish to begin can exist beside the fear of leaving the familiar.',
    'begin|build:echo':
      'An impulse becomes more than a wish when it receives time and care.',
    'begin|build:contrast':
      'A beautiful beginning may feel different when you imagine the ordinary work of keeping it alive.',
    'begin|end:echo':
      'An ending can make space for a beginning without asking you to forget the past.',
    'begin|end:contrast':
      'The person you were and the person you might become need not part without sorrow.',
    'begin|flow:echo':
      'An opening can invite you to move without demanding that you know the whole way.',
    'begin|flow:contrast':
      'There is a difference between choosing a direction and controlling everything that follows.',
    'begin|hold:echo':
      'What is new does not have to threaten everything that has kept you steady.',
    'begin|hold:contrast':
      'The wish for change can share a room with the need for safety.',
    'begin|open:echo':
      'An unfamiliar thought can make a new beginning feel possible.',
    'begin|open:contrast':
      'The urge to move and the need to look more closely can ask for different things.',
    'begin|shift:echo':
      'Change can make a beginning possible without requiring that you welcome every part of the change.',
    'begin|shift:contrast':
      'What is newly possible may still feel unfamiliar. Give yourself time to recognize it.',
    'build|build:echo':
      'Careful effort can give a wish a form that remains when the first excitement fades.',
    'build|build:contrast':
      'Not every kind of effort asks for more effort. Some ask for a gentler way of working.',
    'build|end:echo':
      'Completion gives the work a chance to become something beyond your continuing effort.',
    'build|end:contrast':
      'Letting a thing be finished can feel strange when making it has filled so much of your life.',
    'build|flow:echo':
      'Structure can support what is moving without having to contain every part of it.',
    'build|flow:contrast':
      'The shape you intended may differ from the shape your life is taking. Look at both with care.',
    'build|hold:echo':
      'A thing worth making deserves the kind of care that allows it to last.',
    'build|hold:contrast':
      'The wish to grow can place demands on the things that have been keeping you steady.',
    'build|open:echo':
      'Work can reveal things about you that you could not have learned from planning it.',
    'build|open:contrast':
      'The wish to finish something can make it hard to notice that you have learned a different way.',
    'build|shift:echo':
      'What you have made can change shape without losing all that went into it.',
    'build|shift:contrast':
      'A new direction need not erase the care you gave to the former one.',
    'end|end:echo':
      'An ending can hold both relief and sorrow, and two endings may reveal that difference.',
    'end|end:contrast':
      'You need not say goodbye to every part of an old life at the same moment.',
    'end|flow:echo':
      'A finished chapter can continue to live in the movement of memory.',
    'end|flow:contrast':
      'What has ended in the world may not yet have ended in your heart. There is no required timetable.',
    'end|hold:echo':
      'Letting go need not require losing the meaning of what you once held.',
    'end|hold:contrast':
      'There is a difference between preserving what matters and refusing to let it change.',
    'end|open:echo':
      'An ending can bring a different understanding of the life you were living.',
    'end|open:contrast':
      'A new view need not make an old ending easy. You can see more without feeling less.',
    'end|shift:echo':
      'An ending may be part of a larger change without making that change simple or painless.',
    'end|shift:contrast':
      'You can mourn a thing that has ended while deciding how to live with what is changing.',
    'flow|flow:echo':
      'Movement can be gentle as well as swift. Notice which rhythm feels true to you.',
    'flow|flow:contrast':
      'Not all feelings move in the same direction or at the same pace.',
    'flow|hold:echo':
      'What you hold dear can remain steady even while your feelings change around it.',
    'flow|hold:contrast':
      'The wish to stay and the wish to move may both be protecting something important.',
    'flow|open:echo':
      'An open mind can allow you to notice what a changing situation is asking of you.',
    'flow|open:contrast':
      'Being receptive does not mean abandoning your own judgment about where you want to go.',
    'flow|shift:echo':
      'A changing current can reveal a choice you did not realize you had.',
    'flow|shift:contrast':
      'A sudden change can be difficult even when you were already moving. Allow yourself to adjust.',
    'hold|hold:echo':
      'Steadiness can be a kind of care when it gives what you value room to remain.',
    'hold|hold:contrast':
      'A familiar defense can feel necessary even after the thing it protected has changed.',
    'hold|open:echo':
      'A safe place can give you room to consider a new thought.',
    'hold|open:contrast':
      'Protection can become a barrier when it prevents you from seeing anything that could change your mind.',
    'hold|shift:echo':
      'What keeps you steady may need to change shape as the world around it changes.',
    'hold|shift:contrast':
      'It is natural to want to preserve something when change feels uncertain. Look at what you actually need to keep.',
    'open|open:echo':
      'A wider view can make room for a thought that had been difficult to imagine.',
    'open|open:contrast':
      'New possibilities can be beautiful and overwhelming. Let one find a quiet place in your attention.',
    'open|shift:echo':
      'A change can reveal what a familiar view once concealed.',
    'open|shift:contrast':
      'A new way of seeing may take time to become a new way of living.',
    'shift|shift:echo':
      'Several changes can belong to one difficult chapter without having one simple meaning.',
    'shift|shift:contrast':
      'You can welcome one part of a changing life and grieve another part of it.',
  },
  'cosmic-rebel': {
    'begin|begin:echo':
      'Two fresh starts are not instructions to double your workload. Look for what they have in common.',
    'begin|begin:contrast':
      'Wanting to start and having doubts about starting are compatible activities. Investigate the doubts.',
    'begin|build:echo':
      'A promising idea is even more interesting when you can make a working version.',
    'begin|build:contrast':
      'A brilliant beginning and a sensible plan sometimes disagree about what happens on Tuesday.',
    'begin|end:echo':
      'Finishing one thing and starting another are separate pleasures. Both deserve a moment.',
    'begin|end:contrast':
      'An old commitment and a new possibility can compete for the same afternoon. Consider which needs it.',
    'begin|flow:echo':
      'Begin with a small test. The result may be more interesting than the plan.',
    'begin|flow:contrast':
      'You may want to get moving and also know where you will end up. Leave room for discovery.',
    'begin|hold:echo':
      'A new idea need not require demolishing every useful arrangement you already have.',
    'begin|hold:contrast':
      'You can test the new thing without wagering everything on it. That is a perfectly valid beginning.',
    'begin|open:echo':
      'Curiosity is a respectable reason to begin, even without a grand theory about the result.',
    'begin|open:contrast':
      'If you do not know enough to choose, a small question may be a better beginning than a large promise.',
    'begin|shift:echo':
      'When the conditions change, the old plan may no longer be the most interesting one.',
    'begin|shift:contrast':
      'A new opportunity can be real even if its timing is inconvenient. Check what you can actually do.',
    'build|build:echo':
      'Doing useful work is better than merely collecting evidence that you have been busy.',
    'build|build:contrast':
      'If progress feels uneven, compare what the two efforts actually produce rather than how exhausting they are.',
    'build|end:echo':
      'The ability to finish a thing is a useful companion to the ability to make it.',
    'build|end:contrast':
      'Check whether the next improvement would actually improve the finished thing, or simply delay its release.',
    'build|flow:echo':
      'A plan becomes useful when it can learn from what actually happens.',
    'build|flow:contrast':
      'Making a plan and obeying a plan after it stops making sense are very different skills.',
    'build|hold:echo':
      'Making more things is not necessarily better than making the existing things work well.',
    'build|hold:contrast':
      'Expansion and upkeep both take time. A squeaky door has a legitimate claim on some of it.',
    'build|open:echo':
      'Making a real thing is a rather efficient method of exposing a beautiful but incorrect theory.',
    'build|open:contrast':
      'If new information has changed the problem, changing your approach is not a failure of loyalty.',
    'build|shift:echo':
      'Experience is portable. You can take the skill to a different problem.',
    'build|shift:contrast':
      'When the job changes, check whether the old approach is still the right approach. Persistence alone does not answer that.',
    'end|end:echo':
      'Finishing things creates time that does not have to be immediately filled with more things.',
    'end|end:contrast':
      'One thing may be genuinely complete; another may still have something worth attending to. Distinguish them.',
    'end|flow:echo':
      'An event can be over before you have worked out how you feel about it. Both facts can be true.',
    'end|flow:contrast':
      'You cannot schedule every feeling that follows a change. Give the actual feeling room, not the one you expected.',
    'end|hold:echo':
      'Ending an arrangement does not require erasing its useful parts.',
    'end|hold:contrast':
      'Before keeping something solely because you once needed it, ask whether it still serves that purpose.',
    'end|open:echo':
      'The useful question after finishing something is not always what next. Sometimes it is what did you learn?',
    'end|open:contrast':
      'Do not demand a new grand plan from the space that an old one has just left behind.',
    'end|shift:echo':
      'When circumstances change, a former plan can become obsolete without becoming a mistake.',
    'end|shift:contrast':
      'Change and loss are not always the same event. It is worth finding out what has actually ended.',
    'flow|flow:echo':
      'Going with the flow is useful when you know which flow you are going with.',
    'flow|flow:contrast':
      'Two moving things need not be moving toward the same place. Check before following both.',
    'flow|hold:echo':
      'Flexibility and stability are not enemies. They are useful in different parts of the same arrangement.',
    'flow|hold:contrast':
      'A good anchor is excellent in a harbor and spectacularly inconvenient in the middle of a race.',
    'flow|open:echo':
      'The best information about a moving situation often arrives after you have stopped explaining it and started looking.',
    'flow|open:contrast':
      'Being open to possibilities does not require agreeing to every possibility that floats past.',
    'flow|shift:echo':
      'Changing direction when the facts change is not a defect in the journey.',
    'flow|shift:contrast':
      'If events are moving quickly, the most useful response may be to stop long enough to understand what changed.',
    'hold|hold:echo':
      'Stability is useful when it protects something worth having.',
    'hold|hold:contrast':
      'If two layers of protection are doing the same job, check whether you actually need both.',
    'hold|open:echo':
      'Keeping a useful thing does not oblige you to keep every opinion you acquired with it.',
    'hold|open:contrast':
      'A belief that cannot survive an honest question may not be worth guarding quite so fiercely.',
    'hold|shift:echo':
      'A dependable arrangement is worth keeping if it still solves the problem you have.',
    'hold|shift:contrast':
      'When the conditions change, protecting the old solution can become a way of protecting the old problem.',
    'open|open:echo':
      'Two ways of looking at a thing can be more useful than twice as much certainty about one way.',
    'open|open:contrast':
      'An open mind does not require an open invitation to every theory in the neighborhood.',
    'open|shift:echo':
      'When the facts change, reconsidering your view is the sensible thing to do.',
    'open|shift:contrast':
      'The world can surprise you without obligating you to adopt the first explanation of the surprise.',
    'shift|shift:echo':
      'When several things change together, it helps to find out which change actually matters.',
    'shift|shift:contrast':
      'Changing your mind about one thing does not require changing your mind about everything else.',
  },
}
