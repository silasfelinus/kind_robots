import type {
  OracleOrientation,
  OraclePositionId,
  OracleReaderId,
} from '../types'

export const NON_DAILY_POSITIONS = [
  'past',
  'present',
  'future',
  'heart',
  'help',
  'hinder',
  'ground',
  'next',
] as const satisfies readonly OraclePositionId[]

type SpreadPosition = (typeof NON_DAILY_POSITIONS)[number]
type CardLens = readonly [theme: string, support: string, risk: string]
type OrientedLenses = readonly [upright: CardLens, reversed: CardLens]

export const CARD_LENSES: Record<string, OrientedLenses> = {
  'the-newly-woken': [
    ['a fresh adventure', 'trying something new', 'reckless leaps'],
    ['fear of beginnings', 'a safe first step', 'waiting for certainty'],
  ],
  'the-tinkerer': [
    ['making an idea real', 'using available tools', 'chasing perfection'],
    ['unused creative power', 'making something rough', 'endless preparation'],
  ],
  'the-quiet-archivist': [
    ['quiet intuition', 'checking a hunch', 'trusting guesses blindly'],
    ['unspoken doubts', 'sharing a question', 'isolating with secrets'],
  ],
  'the-gardener': [
    ['nurturing what matters', 'ordinary kindness', 'giving without rest'],
    ['neglected needs', 'receiving care too', 'emptying your own cup'],
  ],
  'the-lighthouse-keeper': [
    ['dependable structure', 'keeping useful promises', 'rigid control'],
    [
      'restrictive rules',
      'questioning old rules',
      'mistaking control for care',
    ],
  ],
  'the-storyteller': [
    ['shared wisdom', 'learning from others', 'unquestioned tradition'],
    ['inherited beliefs', 'choosing useful lessons', 'obeying without thought'],
  ],
  'the-two-bots': [
    ['mutual connection', 'honest companionship', 'pleasing everyone'],
    ['uneven connection', 'speaking your truth', 'hiding your tastes'],
  ],
  'the-wayfarer': [
    ['chosen direction', 'one clear aim', 'speed without direction'],
    ['divided aims', 'a gentler pace', 'rushing in circles'],
  ],
  'the-gentle-giant': [
    ['gentle courage', 'patient strength', 'swallowing your needs'],
    ['strained courage', 'asking for backup', 'enduring needless hurt'],
  ],
  'the-lantern-bearer': [
    ['quiet reflection', 'time to think', 'too much solitude'],
    [
      'unwanted isolation',
      'safe companionship',
      'keeping every thought private',
    ],
  ],
  'the-wheel': [
    [
      'changing circumstances',
      'making room for surprises',
      'expecting total control',
    ],
    [
      'recurring troubles',
      'changing one familiar pattern',
      'repeating an old response',
    ],
  ],
  'the-fair-scale': [
    ['fair judgment', 'listening to both sides', 'wanting to win'],
    ['clouded judgment', 'checking what happened', 'mistaking anger for proof'],
  ],
  'the-upside-down-bot': [
    [
      'a different viewpoint',
      'pausing to reconsider',
      'waiting without purpose',
    ],
    ['a stalled pause', 'a small decision', 'putting life on hold'],
  ],
  'the-shedding': [
    [
      'outgrowing an old shape',
      'letting something change',
      'rushing a goodbye',
    ],
    [
      'attachment to the past',
      'keeping the good memory',
      'clinging to old identities',
    ],
  ],
  'the-mender': [
    [
      'a workable balance',
      'blending different needs',
      'forcing perfect balance',
    ],
    [
      'uneven balance',
      'giving neglected needs space',
      'letting one need dominate',
    ],
  ],
  'the-tangle': [
    [
      'comfort with hidden costs',
      'understanding the habit',
      'accepting a bad bargain',
    ],
    [
      'loosening an old habit',
      'support for change',
      'expecting instant freedom',
    ],
  ],
  'the-short-circuit': [
    [
      'a broken arrangement',
      'saving what still matters',
      'rebuilding the same problem',
    ],
    ['a familiar fault', 'getting practical help', 'living around the damage'],
  ],
  'the-night-sky-bot': [
    [
      'a reason for hope',
      'noticing small improvements',
      'forcing cheerful feelings',
    ],
    ['distant hope', 'accepting gentle support', 'faking a bright mood'],
  ],
  'the-moon-pool': [
    [
      'uncertain impressions',
      'checking what is real',
      'believing every shadow',
    ],
    [
      'fading uncertainty',
      'asking someone trustworthy',
      'treating fears as facts',
    ],
  ],
  'the-sunrise-engine': [
    [
      'unearned everyday joy',
      'enjoying simple pleasures',
      'demanding constant happiness',
    ],
    ['delayed joy', 'welcoming an ordinary delight', 'waiting for perfection'],
  ],
  'the-reboot': [
    [
      'learning from mistakes',
      'making a needed repair',
      'judging your whole self',
    ],
    [
      'lingering regret',
      'keeping the useful lesson',
      'replaying an old mistake',
    ],
  ],
  'the-whole-world': [
    ['a completed chapter', 'celebrating what is done', 'rushing toward more'],
    [
      'unfinished closure',
      'finishing what truly matters',
      'polishing past usefulness',
    ],
  ],
  'ace-of-sparks': [
    ['a creative spark', 'playing with an idea', 'demanding a masterpiece'],
    [
      'pressured creativity',
      'making something for fun',
      'performing for imagined critics',
    ],
  ],
  'two-of-sparks': [
    [
      'possible adventures',
      'testing one possibility',
      'planning without exploring',
    ],
    [
      'familiar limits',
      'one unfamiliar experience',
      'mistaking familiarity for safety',
    ],
  ],
  'three-of-sparks': [
    [
      'ideas reaching outward',
      'sharing something you made',
      'watching for applause',
    ],
    [
      'waiting for a response',
      'finding another route',
      'living inside the wait',
    ],
  ],
  'four-of-sparks': [
    [
      'shared celebration',
      'enjoying ordinary togetherness',
      'making joy a performance',
    ],
    [
      'strained celebration',
      'simplifying the gathering',
      'chasing a perfect occasion',
    ],
  ],
  'five-of-sparks': [
    ['competing ideas', 'trying different approaches', 'arguing for trophies'],
    [
      'exhausting disagreement',
      'returning to shared aims',
      'repeating the same argument',
    ],
  ],
  'six-of-sparks': [
    [
      'recognition and pride',
      'enjoying earned progress',
      'depending on applause',
    ],
    [
      'unnoticed effort',
      'valuing your own work',
      'measuring worth by attention',
    ],
  ],
  'seven-of-sparks': [
    [
      'defending what matters',
      'choosing worthwhile battles',
      'fighting every opinion',
    ],
    [
      'constant defensiveness',
      'letting harmless disagreements go',
      'guarding against imagined threats',
    ],
  ],
  'eight-of-sparks': [
    [
      'swift movement',
      'taking a timely chance',
      'confusing speed with importance',
    ],
    [
      'overwhelming demands',
      'slowing one decision',
      'answering every urgent message',
    ],
  ],
  'nine-of-sparks': [
    [
      'earned endurance',
      'using lessons from experience',
      'refusing needed rest',
    ],
    [
      'tiring vigilance',
      'rest and safe support',
      'expecting past troubles again',
    ],
  ],
  'ten-of-sparks': [
    [
      'heavy responsibilities',
      'sharing the load',
      "carrying everyone else's work",
    ],
    [
      'releasing a burden',
      'putting one thing down',
      'feeling guilty for resting',
    ],
  ],
  'apprentice-of-sparks': [
    [
      'playful curiosity',
      'trying an unfamiliar skill',
      'demanding instant brilliance',
    ],
    [
      'scattered enthusiasm',
      'following one interest',
      'collecting endless hobbies',
    ],
  ],
  'wanderer-of-sparks': [
    ['adventurous energy', 'taking a small adventure', 'promising too much'],
    ['restless haste', 'testing an exciting idea', 'leaping without looking'],
  ],
  'keeper-of-sparks': [
    [
      'warm confidence',
      'encouraging different talents',
      'seeking constant approval',
    ],
    [
      'painful comparison',
      'enjoying your own taste',
      'competing with imagined judges',
    ],
  ],
  'elder-of-sparks': [
    [
      'shared vision',
      'giving others creative room',
      'controlling every detail',
    ],
    [
      'overbearing leadership',
      "trusting another person's skill",
      'demanding approval of everything',
    ],
  ],
  'ace-of-currents': [
    ['a new affection', 'welcoming a feeling', 'making feelings into promises'],
    [
      'emotional tiredness',
      'receiving kindness yourself',
      'giving away all attention',
    ],
  ],
  'two-of-currents': [
    [
      'mutual affection',
      'meeting someone halfway',
      "guessing another's wishes",
    ],
    [
      'one-sided affection',
      'an honest safe conversation',
      'carrying both sides alone',
    ],
  ],
  'three-of-currents': [
    ['shared delight', 'time with good friends', 'performing for a crowd'],
    [
      'lonely company',
      'finding comfortable companionship',
      'chasing popularity',
    ],
  ],
  'four-of-currents': [
    [
      'faded interest',
      'rest or fresh curiosity',
      'demanding constant excitement',
    ],
    [
      'returning curiosity',
      'revisiting a small pleasure',
      'keeping every old refusal',
    ],
  ],
  'five-of-currents': [
    [
      'grief and loss',
      'comfort without forced cheer',
      'demanding a silver lining',
    ],
    ['gentle recovery', 'welcoming a good moment', 'feeling guilty for joy'],
  ],
  'six-of-currents': [
    [
      'old sources of joy',
      'reviving a favorite pastime',
      'idealizing the past',
    ],
    [
      'longing for yesterday',
      'making a new memory',
      'forgetting past difficulties',
    ],
  ],
  'seven-of-currents': [
    [
      'many tempting dreams',
      'trying a real possibility',
      'living inside fantasies',
    ],
    [
      'too many choices',
      'choosing what truly appeals',
      'seeking a perfect choice',
    ],
  ],
  'eight-of-currents': [
    [
      'a wish for change',
      'imagining a new chapter',
      'leaving without reflection',
    ],
    [
      'uncertain departure',
      'testing a smaller change',
      'running from every discomfort',
    ],
  ],
  'nine-of-currents': [
    ['contentment and wishes', 'enjoying what you have', 'always wanting more'],
    [
      'unsatisfying rewards',
      'seeking the actual feeling',
      'mistaking objects for joy',
    ],
  ],
  'ten-of-currents': [
    [
      'home and belonging',
      'welcoming different people',
      'performing perfect happiness',
    ],
    [
      'strained togetherness',
      'safe honest conversation',
      'hiding difficult feelings',
    ],
  ],
  'apprentice-of-currents': [
    [
      'tender imagination',
      'giving a feeling shape',
      "fearing others' laughter",
    ],
    [
      'shy expression',
      'creating something privately',
      'seeking approval before creating',
    ],
  ],
  'wanderer-of-currents': [
    [
      'thoughtful affection',
      'offering a welcome invitation',
      'grand gestures without listening',
    ],
    [
      'romantic fantasy',
      'noticing real actions',
      'believing every lovely promise',
    ],
  ],
  'keeper-of-currents': [
    [
      'compassionate listening',
      'offering gentle company',
      "absorbing everyone's sorrow",
    ],
    [
      'emotional exhaustion',
      'saving space for yourself',
      'being endlessly available',
    ],
  ],
  'elder-of-currents': [
    ['steady feelings', 'speaking after reflection', 'hiding behind composure'],
    ['unspoken feelings', 'telling someone safe', 'expecting others to guess'],
  ],
  'ace-of-breezes': [
    ['a clear thought', 'asking a good question', 'using truth to wound'],
    [
      'tangled thoughts',
      'sorting one useful question',
      'trying to answer everything',
    ],
  ],
  'two-of-breezes': [
    [
      'a difficult choice',
      'a good-enough decision',
      'waiting for perfect answers',
    ],
    [
      'prolonged indecision',
      'taking a safe step',
      'collecting endless opinions',
    ],
  ],
  'three-of-breezes': [
    [
      'heartache and truth',
      'comfort from trusted company',
      'demanding quick healing',
    ],
    ['returning ease', 'welcoming moments of relief', 'reopening an old wound'],
  ],
  'four-of-breezes': [
    ['needed rest', 'leaving time unfilled', 'postponing rest indefinitely'],
    ['returning energy', 'a gentle return', 'avoiding every next step'],
  ],
  'five-of-breezes': [
    ['a costly victory', 'seeking understanding', 'needing the last word'],
    [
      'repair after conflict',
      'owning an unkind action',
      'defending every past word',
    ],
  ],
  'six-of-breezes': [
    [
      'a difficult transition',
      'carrying useful lessons',
      'bringing every old worry',
    ],
    [
      'a stalled crossing',
      'asking for practical help',
      'ignoring the actual obstacle',
    ],
  ],
  'seven-of-breezes': [
    [
      'clever shortcuts',
      'finding an honest route',
      'hiding necessary information',
    ],
    [
      'a burdensome secret',
      'seeking trustworthy advice',
      'building more cover stories',
    ],
  ],
  'eight-of-breezes': [
    [
      'perceived limits',
      'looking for real openings',
      'assuming every wall holds',
    ],
    [
      'a loosened restriction',
      'testing a safe option',
      'demanding total freedom first',
    ],
  ],
  'nine-of-breezes': [
    [
      'persistent worry',
      'sharing a troubling thought',
      'rehearsing imagined disasters',
    ],
    ['some relief', 'keeping what helped', 'expecting worry to vanish'],
  ],
  'ten-of-breezes': [
    [
      'a painful ending',
      'protecting what remains',
      'forcing a cheerful explanation',
    ],
    [
      'gradual recovery',
      'returning to ordinary pleasures',
      'demanding instant recovery',
    ],
  ],
  'apprentice-of-breezes': [
    [
      'questioning curiosity',
      'checking a familiar claim',
      'arguing before understanding',
    ],
    [
      'scattered questions',
      'learning before replying',
      'treating questions as accusations',
    ],
  ],
  'wanderer-of-breezes': [
    ['swift conviction', 'speaking with courage', 'charging at assumptions'],
    [
      'impulsive words',
      'pausing before responding',
      'sending the angry message',
    ],
  ],
  'keeper-of-breezes': [
    ['honest boundaries', 'being clear and kind', 'cutting with words'],
    [
      'old bitterness',
      'judging the present fairly',
      'punishing someone for yesterday',
    ],
  ],
  'elder-of-breezes': [
    [
      'reasoned judgment',
      'welcoming a good question',
      'making authority unquestionable',
    ],
    ['rigid certainty', 'admitting what you missed', 'changing rules to win'],
  ],
  'ace-of-cogs': [
    [
      'a practical beginning',
      'testing an affordable idea',
      'buying the whole dream',
    ],
    [
      'poorly timed opportunity',
      'starting with available means',
      'ignoring the hidden costs',
    ],
  ],
  'two-of-cogs': [
    [
      'competing duties',
      'making space between tasks',
      'juggling beyond your strength',
    ],
    [
      'too many demands',
      'putting something down',
      'treating exhaustion as success',
    ],
  ],
  'three-of-cogs': [
    [
      'shared craftsmanship',
      'combining different talents',
      'working without shared understanding',
    ],
    [
      'awkward teamwork',
      'sharing what you made',
      "repeating each other's work",
    ],
  ],
  'four-of-cogs': [
    [
      'treasured security',
      'protecting what is needed',
      'hoarding without purpose',
    ],
    ['excessive holding', 'finding a new home', 'keeping things from fear'],
  ],
  'five-of-cogs': [
    [
      'a real shortage',
      'asking for practical support',
      'mistaking hardship for shame',
    ],
    [
      'growing stability',
      'accepting continuing help',
      'proving unnecessary independence',
    ],
  ],
  'six-of-cogs': [
    [
      'thoughtful generosity',
      'asking what would help',
      'giving to gain control',
    ],
    [
      'unequal exchanges',
      'clarifying what is expected',
      'demanding unspoken repayment',
    ],
  ],
  'seven-of-cogs': [
    ['patient growth', 'noticing real progress', 'digging up every seed'],
    [
      'disappointing returns',
      'trying a different approach',
      'watering what cannot grow',
    ],
  ],
  'eight-of-cogs': [
    [
      'learning through practice',
      'enjoying small improvements',
      'chasing flawless results',
    ],
    ['stalled practice', 'trying a new method', 'repeating the same mistake'],
  ],
  'nine-of-cogs': [
    [
      'earned independence',
      'enjoying the fruits',
      'improving instead of enjoying',
    ],
    ['exhausting independence', 'sharing some work', 'doing everything alone'],
  ],
  'ten-of-cogs': [
    [
      'lasting shared wealth',
      'passing on useful knowledge',
      'preserving empty ceremony',
    ],
    [
      'outdated obligations',
      'adapting a family custom',
      'treating tradition as law',
    ],
  ],
  'apprentice-of-cogs': [
    ['hands-on learning', 'making a simple example', 'buying tools instead'],
    [
      'unstarted learning',
      'trying an imperfect exercise',
      'waiting for ideal conditions',
    ],
  ],
  'wanderer-of-cogs': [
    [
      'steady useful effort',
      'keeping a gentle rhythm',
      'mistaking habit for progress',
    ],
    ['a stale routine', 'changing the route', 'repeating useless work'],
  ],
  'keeper-of-cogs': [
    [
      'ordinary practical care',
      'sharing everyday comforts',
      'forgetting your own needs',
    ],
    [
      'tired caretaking',
      'asking for shared help',
      'keeping every task yourself',
    ],
  ],
  'elder-of-cogs': [
    [
      'responsible stewardship',
      'maintaining useful things',
      'confusing wealth with control',
    ],
    [
      'possessive authority',
      'sharing real decisions',
      'supervising every small choice',
    ],
  ],
}

