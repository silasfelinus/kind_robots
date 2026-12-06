import { ORACLE_CARDS, ORACLE_CONTENT } from '../content'
import type { OracleReaderTone } from '../readers'
import type { OracleContent, OraclePositionId, OracleSuit } from '../types'

type MajorVoice = readonly [string, string, string]
type MinorVoice = readonly [string, string]
type MinorVoices = Record<OracleSuit, readonly MinorVoice[]>

const NOCTURNE_MAJORS: readonly MajorVoice[] = [
  [
    'At the edge of the unfamiliar, the dark is not an enemy; it is room to become someone new.',
    'The threshold has become a hiding place, or haste has made it impossible to see the ground.',
    'What would you attempt without an audience?',
  ],
  [
    'Gather the tools already waiting in your workshop; the ritual begins with deliberate use of what is real.',
    'A hundred instruments cannot compensate for a purpose you have not chosen.',
    'Which tool deserves your undivided attention tonight?',
  ],
  [
    'The archive of your intuition opens only in silence; listen to the detail you keep dismissing.',
    'A secret kept from yourself becomes a locked door in your own house.',
    'Which quiet truth have you been avoiding?',
  ],
  [
    'Even in winter, the roots are working; protect the living things entrusted to your care.',
    'The garden cannot thrive if its keeper is never allowed to rest.',
    'Where have you withheld your own nourishment?',
  ],
  [
    'A boundary is a wall with a gate, not a prison; build it to protect what matters.',
    'When structure becomes a cage, its keeper also loses the freedom to move.',
    'Which rule serves you, and which confines you?',
  ],
  [
    'Old rituals can hold wisdom; examine the reason behind the tradition before deciding what to keep.',
    'An inherited commandment is not automatically a truth you must obey.',
    'What inherited belief deserves a closer examination?',
  ],
  [
    'The intimacy of a meaningful choice asks for honest alignment between desire and action.',
    'A connection becomes brittle when one person silences their own values to preserve it.',
    'Which desire can you name without apology?',
  ],
  [
    'The path through the fog requires direction, not a victory over every obstacle in sight.',
    'Conflicting demands have seized the reins; struggle alone cannot decide where you belong.',
    'What deserves to guide your next movement?',
  ],
  [
    'Real strength is the hand that opens instead of clenches; gentleness can withstand the storm.',
    'You need not prove your power by ignoring the limits of your own body.',
    'Where can you lay down your armor safely?',
  ],
  [
    'Take the lantern into a quieter room; solitude makes space for truths the crowd obscures.',
    'Solitude can protect you until it becomes a door you never open.',
    'Which voice remains when the noise has faded?',
  ],
  [
    'The wheel turns without consulting your plans; attend to what remains within your reach.',
    'An old pattern returns when its lessons are left unexamined in the shadows.',
    'What recurring pattern is asking for your attention?',
  ],
  [
    'Place the facts on the scale before the stories you tell about them.',
    'A convenient version of events can conceal a debt of honesty.',
    'What would fairness require if nobody were watching?',
  ],
  [
    'Suspension offers a view unavailable from the usual floor; relinquish the demand to move immediately.',
    'Waiting can become avoidance when the sacrifice no longer serves a purpose.',
    'What changes when you view the problem upside down?',
  ],
  [
    'An obsolete layer falls away; make a deliberate farewell to the identity that no longer fits.',
    'Clinging to an exhausted chapter costs the energy needed for the next one.',
    'Which old shape are you ready to shed?',
  ],
  [
    'Pour slowly between the vessels; conflicting needs can coexist without either consuming the other.',
    'A life pulled to extremes needs a quieter rhythm rather than another demand.',
    'What two needs could share the same room?',
  ],
  [
    'Look directly at the attachment that seems to own you; recognition weakens its authority.',
    'Loosening an old knot begins when you notice that the chain is not your identity.',
    'Which attachment is ready to lose its hold?',
  ],
  [
    'A cracked tower exposes the beams that never supported you; examine the foundation before rebuilding.',
    'Fear of disruption can leave you tending a structure already asking for repair.',
    'What assumption needs to be taken apart carefully?',
  ],
  [
    'The small light after upheaval matters precisely because it makes no grand promises.',
    'Hope may feel distant when exhaustion has narrowed the horizon to a single point.',
    'Which modest light can you keep alive tonight?',
  ],
  [
    'Under moonlight, familiar shapes acquire strange edges; distinguish sensation from the story you attach to it.',
    'The fog thins when you allow uncertainty to remain uncertainty instead of demanding a verdict.',
    'Which fear needs evidence rather than a prophecy?',
  ],
  [
    'The sunlight reveals what the dim room concealed; let uncomplicated pleasure count as valuable.',
    'Joy does not become false simply because it arrives alongside fatigue or grief.',
    'What uncomplicated pleasure could you permit yourself?',
  ],
  [
    'A summons to renew your life need not erase the person who survived its earlier chapters.',
    'The harshest judge may be the voice repeating old accusations long after their usefulness.',
    'Which old verdict no longer deserves your allegiance?',
  ],
  [
    'A completed circle deserves acknowledgment; the work of integration is as real as the work of beginning.',
    'An unfinished thread can be tended without reopening every wound in the tapestry.',
    'What completion would let you rest without guilt?',
  ],
]

