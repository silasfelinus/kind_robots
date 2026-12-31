import type { ElementSeed } from '../types'

export const MIND: ElementSeed[] = [
  {
    id: 'story',
    name: 'Story',
    from: [
      ['human', 'campfire'],
      ['human', 'language'],
      ['family', 'campfire'],
      ['family', 'language'],
      ['campfire', 'language'],
      ['life', 'book'],
      ['dragon', 'castle'],
    ],
    riddle:
      'Sit somebody on two legs beside the circle of stones after dark. Wait. They cannot help it.',
    note: 'Once upon a time there was a globe, and somebody picked it up.',
    globe:
      'Orange firelight on listening faces, with the tale itself playing out in the smoke above.',
  },
  {
    id: 'love',
    name: 'Love',
    from: [
      ['human', 'star'],
      ['human', 'rose'],
      ['family', 'life'],
      ['friendship', 'moon'],
    ],
    riddle:
      'Show somebody a single light among millions, and watch them refuse to look at any of the others.',
    note: 'Handle with both hands.',
    globe:
      'Two small lights orbiting each other, never quite touching and never drifting apart.',
  },
  {
    id: 'friendship',
    name: 'Friendship',
    from: [
      ['human', 'dog'],
      ['human', 'cat'],
      ['human', 'horse'],
      ['family', 'dog'],
      ['family', 'cat'],
      ['dog', 'dog'],
      ['cat', 'dog'],
      ['human', 'robot'],
    ],
    riddle: 'Somebody on two legs, somebody on four, one stick, all afternoon.',
    note: 'The only treasure that gets bigger when you split it.',
    globe:
      'Two mismatched mugs of cocoa side by side on a step, both still steaming.',
  },
  {
    id: 'dream',
    name: 'Dream',
    from: [
      ['human', 'night'],
      ['family', 'night'],
      ['sheep', 'night'],
      ['sheep', 'moon'],
      ['night', 'music'],
      ['night', 'house'],
    ],
    riddle:
      'When the great ceiling goes dark, somebody on two legs lies down and goes somewhere else entirely.',
    note: 'You had this one before. You were late for something, and also a goose.',
    globe: 'A bed sailing over the rooftops with a whale swimming alongside.',
  },
  {
    id: 'nightmare',
    name: 'Nightmare',
    from: [
      ['dream', 'shadow'],
      ['dream', 'fear'],
      ['dream', 'spider'],
      ['dream', 'horse'],
      ['horse', 'night'],
    ],
    riddle:
      'You were somewhere else entirely, and it was lovely, and then you noticed the dark shape that does what you do.',
    note: 'It is only in the globe. The globe is only in the room. The room is only in the dark.',
    globe:
      'A long corridor of identical doors, the furthest one slowly opening.',
  },
  {
    id: 'fear',
    name: 'Fear',
    from: [
      ['human', 'shadow'],
      ['human', 'storm'],
      ['human', 'thunder'],
      ['human', 'spider'],
      ['human', 'ghost'],
      ['human', 'forest'],
      ['night', 'forest'],
    ],
    riddle:
      'Somebody on two legs noticed the long dark thing on the wall before they noticed it was their own.',
    note: 'Very old, very fast and right about one time in fifty.',
    globe:
      'A tiny figure with a candle, and an enormous shape on the wall behind that is only a coat.',
  },
  {
    id: 'courage',
    name: 'Courage',
    from: [
      ['fear', 'love'],
      ['fear', 'human'],
      ['fear', 'knight'],
      ['fear', 'fire'],
      ['human', 'dragon'],
      ['dragon', 'knight'],
    ],
    riddle:
      'Your knees are knocking, and somebody you would cross the world for is on the other side of the door.',
    note: 'It is not the opposite of being scared. It is what you make out of it.',
    globe: 'A very small candle holding back a very large dark.',
  },
  {
    id: 'idea',
    name: 'Idea',
    from: [
      ['human', 'lightbulb'],
      ['human', 'lightning'],
      ['human', 'light'],
      ['human', 'energy'],
      ['human', 'coffee'],
    ],
    riddle:
      "Hang the bubble that is thinking hard above somebody's head, and see what they say in the bath.",
    note: 'Write it down. You will not remember it. You think you will.',
    globe:
      'A glowing thread winding itself into a lamp, a key, a ladder, then a duck.',
  },
  {
    id: 'language',
    name: 'Language',
    from: [
      ['human', 'air'],
      ['human', 'wind'],
      ['human', 'painting'],
      ['family', 'air'],
    ],
    riddle:
      'Somebody on two legs breathed out on purpose, and the other one understood.',
    note: 'Seven thousand kinds, and still no good word for the smell of a new book.',
    globe:
      'Glowing letters from many alphabets drifting like fish and briefly forming hello.',
  },
  {
    id: 'music',
    name: 'Music',
    from: [
      ['human', 'bird'],
      ['human', 'frog'],
      ['language', 'bird'],
      ['wind', 'bamboo'],
    ],
    riddle:
      'Somebody on two legs heard a feathered thing at dawn and was sick with envy.',
    note: 'Listen. The laboratory has picked up the tune.',
    globe:
      'A tiny celesta playing itself while silver notes rise and pop against the glass.',
    tags: ['music'],
  },
  {
    id: 'drum',
    name: 'Drum',
    from: [
      ['music', 'thunder'],
      ['music', 'tool'],
      ['music', 'tree'],
      ['thunder', 'tree'],
      ['music', 'time'],
    ],
    riddle: 'Teach the slammed door in the sky to keep time with a tune.',
    note: 'The heart had the idea first.',
    globe:
      'A painted hide drum that beats in time with the pulse of whoever holds it.',
    tags: ['music'],
  },
  {
    id: 'dance',
    name: 'Dance',
    from: [
      ['human', 'music'],
      ['human', 'bee'],
      ['family', 'music'],
      ['fire', 'music'],
      ['campfire', 'music'],
      ['robot', 'music'],
      ['life', 'music'],
      ['music', 'love'],
    ],
    riddle:
      'Play somebody a tune and do not look. There. The foot. It has started.',
    note: 'Terrible is fine. Terrible is how everybody starts.',
    globe:
      'A swirl of figures in bright skirts and boots spinning on a floor no wider than a coin.',
    tags: ['music'],
  },
  {
    id: 'theater',
    name: 'Theater',
    from: [
      ['story', 'village'],
      ['story', 'city'],
      ['story', 'house'],
      ['story', 'castle'],
      ['story', 'human'],
      ['music', 'story'],
    ],
    riddle:
      'The tale from the fireside got too big for its circle of stones, so the whole cluster of rooftops built it a home with curtains.',
    note: 'Lying, honestly, in front of everybody.',
    globe:
      'Red velvet curtains opening on a stage the size of a stamp, footlights already lit.',
  },
  {
    id: 'cinema',
    name: 'Cinema',
    from: [
      ['story', 'camera'],
      ['story', 'television'],
      ['story', 'light'],
      ['theater', 'camera'],
      ['theater', 'television'],
      ['theater', 'lightbulb'],
    ],
    riddle:
      'Pour a fireside tale into the dark little room with the bowing window, and let it out again twenty-four times a second.',
    note: 'Everybody in the dark, facing the same way, feeling the same thing.',
    globe:
      'Rows of tiny red seats before a flickering silver screen, popcorn drifting like snow.',
  },
  {
    id: 'joke',
    name: 'Joke',
    from: [
      ['chicken', 'road'],
      ['chicken', 'story'],
      ['monkey', 'language'],
    ],
    riddle:
      'The stern one from the yard arrived at the long flat way. She had her reasons. Everybody has been asking about them since.',
    note: 'To get to the other side of the shelf.',
    globe:
      'A hen halfway across a tiny cobbled lane, looking straight at you, waiting.',
  },
  {
    id: 'comedy',
    name: 'Comedy',
    from: [
      ['joke', 'theater'],
      ['joke', 'human'],
      ['joke', 'joke'],
      ['joke', 'story'],
      ['joke', 'time'],
      ['grief', 'time'],
    ],
    riddle:
      "Take the hen's old question, put it behind velvet curtains, add a brick wall and two drinks minimum.",
    note: 'Tragedy plus time, plus a bit about airports.',
    globe:
      'One microphone in a spotlight, and a stool with a glass of water that is definitely not water.',
  },
  {
    id: 'painting',
    name: 'Painting',
    from: [
      ['human', 'cave'],
      ['cave', 'story'],
      ['paper', 'rainbow'],
    ],
    riddle:
      "Somebody took shelter in the mountain's mouth, looked at a blank wall, and could not leave it alone.",
    note: 'Forty thousand years ago somebody pressed a hand to a wall and blew. Hello, says the hand.',
    globe:
      'Ochre bison running across firelit rock, with one red handprint among them.',
  },
  {
    id: 'mathematics',
    name: 'Mathematics',
    from: [
      ['language', 'pyramid'],
      ['human', 'pyramid'],
      ['idea', 'pyramid'],
      ['language', 'planet'],
    ],
    riddle:
      'Teach that enormous stack of triangles in the desert to speak, and it will only ever tell the truth.',
    note: 'True everywhere, including places that do not exist.',
    globe:
      'Golden circles, spirals and triangles unfolding out of one another without end.',
  },
  {
    id: 'science',
    name: 'Science',
    from: [
      ['idea', 'tool'],
      ['idea', 'fire'],
      ['idea', 'glass'],
      ['idea', 'microscope'],
      ['idea', 'telescope'],
      ['human', 'microscope'],
      ['human', 'telescope'],
    ],
    riddle:
      'The thing you thought of in the bath, plus something to poke it with, to see if it is actually so.',
    note: 'The art of being wrong on purpose, slightly less each time.',
    globe:
      'Bubbling flasks and a notebook where the word wrong has been crossed out and replaced with interesting.',
  },
  {
    id: 'philosophy',
    name: 'Philosophy',
    from: [
      ['human', 'wine'],
      ['human', 'sky'],
      ['human', 'galaxy'],
      ['idea', 'idea'],
      ['idea', 'night'],
      ['idea', 'wine'],
      ['wine', 'time'],
    ],
    riddle:
      'Pour something red and interesting into somebody on two legs. Wait for: but what do we mean by a chair?',
    note: 'Is this a note, or do you only believe it is a note?',
    globe:
      'A marble bust with its chin on its hand, staring at a small ordinary chair.',
  },
  {
    id: 'chess',
    name: 'Chess',
    from: [
      ['monarch', 'knight'],
      ['monarch', 'monarch'],
      ['knight', 'knight'],
      ['castle', 'knight'],
      ['castle', 'castle'],
    ],
    riddle:
      'The one who says we, and the one who clanks, agreed to settle it on sixty-four squares and be home for supper.',
    note: 'White to move. It has been white to move for some time.',
    globe:
      'Carved ivory and ebony pieces that change position whenever you blink.',
  },
  {
    id: 'festival',
    name: 'Festival',
    from: [
      ['music', 'village'],
      ['music', 'city'],
      ['dance', 'village'],
      ['village', 'campfire'],
      ['village', 'fireworks'],
      ['city', 'fireworks'],
    ],
    riddle:
      'A tune got loose among the rooftops, and by nightfall there were lanterns up.',
    note: 'Nobody is in charge and it is going beautifully.',
    globe:
      'Strings of lanterns over a crowded square, a brass band and a runaway kite.',
  },
  {
    id: 'pride',
    name: 'Pride',
    from: [
      ['family', 'rainbow'],
      ['love', 'rainbow'],
      ['courage', 'rainbow'],
      ['festival', 'rainbow'],
      ['city', 'rainbow'],
      ['village', 'rainbow'],
    ],
    riddle:
      'The people who squeezed onto one sofa together, wearing everything the light owns.',
    note: 'The first one was not a parade. Remember them, then dance.',
    globe:
      "A joyful tiny street full of flags of every color, somebody on somebody's shoulders.",
  },
  {
    id: 'rainbow-hair',
    name: 'Rainbow Hair',
    from: [
      ['human', 'rainbow'],
      ['mermaid', 'rainbow'],
    ],
    riddle:
      'Somebody sat in a chair, pointed at the seven colors after the storm, and said: that, please. All of it.',
    note: 'Three hours in foils. Two weeks of strangers smiling at you on the bus.',
    globe:
      'Waves of vivid color streaming from ruby to violet, tossed as if in a shampoo advertisement.',
  },
  {
    id: 'memory',
    name: 'Memory',
    from: [
      ['human', 'hourglass'],
      ['human', 'clock'],
      ['human', 'camera'],
      ['human', 'elephant'],
      ['family', 'camera'],
      ['family', 'story'],
      ['love', 'time'],
    ],
    riddle:
      'What somebody on two legs manages to catch before the golden grains run out.',
    note: 'Changes a little every time you take it down to look. So does the globe.',
    globe: 'Faded photographs floating like leaves, each one moving slightly.',
  },
  {
    id: 'nostalgia',
    name: 'Nostalgia',
    from: [
      ['memory', 'honey'],
      ['memory', 'music'],
      ['memory', 'radio'],
      ['memory', 'television'],
      ['memory', 'campfire'],
      ['memory', 'family'],
    ],
    riddle:
      'What you managed to catch, stirred slowly with the golden stuff that never spoils.',
    note: 'It was not actually better. The light was, though.',
    globe:
      'A golden-hour street with a bicycle on a lawn and somebody calling you in for dinner.',
  },
  {
    id: 'grief',
    name: 'Grief',
    from: [
      ['love', 'graveyard'],
      ['love', 'rain'],
      ['love', 'ash'],
      ['family', 'graveyard'],
      ['friendship', 'graveyard'],
    ],
    riddle:
      'Everything you felt for somebody, carried to the quiet place with the stones, with nowhere left to put it.',
    note: 'It is only the other one, still holding on.',
    globe: 'One lit candle in a window in the rain. It does not go out.',
  },
  {
    id: 'hope',
    name: 'Hope',
    from: [
      ['dream', 'sun'],
      ['dream', 'light'],
      ['dream', 'dandelion'],
      ['grief', 'light'],
      ['grief', 'sun'],
      ['grief', 'love'],
      ['grief', 'life'],
      ['human', 'dandelion'],
      ['human', 'candle'],
    ],
    riddle:
      'You went somewhere else entirely in the dark, and the great golden lamp came up anyway, and you brought some of it back.',
    note: 'Small, stubborn, and the best thing in any box.',
    globe:
      'A single green shoot in cracked ground, with dawn arriving all around it.',
  },
  {
    id: 'imagination',
    name: 'Imagination',
    from: [
      ['idea', 'dream'],
      ['idea', 'cloud'],
      ['dream', 'story'],
      ['dream', 'painting'],
      ['dream', 'dream'],
      ['night', 'book'],
    ],
    riddle:
      'The thing you thought of in the bath followed you to bed, and by morning it had wings and a small hat.',
    note: 'This globe is empty, or it is full. It depends who is holding it.',
    globe:
      'A cardboard box that is a ship, then a castle, then a rocket, depending on the angle.',
  },
  {
    id: 'juggling',
    name: 'Juggling',
    from: [
      ['human', 'fruit'],
      ['human', 'egg'],
      ['human', 'pumpkin'],
      ['monkey', 'fruit'],
    ],
    riddle:
      'Give somebody one apple and they eat it. Give them three and they will want an audience.',
    note: 'It is only throwing things away and changing your mind.',
    globe:
      'Bright balls circling in an endless cascade above two gloved hands.',
  },
]