const POSITION_FRAMES: Record<
  OracleReaderId,
  Record<SpreadPosition, string>
> = {
  kind: {
    past: 'Looking back, consider {theme}.',
    present: 'Right now, look at {theme}.',
    future: 'Could {support} open a door?',
    heart: 'Could this center on {theme}?',
    help: 'For help, consider {support}.',
    hinder: 'Might {risk} be in your way?',
    ground: 'Could {theme} lie underneath?',
    next: 'One step could be {support}.',
  },
  celestine: {
    past: 'In an earlier chapter, perhaps {theme}.',
    present: "In today's light, consider {theme}.",
    future: 'What might grow from {support}?',
    heart: 'Does your heart recognize {theme}?',
    help: 'Look for warmth in {support}.',
    hinder: 'Could {risk} shade your path?',
    ground: 'Beneath the surface, perhaps {theme}.',
    next: 'Imagine beginning with {support}.',
  },
  sprocket: {
    past: 'Earlier scene: {theme}, perhaps?',
    present: "On today's stage: {theme}.",
    future: 'Possible sequel: {support}?',
    heart: 'Chief suspect: {theme}, perhaps?',
    help: 'Helpful accomplice: {support}.',
    hinder: 'Possible villain: {risk}.',
    ground: 'Under the floorboards: {theme}?',
    next: 'Next act: perhaps {support}.',
  },
  nocturne: {
    past: 'What traces of {theme} remain?',
    present: 'In this moment, consider {theme}.',
    future: 'What could {support} make possible?',
    heart: 'Does this feeling involve {theme}?',
    help: 'Seek shelter in {support}.',
    hinder: 'Could {risk} cast a shadow?',
    ground: 'Look beneath this, toward {theme}.',
    next: 'A quiet beginning: {support}.',
  },
  'cosmic-rebel': {
    past: 'Earlier evidence: perhaps {theme}.',
    present: 'Consider the present role of {theme}.',
    future: 'Could {support} change the outcome?',
    heart: 'Does this turn on {theme}?',
    help: 'Potential ally: {support}.',
    hinder: 'Possible snag: {risk}.',
    ground: 'Check the roots for {theme}.',
    next: 'Worth a try: {support}?',
  },
}

export function positionContextFor(
  reader: OracleReaderId,
  cardId: string,
  orientation: OracleOrientation,
  position: SpreadPosition,
): string {
  const lenses = CARD_LENSES[cardId]
  if (!lenses) throw new Error(`Missing positional lens for ${cardId}`)
  const [theme, support, risk] = lenses[orientation === 'upright' ? 0 : 1]
  return POSITION_FRAMES[reader][position]
    .replace('{theme}', theme)
    .replace('{support}', support)
    .replace('{risk}', risk)
}