const REBEL_MAJORS: readonly MajorVoice[] = [
  [
    'Your permission slip has been eaten by a comet; consider that an invitation to begin before certainty arrives.',
    'The trampoline is not a transportation policy; check your landing zone before declaring yourself airborne.',
    'What delightful experiment needs no committee approval?',
  ],
  [
    'Your hands are a miniature laboratory for improbable inventions; turn the spare parts into something that actually exists.',
    'You have twelve brilliant blueprints and no working kettle; choose one experiment and give it a finish line.',
    'Which unlikely ingredient belongs in your next invention?',
  ],
  [
    'A library beneath the noise is issuing overdue notices for your intuition; go collect the strange little clues.',
    'The inner radio cannot compete with a marching band of opinions; turn the volume down on borrowed certainties.',
    'What curious message has your inner radio intercepted?',
  ],
  [
    'The garden is not a productivity dashboard; let beauty, appetite and creative mess occupy legitimate real estate.',
    'Your generosity has been running an unauthorized all-night diner; even celestial cooks deserve a day off.',
    'What pleasure deserves a permanent address in your life?',
  ],
  [
    'Build a benevolent constitution for your tiny republic; make the rules serve the inhabitants rather than the throne.',
    'The control panel has too many levers marked compulsory; uninstall a rule that makes nobody freer.',
    'Which imaginary law would you joyfully repeal?',
  ],
  [
    'Borrow wisdom from the ancestral toolbox, then give it a proper field test in your very peculiar present.',
    'An ancient recipe is not a legally binding contract with the universe; change the ingredients if needed.',
    'What tradition could you remix into something useful?',
  ],
  [
    'Your heart is convening a summit with your values; let the conversation include both delight and inconvenient honesty.',
    'A spectacular chemistry experiment is not proof of shared direction; compare your actual maps before combining laboratories.',
    'Which choice makes your heart and conscience allies?',
  ],
  [
    'Your vehicle may be pulled by contrary creatures; appoint a destination instead of shouting at the harness.',
    'Speed is a lousy substitute for steering; stop the parade long enough to find your compass.',
    'Where would your homemade spaceship actually like to go?',
  ],
  [
    'The most interesting superpower is coaxing the wild beast without becoming another beast in the process.',
    'Retire the imaginary medal for heroic exhaustion; asking for help is a rather advanced technology.',
    'What would your gentlest superpower do here?',
  ],
  [
    'Take yourself on a clandestine expedition into silence; bring a lantern, a notebook and absolutely no performance reviews.',
    'Your splendid cave may have accidentally become a fortress; send one friendly signal toward the outside world.',
    'What delicious discovery awaits away from the crowd?',
  ],
  [
    'The cosmic laundromat is changing cycles; salvage the useful socks and stop negotiating with the spin mechanism.',
    'A recurring plot twist deserves investigation, not a subscription renewal; notice your contribution to the pattern.',
    'Which recurring adventure needs a revised script?',
  ],
  [
    'Give the facts a fair hearing before the courtroom of your imagination starts handing out theatrical costumes.',
    'An elegant excuse is still an excuse; return the borrowed truth to its rightful owner.',
    'What would your most generous fair judge say?',
  ],
  [
    'Turn the mental furniture upside down; the ceiling may reveal an overlooked doorway when you stop forcing the usual route.',
    'Your waiting room has acquired permanent residency status; decide whether waiting is still a meaningful choice.',
    'What impossible-looking solution appears from another angle?',
  ],
  [
    'Cancel the membership to an identity that no longer fits; the future is accepting wonderfully eccentric new applicants.',
    'Your obsolete costume is restricting your ability to dance; retire one piece instead of fighting the entire wardrobe.',
    'Which outgrown costume can you ceremonially retire?',
  ],
  [
    'Become the experimental bartender of your own contradictions; mix two competing needs until neither has to dominate.',
    'The recipe has become all seasoning and no meal; simplify the proportions before adding another ingredient.',
    'Which opposites could become unexpectedly excellent collaborators?',
  ],
  [
    'The gremlin operating your habits wants you to believe it owns the building; investigate the lease before believing it.',
    'That knot in the cosmic shoelace is loosening; practice walking without the old restriction instead of collecting new chains.',
    'Which gremlin has lost its license to govern?',
  ],
  [
    'The collapsing cardboard castle offers a valuable building inspection; reclaim the usable pieces before designing a better shelter.',
    'You can keep repainting the cracked facade or invite your imagination to propose an entirely different floor plan.',
    'Which impossible architecture would suit your real needs?',
  ],
  [
    'Pocket a small constellation of believable hopes; you need not purchase an entire galaxy to begin healing.',
    'The night sky looks empty when your eyes are tired; borrow a little perspective from someone trustworthy.',
    'Which tiny improbable hope deserves your attention today?',
  ],
  [
    'The dream laboratory produces magnificent prototypes and unreliable evidence; enjoy the images without treating them as sworn testimony.',
    'A fog machine is winding down; test one assumption against the world instead of interrogating every shadow.',
    'Which beautiful mystery can remain unanswered for now?',
  ],
  [
    'Declare a minor festival for the things that feel genuinely good; no cosmic licensing board needs to approve your delight.',
    'An off day does not revoke your citizenship in the sun; make room for less theatrical forms of warmth.',
    'What deserves a ridiculously sincere celebration today?',
  ],
  [
    'The old script is requesting a rewrite, not a trial; audition a version of yourself who has learned something useful.',
    'Dismiss the imaginary tribunal of former mistakes; review the evidence, take responsibility and permit a new episode.',
    'What new role would you audition for tomorrow?',
  ],
  [
    'The orchestra of your completed work deserves a final bow; let the applause be real even if it comes from you.',
    'The last puzzle piece is not a moral test; finish what matters or give yourself permission to change the picture.',
    'Which finished circle deserves a peculiar little ceremony?',
  ],
]

