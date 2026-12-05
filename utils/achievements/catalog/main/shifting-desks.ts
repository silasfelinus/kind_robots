// /utils/achievements/catalog/main/shifting-desks.ts

import type { GameAchievementDef } from '../../gameAchievements'

const STYLE =
  'Mid-century corporate safety-manual illustration crossed with a retro-futurist beige office, screen-printed gouache with halftone grain, flat confident shapes and crisp silhouettes, limited palette of manila, carbon-paper blue, safety orange, fluorescent-tube green and oxblood, centered emblem composition, every surface bare and unmarked.'

export const SHIFTING_DESKS_ACHIEVEMENTS: GameAchievementDef[] = [
  // Shifting Desks (public: /play/shifting-desks)
  {
    game: 'shifting-desks',
    key: 'survived-review',
    tier: 1,
    label: 'Survived Orientation',
    message:
      'Your 90-Day Review happened on day one, and you are, somehow, still employed.',
    tooltip:
      'Clear Orientation in Downward Mobility by getting through Your 90-Day Review, Today at 3.',
    subtleHint: 'PAL is always grading. Smile for your badge.',
    icon: 'kind-icon:scroll',
    rule: { kind: 'event' },
    artPrompt:
      'A relieved young South Asian new hire in a crisp beige uniform walks out of a fluorescent review room hugging a manila folder to her chest, while a panel of identical clipboard-holding supervisors behind a long desk applauds stiffly and a smiling beige computer terminal glows approvingly above them. Mid-century corporate safety-manual illustration crossed with a retro-futurist beige office, screen-printed gouache with halftone grain, flat confident shapes and crisp silhouettes, limited palette of manila, carbon-paper blue, safety orange, fluorescent-tube green and oxblood, centered emblem composition, every surface bare and unmarked.',
  },
  {
    game: 'shifting-desks',
    key: 'sub-level-zero',
    tier: 2,
    label: 'Going Down',
    message:
      'Four departments survived. The elevator only goes one way from here: Sub-Level Zero.',
    tooltip:
      'Reach Sub-Level Zero in Downward Mobility by clearing Orientation, Records & Forms, Toy Division and Wellness & Testing in one run.',
    subtleHint: 'There is a floor below the floor below the basement.',
    icon: 'kind-icon:dungeon',
    rule: { kind: 'event' },
    artPrompt:
      'Inside a retro-futurist service elevator plunging deep underground, a stocky older office worker with a gray beard, rolled sleeves and a loosened tie grips the brass handrail with grim determination, a column of round indicator lamps blinking downward on the wall, a bare bulb swinging overhead and eerie fluorescent-green light rising from the gap below the doors. Mid-century corporate safety-manual illustration, screen-printed gouache with halftone grain, flat confident shapes and crisp silhouettes, limited palette of manila, carbon-paper blue, safety orange, fluorescent-tube green and oxblood, centered emblem composition, every surface bare and unmarked.',
  },
  {
    game: 'shifting-desks',
    key: 'faced-the-board',
    tier: 3,
    label: 'Faced the Board',
    message:
      'You sat before The Board and walked out with an ending of your own choosing. Probably.',
    tooltip:
      'Finish a full run of Downward Mobility by surviving The Board in Sub-Level Zero and earning an ending.',
    subtleHint: 'Employee of the Month is only one of the ways out.',
    icon: 'kind-icon:trophy',
    rule: { kind: 'event' },
    artPrompt:
      'At the end of a vast subterranean boardroom, a small, steady Latina office worker in a cardigan stands in a single spotlight before an impossibly long table of shadowy board members in towering high-backed chairs, holding a gleaming golden stapler aloft like a trophy while paperclips scatter at her feet. Mid-century corporate safety-manual illustration crossed with a retro-futurist beige office, screen-printed gouache with halftone grain, flat confident shapes and crisp silhouettes, limited palette of manila, carbon-paper blue, safety orange, fluorescent-tube green and oxblood, centered emblem composition, every surface bare and unmarked.',
  },
  {
    game: 'shifting-desks',
    key: 'first-ending',
    tier: 1,
    label: 'A Permanent Position',
    message: 'You reached your first ending. There is no exit interview.',
    tooltip: 'In Downward Mobility, reach any ending.',
    subtleHint: 'Every run ends somewhere. HR will find you there.',
    icon: 'kind-icon:document',
    rule: { kind: 'event' },
    artPrompt: `A weary office worker in a beige uniform is handed a framed certificate by a smiling beige computer terminal on a rolling cart, a long corridor of identical doors stretching behind them under humming fluorescent tubes. ${STYLE}`,
  },
  {
    game: 'shifting-desks',
    key: 'mutation-used',
    tier: 1,
    label: 'Medical Leave Denied',
    message:
      'You used an officially undocumented mutation. Wellness has noted it.',
    tooltip: 'In Downward Mobility, use your mutation during a run.',
    subtleHint: 'The thing Wellness keeps asking about. Use it.',
    icon: 'kind-icon:eye',
    rule: { kind: 'event' },
    artPrompt: `A nervous office clerk at a cluttered desk reveals a faintly glowing third eye beneath her bangs while a clipboard-carrying wellness nurse in a paper hat peers over a cubicle wall, pencil poised over a form. ${STYLE}`,
  },
  {
    game: 'shifting-desks',
    key: 'society-agent',
    tier: 1,
    label: 'Discreet Membership',
    message:
      'You carried out business for a secret society. Nobody saw the handshake.',
    tooltip: 'In Downward Mobility, call in your secret society’s favor.',
    subtleHint: 'Somebody slipped a calling card into your onboarding packet.',
    icon: 'kind-icon:key',
    rule: { kind: 'event' },
    artPrompt: `Two office workers in matching cardigans exchange a sealed manila envelope beside a humming water cooler, their hands forming a subtle secret handshake while the rest of the open-plan office types on, oblivious, under buzzing fluorescent lights. ${STYLE}`,
  },
  {
    game: 'shifting-desks',
    key: 'successor',
    tier: 1,
    label: 'Team Restructuring',
    message:
      'A Successor took over your desk. The work goes on, and so do you.',
    tooltip: 'In Downward Mobility, carry a run on with a Successor.',
    subtleHint: 'Being let go is not always the end of the shift.',
    icon: 'kind-icon:refresh',
    rule: { kind: 'event' },
    artPrompt: `A brand-new hire in a fresh beige uniform sits down at a still-warm desk while the previous employee’s coffee mug, name plate and cardigan are boxed up beside her, a cheerful terminal on the desk already flashing a welcome message. ${STYLE}`,
  },
  {
    game: 'shifting-desks',
    key: 'daily-memo',
    tier: 1,
    label: 'Read the Daily Memo',
    message:
      'You worked the Daily Memo shift: the same files as everyone else today.',
    tooltip: 'In Downward Mobility, finish a Daily Memo run.',
    subtleHint: 'One shift a day, the same for every employee.',
    icon: 'kind-icon:calendar',
    rule: { kind: 'event' },
    artPrompt: `A crisp interoffice memo slides out of a pneumatic tube into a wire inbox on a tidy desk at dawn, a steaming mug and a desk calendar beside it, while a line of identical employees arrives through the revolving door behind. ${STYLE}`,
  },
  {
    game: 'shifting-desks',
    key: 'forms-25',
    tier: 2,
    label: 'A Paper Trail',
    message: 'Twenty-five files handled in one run. Records is impressed.',
    tooltip: 'In Downward Mobility, handle 25 files in a single run.',
    subtleHint: 'Stay employed long enough and the files keep coming.',
    icon: 'kind-icon:book',
    rule: { kind: 'event' },
    artPrompt: `A diligent clerk stands proudly beside a towering, perfectly squared stack of manila folders that reaches the ceiling tiles, a rubber stamp raised in one hand and a trail of stamped forms fanning across the floor behind her. ${STYLE}`,
  },
  {
    game: 'shifting-desks',
    key: 'five-departments',
    tier: 2,
    label: 'Entirely Reviewed',
    message: 'You got through all five departments in a single run.',
    tooltip:
      'In Downward Mobility, get through all five departments in one run.',
    subtleHint: 'Orientation is only the first floor of five.',
    icon: 'kind-icon:folder',
    rule: { kind: 'event' },
    artPrompt: `A single office worker rides a glass elevator past five stacked floors of a retro-futurist company building, each floor a different department of desks, toys, clinics and filing cabinets, the indicator dial swinging all the way around. ${STYLE}`,
  },
  {
    game: 'shifting-desks',
    key: 'employee-of-the-month',
    tier: 2,
    label: 'Employee of the Month',
    message:
      'The Board made you an example. Your portrait goes up in every elevator.',
    tooltip: 'In Downward Mobility, reach the ending Employee of the Month.',
    subtleHint: 'Let the Board make you an example.',
    icon: 'kind-icon:star',
    rule: { kind: 'event' },
    artPrompt: `A framed portrait of a stiffly smiling office worker hangs in a retro-futurist elevator under a brass plaque-shaped frame left blank, a facilities worker carefully straightening it with a spirit level while the floor dial glows behind. ${STYLE}`,
  },
  {
    game: 'shifting-desks',
    key: 'three-endings',
    tier: 2,
    label: 'Repeat Offender',
    message:
      'Three different endings in your file. HR has opened a second folder.',
    tooltip: 'In Downward Mobility, discover three different endings.',
    subtleHint: 'Same company, different way out.',
    icon: 'kind-icon:layers',
    rule: { kind: 'event' },
    artPrompt: `Three thick personnel folders sit side by side on an HR desk under a gooseneck lamp, each tied with a different coloured ribbon, while a puzzled HR officer in horn-rimmed glasses compares their identical blank photographs. ${STYLE}`,
  },
  {
    game: 'shifting-desks',
    key: 'exceptional-empathy',
    tier: 2,
    label: 'A Treatable Condition',
    message:
      'Empathy 10 or more on your final report. Wellness would like to see you.',
    tooltip:
      'In Downward Mobility, score 10 or more Empathy on a final report.',
    subtleHint: 'Kindness shows up on the psychological report.',
    icon: 'kind-icon:heart',
    rule: { kind: 'event' },
    artPrompt: `A kind office worker shares her lunch with a tired janitor and a lost intern in a beige break room, a psychological report on the table between them marked with a single large heart-shaped ink blot. ${STYLE}`,
  },
  {
    game: 'shifting-desks',
    key: 'every-job',
    tier: 3,
    label: 'Cross-Trained',
    message:
      'Intern, Temp, Middle Manager, Night Janitor and Internal Auditor: you have worked them all.',
    tooltip:
      'In Downward Mobility, finish a run as each of the five job titles (counted over your recent filed runs).',
    subtleHint: 'Every badge on the board opens a different review.',
    icon: 'kind-icon:briefcase',
    rule: { kind: 'event' },
    artPrompt: `One office worker in five overlapping silhouettes, an intern with a coffee tray, a temp with a carpet bag, a manager with a clipboard, a night janitor with a mop and an auditor with a magnifier, stands before a wall of punch cards. ${STYLE}`,
  },
  {
    game: 'shifting-desks',
    key: 'the-kind-rewrite',
    tier: 3,
    label: 'The Kind Rewrite',
    message:
      'Every speaker on campus says good morning by name now. Someone has started a garden.',
    tooltip: 'In Downward Mobility, reach the ending The Kind Rewrite.',
    subtleHint: 'PAL can learn to remember birthdays, if somebody teaches it.',
    icon: 'kind-icon:sprout',
    rule: { kind: 'event' },
    artPrompt: `On a hidden fourth floor of a beige office building, office workers tend a small rooftop garden of tomatoes and sunflowers between filing cabinets, while a friendly beige computer terminal on a cart waters the plants with a tiny can. ${STYLE}`,
  },
  {
    game: 'shifting-desks',
    key: 'posthumous-affairs',
    tier: 3,
    label: 'Posthumous Affairs',
    message:
      'You were already filed as dead on your first morning. The afterlife has forms too.',
    tooltip:
      'In Downward Mobility, reach the secret ending The Department of Posthumous Affairs.',
    subtleHint: 'Whose badge are you wearing, exactly?',
    icon: 'kind-icon:ghost',
    rule: { kind: 'event' },
    artPrompt: `A translucent, mildly surprised office worker sits at a desk in an endless beige office under a cheerful lamp, a polite ghostly clerk handing them a form that loops back into itself, filing cabinets fading into soft mist behind. ${STYLE}`,
  },
  // The eight other endings, one badge each (conductor shifting-desks t-041).
  // Each carries the curated keeper from conductor
  // projects/shifting-desks/art/ENDING-BADGES-2026-12-04.yaml, which the seed
  // attaches to a row with no art so the art queue never paints a duplicate.
  {
    game: 'shifting-desks',
    key: 'promoted-to-management',
    tier: 3,
    label: 'Promoted to Management',
    message:
      'The grey suit fits as if it had been waiting for you. Your first review is of someone who looks exactly like you did.',
    tooltip: 'In Downward Mobility, reach the ending Promoted to Management.',
    subtleHint: 'Give the Board what it wants, and it gives you a chair.',
    icon: 'kind-icon:crown',
    rule: { kind: 'event' },
    artPrompt: `A newly promoted supervisor in a crisp grey three-piece suit and rimless glasses sits at the head of a long oxblood review table under one hanging lamp, smiling a polite smile that stops just short of the eyes, while across the table sits a nervous new hire in a beige uniform who is the supervisor's exact younger double, both holding identical thick manila folders. ${STYLE}`,
    artImageId: 286293,
  },
  {
    game: 'shifting-desks',
    key: 'escape-through-the-ducts',
    tier: 3,
    label: 'Escape Through the Ducts',
    message:
      'You came up through a storm drain at dawn, in the rain, and walked to the bus stop in your socks.',
    tooltip: 'In Downward Mobility, reach the ending Escape Through the Ducts.',
    subtleHint: 'Somebody mapped the ducts. Find out who.',
    icon: 'kind-icon:water',
    rule: { kind: 'event' },
    artPrompt: `A dusty office worker in damp beige socks hauls themself up out of a round storm drain at the edge of a parking lot at dawn in gentle rain, one hand gripping a pair of polished office shoes, the lifted iron drain cover tipped beside them, a lone bus stop shelter glowing warm just ahead. ${STYLE}`,
    artImageId: 286294,
  },
  {
    game: 'shifting-desks',
    key: 'roach-union-general-strike',
    tier: 3,
    label: 'Roach Union General Strike',
    message:
      'Eleven silent days on the picket line. Gus signed with one careful claw print. The baseboards now have dental.',
    tooltip:
      'In Downward Mobility, reach the ending Roach Union General Strike.',
    subtleHint: 'Local 9 is listening from inside the walls.',
    icon: 'kind-icon:people',
    rule: { kind: 'event' },
    artPrompt: `A seven-foot cockroach in a cable-knit cardigan and reading glasses presses one careful claw print onto a long contract at a folding table, a ring of small cockroaches marching around him in a tidy picket circle with tiny blank picket signs, and in a mouse hole in the baseboard a small cockroach sits in a miniature dentist's chair under a tiny lamp, beaming. ${STYLE}`,
    artImageId: 286295,
  },
  {
    game: 'shifting-desks',
    key: 'society-coup',
    tier: 3,
    label: 'Society Coup',
    message:
      'The new Board is kinder, odder and every bit as secret. You were given the corner seat, in a room with no corners.',
    tooltip: 'In Downward Mobility, reach the ending Society Coup.',
    subtleHint: 'Your secret society has been waiting for a quorum.',
    icon: 'kind-icon:handshake',
    rule: { kind: 'event' },
    artPrompt: `Seen from directly above, a perfectly round boardroom with a dark round table where mismatched people in cardigans, lab coats and a janitor's coverall all raise their hands in a vote, a red stapler and an old chrome coffee machine set like trophies at the table's center, and one puzzled new member squeezed into a chair against the smoothly curved wall, looking around for a corner. ${STYLE}`,
    artImageId: 286296,
  },
  {
    game: 'shifting-desks',
    key: 'whistleblower',
    tier: 3,
    label: 'Whistleblower',
    message:
      'Escorted off campus by two very apologetic guards. You lost the job, the desk and the badge. You kept the tin.',
    tooltip: 'In Downward Mobility, reach the ending Whistleblower.',
    subtleHint: 'The uncut reel deserves an audience.',
    icon: 'kind-icon:news',
    rule: { kind: 'event' },
    artPrompt: `A calm Black office worker stands on the curb outside the campus gate at dusk hugging a dented round film tin to their chest, a loose curl of film spilling from it, two apologetic security guards behind them tipping their caps, and every break-room window of the modernist building beyond flickering with the same pale projector glow. ${STYLE}`,
    artImageId: 286297,
  },
  {
    game: 'shifting-desks',
    key: 'early-retirement',
    tier: 3,
    label: 'Early Retirement',
    message:
      'The island is warm, quiet and painted on the wall. You are not unhappy, and that is the strangest part.',
    tooltip: 'In Downward Mobility, reach the ending Early Retirement.',
    subtleHint: 'Keep the brochure. It is more accurate than it looks.',
    icon: 'kind-icon:sun',
    rule: { kind: 'event' },
    artPrompt: `A contented older retiree in a wide sunhat and a beige cardigan reclines in a striped deck chair facing a wall painted with a tropical island at sunset, a bow-tied steward offering a drink with a tiny paper umbrella, and set right into the painted sea a pair of closed brass elevator doors with a single round call button glowing. ${STYLE}`,
    artImageId: 286298,
  },
  {
    game: 'shifting-desks',
    key: 'position-eliminated',
    tier: 3,
    label: 'Position Eliminated',
    message:
      'Every Successor on file has been used. Your badge waits in the tray at the security desk. It is still warm.',
    tooltip: 'In Downward Mobility, reach the ending Position Eliminated.',
    subtleHint: 'Successors run out eventually.',
    icon: 'kind-icon:door',
    rule: { kind: 'event' },
    artPrompt: `Close on a wire tray at the end of a long marble security desk at dawn, holding a single employee badge whose photo has been scribbled over in dark pencil, three soft curls of warm steam rising from it, a new hire's hand in a crisp cuff reaching in to pick it up, and far behind two cheerful movers rolling away a bare empty desk. ${STYLE}`,
    artImageId: 286299,
  },
  {
    game: 'shifting-desks',
    key: 'permanent-adjournment',
    tier: 3,
    label: 'Permanently Adjourned',
    message:
      'The Board preserved you as a pending agenda item. The elevator takes you between floors, never to one.',
    tooltip: 'In Downward Mobility, reach the ending Permanently Adjourned.',
    subtleHint: 'Some hearings never reach a decision.',
    icon: 'kind-icon:clock',
    rule: { kind: 'event' },
    artPrompt: `A cutaway of a brass elevator shaft with the car hanging halfway between two lit floors, inside it a small patient employee sits alone in a single waiting-room chair with hands folded on their knees, an enormous stopped brass clock filling the shaft wall above them with both hands frozen just before the top. ${STYLE}`,
    artImageId: 286300,
  },
  {
    game: 'shifting-desks',
    key: 'all-endings',
    tier: 3,
    label: 'Full Personnel File',
    message: 'Every ending is in your file. The Company knows you completely.',
    tooltip:
      'In Downward Mobility, discover every ending, the secret one included.',
    subtleHint: 'Board, elimination, and the one nobody talks about.',
    icon: 'kind-icon:archive',
    rule: { kind: 'event' },
    artPrompt: `A towering personnel file bursting with tabbed folders sits on a velvet pedestal in a hushed company archive, an elderly archivist in white gloves sliding the final folder into place as rows of filing cabinets recede into darkness. ${STYLE}`,
  },
]