const NOCTURNE_MINORS: MinorVoices = {
  sparks: [
    [
      'Protect the first ember of desire from the demand that it become a bonfire immediately.',
      'A smothered flame may need space, not another frantic attempt to ignite it.',
    ],
    [
      'Two routes stand in the firelight; consider what you are willing to leave behind.',
      'The prospect of an unknown road has made the familiar room seem safer than it is.',
    ],
    [
      'Your intention has traveled beyond the first threshold; watch patiently for the returning signal.',
      'A distant ambition may be stalled because its foundation cannot yet carry the weight.',
    ],
    [
      'Make a sanctuary for shared joy; let the threshold welcome those who helped build it.',
      'A celebration may hide an unsettled foundation; notice which bonds need tending.',
    ],
    [
      'Several competing fires illuminate different priorities; disagreement need not destroy the room.',
      'Avoided friction can smolder quietly; choose a careful conversation rather than another contest.',
    ],
    [
      'Accept the recognition earned by your effort without mistaking applause for your worth.',
      'A lack of recognition need not extinguish work that still has meaning for you.',
    ],
    [
      'Guard the flame that matters without treating every visitor as a threat.',
      'Constant defense has exhausted your reserves; reconsider which battles are actually yours.',
    ],
    [
      'Events are moving swiftly; communicate before the opportunity passes through the doorway.',
      'Haste may be scattering the sparks; pause long enough to understand the message.',
    ],
    [
      'Your scars show where persistence has mattered; protect your strength for the final stretch.',
      'Vigilance has become a burden; distinguish necessary protection from fear of everything.',
    ],
    [
      'The load has grown heavier than its purpose; name the responsibility before carrying it further.',
      'Release the burdens taken on merely to prove you could endure them.',
    ],
    [
      'A curious spark asks you to experiment without demanding mastery on the first attempt.',
      'Restless curiosity has scattered your attention; choose one small experiment to complete.',
    ],
    [
      'Let the fire of conviction illuminate a direction, rather than consume the ground beneath you.',
      'Impulsive pursuit can turn a promising journey into another place to become lost.',
    ],
    [
      'Quiet confidence warms others without needing to outshine them; trust your creative presence.',
      'Comparison can chill the very confidence that once sustained you; protect your own flame.',
    ],
    [
      'Lead with vision and restraint; the fire you tend should warm those near you.',
      'Authority without patience burns through trust; step back before making another demand.',
    ],
  ],
  currents: [
    [
      'An open vessel invites a new feeling; allow it to exist without demanding an explanation.',
      'A guarded heart may need replenishment before it can welcome another current.',
    ],
    [
      'Two vessels exchange water freely; connection asks for reciprocity rather than surrender.',
      'Unequal exchange has altered the balance; speak honestly about what you need.',
    ],
    [
      'Shared joy offers shelter from isolation; let trusted companions witness your ordinary pleasures.',
      'A crowded room can still feel lonely; seek connection that welcomes your true presence.',
    ],
    [
      'Look at the offered cup before concluding that nothing in the room can nourish you.',
      'A long withdrawal may be loosening; consider the smallest invitation you can accept.',
    ],
    [
      'Acknowledge what spilled without forgetting what still stands within reach.',
      'Grief can change shape; you may be ready to notice what remains.',
    ],
    [
      'Memory can be a lantern when held gently rather than a place to live forever.',
      'An idealized past can prevent the present from becoming a life of its own.',
    ],
    [
      'Many reflections shimmer on the water; test desire against what can actually be chosen.',
      'The mist of possibilities may be clearing; decide which imagined path deserves action.',
    ],
    [
      'Leaving an empty vessel behind can be a deliberate act of self-respect.',
      'Fear of the unfamiliar may keep you returning to a place that no longer nourishes you.',
    ],
    [
      'Satisfaction can be savored without asking the moment to last forever.',
      'A wish fulfilled may still feel hollow; examine what you hoped it would repair.',
    ],
    [
      'Belonging is built from small acts of trust; cherish the connections that permit your full self.',
      'An ideal of harmony may conceal tensions that deserve honest and compassionate attention.',
    ],
    [
      'Receive the delicate message of a feeling before deciding what it means.',
      'Sensitivity can become a tide of guesses; name what you know and what you imagine.',
    ],
    [
      'Follow the invitation of your heart while keeping a lantern for your judgment.',
      'An idealized promise may obscure the person or situation standing before you.',
    ],
    [
      'Compassion is a well, not an obligation to drown in the needs of others.',
      'An overflowing vessel needs a boundary; tend your own feelings before absorbing more.',
    ],
    [
      'Let feeling and judgment share the same vessel; maturity holds both without denial.',
      'Suppressed emotion may emerge as control; admit the feeling before choosing how to act.',
    ],
  ],
  breezes: [
    [
      'A clear thought cuts through the fog; handle the truth with care rather than cruelty.',
      'Confusion may be masquerading as certainty; examine the facts before sharpening your argument.',
    ],
    [
      'Two blades crossed before a decision invite stillness, but not permanent refusal.',
      'The blindfold can be lifted in stages; seek enough information to make a defensible choice.',
    ],
    [
      'Painful truth deserves acknowledgment; do not mistake suffering for a judgment of your worth.',
      'A wound can be tended without reopening it for every passing thought.',
    ],
    [
      'Rest is part of discernment; the quiet chamber gives your thinking room to recover.',
      'An unrested mind may call exhaustion urgency; return to the world at a manageable pace.',
    ],
    [
      'A victory that leaves others wounded deserves examination before it is celebrated.',
      'An old conflict may be ready for repair; distinguish accountability from endless punishment.',
    ],
    [
      'Cross the difficult water at a sustainable pace; you need not abandon every memory to move.',
      'Unresolved burdens can travel with you; name the one that keeps pulling you backward.',
    ],
    [
      'A hidden strategy deserves ethical scrutiny; discretion is not the same as deception.',
      'A secret can become heavier than the truth; consider what honesty could safely release.',
    ],
    [
      'The apparent enclosure may contain a passage you have not yet noticed.',
      'Recognition of a limiting belief creates room for a different movement.',
    ],
    [
      'Worry can populate a dark room with imagined outcomes; seek evidence and compassionate support.',
      'The grip of rumination may loosen when the concern is spoken rather than carried alone.',
    ],
    [
      'An exhausted chapter has reached its limit; resist the demand to continue merely through habit.',
      'Recovery begins with acknowledging what ended; allow the next step to be very small.',
    ],
    [
      'Observe carefully and question what you hear; curiosity need not become surveillance.',
      'Words can outrun understanding; verify the claim before repeating or acting on it.',
    ],
    [
      'Decisive action requires a clear target and attention to who might be affected.',
      'Speed without discernment can cut through the wrong thing; reconsider the direction.',
    ],
    [
      'Clear judgment can coexist with compassion; draw a boundary without making contempt your refuge.',
      'A sharp defense may conceal hurt; distinguish honesty from the wish to wound.',
    ],
    [
      'Reason is a useful instrument when wielded fairly; listen before rendering judgment.',
      'A claim of rationality can conceal a desire for control; examine your own assumptions.',
    ],
  ],
  cogs: [
    [
      'A tangible opportunity has entered your hands; consider how to nurture it with patience.',
      'A missed opening or uncertain resource asks for practical reassessment rather than self-blame.',
    ],
    [
      'Balance the obligations you actually hold; no one can carry every weight indefinitely.',
      'The juggling has become unsustainable; name the task you can set down or simplify.',
    ],
    [
      'Craft is made stronger by collaboration; honor the specific contribution each hand offers.',
      'Isolation or unclear standards may be weakening the work; seek constructive assistance.',
    ],
    [
      'Security is a legitimate need, but a locked chest cannot sustain every living purpose.',
      'Fear of scarcity may be gripping resources too tightly; examine what is genuinely needed.',
    ],
    [
      'Hardship can feel isolating; look for practical assistance instead of bearing the cold alone.',
      'A path toward stability may be opening; allow yourself to accept available help.',
    ],
    [
      'Give and receive with attention to dignity; unequal power can hide inside generosity.',
      'An exchange may have become conditional or unequal; clarify the terms before agreeing again.',
    ],
    [
      'Step back from the unfinished work and assess whether the investment still makes sense.',
      'Impatience can conceal an unproductive commitment; review the effort before adding more.',
    ],
    [
      'Patient repetition gives your skill substance; the quiet work matters without an audience.',
      'Perfectionism or fatigue may be hollowing out the craft; restore a manageable rhythm.',
    ],
    [
      'Enjoy the shelter created by your own effort without denying the help that made it possible.',
      'Independence can become a burden when you refuse support you genuinely need.',
    ],
    [
      'Consider the structures that support a lasting home or shared inheritance.',
      'A legacy is not only possessions; examine the obligations and values you wish to preserve.',
    ],
    [
      'A practical beginning deserves attention, study and a willingness to make mistakes.',
      'A stalled lesson asks for a smaller commitment and a clearer next step.',
    ],
    [
      'Reliability is a quiet form of care; steady effort creates room for others to trust you.',
      'Routine can become a hiding place; review the purpose behind your repeated actions.',
    ],
    [
      'Nurture the material conditions of life with tenderness and realistic limits.',
      'Care for others may be consuming your own resources; make replenishment a practical priority.',
    ],
    [
      'Stewardship asks that resources serve a lasting purpose rather than a display of control.',
      'Possession cannot substitute for security; examine how your decisions affect those around you.',
    ],
  ],
}

const REBEL_MINORS: MinorVoices = {
  sparks: [
    [
      'A tiny firework of inspiration wants a real workspace; give the idea somewhere to make a beautiful mess.',
      'Your creative volcano may be on a municipal coffee break; stop demanding an eruption on schedule.',
    ],
    [
      'Your map contains two promising squiggles; choose an adventure that deserves actual boots.',
      'The familiar couch is pretending to be a strategic command center; consider a manageable expedition.',
    ],
    [
      'Your imaginative message in a bottle has left the harbor; keep building while it travels.',
      'The expedition may need better provisions; adjust the plan rather than blaming the horizon.',
    ],
    [
      'Throw a small festival for the people and places that make your work feel like home.',
      'The party decorations cannot repair a wobbly floor; address the foundation before the next celebration.',
    ],
    [
      'An orchestra of competing trumpets could make music if someone suggests a shared tempo.',
      'The debate has started eating its own scenery; propose an honest conversation instead of another performance.',
    ],
    [
      'Accept your ribbon for work well done, even if the awards ceremony is a private dance.',
      'Applause is not a renewable fuel source; remember what made the undertaking meaningful before the reviews.',
    ],
    [
      'Your little flame deserves a fence, not an army; defend the project without declaring everyone an enemy.',
      'Your imaginary fortress is consuming the entire budget of your energy; pick the boundary that matters.',
    ],
    [
      'The cosmic post office has suddenly cleared its backlog; answer the opportunity before inventing twelve extra errands.',
      'A dozen shooting stars have collided with your calendar; slow the traffic long enough to read the signs.',
    ],
    [
      'Your dents are evidence of an interesting expedition; conserve enough fuel for the final maneuver.',
      'Even the universe would benefit from a scheduled maintenance day; retire the unnecessary alarms.',
    ],
    [
      'Your backpack has acquired a second backpack; conduct a cheerful inventory of whose responsibilities you are carrying.',
      'Donate one imaginary trophy for overwork and remove its corresponding burden from your calendar.',
    ],
    [
      'A fledgling idea is wearing enormous goggles; allow it to learn by making a harmless experiment.',
      'The curiosity parade keeps changing routes; pick one float and follow it to its destination.',
    ],
    [
      'The adventure motorcycle is fueled and ready; check the map, then let enthusiasm have a road.',
      'Your enthusiasm has jumped the queue for judgment; brake before volunteering for an impossible expedition.',
    ],
    [
      "Be the lighthouse of your own delightful creative weirdness; confidence need not dim anyone else's lamp.",
      "Someone else's dazzling fireworks have become your measuring stick; put the ruler away and make your own.",
    ],
    [
      'Your grand creative circus needs a thoughtful ringmaster; lead with room for every collaborator to shine.',
      'The visionary has accidentally become the dictator of the craft table; invite someone else to hold the scissors.',
    ],
  ],
  currents: [
    [
      'A fresh feeling has arrived in a very small spaceship; give it a landing pad without demanding a manifesto.',
      'Your emotional fountain may need its own maintenance crew; refill the vessel before hosting another parade.',
    ],
    [
      'Two peculiar planets have discovered a shared orbit; enjoy the connection without sacrificing either atmosphere.',
      'Your emotional duet has one microphone and two singers; renegotiate the arrangement before the chorus.',
    ],
    [
      'Call a tiny congress of delightful people; shared joy is a surprisingly effective rebellion against isolation.',
      'The party playlist cannot substitute for belonging; seek the people with whom you can stop performing.',
    ],
    [
      'An overlooked invitation is quietly waving from the corner; investigate before declaring the room permanently boring.',
      'The inner hermit is peeking through the curtains; try a small excursion without promising a whole festival.',
    ],
    [
      'Some cups have overturned, but the inventory includes unexpected survivors; let sadness and possibility share the table.',
      'The grief museum may be opening a new wing for memories you can hold without being trapped there.',
    ],
    [
      'Your nostalgia machine has found a charming recording; borrow its warmth without moving back into the recording studio.',
      'The past is a marvelous postcard and a questionable landlord; choose a present-day address for your hopes.',
    ],
    [
      'Seven fantastical vending machines promise incompatible treats; decide what you actually want before spending your attention.',
      'Your imaginary menu has become a thousand pages long; choose one nourishing option and close the booklet.',
    ],
    [
      'An empty emotional banquet hall may deserve a graceful exit; seek the nourishment missing from the old menu.',
      'The familiar shoreline keeps calling you back; ask whether its comforts still outweigh the adventure beyond it.',
    ],
    [
      'Your wish has put on celebratory shoes; enjoy its ordinary pleasures before commissioning an enormous monument.',
      'A satisfied appetite is not the same as a satisfied soul; investigate what your wish was really trying to feed.',
    ],
    [
      'The constellation of belonging is made from real human lights; thank the people who help it shine.',
      'The perfect-family postcard may be concealing inconvenient weather; make room for real feelings instead of the photograph.',
    ],
    [
      'A tender idea has appeared in a strange little envelope; read it before deciding it must become a masterpiece.',
      'Your feelings are producing experimental films without a fact checker; separate the imagery from the evidence.',
    ],
    [
      'Let romance have its magnificent cape, but give practical judgment a seat on the spaceship too.',
      'An imagined love story is not a contract signed by reality; meet the person outside the screenplay.',
    ],
    [
      'Your empathy is a beautiful antenna, not an obligation to receive every station at maximum volume.',
      "The emotional radio has absorbed other people's static; adjust the dial toward your own needs.",
    ],
    [
      'Imagine a diplomat whose briefcase contains compassion and a sturdy compass; let feelings inform your judgment without commanding it.',
      'Your emotional government may be issuing executive orders without consulting the citizens; identify the feeling before acting.',
    ],
  ],
  breezes: [
    [
      'A new thought has cut a window through the wallpaper; use the clarity to see rather than wound.',
      'A brilliant-looking argument might be made of fog; check the facts before giving it a megaphone.',
    ],
    [
      'Two rival ideas are staging a debate behind a blindfold; collect enough evidence to let the discussion move.',
      'Your indecision has become a very fancy revolving door; pick one small reversible step through it.',
    ],
    [
      'A sharp truth has punctured the decorative balloon; honor the sadness without treating it as your entire identity.',
      'Give the aching heart a repair kit rather than an endless rerun of the painful scene.',
    ],
    [
      'Your brain is requesting a celestial library card for silence; let rest become an actual appointment.',
      'The mental hamster has unionized; shorten the work shift and permit an unproductive stretch of quiet.',
    ],
    [
      "Winning an argument at the cost of everyone else's dignity is a peculiar trophy; inspect what the victory purchased.",
      'The old argument is still sending invoices; decide whether a sincere repair could settle some of the account.',
    ],
    [
      'Your thoughts are boarding a modest ferry away from the storm; carry only the luggage you genuinely need.',
      'The mental suitcase contains an old argument that keeps exceeding the weight limit; examine whether it still belongs.',
    ],
    [
      'Your clever strategy deserves an ethical inspection; ingenious is not automatically kind or honest.',
      'The secret agent costume is getting uncomfortable; consider whether a direct conversation would serve you better.',
    ],
    [
      'Your imaginary walls might contain a doorway disguised as an assumption; inspect the architecture before declaring yourself trapped.',
      'A limiting thought has misplaced its crown; experiment with a little more freedom than it used to permit.',
    ],
    [
      'The midnight imagination is running a horror-film marathon; bring a reality check and a kind companion to the screening.',
      'The worry machine need not be serviced by you alone; share the concern with somebody who can help.',
    ],
    [
      'The exhausted storyline has reached its final credits; you may step outside without defending the sequel.',
      'The theater is sweeping up after a difficult show; recovery can begin with a very modest new scene.',
    ],
    [
      'Your curiosity is an excellent antenna; use it to ask better questions instead of collecting unreliable transmissions.',
      'The gossip satellite is broadcasting without verification; check its sources before sharing the signal.',
    ],
    [
      'An urgent idea has strapped on rocket skates; give it a destination and an awareness of fellow pedestrians.',
      'Your argument has accelerated past its evidence; apply the brakes before the next dramatic announcement.',
    ],
    [
      'A discerning mind can wield its scissors without cutting every nearby friendship; choose the boundary with care.',
      'The protective wit may have turned into a barbed fence; let honesty travel without the unnecessary thorns.',
    ],
    [
      'Your inner scientist and philosopher can share a laboratory; invite evidence, fairness and dissent into the experiment.',
      'The logic costume does not make every decision objective; inspect the assumptions hiding behind the impressive vocabulary.',
    ],
  ],
  cogs: [
    [
      'A small tangible opportunity is holding a shovel; plant it somewhere real instead of describing the future garden.',
      'An opportunity has missed its bus or needs a revised route; review the practical details without issuing a cosmic indictment.',
    ],
    [
      'Your obligations are juggling themselves in a very ambitious circus; choose a rhythm that leaves you time to breathe.',
      'The juggling act has become an inventory problem; put one ball down before adding another spectacular object.',
    ],
    [
      'Your workshop has room for a tiny collective of ingenious hands; give each contribution its proper credit.',
      'The collaboration has become a jam session with no shared key; agree on standards and listen to the other musicians.',
    ],
    [
      'Your treasure chest can protect resources without becoming an apartment; make security serve the life you actually live.',
      'The scarcity goblin is holding an emergency meeting; check the real numbers before endorsing its proposed lockdown.',
    ],
    [
      'A rough financial or material season is not a personal failure; locate a real source of assistance rather than romanticizing hardship.',
      'A nearby door may be opening toward practical support; accept the invitation without requiring yourself to earn suffering points.',
    ],
    [
      'Generosity can be a remarkably elegant circuit; make sure the current flows in both directions without hidden conditions.',
      'The gift has acquired a suspiciously elaborate invoice; clarify the exchange before agreeing to its invisible fine print.',
    ],
    [
      'Your investment garden deserves an honest inspection; count actual shoots rather than watering every patch out of loyalty.',
      'The stubborn garden plot may be eating your entire watering can; reassess what deserves another season of effort.',
    ],
    [
      'Become an apprentice to the wonderfully unglamorous craft of repetition; small improvements accumulate into surprising competence.',
      'The perfection machine is swallowing the pleasure of the work; choose a useful standard and finish something imperfect.',
    ],
    [
      'Your independent little planet has grown a garden; enjoy what your effort made while honoring the wider solar system.',
      'Self-sufficiency is a fine tool and a poor prison; invite practical support into the workshop when it would help.',
    ],
    [
      'Build a legacy that future inhabitants would actually enjoy; resources matter most when they sustain living relationships.',
      'The inheritance spreadsheet cannot measure every kind of wealth; investigate which obligations are worth carrying forward.',
    ],
    [
      'An opportunity has arrived wearing apprentice goggles; study the practical details and give beginnerhood a legitimate chair.',
      'The lesson plan is gathering dust under a magnificent stack of intentions; begin with a tiny piece of work.',
    ],
    [
      'Your faithful little tractor is not glamorous but it gets the field tended; reliable progress deserves its own celebration.',
      'The routine has started marching in circles; give the dependable tractor a destination that still matters.',
    ],
    [
      'Become the practical magician of comfortable conditions; make resources support rest, creativity and actual daily needs.',
      'Your care operation may be distributing supplies from an empty warehouse; replenish yourself before opening another department.',
    ],
    [
      'Treat wealth and competence as instruments of stewardship; design a system in which other people can flourish too.',
      'The throne has become a storage facility for possessions; decide whether the collection is serving the kingdom or ruling it.',
    ],
  ],
}

const NOCTURNE_FRAMES: Record<OraclePositionId, string> = {
  today: 'Tonight the lantern illuminates {card}.',
  past: 'Behind the threshold stands {card}.',
  present: 'At the center of the chamber is {card}.',
  future: 'Beyond the next doorway waits {card}.',
  heart: 'At the hidden root of this question is {card}.',
  help: 'Your quiet ally here is {card}.',
  hinder: 'What obscures the path is {card}.',
  ground: 'Your footing in the shadows is {card}.',
  next: 'The next step brings you to {card}.',
}

const REBEL_FRAMES: Record<OraclePositionId, string> = {
  today: 'Your daily cosmic bulletin features {card}.',
  past: 'From the archives of your improbable adventure comes {card}.',
  present: 'Center stage in the current episode is {card}.',
  future: 'The next experimental chapter introduces {card}.',
  heart: 'At the engine of this peculiar invention is {card}.',
  help: 'Your unexpected co-conspirator is {card}.',
  hinder: 'The malfunctioning prop in this scene is {card}.',
  ground: 'Your launchpad for the experiment is {card}.',
  next: 'Your next imaginative field assignment involves {card}.',
}

const SUIT_DOMAIN: Record<OracleSuit, string> = {
  sparks: 'creative ambition',
  currents: 'emotional connections',
  breezes: 'thoughts and words',
  cogs: 'work and resources',
}

const RANK_QUESTIONS = [
  'What new possibility',
  'What choice',
  'What collaboration',
  'What place of stability',
  'What honest challenge',
  'What exchange',
  'What commitment',
  'What practice',
  'What quiet achievement',
  'What conclusion',
  'What question',
  'What adventure',
  'What act of care',
  'What responsibility',
]

const ENERGIES: Record<string, readonly [string, string]> = {
  begin: ['the first ember', 'an unauthorized beginning'],
  build: ['the patient craft', 'a laboratory of invention'],
  hold: ['the quiet boundary', 'a very useful anchor'],
  flow: ['the moving current', 'a river of possibilities'],
  shift: ['the turning passage', 'a glorious plot revision'],
  end: ['the closing circle', 'a tiny closing ceremony'],
  open: ['the wider horizon', 'a window in the impossible'],
}

function createContent(
  mode: 'nocturne' | 'rebel',
  major: readonly MajorVoice[],
  minor: MinorVoices,
  frames: Record<OraclePositionId, string>,
  openings: OracleContent['openings'],
  closings: OracleContent['closings'],
  specialPairs: OracleContent['specialPairs'],
): OracleContent {
  const nocturne = mode === 'nocturne'
  const cardText: NonNullable<OracleContent['cardText']> = {}
  const positionText: OracleContent['positionText'] = {}
  const uprightTail = nocturne
    ? 'Let this be a question to sit with, rather than a verdict you must obey.'
    : 'Try one small experiment in the real world and give the outcome permission to surprise you.'
  const reversedTail = nocturne
    ? 'Observe the pattern with care, and choose one action that leaves you room to breathe.'
    : 'Change one manageable detail of the experiment instead of declaring the entire universe a failure.'
  for (const card of ORACLE_CARDS) {
    const majorVoice = card.arcana === 'major' ? major[card.order] : undefined
    const minorVoice = card.suit ? minor[card.suit][card.order - 1] : undefined
    const voice = majorVoice ?? minorVoice
    if (!voice) throw new Error('Missing authored voice for ' + card.id)
    const domain = card.suit ? SUIT_DOMAIN[card.suit] : 'your life'
    const question =
      majorVoice?.[2] ??
      (nocturne
        ? `${RANK_QUESTIONS[card.order - 1]} deserves reflection in your ${domain}?`
        : `${RANK_QUESTIONS[card.order - 1]} could you reinvent in your ${domain}?`)
    const upright = `${voice[0]} ${uprightTail}`
    const reversed = `${voice[1]} ${reversedTail}`
    cardText[card.id] = { upright, reversed, prompt: question }
    if (card.arcana !== 'major') continue
    for (const [key, frame] of Object.entries(frames)) {
      const position = key as OraclePositionId
      const passages = (positionText[position] ??= {})
      passages[card.id] = {
        upright: `${frame.replace('{card}', card.title)} ${upright}`,
        reversed: `${frame.replace('{card}', card.title + ' (reversed)')} ${reversed}`,
      }
    }
  }
  const energyPairs = Object.fromEntries(
    Object.keys(ORACLE_CONTENT.energyPairs).map((key) => {
      const [pair, orientation] = key.split(':')
      const [a, b] = (pair ?? '').split('|')
      const left = ENERGIES[a ?? '']?.[nocturne ? 0 : 1] ?? 'change'
      const right = ENERGIES[b ?? '']?.[nocturne ? 0 : 1] ?? 'change'
      const text = nocturne
        ? orientation === 'echo'
          ? `Listen closely: ${left} meets ${right}. Notice what becomes clearer when you consider them together.`
          : `In the shadows, ${left} and ${right} ask different things. Give both room before choosing your next step.`
        : orientation === 'echo'
          ? `Today the cosmic workshop is combining ${left} with ${right}. Test the unlikely partnership in a small, delightful way.`
          : `The experimental duet of ${left} and ${right} has hit a surprising chord. Try a different arrangement rather than silencing either instrument.`
      return [key, text]
    }),
  )
  return {
    openings,
    closings,
    positionText,
    positionFrames: frames,
    cardText,
    energyPairs,
    specialPairs,
  }
}

export const NOCTURNE_TONE: OracleReaderTone = {
  name: 'Nocturne',
  title: 'the Keeper of Shadows',
  tagline: 'Even the dark has its own kind of clarity.',
  intro:
    'I am Nocturne. I read what the daylight overlooks: the boundary, the quiet fear, the truth waiting beneath the surface. Nothing here is a sentence; you choose what to carry.',
  content: createContent(
    'nocturne',
    NOCTURNE_MAJORS,
    NOCTURNE_MINORS,
    NOCTURNE_FRAMES,
    {
      one: [
        'One lantern, one card. Let the quiet reveal what the noise has hidden.',
        'There is no need to rush through the twilight. Here is a single image to contemplate.',
        'The chamber is still. Let this card be a mirror, not an omen.',
      ],
      three: [
        'Three doorways stand before us: what you carried in, what holds you now, and what may open.',
        'Let us follow the thread through the past, the present and the threshold ahead.',
        'Three lights in the dark; attend to the space between them as well as what they illuminate.',
      ],
      five: [
        'Five cards surround the question. We will look carefully at the hidden root, the ally, the obstacle, the ground and the next step.',
        'The question has many chambers. Let us enter them without judgment.',
        'Five lanterns offer five perspectives. You need not believe any of them to find something worth examining.',
      ],
    },
    {
      one: [
        'Keep the lantern nearby; let the question settle without forcing an answer.',
        'Leave the chamber with one honest observation.',
        'The shadow is not a verdict. Carry only what helps.',
      ],
      three: [
        'You are not required to repeat the pattern you have noticed.',
        'The threshold is yours to cross or leave closed.',
        'Let the truth you discovered remain gentle enough to live with.',
      ],
      five: [
        'Choose the action that gives you more room to live.',
        'The shadows have spoken in possibilities; your decisions remain your own.',
        'Gather the useful fragments and let the rest return to the night.',
      ],
    },
    {
      'the-night-sky-bot|the-short-circuit':
        'When a structure cracks, a single star can be enough to find your footing.',
      'the-gentle-giant|the-tangle':
        'The knot loosens under compassion, not another tightening of the fist.',
      'the-lantern-bearer|the-quiet-archivist':
        'Two quiet chambers invite a deliberate retreat from other voices.',
      'the-mender|the-shedding':
        'Release and repair are compatible. You can let go without denying what was meaningful.',
    },
  ),
}

export const COSMIC_REBEL_TONE: OracleReaderTone = {
  name: 'The Cosmic Rebel',
  title: 'the Astral Contrarian',
  tagline: 'Question the script. Invite the improbable.',
  intro:
    'Welcome to my unauthorized observatory, where imagination is a laboratory and the cards are provocations, not predictions. Let us find one wonderfully odd idea worth testing.',
  content: createContent(
    'rebel',
    REBEL_MAJORS,
    REBEL_MINORS,
    REBEL_FRAMES,
    {
      one: [
        'One illustrated postcard from the imaginary department of cosmic possibilities has arrived. Open it with curiosity.',
        'Your day has been assigned a small experiment, courtesy of absolutely no celestial bureaucracy.',
        'One card enters the laboratory; let us see what unexpected question it produces.',
      ],
      three: [
        'Past, present and future have formed an experimental band. Let us hear what their first rehearsal sounds like.',
        'Three curious exhibits from the museum of your possible adventures await inspection.',
        'Time has delivered a trilogy of provocative little pictures; you are the director, not the script.',
      ],
      five: [
        'Five cards have assembled a committee of improbable collaborators. Their job is to question the question.',
        'Welcome to the five-part cosmic field experiment. We are collecting possibilities, not issuing prophecies.',
        'Five windows in the imaginary observatory are open. Lean out and investigate the unexpected weather.',
      ],
    },
    {
      one: [
        'Give your favorite idea a tiny field test and see what happens.',
        'Consider yourself licensed to experiment with the delightful alternative.',
        'Keep the useful provocation; recycle the rest into imaginary confetti.',
      ],
      three: [
        'Your next chapter is open to creative editing, including radical revisions.',
        'Take the strange useful possibility and leave the celestial paperwork behind.',
        'The experiment is yours; the universe does not get a veto.',
      ],
      five: [
        'Choose one delightfully practical experiment from this peculiar constellation.',
        'The imaginary observatory is closing for snacks; your real life remains open for invention.',
        'No committee can determine your next move. Consider what feels both surprising and useful.',
      ],
    },
    {
      'the-night-sky-bot|the-short-circuit':
        'The collapsing stage set has revealed an actual constellation. Consider the design opportunity before repainting the scenery.',
      'the-gentle-giant|the-tangle':
        'The gentle giant has confiscated the gremlin’s megaphone. A little kindness may be the most radical technology here.',
      'the-newly-woken|the-whole-world':
        'The grand finale and the pilot episode are sharing a dressing room. Celebrate the ending, then invent a beginning.',
      'the-mender|the-two-bots':
        'Invite collaboration to the repair workshop; the invention may be stronger for having more than one pair of hands.',
    },
  ),
}
