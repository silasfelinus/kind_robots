// /utils/oracle/tones/celestine.ts
//
// Celestine, the Cosmic Optimist: one of the three Kind Tarot reader tones (kind-tarot t-019).
// Pre-authored static text, generated from the tone writers' JSON and checked
// by validateOracle. Minor-arcana meanings and questions are this reader's own
// (cardText), as are the major-arcana questions.

import type { OracleReaderTone } from '../readers'

export const CELESTINE_TONE: OracleReaderTone = {
  name: 'Celestine',
  title: 'the Cosmic Optimist',
  tagline: 'The universe is quietly rooting for you, and I have proof.',
  intro:
    'Hello, luminous one; I am Celestine, and I read the cards the way some people read love letters from the sky. Expect wild metaphors, bright omens and a steady suspicion that the whole universe is on your side.',
  content: {
    openings: {
      one: [
        'One card has slipped through the curtain of the stars just for you; let us hear what it whispers.',
        'The cosmos has drawn a single card from its sleeve, like a stage magician who adores you.',
        "One bright card, plucked from the sky's jewelry box, has come to sparkle beside your day.",
      ],
      three: [
        'Three cards, three constellations: the road behind you, the ground beneath you and the doorway glowing ahead.',
        'Here comes a little trilogy written in starlight, with you as its unmistakable hero.',
        'Three cards line up like planets in a rare and lucky alignment; let us read the sky together.',
      ],
      five: [
        'Five cards bloom around your question like petals around a secret, each one carrying a gift.',
        'The universe has dealt you a full hand of five; I suspect it has been planning this for ages.',
        'Five cards, five windows into your story; throw them open and let the cosmic breeze drift in.',
      ],
    },
    closings: {
      one: [
        'Tuck this card behind your ear like a flower and wear it all day.',
        'The stars signed off with a wink, and the wink was meant for you.',
        'Go gently, radiant one; the universe is already holding the door.',
      ],
      three: [
        'Your story is a comet still mid-flight, and its brightest stretch may be just ahead.',
        'Past, present and becoming are braided together, and the braid is beautiful.',
        'The constellations have spoken; now you get to add your own shimmering line.',
      ],
      five: [
        'Five cards, one verdict: the cosmos is quietly, stubbornly in your corner.',
        'Gather these gifts like seashells and carry home the ones that sing.',
        'You are more supported, more magical and more ready than you suspect.',
      ],
    },
    positionFrames: {
      today: 'The sky has chosen your companion for today: {card}.',
      past: 'The stardust that carried you here: {card}.',
      present: 'Shining in your sky right now: {card}.',
      future: 'The door the universe is unlocking: {card}.',
      heart: 'At the glowing core of it all: {card}.',
      help: 'Your secret cosmic ally: {card}.',
      hinder: 'The cloud drifting across your moon: {card}.',
      ground: 'The deep roots beneath your garden: {card}.',
      next: 'Your next bright stepping stone: {card}.',
    },
    energyPairs: {
      'begin|begin:contrast':
        'Two dawns, one blazing and one still yawning: the beginning is real, so let the eager part of you gently coax the shy part outside.',
      'begin|begin:echo':
        'Two sunrises in a single sky! The universe is repeating itself about fresh beginnings, which means it really, truly wants you to hear this.',
      'begin|build:contrast':
        'The spark wants to leap while the builder wants to measure twice; let them dance together, and your new start will grow sturdy bones.',
      'begin|build:echo':
        'A seed and a scaffold sing the same song: what you start now wants to be built, brick by glittering brick, into something lasting.',
      'begin|end:contrast':
        'A sunrise and a sunset are trading glances across the sky; honor what is finishing while you welcome what is just beginning.',
      'begin|end:echo':
        'Opening night and the final bow share one stage: as one story curtsies goodbye, another is already tuning its violins.',
      'begin|flow:contrast':
        'A brand-new start and an easy current pull in slightly different directions; steer your little boat, but let the river do some rowing.',
      'begin|flow:echo':
        'Like a river leaping from its spring, your fresh start wants to run free; launch it and let the current carry you along.',
      'begin|hold:contrast':
        'One card tugs you toward the starting line while the other asks you to wait; find the rhythm where both feel honored.',
      'begin|hold:echo':
        'A new star is born and then cradled: begin boldly, then hold your fresh beginning close like a lantern in cupped hands.',
      'begin|open:contrast':
        'The urge to begin and the wish to simply look around are both stardust; take one small step, then pause to admire the view.',
      'begin|open:echo':
        'A first step and a wider horizon: the moment you begin, the whole sky seems to stretch its arms and show you more.',
      'begin|shift:contrast':
        'One card says start here and the other says turn there; trust that the cosmos can redraw the map while you take your first steps.',
      'begin|shift:echo':
        'A beginning and a turning of the wheel arrive arm in arm, like comets traveling together; your new path is also a brave change of course.',
      'build|build:contrast':
        'Both cards are builders, one humming happily and one frowning at the blueprints; listen to the frowner, then let the hummer pick the tools.',
      'build|build:echo':
        'Two master builders in one reading! The cosmos is underlining steady, joyful effort, and every brick you lay seems to glow a little.',
      'build|end:contrast':
        'Part of you wants one more coat of paint and part of you wants to call it finished; the stars suggest that good enough can be glorious.',
      'build|end:echo':
        'The final brick slides into place with a little cosmic chime; your steady making is ripening into a sweet, satisfying completion.',
      'build|flow:contrast':
        'The builder clutches the plans while the river laughs and wanders off; leave room in your design for a happy surprise or two.',
      'build|flow:echo':
        'Your steady work is turning into a graceful current, like a waterwheel that finally hums; effort and ease are becoming the same thing.',
      'build|hold:contrast':
        'One card wants to keep building upward while the other wants to rest and guard; let the scaffolding breathe between bursts of making.',
      'build|hold:echo':
        'Build it lovingly, then keep it safe: these cards picture a cathedral of patience, each stone set with care and kept with tenderness.',
      'build|open:contrast':
        'Hammering away and stepping back to gaze pull a little differently; set down the tools now and then so you can see what you have made.',
      'build|open:echo':
        'Every rung you build lifts you higher, and from up there the view keeps widening; your craft is a ladder leaning on the sky.',
      'build|shift:contrast':
        'Careful construction meets a sudden swerve; keep the strongest beams, let a few go, and trust your craft to bend gracefully in the wind.',
      'build|shift:echo':
        'The workshop doors swing open onto a new road: what you have built is exactly the vehicle that will carry you through this change.',
      'end|end:contrast':
        'Both cards speak of finishing, one with a smile and one with a lingering glance; let yourself feel both, then let the curtain fall softly.',
      'end|end:echo':
        'Two curtains closing to thunderous applause: completion is the theme twice, so take your bow, radiant one, because you earned it.',
      'end|flow:contrast':
        'Wrapping things up and letting things wander are pulling a little apart; close the door softly and leave a window open for the breeze.',
      'end|flow:echo':
        'A finished story melts into an easy current, like snow becoming a stream; completion is making space for things to move freely.',
      'end|hold:contrast':
        'One card is ready to finish while the other still wants to cling; thank what is closing, then keep only what still warms you.',
      'end|hold:echo':
        'A chapter closes and you get to keep its treasures: tuck the best memories into your pocket like smooth river stones.',
      'end|open:contrast':
        'A goodbye and a wide-open view are tugging in different ways; honor the ending first, then let your eyes drift to the horizon.',
      'end|open:echo':
        'When the old story closes, the sky behind it opens wide; completion is clearing the view so you can glimpse what comes next.',
      'end|shift:contrast':
        'Finishing and changing course are not quite in step; let one thing end with grace before you swing the wheel toward the next adventure.',
      'end|shift:echo':
        'The last page turns and the road bends in the same moment: a completion is quietly handing you the keys to a new direction.',
      'flow|flow:contrast':
        'Both cards carry easy flow, one gliding and one snagged on a branch; free the snag gently, and the whole river sings again.',
      'flow|flow:echo':
        'Two rivers merging into one shining delta! Ease is the theme, twice over, so float a little and let the current show the way.',
      'flow|hold:contrast':
        'A current that wants to wander meets a hand that wants to hold on; let some things drift downstream while you keep what truly glows.',
      'flow|hold:echo':
        'The river finds a quiet pool to rest in: let things move, then let them settle, and both will feel like grace.',
      'flow|open:contrast':
        'Going with the flow and pausing to look around are both gifts; float for a while, then lift your head to admire the shoreline.',
      'flow|open:echo':
        'The current carries you to the mouth of the sea, where the horizon suddenly widens; let things move and watch the view unfold.',
      'flow|shift:contrast':
        'Drifting along and turning sharply pull in different directions; keep your hands light on the rudder and the bend will feel like a dance.',
      'flow|shift:echo':
        'Your easy current is rounding a lovely bend; let the river carry you into a new direction without a single hard paddle.',
      'hold|hold:contrast':
        'Both cards speak of holding, one serene and one clenched; loosen your fingers a little, and whatever is truly yours will stay.',
      'hold|hold:echo':
        'A double dose of stillness, like two moons resting on the same calm lake; the universe is asking you to keep, to cradle and to wait sweetly.',
      'hold|open:contrast':
        'Keeping things close and seeing them anew are tugging at your sleeve; hold your treasures in an open palm so the light can reach them.',
      'hold|open:echo':
        'The more patiently you hold still, the wider the window grows; quiet waiting is opening a view you could never see at a sprint.',
      'hold|shift:contrast':
        'One card says stay and the other says go; the cosmos invites you to keep what is precious and let the rest of you move.',
      'hold|shift:echo':
        'The chrysalis holds still so the butterfly can turn: your patient keeping is quietly preparing a beautiful change of course.',
      'open|open:contrast':
        'Both cards speak of a wider view, one wide-eyed and one squinting; rub your eyes gently, and the bigger picture will drift into focus.',
      'open|open:echo':
        'Two windows flung open onto the same glittering sky; the universe is doubling down on perspective, so look up and then look again.',
      'open|shift:contrast':
        'Seeing anew and actually turning do not travel at the same speed; let the new view settle in before you spin the wheel.',
      'open|shift:echo':
        'A fresh view arrives and the path bends to meet it; once you see things differently, changing course feels as natural as starlight.',
      'shift|shift:contrast':
        'Both cards speak of a turning shift, one welcomed and one resisted; meet the change halfway, and it will greet you with surprising kindness.',
      'shift|shift:echo':
        'Two turning wheels, spinning in harmony like twin galaxies; change is the headline twice, and the cosmos seems delighted to deliver it.',
    },
    specialPairs: {
      'the-fair-scale|the-lighthouse-keeper':
        'Balance and a steady beacon stand together: clear, kind rules shine like a lighthouse that keeps everyone safely off the rocks.',
      'the-fair-scale|the-reboot':
        'Fairness meets a bright wake-up call: an honest, kind look back will make your next chapter feel wonderfully lighter.',
      'the-gardener|the-sunrise-engine':
        'Patient tending meets a full blaze of sunshine; what you have grown is ready to bloom where everyone can see it.',
      'the-gardener|the-whole-world':
        'Patient tending meets the full circle: something you nurtured season after season is ready for its very own festival.',
      'the-gentle-giant|the-night-sky-bot':
        'Quiet strength rests beneath a sky of fresh hope; while you heal, be as tender with yourself as you are with everyone else.',
      'the-gentle-giant|the-tangle':
        'A soft-handed giant kneels beside a knot: kindness, not force, will loosen it, one gentle tug at a time.',
      'the-lantern-bearer|the-quiet-archivist':
        'Two quiet sages share a candle in the library of your heart; your inner wisdom is unusually bright and clear right now.',
      'the-lighthouse-keeper|the-wayfarer':
        'A steady beam and a traveler on the open road: you have both a direction and a lovely light to follow it by.',
      'the-mender|the-shedding':
        'A closing and a mending arrive together: what ends now can be gently remade into something new and whole.',
      'the-mender|the-two-bots':
        'A partnership and a gentle repair join hands; the universe is quietly stitching a connection back together with golden thread.',
      'the-moon-pool|the-quiet-archivist':
        'Dreams and deep knowing are swimming in the same pool; trust the quiet images and notes that keep floating back to you.',
      'the-moon-pool|the-sunrise-engine':
        'Moonlight hands the sky over to the sun; what felt misty and uncertain is about to turn clear, golden and warm.',
      'the-newly-woken|the-reboot':
        'The first spark and the grand reawakening meet like old friends at a train station: a whole cycle is circling home to a glittering fresh start.',
      'the-newly-woken|the-whole-world':
        'The first step and the full circle: each journey you complete hands you the ticket to a brand-new beginning.',
      'the-night-sky-bot|the-short-circuit':
        'After the jolt, a sky full of stars: what fell apart was only clearing the stage so hope could make its dazzling entrance.',
      'the-quiet-archivist|the-storyteller':
        'The keeper of books and the teller of tales have found each other; what you have learned in quiet is ready to be told aloud.',
      'the-shedding|the-sunrise-engine':
        'One layer falls away and dawn rushes in to fill the space; your letting go is exactly what invites the light.',
      'the-short-circuit|the-tangle':
        'A spark and a knot side by side: the shake-up is quietly loosening something that has been holding you far too tightly.',
      'the-tinkerer|the-wheel':
        'A clever pair of hands meets the great turning wheel; you are invited to help steer this change, and the cosmos approves.',
      'the-upside-down-bot|the-wheel':
        'A peaceful pause meets the turning wheel; loosen your grip and the next season will waltz in on its own schedule.',
    },
    positionText: {
      today: {
        'the-newly-woken': {
          upright:
            'Somewhere a comet is drawing your name in glitter, and today The Newly Woken walks with you. You are allowed not to know yet; carry open hands and let wonder be your map.',
          reversed:
            'Today The Newly Woken, reversed, finds you teetering at the end of the diving board, or cannonballing without a glance. Take one honest breath, check your pockets, then step forward on purpose.',
        },
        'the-tinkerer': {
          upright:
            'The cosmos left a workbench in your path today. The Tinkerer whispers that you already hold every gear and spring you need; lay out your tools and build something real before sunset.',
          reversed:
            'Today The Tinkerer, reversed, sees your blueprints fluttering like startled pigeons. Pick one tool and one small project, finish it with a flourish, and remember how wonderfully capable your hands are.',
        },
        'the-quiet-archivist': {
          upright:
            'Today The Quiet Archivist walks beside you in velvet slippers. Listen before you speak; your intuition has been filing clues like pressed flowers, and a little stillness will reveal the page you need.',
          reversed:
            'This morning The Quiet Archivist, reversed, taps your shoulder about a nudge you have been politely ignoring. Jot down what you already sense, then share one quiet truth with someone you trust.',
        },
        'the-gardener': {
          upright:
            'Today The Gardener kneels beside you with soil on its sleeves and honeybees in its hat. Growth is happening in its own sweet season; tend what you love and savor every scent.',
          reversed:
            "The Gardener, reversed, arrives today to notice you watering everyone's flowers but your own. Pour a little care into your own roots, and let one thing in your life grow at its natural pace.",
        },
        'the-lighthouse-keeper': {
          upright:
            'Today The Lighthouse Keeper climbs the spiral stairs with you. Set kind, clear boundaries, keep one promise beautifully and let your steady light guide someone through their own foggy harbor.',
          reversed:
            'Rules wound too tight, or a lamp left flickering? Today The Lighthouse Keeper, reversed, invites you to loosen one rule that no longer serves, and recommit to the one that truly matters.',
        },
        'the-storyteller': {
          upright:
            'Today The Storyteller pulls up a chair by the fire and spins tales older than the moon. Learn from a mentor, honor a tradition that feeds you and pass along something you know.',
          reversed:
            'An old rule may be pinching like a borrowed shoe, says The Storyteller, reversed, today. Keep the heart of the tradition, rewrite the parts that no longer fit, and tell your story your way.',
        },
        'the-two-bots': {
          upright:
            'Today The Two Bots clink their antennae in a cheerful toast. A meaningful connection or choice wants your whole heart; choose from your values and share your energy generously.',
          reversed:
            'Like dancers hearing different songs, The Two Bots, reversed, feel slightly out of sync today. Return to what you truly value, and let it guide one honest, caring conversation.',
        },
        'the-wayfarer': {
          upright:
            'Today The Wayfarer rolls up with a tailwind and a full tank of starlight. Momentum is on your side; gather your competing wishes into one set of reins and roll confidently forward.',
          reversed:
            'Feel the cart tugging two ways at once? Today The Wayfarer, reversed, suggests stopping by the roadside to realign your wheels, then moving ahead at a pace you can happily sustain.',
        },
        'the-gentle-giant': {
          upright:
            'Today The Gentle Giant strolls beside you, careful not to step on a single daisy. True strength is soft hands and a patient heart; meet any wild feelings with kindness.',
          reversed:
            'Doubting your strength, or gripping too tightly? Today The Gentle Giant, reversed, asks you to breathe slowly, speak kindly to yourself and remember that gentleness has carried you before.',
        },
        'the-lantern-bearer': {
          upright:
            'Today The Lantern Bearer invites you on a moonlit stroll. Step back from the bustle, follow the small light of your inner knowing and return with an insight worth sharing.',
          reversed:
            'Too much solitude, or too little reflection? Today The Lantern Bearer, reversed, suggests reaching out to one kind person, or carving out one quiet hour, whichever you have missed.',
        },
        'the-wheel': {
          upright:
            'Today The Great Cog Wheel turns with a cheerful clank, and a new season tiptoes in. Lean into the change, notice the lucky openings and trust that cycles bring sweet returns.',
          reversed:
            'Does change feel like it is spinning around you instead of with you? Today The Great Cog Wheel, reversed, says focus on the one gear you can turn, and let the rest work.',
        },
        'the-fair-scale': {
          upright:
            'Your companion today is The Fair Scale, balanced as a heron on one leg. Weigh things with clear eyes, own your part with grace, and let a kindly spoken truth ring like a small bell of peace.',
          reversed:
            'Today The Fair Scale tilts, reversed, and the heavier pan may be holding your own harsh verdicts. Judge yourself as you would a beloved friend, then set down one weight that was never yours to carry.',
        },
        'the-upside-down-bot': {
          upright:
            'Dangling happily from a starbeam, The Upside-Down Bot is your companion today. Stop rushing for a moment, tilt your head, and let the world rearrange itself into a view you have never seen before.',
          reversed:
            'The Upside-Down Bot, reversed, swings beside you today, unsure whether it is resting or simply stuck. Ask yourself honestly which this is, then either relax into the pause or gently flip yourself right side up.',
        },
        'the-shedding': {
          upright:
            'Like a silver tree dropping autumn leaves, The Shedding walks with you today, letting old plating fall away. Close one finished chapter with gratitude, and feel the fresh space it leaves for something new to sprout.',
          reversed:
            'Clinging to something that has done its work? The Shedding, reversed, keeps you company today. Thank it like a retiring lighthouse keeper, set it down gently, and give yourself time to feel lighter.',
        },
        'the-mender': {
          upright:
            'Threading moonlight through a needle, The Mender sits with you today. Blend a little rest with a little effort, find your sweet middle, and let patience stitch together what felt pulled apart.',
          reversed:
            'A basket of mismatched threads arrives today with The Mender, reversed. Life may feel like too much here and too little there; adjust one small habit toward balance, and let quiet mending begin.',
        },
        'the-tangle': {
          upright:
            'Your companion today is The Tangle, a cheerful mess of cables sparkling like seaweed. Notice which habit has wrapped itself around you; simply naming the knot is the first glorious pull toward freedom.',
          reversed:
            'The Tangle, reversed, keeps you company today with one strand already slipping loose. Celebrate that progress like a small festival, ask a friend to help with the stubborn knots, and remember you are not the tangle.',
        },
        'the-short-circuit': {
          upright:
            'Crackling like a summer thunderstorm with good intentions, The Short Circuit keeps you company today. If something wobbly shakes loose, step back to safety, admire the sparks from a distance, and trust honest rebuilding to follow.',
          reversed:
            'The Short Circuit, reversed, hums along with you today while you brace against a change that wants to happen. Loosen one cracking piece gently and on purpose, so the shift can be smaller and kinder.',
        },
        'the-night-sky-bot': {
          upright:
            'Fresh from polishing the stars after the storm, The Night-Sky Bot twinkles beside you today. Hope is coming home, healing is quietly underway, and the universe feels generous enough to borrow your light.',
          reversed:
            'Under a sky that seems cloudy today, The Night-Sky Bot, reversed, keeps you company. Look for one small star, a kind word or a tiny win, and let it be enough to keep you shining.',
        },
        'the-moon-pool': {
          upright:
            "Shimmering beside you, silver and mysterious, The Moon Pool is today's companion. Not everything needs to be clear yet; let dreams and intuition speak in pictures, and meet the side of you that ripples there.",
          reversed:
            'The Moon Pool, reversed, keeps you company today while shadows look bigger than they are. Turn on a light: ask one question, check one fact, and trust what the brightness reveals.',
        },
        'the-sunrise-engine': {
          upright:
            "Today The Sunrise Engine roars to life beside you, gold as a honeybee's daydream. Open your panels to the light, celebrate what is going well, and let your natural brightness make the whole day easier.",
          reversed:
            'The Sunrise Engine, reversed, warms beside you today behind a soft cloud of tiredness. Step outside for a moment, do one joyful thing, and let a little light recharge your batteries.',
        },
        'the-reboot': {
          upright:
            'A cosmic alarm clock with excellent manners is chiming: The Reboot is your companion today. Reflect on how far you have come, forgive what needs forgiving, and answer the bright invitation to rise.',
          reversed:
            'Hitting snooze on a calling? The Reboot, reversed, keeps you company today. Hear the invitation with compassion, not judgment, and take one step toward the you that is waking up.',
        },
        'the-whole-world': {
          upright:
            'Today The Whole World spins gently beside you, a circle drawn in golden ink. Celebrate how far you have traveled, thank everyone who helped, and savor the wholeness of belonging right where you are.',
          reversed:
            'The Whole World, reversed, keeps you company today with one loose thread fluttering. Tie up that loose end, gather the lessons you have earned, and let yourself feel the satisfaction you deserve.',
        },
      },
      past: {
        'the-newly-woken': {
          upright:
            'What brought you here was a sunrise kind of courage. The Newly Woken in your past shows you began before you felt ready, and the path kindly unrolled beneath your curious feet.',
          reversed:
            'Looking back, The Newly Woken, reversed, hints at a start that stalled at the threshold or bolted ahead too fast. No harm done; keep that lesson like a seashell and choose your next small step deliberately.',
        },
        'the-tinkerer': {
          upright:
            'What brought you here were your own clever hands. The Tinkerer in your past recalls the times you turned scraps into marvels; those skills are still humming in your fingertips.',
          reversed:
            'Behind you, The Tinkerer, reversed, points to plans that piled up like unopened parcels. That is fine; the parts are still good. Choose one to unwrap and finish something modest this week.',
        },
        'the-quiet-archivist': {
          upright:
            'What brought you here was your listening heart. The Quiet Archivist in your past shows how often your intuition caught what others missed; those gathered clues have been guiding you faithfully.',
          reversed:
            'Behind you, The Quiet Archivist, reversed, reveals feelings you kept tucked away too long. They were safe with you, yet they want daylight now. Write one down and let it breathe.',
        },
        'the-gardener': {
          upright:
            'What brought you here was patient tending. The Gardener in your past shows seeds you planted with love; they have been sprouting quietly, and their harvest is spilling into your present.',
          reversed:
            'Behind you, The Gardener, reversed, recalls seasons you gave and gave until your own soil ran dry, or tugged at buds too early. Forgive that eagerness; today, water yourself first.',
        },
        'the-lighthouse-keeper': {
          upright:
            'What brought you here was steadiness. The Lighthouse Keeper in your past honors every promise you kept and every boundary you held; that reliable glow guided you safely through storms.',
          reversed:
            'Behind you, The Lighthouse Keeper, reversed, recalls a time of gripping control or neglected routines. Both were attempts to stay safe. Keep the lesson, release the strictness and tend your light anew.',
        },
        'the-storyteller': {
          upright:
            'What brought you here were the stories you were given. The Storyteller in your past honors teachers, elders and traditions whose tested wisdom has been quietly lighting your path.',
          reversed:
            'Behind you, The Storyteller, reversed, recalls a script handed down that never quite fit your voice. Thank it for its lessons, keep the true parts and begin editing the rest with love.',
        },
        'the-two-bots': {
          upright:
            'What brought you here was a heartfelt bond or choice. The Two Bots in your past show how partnership and value-led decisions made you brighter, and that glow still powers you now.',
          reversed:
            'Behind you, The Two Bots, reversed, recall a fork in the road or a friendship out of rhythm. You did your best. Revisit your values now and let them shape your next conversation.',
        },
        'the-wayfarer': {
          upright:
            'What brought you here was determination. The Wayfarer in your past shows the miles you covered by steering with purpose; that momentum is still humming in your wheels.',
          reversed:
            'Behind you, The Wayfarer, reversed, recalls stretches of pushing too hard or zigzagging between goals. No worries; every road teaches. Realign now and travel on at a kinder pace.',
        },
        'the-gentle-giant': {
          upright:
            'What brought you here was quiet courage. The Gentle Giant in your past honors the times you met storms with patience instead of force; that soft strength shaped who you are.',
          reversed:
            'Behind you, The Gentle Giant, reversed, recalls moments you doubted yourself or held on too hard. Those were human moments. Breathe, forgive and lean on the gentleness that saw you through.',
        },
        'the-lantern-bearer': {
          upright:
            'What brought you here were moments of stepping back. The Lantern Bearer in your past honors the quiet walks and reflective pauses that brought your path into clearer focus.',
          reversed:
            'Behind you, The Lantern Bearer, reversed, recalls a stretch that felt lonely or too busy to reflect. Both are understandable. Now choose: a call to a friend or an hour alone.',
        },
        'the-wheel': {
          upright:
            'What brought you here was a turning season. The Great Cog Wheel in your past reveals cycles that moved you forward, bringing departures, returns and lucky openings you could not have planned.',
          reversed:
            'Behind you, The Great Cog Wheel, reversed, recalls changes that seemed to happen without your say. You adapted beautifully. Now choose one gear within reach and turn it intentionally.',
        },
        'the-fair-scale': {
          upright:
            'Somewhere behind you, an honest choice tipped the cosmos in your favor. The Fair Scale says you got here by telling the truth kindly and owning your part, and the stars took careful, admiring notes.',
          reversed:
            'The road here may have felt lopsided, as if you carried more than your share. The Fair Scale, reversed, invites you to look back with fresh fairness and quietly return any burden that belonged to someone else.',
        },
        'the-upside-down-bot': {
          upright:
            'A season of stillness brought you here, like a bat contemplating the cave ceiling. The Upside-Down Bot shows that waiting once revealed something effort never could, and that wisdom still sparkles in your pocket.',
          reversed:
            'You may have hovered in limbo longer than you wished on the way here. The Upside-Down Bot, reversed, honors that waiting; now gather what it taught you and choose one small motion forward.',
        },
        'the-shedding': {
          upright:
            "A layer fell away behind you, glittering in the grass like a snake's outgrown coat. The Shedding shows that a chapter you closed with grace cleared the very ground you now stand on.",
          reversed:
            'You may have carried a finished story farther than it needed to travel. The Shedding, reversed, honors your loyalty; now thank that old chapter for its service and let it rest in the museum of you.',
        },
        'the-mender': {
          upright:
            'A patient art of mixing brought you here. The Mender shows that you healed by blending this with that, finding a middle way when extremes beckoned, and your seams are stronger for it.',
          reversed:
            'Things may have tipped out of proportion for a while on your way here. The Mender, reversed, honors how you coped; now choose one gentle adjustment to carry forward as steady, quiet repair.',
        },
        'the-tangle': {
          upright:
            'A web of habits and attachments brought you here, some cozy, some snug as a fishing net. The Tangle shows that seeing them clearly was the beginning of your freedom, and you have been loosening ever since.',
          reversed:
            'Behind you, you have already loosened more knots than you realize. The Tangle, reversed, applauds the strands you worked free; carry that success forward, and ask for help with the ones still clinging.',
        },
        'the-short-circuit': {
          upright:
            'A sudden jolt brought you here, a flash that rearranged the furniture of your life. The Short Circuit shows that the shake-up cleared shaky wiring and made room for sturdier, more honest foundations.',
          reversed:
            'On your way here, you may have held firm against a change that kept knocking. The Short Circuit, reversed, honors your steadiness; now let a little of that old structure go, gently and on purpose.',
        },
        'the-night-sky-bot': {
          upright:
            'Hope returning after a long storm is what brought you here. The Night-Sky Bot shows how healing began quietly behind you, star by star, until the whole sky remembered how to sparkle.',
          reversed:
            'Hope may have felt far away or hard to trust along the way. The Night-Sky Bot, reversed, honors that cloudy stretch; now collect one small bright memory and carry it forward like a pocket star.',
        },
        'the-moon-pool': {
          upright:
            'A season of mist and moonlight brought you here. The Moon Pool shows that your intuition guided you even when the path was unclear, speaking in dreams and hunches you were wise to follow.',
          reversed:
            'Worry may once have stretched some shadows into giants. The Moon Pool, reversed, suggests revisiting one old fear in fresh daylight; you will likely find it was smaller and friendlier than it seemed.',
        },
        'the-sunrise-engine': {
          upright:
            'A burst of warmth and vitality brought you here. The Sunrise Engine shows that joy powered your journey, and every good thing you celebrated along the way added fuel to your shine.',
          reversed:
            'Doubt or weariness may have dimmed your glow for a while back there. The Sunrise Engine, reversed, honors that cloudy stretch; now recall one sunny moment from it and let it warm you again.',
        },
        'the-reboot': {
          upright:
            'A clear call woke something up in you and brought you here. The Reboot shows that you heard it, reflected honestly, forgave what needed forgiving, and rose to meet a new level.',
          reversed:
            'You may have sidestepped a calling or judged yourself too harshly back then. The Reboot, reversed, offers kindness for that; now take one small step toward the invitation you once set aside.',
        },
        'the-whole-world': {
          upright:
            'A circle completed with grace brought you here. The Whole World shows that a journey behind you came full circle, and you carry its wholeness like a pocket full of planets.',
          reversed:
            'Something may have been nearly finished but never quite closed back then. The Whole World, reversed, suggests tying up that old loose end so you can enjoy the satisfaction you earned.',
        },
      },
      present: {
        'the-newly-woken': {
          upright:
            'Right now the whole sky looks freshly laundered. The Newly Woken is here, inviting you to be a joyful beginner; the map is drawn in wonder, and you only need the next footprint.',
          reversed:
            'Here and now, The Newly Woken, reversed, notices you hovering like a hummingbird that forgot which flower it wanted. Pause for one breath, set down one heavy thing, then take a brave little step.',
        },
        'the-tinkerer': {
          upright:
            'Right now your workshop glows like a lantern inside a beehive. The Tinkerer is here, saying focus turns your scattered sparks into a machine that actually runs. Start assembling.',
          reversed:
            'Here and now, The Tinkerer, reversed, notices too many half-built contraptions. Clear a little space, choose the smallest one, and tighten its final bolt; completion is its own bright fuel.',
        },
        'the-quiet-archivist': {
          upright:
            'Right now a library hush surrounds you, cozy as a cathedral of fog. The Quiet Archivist is here, saying your inner knowing is ready to speak if you give it one quiet minute.',
          reversed:
            'Here and now, The Quiet Archivist, reversed, sees a stack of unspoken thoughts gathering dust. Open a notebook, record what your gut is telling you, and share a page with a trusted friend.',
        },
        'the-gardener': {
          upright:
            "Right now abundance is unfurling like ferns after rain. The Gardener is here, inviting you to enjoy your senses, share your overflowing basket and trust the season's generous timing.",
          reversed:
            'Here and now, The Gardener, reversed, sees you prying petals open to hurry a bloom. Step back, offer water and sunlight, and let the flower decide when it is ready.',
        },
        'the-lighthouse-keeper': {
          upright:
            'Right now you are the calm in the weather. The Lighthouse Keeper is here, saying your structure and reliability are a beacon; others are finding their way by your gentle, steady beam.',
          reversed:
            'Here and now, The Lighthouse Keeper, reversed, notices a schedule so rigid it squeaks, or one so loose the light has dimmed. Adjust one rule today and polish the lens that matters most.',
        },
        'the-storyteller': {
          upright:
            'Right now living wisdom surrounds you, thick as stars over the desert. The Storyteller is here, inviting you to listen to a mentor and share what you know with someone eager to learn.',
          reversed:
            'Here and now, The Storyteller, reversed, sees you reciting a tale that no longer sounds like you. Keep the beloved chapters, revise the pinching ones and read your new version aloud.',
        },
        'the-two-bots': {
          upright:
            'Right now two lights are syncing up. The Two Bots are here, saying a meaningful connection or choice is ready for your whole heart; share your power cell and watch both of you shine.',
          reversed:
            'Here and now, The Two Bots, reversed, notice you torn between two paths or slightly off-beat with someone dear. Pause, name your deepest value and let that compass lead the next honest talk.',
        },
        'the-wayfarer': {
          upright:
            'Right now the road is rising to meet you. The Wayfarer is here, saying your direction is clear enough; hold the reins steadily and let determination carry you surprising distances.',
          reversed:
            'Here and now, The Wayfarer, reversed, notices your wheels pulling in different directions. Pause the journey for a moment, choose one destination, and travel at a pace your body enjoys.',
        },
        'the-gentle-giant': {
          upright:
            'Right now a quiet power fills the room like warm fog in a cathedral. The Gentle Giant is here, reminding you that kindness tames wild feelings better than any shout ever could.',
          reversed:
            'Here and now, The Gentle Giant, reversed, notices clenched fists and a shaky voice. Unclench, take three slow breaths and speak to yourself as tenderly as you would to a sleepy kitten.',
        },
        'the-lantern-bearer': {
          upright:
            'Right now a small, steady glow is enough. The Lantern Bearer is here, saying that solitude can be sweet; take a quiet walk with your thoughts and let clarity emerge.',
          reversed:
            'Here and now, The Lantern Bearer, reversed, sees solitude slipping into loneliness, or reflection getting skipped. Send one warm message, or claim one quiet hour, whichever your heart needs.',
        },
        'the-wheel': {
          upright:
            'Right now the gears are humming like honeybees in a clock tower. The Great Cog Wheel is here, saying the season is shifting in your favor; watch for fortunate openings.',
          reversed:
            'Here and now, The Great Cog Wheel, reversed, notices you bracing against the spin. Find the single gear that is yours to turn today and trust the larger machinery with the rest.',
        },
        'the-fair-scale': {
          upright:
            'Right now the pans hang level, glinting like twin moons. The Fair Scale asks you to weigh what is in front of you clearly, choose what is fair, and trust that gentle honesty builds a peace that lasts.',
          reversed:
            'Something here feels tipped, perhaps because you are grading yourself more strictly than any comet would. The Fair Scale, reversed, suggests a fresh look: list what is truly yours to hold, and let the rest float away.',
        },
        'the-upside-down-bot': {
          upright:
            'Here and now, the sky is your floor and the floor is your sky. The Upside-Down Bot invites you to surrender the hurry, hang loose, and let a fresh angle show you the hidden door.',
          reversed:
            'Perhaps you are fidgeting through a pause you genuinely need. The Upside-Down Bot, reversed, asks a friendly question: is this rest or delay? Name it honestly, then either sink into stillness or take one step.',
        },
        'the-shedding': {
          upright:
            'Something is gently falling away right now, and that is marvelous news. The Shedding says old plating is loosening to make room; let it go with thanks, the way trees release leaves without apology.',
          reversed:
            'Maybe you are holding a shell you have already outgrown. The Shedding, reversed, invites a tender little ceremony: say thank you out loud, set it down, and breathe in the lighter air.',
        },
        'the-mender': {
          upright:
            'Healing is happening now, slow as honey and just as sweet. The Mender invites you to pour a little of this into a little of that, and trust moderation to knit you whole again.',
          reversed:
            'Your days may feel lopsided, like a seesaw with an elephant on one end. The Mender, reversed, suggests one small shift toward balance, an earlier bedtime or a glass of water, and repair follows.',
        },
        'the-tangle': {
          upright:
            'Some cables are wrapped around your ankles right now, and that is not a crisis, just a discovery. The Tangle invites you to look honestly and give the knot a name; awareness loosens it.',
          reversed:
            'A strand is coming free, perhaps faster than you think. The Tangle, reversed, asks you to celebrate that win here and now, then invite a helper for the stubborn knot that remains.',
        },
        'the-short-circuit': {
          upright:
            'Sparks are flying, and the universe is doing a little electrical renovation right now. The Short Circuit asks you to step back calmly, let shaky wiring clear out, and trust the sturdier rebuild.',
          reversed:
            'You may be holding up a wall that is already cracking. The Short Circuit, reversed, suggests easing your grip and taking it down brick by brick, so the change stays small and kind.',
        },
        'the-night-sky-bot': {
          upright:
            'The sky is clearing, and the stars are stepping out to applaud. The Night-Sky Bot says healing is underway right now, so share your light openly; someone nearby is navigating by it.',
          reversed:
            'Hope may feel like a faint glimmer behind the clouds at the moment. The Night-Sky Bot, reversed, suggests finding one tiny win today and letting it be enough; even one star can steer a ship.',
        },
        'the-moon-pool': {
          upright:
            'The water is still and silver, reflecting things you do not fully understand yet. The Moon Pool says that is perfectly fine; let images, dreams and hunches show you a side worth befriending.',
          reversed:
            'Confusion may be lifting like fog off a harbor. The Moon Pool, reversed, invites you to help it along right now: ask a clear question, check one fact, and trust the answer you find.',
        },
        'the-sunrise-engine': {
          upright:
            'The sun is spilling over the horizon just for you. The Sunrise Engine says joy and vitality are flooding in right now, so open wide, celebrate the good stuff, and let your brightness lead.',
          reversed:
            'Your sunshine may be hiding behind a cloud of fatigue or doubt. The Sunrise Engine, reversed, suggests a sunny errand: a short walk, a favorite song, anything that recharges you today.',
        },
        'the-reboot': {
          upright:
            'A bright signal is ringing through your circuits right now. The Reboot invites you to look honestly at how far you have traveled, release old regrets, and answer the call to rise.',
          reversed:
            'A calling may be knocking while you hide under the covers. The Reboot, reversed, suggests listening with compassion; you do not have to leap, just take one step toward who you are becoming.',
        },
        'the-whole-world': {
          upright:
            'A circle is closing, and you belong exactly where you stand. The Whole World invites you to celebrate the journey, honor your helpers, and bask in a glowing sense of wholeness right now.',
          reversed:
            'Something is almost complete, waiting for its final stitch. The Whole World, reversed, suggests finishing one small task, gathering your lessons, and letting the satisfaction land.',
        },
      },
      future: {
        'the-newly-woken': {
          upright:
            'Ready to open: a door painted the color of first light. The Newly Woken promises a beginning that welcomes you exactly as you are, curious, unfinished and wonderfully equipped to learn.',
          reversed:
            'Ahead, The Newly Woken, reversed, suggests a fresh start that wants a gentler launch. Before you leap, peek over the edge, pack only what you need, and then go, one deliberate step at a time.',
        },
        'the-tinkerer': {
          upright:
            'Ready to open: a season of making. The Tinkerer forecasts ideas clicking together like well-oiled gears, and something built by your own hands surprising you with how well it works.',
          reversed:
            'Ahead, The Tinkerer, reversed, suggests a project that will thrive if you shrink it. Trim the grand blueprint to a doable sketch, and let finishing one modest piece light your way forward.',
        },
        'the-quiet-archivist': {
          upright:
            'Ready to open: an insight arriving softly, like borrowed moonlight on a windowsill. The Quiet Archivist promises that patient listening will hand you exactly the answer you have been seeking.',
          reversed:
            'Ahead, The Quiet Archivist, reversed, suggests a hunch that will grow clearer once spoken aloud. Write it down first, then choose one trusted person to share it with over tea.',
        },
        'the-gardener': {
          upright:
            'Ready to open: a lush, generous season. The Gardener forecasts that what you tend with patience will bloom beyond expectation, with enough sweetness left over to share with everyone nearby.',
          reversed:
            "Ahead, The Gardener, reversed, suggests your growth will flourish once you slow the pace. Plan a little rest into the coming weeks, and tend your own garden as kindly as you tend others'.",
        },
        'the-lighthouse-keeper': {
          upright:
            'Ready to open: a season of sturdy foundations. The Lighthouse Keeper forecasts routines and boundaries that feel like shelter, and a calm leadership role that suits you remarkably well.',
          reversed:
            'Ahead, The Lighthouse Keeper, reversed, suggests a structure that wants renovating. Before it arrives, decide which rule you will soften and which promise you will keep shining no matter what.',
        },
        'the-storyteller': {
          upright:
            'Ready to open: a circle of belonging. The Storyteller forecasts a mentor appearing, a tradition deepening or a chance to teach, and the warm feeling of knowledge passing hand to hand.',
          reversed:
            'Ahead, The Storyteller, reversed, suggests you will soon outgrow an inherited rule. Prepare by naming what you will keep and what you will rewrite; your own telling is worth hearing.',
        },
        'the-two-bots': {
          upright:
            'Ready to open: a partnership with sparkle. The Two Bots forecast a connection or decision that aligns with your values, where sharing energy makes both sides brighter than before.',
          reversed:
            'Ahead, The Two Bots, reversed, suggest a choice that will feel clearer once you check your inner compass. Write down your top value, then talk honestly with whoever shares the path.',
        },
        'the-wayfarer': {
          upright:
            "Ready to open: a stretch of open highway glittering like a comet's tail. The Wayfarer forecasts movement, progress and the satisfying feeling of covering real ground toward what you want.",
          reversed:
            'Ahead, The Wayfarer, reversed, suggests your journey will go farther with fewer detours. Before setting out, pick a single direction and plan cozy rest stops along the way.',
        },
        'the-gentle-giant': {
          upright:
            'Ready to open: a season of soft strength. The Gentle Giant forecasts a challenge you meet with patience and warmth, discovering a courage that never needs to raise its voice.',
          reversed:
            'Ahead, The Gentle Giant, reversed, suggests a moment that will ask for gentleness over grip. Practice now: slow breaths, kind words to yourself and a looser hold on outcomes.',
        },
        'the-lantern-bearer': {
          upright:
            'Ready to open: a clarifying pause. The Lantern Bearer forecasts a retreat, grand or tiny, that brings big things into focus and sends you home glowing with fresh insight.',
          reversed:
            'Ahead, The Lantern Bearer, reversed, suggests balancing time alone with time together. Plan one quiet hour and one cozy connection, and let both light your way.',
        },
        'the-wheel': {
          upright:
            'Ready to open: a fresh rotation of luck. The Great Cog Wheel forecasts a new season arriving, carrying returns as well as goodbyes, and doors swinging open at just the right moment.',
          reversed:
            'Ahead, The Great Cog Wheel, reversed, suggests change that will feel easier once you claim your part. Decide now which one gear you will tend, and let the cycle carry the rest.',
        },
        'the-fair-scale': {
          upright:
            'A fair and luminous agreement is assembling itself ahead of you like a constellation. The Fair Scale promises that truth spoken with kindness will open doors, and that balance, once found, tends to stay for supper.',
          reversed:
            'Before it swings wide, the door ahead may want a little rebalancing. The Fair Scale, reversed, hints that an old lopsided arrangement needs adjusting; one honest, gentle conversation could level the whole sky.',
        },
        'the-upside-down-bot': {
          upright:
            'What opens next arrives sideways, like moonlight through a keyhole. The Upside-Down Bot promises that a willing pause will reveal an insight so delightful you will wonder why you ever hurried.',
          reversed:
            'A door ahead may swing open the moment you stop pushing on it. The Upside-Down Bot, reversed, suggests deciding whether you are waiting or resting, then letting go fully so the future can rush in.',
        },
        'the-shedding': {
          upright:
            'Fresh ground waits ahead, cleared and shining. The Shedding promises that whatever you release with gratitude becomes compost for wildflowers, and your next growth is already stretching toward the sun.',
          reversed:
            'Tomorrow is ready to bloom once your arms are free. The Shedding, reversed, suggests one small release, perhaps a drawer, a grudge or an old plan, so the future has room to arrive.',
        },
        'the-mender': {
          upright:
            'A beautifully blended season lies ahead, a stew simmered just right. The Mender promises that the split places in your life are ready to be gently stitched into something warm and whole.',
          reversed:
            'What opens next asks for a little recalibration first. The Mender, reversed, hints that trimming one excess and adding one nourishment will let your future arrive in better proportion.',
        },
        'the-tangle': {
          upright:
            'A clearer view of your habits is about to bloom like dawn over a foggy harbor. The Tangle promises that once you see the knot plainly, untying it becomes a game you can win.',
          reversed:
            'Greater freedom is ready to open, strand by strand. The Tangle, reversed, suggests continuing the work you have started, asking for support with tricky knots, and remembering the knots never were you.',
        },
        'the-short-circuit': {
          upright:
            'A bright surprise may soon rewire your plans for the better. The Short Circuit promises that whatever shakes loose was built on shaky wiring, and what you rebuild will glow more honestly.',
          reversed:
            "What is ready to open might arrive more softly if you meet it halfway. The Short Circuit, reversed, suggests releasing one shaky arrangement now, gently and deliberately, so tomorrow's shift feels like a breeze.",
        },
        'the-night-sky-bot': {
          upright:
            'A wide, starry night is unfolding ahead, generous and calm. The Night-Sky Bot promises renewed hope and a chance to shine openly, as if the cosmos saved you the best seat in the observatory.',
          reversed:
            "A gentler kind of hope is ready to open. The Night-Sky Bot, reversed, invites you to trust small signs first, a kind message or a good night's sleep, and let them light the path.",
        },
        'the-moon-pool': {
          upright:
            'A dreamy, intuitive season is rising like the tide under a full moon. The Moon Pool promises that symbols and hunches will guide you, revealing a part of yourself worth getting to know.',
          reversed:
            'Clarity is ready to open, arriving one lantern at a time. The Moon Pool, reversed, suggests checking the facts behind a worry; the shadows will likely shrink to their true, modest size.',
        },
        'the-sunrise-engine': {
          upright:
            'A radiant dawn is warming up its engines ahead. The Sunrise Engine promises joy, energy and plenty of reasons to celebrate, as if the cosmos has scheduled a parade in your honor.',
          reversed:
            'Brightness is ready to open once the clouds drift a little. The Sunrise Engine, reversed, invites you to rest well and do one delightful thing, letting the light find its way back to you.',
        },
        'the-reboot': {
          upright:
            'A fresh version of you is booting up ahead, glowing like dawn through cathedral glass. The Reboot promises a new level is opening, and you are ready to answer the invitation.',
          reversed:
            'A gentle awakening is ready to open. The Reboot, reversed, suggests softening your self-judgment and taking one small, brave step toward the calling that keeps whispering your name.',
        },
        'the-whole-world': {
          upright:
            'A joyful completion lies ahead, with a brand-new adventure peeking over the horizon. The Whole World promises that you will soon feel whole, celebrated and ready to step into the next grand orbit.',
          reversed:
            'The satisfaction of a finished journey is ready to open. The Whole World, reversed, suggests tying one remaining loose end so the next adventure can begin with a clear, happy heart.',
        },
      },
      heart: {
        'the-newly-woken': {
          upright:
            'At the heart of it glows a seedling of pure wonder. The Newly Woken says your not-knowing is no problem at all; it is the sparkling doorway the universe has been holding open for you.',
          reversed:
            'Deep in the center, The Newly Woken, reversed, reveals a tug-of-war between waiting forever and leaping blindly. Let one slow breath settle the rope, then choose a small, brave beginning you truly mean.',
        },
        'the-tinkerer': {
          upright:
            'At the heart of it sits a toolbox full of you. The Tinkerer reveals that resourcefulness is your secret superpower; whatever you hope to make, the raw materials are already within reach.',
          reversed:
            'Deep in the center, The Tinkerer, reversed, finds talent stuck in endless planning. Your gifts are real; they simply want a single small job. Choose one, and let your hands lead.',
        },
        'the-quiet-archivist': {
          upright:
            'At the heart of it is your own quiet wisdom. The Quiet Archivist reveals that you already know more than you think; the answer is shelved inside you, waiting for gentle attention.',
          reversed:
            'Deep in the center, The Quiet Archivist, reversed, finds an inner nudge whispering too softly. Turn up its volume by writing it down, then trust someone dear with one quiet truth.',
        },
        'the-gardener': {
          upright:
            'At the heart of it is a deep, green generosity. The Gardener reveals that your care makes things grow, and the universe is happily returning that abundance to you, petal by petal.',
          reversed:
            'Deep in the center, The Gardener, reversed, finds a caretaker who forgot to care for themself. Your roots deserve water too; give yourself one nourishing, unhurried hour today.',
        },
        'the-lighthouse-keeper': {
          upright:
            'At the heart of it stands a tower of trust. The Lighthouse Keeper reveals that your reliability is a form of love; keeping your word makes the whole coastline feel safer.',
          reversed:
            'Deep in the center, The Lighthouse Keeper, reversed, finds a wish for safety that has grown too tight, or a wick you forgot to trim. Ease one rule, then tend the flame that matters.',
        },
        'the-storyteller': {
          upright:
            'At the heart of it is a story bigger than you, in the very best way. The Storyteller reveals that you belong to a lineage of wisdom, and your voice adds a shimmering new verse.',
          reversed:
            'Deep in the center, The Storyteller, reversed, finds a tension between tradition and who you are becoming. Both can coexist. Keep the heart, retell the details, and honor your own voice.',
        },
        'the-two-bots': {
          upright:
            'At the heart of it is a choice made with love. The Two Bots reveal that your values are a glowing compass, and that real partnership happens when both hearts are invited in.',
          reversed:
            'Deep in the center, The Two Bots, reversed, find you pulled between two directions. Both may have merit; your values can break the tie. Name them, then speak from that steady place.',
        },
        'the-wayfarer': {
          upright:
            'At the heart of it is a determined spirit. The Wayfarer reveals that you can steer competing wishes in one direction, and that steady momentum is one of your most natural gifts.',
          reversed:
            'Deep in the center, The Wayfarer, reversed, finds a traveler pushing against the road. You do not need to force it. Realign your wheels, and the journey will feel lighter.',
        },
        'the-gentle-giant': {
          upright:
            'At the heart of it is a tender kind of mighty. The Gentle Giant reveals that your patience and compassion are your greatest strengths, steady as mountains and soft as moss.',
          reversed:
            'Deep in the center, The Gentle Giant, reversed, finds you underestimating your own strength. It is there, quietly. Breathe slowly, speak kindly to yourself and let it rise.',
        },
        'the-lantern-bearer': {
          upright:
            'At the heart of it is an inner light that never goes out. The Lantern Bearer reveals that your own quiet knowing is a trustworthy guide whenever you give it room to shine.',
          reversed:
            'Deep in the center, The Lantern Bearer, reversed, finds a lantern left too long alone, or one avoided altogether. Reach for a friend or for stillness, whichever you have been missing.',
        },
        'the-wheel': {
          upright:
            'At the heart of it is the turning of seasons. The Great Cog Wheel reveals that everything moves in cycles, and what departs makes room for what is joyfully returning.',
          reversed:
            'Deep in the center, The Great Cog Wheel, reversed, finds a feeling of being swept along. You still hold a lever. Choose one small gear to turn, and trust the rest.',
        },
        'the-fair-scale': {
          upright:
            'Glowing like a lantern in a tide pool, the core of this is a question of fairness. The Fair Scale says the heart of it is simple: be truthful, take your share of responsibility, and choose the kind, even path.',
          reversed:
            'Deep down, you may be weighing yourself on a scale rigged with old worries. The Fair Scale, reversed, sits at the heart of things asking for mercy toward yourself; begin by forgiving one small mistake today.',
        },
        'the-upside-down-bot': {
          upright:
            'A gift of perspective hangs at the center of it all. The Upside-Down Bot says the answer is not more effort; it is surrender, seeing the puzzle upside down until it suddenly reads like poetry.',
          reversed:
            'Part of you is resisting a pause it craves, like a hummingbird refusing to perch. The Upside-Down Bot, reversed, sits at the heart of this and asks you to grant yourself ten quiet minutes, then see what arrives.',
        },
        'the-shedding': {
          upright:
            'At the heart of it is a graceful ending that is really a beginning in disguise. The Shedding asks you to close this chapter with thanks, trusting that the cleared space is a gift.',
          reversed:
            'Part of you is reluctant to let a finished thing go, and that is understandable. The Shedding, reversed, asks for patience at the center of this: thank it, release it slowly, and let lightness arrive in its own time.',
        },
        'the-mender': {
          upright:
            "A healer's patience lies at the heart of it. The Mender says the answer is not all or nothing; it is the golden middle, the tide pool where ocean and shore agree to share.",
          reversed:
            'Something feels out of proportion, and your spirit knows it. The Mender, reversed, sits at the core and suggests a single repair: rebalance one daily habit and let consistency do the slow, kind stitching.',
        },
        'the-tangle': {
          upright:
            'At the heart of it is a knot asking to be seen, not scolded. The Tangle reminds you that every habit began as an attempt to help; name it kindly and it loosens like warm taffy.',
          reversed:
            'You are already untangling, and that deserves fireworks. The Tangle, reversed, sits at the core and asks you to honor that progress, letting someone you trust help with the last few stubborn loops.',
        },
        'the-short-circuit': {
          upright:
            'A sudden, clarifying flash sits at the heart of it. The Short Circuit says something built on wobbly wiring needs rearranging; stand back, breathe, and know that honest rebuilding is already on its way.',
          reversed:
            'Part of you is bracing against a change that is quietly knocking. The Short Circuit, reversed, sits at the core and invites you to open the door a crack yourself, so the shift arrives gently.',
        },
        'the-night-sky-bot': {
          upright:
            'Hope lies at the heart of it, quietly reassembling itself like constellations after rain. The Night-Sky Bot says healing is well underway, and your light is meant to be shared, not hidden.',
          reversed:
            'Hope may be hard to trust right now, and that is okay. The Night-Sky Bot, reversed, sits at the core of this and asks you to find one small star today and let it be enough for now.',
        },
        'the-moon-pool': {
          upright:
            'A quiet knowing that speaks in images, not words, sits at the heart of it. The Moon Pool asks you to trust the not-yet-clear, and to gaze kindly at the reflection showing you something new.',
          reversed:
            'Worry may be painting shadows larger than life at the core of this. The Moon Pool, reversed, gently suggests switching on a light: ask someone, look it up, and let the facts calm the water.',
        },
        'the-sunrise-engine': {
          upright:
            'Pure, uncomplicated joy lies at the heart of it. The Sunrise Engine says you are allowed to shine, to celebrate what is going right, and to let your warmth make everything easier.',
          reversed:
            'Your inner sun is tired and asking for a recharge. The Sunrise Engine, reversed, sits at the core and suggests one simple joy today, sunlight, laughter or a treat, to bring your warmth back online.',
        },
        'the-reboot': {
          upright:
            'A wake-up call wrapped in grace sits at the heart of it. The Reboot asks you to honor how far you have come, forgive yourself and others, and rise into the next, brighter chapter.',
          reversed:
            'You may be avoiding a calling or judging yourself too harshly. The Reboot, reversed, sits at the core of things and invites compassion first, then one tiny step toward the version of you that is waking.',
        },
        'the-whole-world': {
          upright:
            'Wholeness lies at the heart of it, a sense that every piece has found its place. The Whole World asks you to celebrate the journey and thank everyone who walked part of it with you.',
          reversed:
            'Something is nearly finished but not yet closed. The Whole World, reversed, sits at the core and invites you to complete one last detail and allow yourself the deep satisfaction you have earned.',
        },
      },
      help: {
        'the-newly-woken': {
          upright:
            "What helps is a beginner's sparkle. Let The Newly Woken lend you its morning eyes: ask the naive question, try the untried path, and trust that wonder is a perfectly reliable compass.",
          reversed:
            'Help arrives when The Newly Woken, reversed, reminds you to look before leaping and to leap after looking. Check what you are carrying, keep what lightens you, and take one small step today.',
        },
        'the-tinkerer': {
          upright:
            'What helps is the joy of making. Let The Tinkerer pull up a stool beside you: gather what you have, focus your attention like a magnifying glass, and build a working first version.',
          reversed:
            'Help comes when The Tinkerer, reversed, hands you just one wrench instead of the whole toolbox. One tool, one project, one finish line. Modest victories rebuild confidence beautifully.',
        },
        'the-quiet-archivist': {
          upright:
            'What helps is stillness. Let The Quiet Archivist dim the noise and light a small reading lamp: listen to your intuition, review the clues you have gathered and let the right page fall open.',
          reversed:
            'Help comes when The Quiet Archivist, reversed, unlocks the cabinet you have kept closed. Speaking one honest feeling to a kind listener can turn a heavy secret into lighter, shared understanding.',
        },
        'the-gardener': {
          upright:
            'What helps is patience with a trowel. Let The Gardener remind you to tend steadily, enjoy small sensory pleasures, and trust that growth happens even when you cannot see it yet.',
          reversed:
            'Help comes when The Gardener, reversed, sets down the watering can meant for others and turns it toward you. Rest, snack, stretch; let one project ripen without hurrying it.',
        },
        'the-lighthouse-keeper': {
          upright:
            'What helps is structure with a heartbeat. Let The Lighthouse Keeper help you write a simple routine, name a kind boundary and keep your promises, so calm becomes your trusty beam.',
          reversed:
            'Help comes when The Lighthouse Keeper, reversed, unclenches its grip on the logbook. Cross out one outdated rule, then underline the single commitment you most want to honor.',
        },
        'the-storyteller': {
          upright:
            'What helps is a wise elder or a well-loved book. Let The Storyteller guide you toward a mentor, a tradition that nourishes you, or a chance to teach what you have already learned.',
          reversed:
            'Help comes when The Storyteller, reversed, hands you the pen. You may rewrite inherited expectations while keeping what still feels nourishing, so the tale finally belongs to you.',
        },
        'the-two-bots': {
          upright:
            'What helps is partnership. Let The Two Bots remind you to choose from your values, ask for support and offer it back, since two power cells shared generously can light a whole city block.',
          reversed:
            'Help comes when The Two Bots, reversed, recalibrate. Return to what matters most to you, then start a gentle, honest conversation with the person you feel out of step with.',
        },
        'the-wayfarer': {
          upright:
            'What helps is forward motion. Let The Wayfarer remind you to set a clear direction, gather your competing wishes into harmony and keep rolling, even a little each day.',
          reversed:
            'Help comes when The Wayfarer, reversed, invites a pit stop. Check your wheels, drop the detour that drains you and resume at a sustainable speed that leaves room for wonder.',
        },
        'the-gentle-giant': {
          upright:
            'What helps is kindness with backbone. Let The Gentle Giant show you how to soothe wild feelings with patience, hold your ground softly and find a bravery that whispers.',
          reversed:
            'Help comes when The Gentle Giant, reversed, loosens its grip and pats your shoulder. Slow your breath, offer yourself an encouraging word and recall a time gentleness worked.',
        },
        'the-lantern-bearer': {
          upright:
            'What helps is gentle retreat. Let The Lantern Bearer lead you on a reflective walk or a cozy evening alone, then return to share the insight you discover.',
          reversed:
            'Help comes when The Lantern Bearer, reversed, opens the door. If you have been too alone, invite someone kind in; if too busy, close the door for one quiet hour.',
        },
        'the-wheel': {
          upright:
            'What helps is leaning into change. Let The Great Cog Wheel remind you that luck favors those who notice, so keep your eyes open for openings the new season is offering.',
          reversed:
            'Help comes when The Great Cog Wheel, reversed, narrows your focus. You cannot spin every gear, but you can turn one. Pick it, act on it and let the wheel handle the remainder.',
        },
        'the-fair-scale': {
          upright:
            'Honesty is your secret propulsion system. The Fair Scale helps by steadying your judgment, so you can name what is true, take ownership kindly, and watch problems shrink to the size of honeybees.',
          reversed:
            "Relief arrives when you stop carrying everyone else's luggage. The Fair Scale, reversed, offers a gentle audit: notice which worries were handed to you by others, and politely hand one back with a smile.",
        },
        'the-upside-down-bot': {
          upright:
            'Doing gloriously less is your best tool. The Upside-Down Bot recommends hanging still, letting go of the race, and viewing your situation from the ceiling, where new solutions blink like fireflies.',
          reversed:
            'Choosing is what helps most. The Upside-Down Bot, reversed, nudges you to stop half-waiting; either declare an official rest day, snacks included, or gently set your feet back on solid ground.',
        },
        'the-shedding': {
          upright:
            'The courage to travel light is your ally. The Shedding encourages you to release outgrown habits and roles with gratitude, like a hermit crab trading its snug shell for a roomier home by the tide.',
          reversed:
            'A gentle goodbye helps here. The Shedding, reversed, suggests writing a thank-you note to something you have outgrown, then setting it aside; by evening you may feel lighter than a dandelion seed.',
        },
        'the-mender': {
          upright:
            'Moderation, that underrated superhero, is on your side. The Mender recommends small blends and gentle doses, a pinch of play stirred into your work, so everything that felt torn can quietly heal.',
          reversed:
            'One modest tweak makes a world of difference. The Mender, reversed, invites you to notice where you overdo or underdo, then nudge that dial one notch toward center and let steady repair hum along.',
        },
        'the-tangle': {
          upright:
            'Gentle honesty about what holds you is your best tool. The Tangle encourages you to map your cables, notice which attachments pinch, and pull one loose thread at a time like a patient sailor.',
          reversed:
            'Celebrating every inch of slack helps enormously. The Tangle, reversed, suggests telling one supportive person what you have already untangled, and asking them to hold the flashlight for the next knot.',
        },
        'the-short-circuit': {
          upright:
            'A willingness to let the sparks fly is your ally. The Short Circuit encourages you to step back from what is wobbling, keep yourself safe and calm, and see the shake-up as the first step of a fresh build.',
          reversed:
            'Choosing change before it chooses you is what helps. The Short Circuit, reversed, suggests one deliberate, gentle release of something already cracking, turning a big jolt into a soft little hum.',
        },
        'the-night-sky-bot': {
          upright:
            'Looking up helps more than you might think. The Night-Sky Bot encourages you to trust the returning hope, share your brightness freely, and let a generous universe pour borrowed moonlight into your cup.',
          reversed:
            'Help comes in very small, very bright packages. The Night-Sky Bot, reversed, suggests writing down three tiny wins from this week; each one is a star, and together they make a map.',
        },
        'the-moon-pool': {
          upright:
            'Listening to your dreams helps beautifully. The Moon Pool encourages you to keep a notebook by your bed, honor your hunches, and let intuition paint pictures your busy mind cannot sketch alone.',
          reversed:
            'Good old-fashioned light is your helper. The Moon Pool, reversed, suggests asking one honest question or checking one fact today; clarity is often just a flashlight beam away.',
        },
        'the-sunrise-engine': {
          upright:
            'Sunshine helps, literal and otherwise. The Sunrise Engine encourages you to soak up light, celebrate small victories, and let your natural cheer carry the rest of the load.',
          reversed:
            'A deliberate dose of delight is the remedy. The Sunrise Engine, reversed, suggests stepping outside, stretching toward the sky, and doing one joyful thing, no matter how small or silly.',
        },
        'the-reboot': {
          upright:
            'Honest reflection is your rocket fuel. The Reboot encourages you to review your journey, celebrate your growth, forgive the stumbles, and answer the call to rise like a phoenix in fluffy slippers.',
          reversed:
            'Treating yourself like a dear friend helps most. The Reboot, reversed, suggests listening to the call with compassion, then taking a single doable step toward the new you.',
        },
        'the-whole-world': {
          upright:
            'Celebration is your helper. The Whole World encourages you to honor how far you have come, thank your helpers by name, and let belonging wrap around you like a warm cosmic shawl.',
          reversed:
            'Finishing well is what helps. The Whole World, reversed, suggests making a short list of loose ends, picking the easiest one, and enjoying the satisfaction of crossing it off.',
        },
      },
      hinder: {
        'the-newly-woken': {
          upright:
            'Oddly enough, what gets in the way may be too many shiny starts at once. The Newly Woken asks you to pick one dawn to walk into, so your wonder can gather into real footsteps.',
          reversed:
            'In the way stands hesitation dressed as caution, or haste dressed as bravery. The Newly Woken, reversed, invites one honest pause; then name the tiniest first move and make it before lunch.',
        },
        'the-tinkerer': {
          upright:
            "What gets in the way may be a craftsperson's perfectionism. The Tinkerer, delighted by endless adjustments, reminds you that a working machine beats a flawless drawing. Let it run a little wobbly.",
          reversed:
            'In the way: a drawer full of brilliant beginnings. The Tinkerer, reversed, kindly suggests you stop collecting parts and finish one small gadget, even a humble one, to restart your momentum.',
        },
        'the-quiet-archivist': {
          upright:
            'What gets in the way might be too much quiet. The Quiet Archivist loves research, yet endless listening can delay a needed word. Gather your clues, then let your voice join the conversation.',
          reversed:
            'In the way: an intuition you keep overruling, or feelings stored behind locked drawers. The Quiet Archivist, reversed, invites you to jot one honest note and share it with a trusted ear.',
        },
        'the-gardener': {
          upright:
            "What gets in the way might be an overflowing garden. The Gardener's generosity is beautiful, yet too many seedlings crowd each other. Choose your favorite rows and let the rest wait.",
          reversed:
            'In the way: impatience with your own unfolding, or care spent everywhere but at home. The Gardener, reversed, suggests a gentle fix: one kindness for yourself, and one bloom left to its own timing.',
        },
        'the-lighthouse-keeper': {
          upright:
            "What gets in the way might be a beam shone in every direction at once. The Lighthouse Keeper wonders if you are guarding everyone's ship; choose which harbors are truly yours to light.",
          reversed:
            'In the way: rules that have hardened into bars, or a beacon left unwatched. The Lighthouse Keeper, reversed, suggests releasing one rigid rule today and recommitting to your most meaningful promise.',
        },
        'the-storyteller': {
          upright:
            'What gets in the way might be loyalty to the old way of doing things. The Storyteller treasures tradition, but even classics get new editions; let fresh ideas share the stage.',
          reversed:
            'In the way: a rule written for someone you used to be. The Storyteller, reversed, suggests circling the sentence that pinches and drafting a kinder version that honors who you are now.',
        },
        'the-two-bots': {
          upright:
            'What gets in the way might be trying to please both sides at once. The Two Bots adore harmony, yet a heartfelt choice sometimes means picking one path; let your values decide.',
          reversed:
            'In the way: a split heart or a mismatched rhythm. The Two Bots, reversed, invite you to pause, write your deepest value on a sticky note and bring it to your next honest conversation.',
        },
        'the-wayfarer': {
          upright:
            'What gets in the way might be speeding past the scenery. The Wayfarer loves momentum, yet racing can blur the view; slow enough to notice the wildflowers on the roadside.',
          reversed:
            'In the way: a cart tugged by two horses heading opposite directions. The Wayfarer, reversed, suggests choosing one road for now and pacing yourself so the trip stays joyful.',
        },
        'the-gentle-giant': {
          upright:
            'What gets in the way might be hiding your strength out of politeness. The Gentle Giant is soft, yes, but also mighty; you are allowed to take up kind, generous space.',
          reversed:
            'In the way: self-doubt or white-knuckle control. The Gentle Giant, reversed, suggests one slow breath, one kind sentence to yourself and one small thing you can gently let go of.',
        },
        'the-lantern-bearer': {
          upright:
            'What gets in the way might be staying on the solitary trail too long. The Lantern Bearer adores reflection, yet insights grow brighter once shared; bring yours back to someone.',
          reversed:
            'In the way: loneliness wearing a cloak, or reflection you keep postponing. The Lantern Bearer, reversed, suggests one small remedy today: reach out to a friend or schedule quiet time.',
        },
        'the-wheel': {
          upright:
            'What gets in the way might be waiting for the wheel to do everything. The Great Cog Wheel brings lucky turns, yet good fortune grows brighter when you lend a hand.',
          reversed:
            'In the way: the feeling that change is happening to you. The Great Cog Wheel, reversed, suggests naming one gear within reach and turning it today, however small the click.',
        },
        'the-fair-scale': {
          upright:
            'Even good balance can become an exhausting balancing act. The Fair Scale may get in the way if you weigh every option forever; trust that fair enough is often wonderfully, cosmically enough, and choose.',
          reversed:
            'Your snag may be a tilted scale of self-judgment, all thumbs on the heavy side. The Fair Scale, reversed, suggests lifting your own thumb off, then writing one fair sentence about what you did well.',
        },
        'the-upside-down-bot': {
          upright:
            'Pausing is lovely, but endless hovering can become a hammock you never leave. The Upside-Down Bot may get in the way if you wait for perfect clarity; peek from your new angle, then act.',
          reversed:
            'A pause you keep resisting, or a wait that has gone stale, is tripping you up. The Upside-Down Bot, reversed, suggests one clear decision: rest on purpose, or right yourself and move.',
        },
        'the-shedding': {
          upright:
            'Even beautiful endings can feel wobbly in the middle. The Shedding may get in the way if you rush the release; let the old plating fall in its own time, and be tender with the bare new places.',
          reversed:
            'Something that already finished its work is still riding in your backpack. The Shedding, reversed, kindly asks you to unzip, say thanks, and leave it resting by the trail.',
        },
        'the-mender': {
          upright:
            'Even mending can stall when you try to fix everything at once. The Mender may get in the way if you chase perfect balance overnight; let healing take its unhurried, beautifully stitched time.',
          reversed:
            'A lopsided rhythm is the snag, too much of one thing crowding out another. The Mender, reversed, suggests trading one extra for one essential today and noticing how much calmer things feel.',
        },
        'the-tangle': {
          upright:
            'An attachment you have not quite noticed may be in the way. The Tangle invites you to look for the cable wrapped around your plans and simply name it; seeing it shrinks its grip.',
          reversed:
            'Stubborn knots can make progress feel invisible. The Tangle, reversed, reminds you that you have already freed a strand; ask for help with the tight spot, and refuse to let the tangle define you.',
        },
        'the-short-circuit': {
          upright:
            'Sudden change can rattle even the bravest comet. The Short Circuit may get in the way if surprises knock you off course; find a cozy corner, breathe, and let the sparks settle before rebuilding.',
          reversed:
            'Bracing against a shift that wants to happen takes a lot of energy. The Short Circuit, reversed, suggests relaxing your shoulders and gently releasing one cracked piece on purpose.',
        },
        'the-night-sky-bot': {
          upright:
            'Hope is returning, but you may still be shy about shining. The Night-Sky Bot hints that hiding your light could slow things; let one person see your sparkle, and watch the night brighten.',
          reversed:
            'A cloud of doubt may be drifting over your hope. The Night-Sky Bot, reversed, suggests not waiting for the whole sky to clear; collect one kind word or small win, and let that be enough.',
        },
        'the-moon-pool': {
          upright:
            'Mystery is lovely, but it can make the path look foggier than it is. The Moon Pool may get in the way if you wait for perfect clarity; follow your intuition one step at a time and let the mist thin.',
          reversed:
            'A worry casting a long shadow is tripping you up. The Moon Pool, reversed, invites you to shine a light on it with a simple fact check, and watch the shadow shrink to its actual size.',
        },
        'the-sunrise-engine': {
          upright:
            'Even bright energy can overheat. The Sunrise Engine may get in the way if you try to shine at full blaze all day; pace your sparkle, and let sunset be part of the plan.',
          reversed:
            'A cloud of tiredness or doubt is blocking your rays. The Sunrise Engine, reversed, suggests resting first, then doing one joyful thing to let the light back in.',
        },
        'the-reboot': {
          upright:
            'Waking to a new level can feel dazzling, even a little overwhelming. The Reboot may get in the way if you expect instant transformation; rise one step at a time, and forgive yourself for needing to.',
          reversed:
            'Harsh self-judgment may be drowning out a lovely invitation. The Reboot, reversed, suggests turning down the volume on criticism and taking one small step toward your calling.',
        },
        'the-whole-world': {
          upright:
            'Completion is wonderful, but you might be reluctant to leave the party. The Whole World may get in the way if you linger too long; savor the wholeness, then pack your bags for the next adventure.',
          reversed:
            'A loose end keeps tugging at your sleeve. The Whole World, reversed, suggests tying it up today, however small, so you can finally feel the circle close.',
        },
      },
      ground: {
        'the-newly-woken': {
          upright:
            'Underneath everything hums a quiet readiness, like bulbs dreaming under snow. The Newly Woken lives at your roots, reminding you that you have always been allowed to begin again, curious and unafraid.',
          reversed:
            'Beneath the surface, The Newly Woken, reversed, shows an old worry about getting the start exactly right. Let that worry rest; perfection is not required, only one small step taken on purpose.',
        },
        'the-tinkerer': {
          upright:
            "Underneath it all is a maker's quiet confidence. The Tinkerer lives in your foundations, reminding you that you have fixed, mended and invented before, and those clever instincts are still on duty.",
          reversed:
            'Beneath the surface, The Tinkerer, reversed, uncovers a whisper that you are not handy enough. The stars beg to differ. Prove them right by finishing one small task with care today.',
        },
        'the-quiet-archivist': {
          upright:
            'Underneath it all lies a deep archive of knowing. The Quiet Archivist tends your foundations, reminding you that every quiet observation you have ever made is still filed safely, ready to help.',
          reversed:
            'Beneath the surface, The Quiet Archivist, reversed, reveals a habit of keeping your wisdom to yourself. Your insights are a gift; offer one small truth to someone who would welcome it.',
        },
        'the-gardener': {
          upright:
            'Underneath it all is rich, dark soil. The Gardener tends your foundations, where every past kindness has turned into nourishment, quietly feeding the growth now reaching toward the light.',
          reversed:
            'Beneath the surface, The Gardener, reversed, uncovers roots a little thirsty from all your giving. Tend them gently: drink water, take a slow walk, and let your growth set its own rhythm.',
        },
        'the-lighthouse-keeper': {
          upright:
            'Underneath it all is bedrock. The Lighthouse Keeper anchors your foundations, reminding you that your steady habits and kept promises are a granite base no storm can easily move.',
          reversed:
            'Beneath the surface, The Lighthouse Keeper, reversed, reveals an old belief that control equals safety. Real safety can be softer. Loosen one grip, and keep the one promise that steadies you.',
        },
        'the-storyteller': {
          upright:
            'Underneath it all is a deep well of inherited wisdom. The Storyteller tends your foundations, reminding you that generations of good advice, family recipes and tested truths are holding you up.',
          reversed:
            'Beneath the surface, The Storyteller, reversed, reveals an old narrative about who you should be. You may keep its warmth and rewrite its ending. Start by telling a friend your truer version.',
        },
        'the-two-bots': {
          upright:
            'Underneath it all is a beautiful wiring of connection. The Two Bots tend your foundations, reminding you that your values and relationships form a circuit that keeps lighting you up.',
          reversed:
            'Beneath the surface, The Two Bots, reversed, reveal an old fear of choosing wrong. Remember that values are a trustworthy compass; consult yours, then take one honest step toward clarity.',
        },
        'the-wayfarer': {
          upright:
            'Underneath it all is a sturdy chassis of willpower. The Wayfarer tends your foundations, reminding you that your persistence has already carried you across many surprising miles.',
          reversed:
            'Beneath the surface, The Wayfarer, reversed, reveals a belief that you must hurry to be worthy. You can move steadily instead. Choose one direction and a pace that respects your energy.',
        },
        'the-gentle-giant': {
          upright:
            'Underneath it all is a mountain of quiet strength. The Gentle Giant tends your foundations, reminding you that patience and compassion have always been holding you steady.',
          reversed:
            'Beneath the surface, The Gentle Giant, reversed, reveals an old belief that strength must be loud. Yours is softer, and still real. Breathe slowly and speak to yourself kindly today.',
        },
        'the-lantern-bearer': {
          upright:
            'Underneath it all is a calm, glowing wick. The Lantern Bearer tends your foundations, reminding you that inner knowing has always been there to guide you through the dimmest evenings.',
          reversed:
            'Beneath the surface, The Lantern Bearer, reversed, reveals a habit of isolating or of avoiding your own thoughts. Gently shift it today with one kind call or one quiet hour.',
        },
        'the-wheel': {
          upright:
            'Underneath it all is a reliable rhythm. The Great Cog Wheel tends your foundations, reminding you that seasons always turn, and every farewell holds the spark of a return.',
          reversed:
            'Beneath the surface, The Great Cog Wheel, reversed, reveals a wish to control every turn. Release that heavy job. Focus on your one gear today and let the rest keep turning.',
        },
        'the-fair-scale': {
          upright:
            'Beneath everything runs a bedrock of integrity, steady as an old cathedral floor. The Fair Scale reminds you that your sense of fairness is the root system here, quietly feeding every good decision you make.',
          reversed:
            'An old imbalance may still be humming underneath, like a table with one short leg. The Fair Scale, reversed, suggests a gentle shim: notice where you give too much, and offer yourself that same generous care.',
        },
        'the-upside-down-bot': {
          upright:
            'Underneath it all lies a deep willingness to see differently. The Upside-Down Bot is your hidden root, reminding you that every great discovery once looked strange from the right-side-up world.',
          reversed:
            'Somewhere below the surface, an old habit of waiting may be quietly holding you in place. The Upside-Down Bot, reversed, invites a kind question: what would happen if you flipped over and tried one thing?',
        },
        'the-shedding': {
          upright:
            "Nature's oldest wisdom lives underneath it all: release makes room for renewal. The Shedding reminds you that you have grown through many layers before, and each one fell away to reveal someone brighter.",
          reversed:
            'An old attachment may still be quietly holding on beneath the surface. The Shedding, reversed, invites you to notice it without blame, thank it for the shelter it gave, and loosen your grip a little.',
        },
        'the-mender': {
          upright:
            'A deep talent for repair runs underneath, threaded through you like silver in stone. The Mender reminds you that you have stitched yourself back together before, and those seams hold beautifully.',
          reversed:
            'Down at the roots, an old imbalance may be tugging at the hem. The Mender, reversed, invites you to find that loose thread kindly and tie one small, steadying knot of habit today.',
        },
        'the-tangle': {
          upright:
            'Underneath it all lies a pattern woven long ago, a quiet knot at the root. The Tangle asks you to look at it with curiosity, because what is seen clearly can be loosened gently.',
          reversed:
            'Old knots are softening below the surface, like rope left in warm sun. The Tangle, reversed, reminds you that you were never the knot itself; keep loosening, and accept help gladly.',
        },
        'the-short-circuit': {
          upright:
            'Underneath it all, old wiring is being honestly replaced. The Short Circuit reveals that your foundations want to be sturdier, and you have the skill to build them better than before.',
          reversed:
            'A shaky structure may be humming with strain below the surface. The Short Circuit, reversed, invites you to inspect it kindly and loosen one weak connection yourself, calmly and on your own terms.',
        },
        'the-night-sky-bot': {
          upright:
            'A reservoir of hope as deep as the night itself lies beneath everything. The Night-Sky Bot reminds you that healing has been underway longer than you knew, and your light never truly went out.',
          reversed:
            'Hope might be hiding behind old clouds below the surface. The Night-Sky Bot, reversed, invites you to remember one time things got better, and to let that memory glow like a nightlight.',
        },
        'the-moon-pool': {
          upright:
            'At the bottom of everything lies a deep, moonlit well of intuition. The Moon Pool reminds you that your inner knowing has always spoken in symbols and dreams, and it is wiser than it lets on.',
          reversed:
            'A half-remembered worry may be stirring the water below the surface. The Moon Pool, reversed, invites you to name it plainly, check what is actually true, and let the pool settle back to calm.',
        },
        'the-sunrise-engine': {
          upright:
            'Down at the foundation hums a steady, sunny core that never truly dims. The Sunrise Engine reminds you that your natural brightness is foundational, and joy is a wonderfully renewable resource.',
          reversed:
            'Weariness may be dimming a light below the surface that is still very much there. The Sunrise Engine, reversed, invites you to recharge gently with sleep, sunshine and one small celebration.',
        },
        'the-reboot': {
          upright:
            'Quietly building for years beneath the surface is a readiness to rise. The Reboot reminds you that every lesson has prepared you, and forgiveness is the fuel.',
          reversed:
            'Self-criticism, a well-worn habit, may be muffling your calling below the surface. The Reboot, reversed, invites you to forgive one past mistake and listen again with kinder ears.',
        },
        'the-whole-world': {
          upright:
            'Round and complete as the earth itself, a deep sense of belonging rests beneath it all. The Whole World reminds you that you are part of something whole, and you always have been.',
          reversed:
            'An unfinished thread may be keeping you from feeling complete below the surface. The Whole World, reversed, invites you to gather your lessons and close that circle with gentle care.',
        },
      },
      next: {
        'the-newly-woken': {
          upright:
            'Your next step is delightfully simple: begin. The Newly Woken suggests choosing one fresh thing today, a recipe, a route, a hello, and letting curiosity lead you like a friendly kite.',
          reversed:
            'For a next step, The Newly Woken, reversed, offers a three-part charm: breathe once, check what you are carrying, then take a single small brave step you have chosen with your eyes open.',
        },
        'the-tinkerer': {
          upright:
            'Your next step: open the drawer and see what you already own. The Tinkerer suggests making one real thing from existing parts, no shopping required, and admiring how resourceful you are.',
          reversed:
            'As a next step, The Tinkerer, reversed, recommends a delightfully tiny project you can finish in an hour. Choose one tool, close the extra tabs and enjoy the click of completion.',
        },
        'the-quiet-archivist': {
          upright:
            'Your next step: ten minutes of delicious silence. The Quiet Archivist suggests sitting with your question, no screens, no rush, and writing whatever your quietest voice already knows.',
          reversed:
            'As a next step, The Quiet Archivist, reversed, recommends writing down the nudge you keep brushing aside. Then pick one trustworthy person and read them a single honest sentence.',
        },
        'the-gardener': {
          upright:
            'Your next step is to tend something you love. The Gardener suggests watering a plant, cooking a fragrant meal or sharing your abundance with a neighbor, and noticing the sweetness that follows.',
          reversed:
            'As a next step, The Gardener, reversed, recommends one act of self-tending before helping anyone else. Then choose a project and promise to let it grow at its own unhurried pace.',
        },
        'the-lighthouse-keeper': {
          upright:
            'Your next step: build a small, sturdy routine. The Lighthouse Keeper suggests choosing a daily time to tend what matters, stating one clear boundary, and letting your reliable glow do the rest.',
          reversed:
            'As a next step, The Lighthouse Keeper, reversed, recommends a gentle audit: list your rules, retire one that pinches, and recommit out loud to the one that genuinely keeps you steady.',
        },
        'the-storyteller': {
          upright:
            'Your next step: seek out a teacher or become one. The Storyteller suggests asking someone wise a sincere question, or sharing a skill with a friend, so knowledge keeps traveling warmly onward.',
          reversed:
            'As a next step, The Storyteller, reversed, recommends writing down one inherited rule, then crossing out the part that pinches and rewriting it in words that sound like you.',
        },
        'the-two-bots': {
          upright:
            'Your next step is a heartfelt yes. The Two Bots suggest committing to the choice or connection that most reflects your values, and offering a little of your energy to someone you treasure.',
          reversed:
            'As a next step, The Two Bots, reversed, recommend listing what you truly value, then using that list to open one kind, candid conversation with someone close to you.',
        },
        'the-wayfarer': {
          upright:
            'Your next step: pick a destination and roll. The Wayfarer suggests writing one clear goal for this week and taking a confident first mile toward it today.',
          reversed:
            'As a next step, The Wayfarer, reversed, recommends a quick realignment: list your competing goals, circle the one that matters most and set a pace you could keep for a month.',
        },
        'the-gentle-giant': {
          upright:
            'Your next step: meet one hard feeling with kindness. The Gentle Giant suggests naming the feeling, breathing with it and responding the way a patient friend would.',
          reversed:
            'As a next step, The Gentle Giant, reversed, recommends a three-breath reset, a kind note to yourself on the mirror and loosening your grip on one thing you cannot control.',
        },
        'the-lantern-bearer': {
          upright:
            'Your next step: take a slow walk without headphones. The Lantern Bearer suggests letting your thoughts wander, noticing what becomes clear, then sharing one insight with someone you love.',
          reversed:
            'As a next step, The Lantern Bearer, reversed, recommends asking yourself which you have missed, company or quiet, then booking one hour of it this week.',
        },
        'the-wheel': {
          upright:
            'Your next step: welcome the turn. The Great Cog Wheel suggests saying yes to one new opportunity this week and noticing how often the universe sends lucky gears your way.',
          reversed:
            'As a next step, The Great Cog Wheel, reversed, recommends writing down what is changing, circling the one part you can influence and taking a small action on it today.',
        },
        'the-fair-scale': {
          upright:
            'Here is a beautifully straightforward move. Guided by The Fair Scale, say one true thing kindly, take responsibility for your part, and watch the universe nod along like a pleased old owl.',
          reversed:
            'Grab a pencil and weigh things again. The Fair Scale, reversed, invites you to write two columns, yours and not yours, then cross off one weight you were never meant to lift.',
        },
        'the-upside-down-bot': {
          upright:
            'Take a sacred pause. Let The Upside-Down Bot guide you: sit, lie down, or stand on your head in spirit, and jot down whatever the new view reveals within five unhurried minutes.',
          reversed:
            'End the limbo kindly. The Upside-Down Bot, reversed, suggests setting a little timer for your waiting, and when it chimes, either rest fully or take one upright step.',
        },
        'the-shedding': {
          upright:
            'Try a small, joyful letting go. With The Shedding as guide, choose one finished thing, bless it with gratitude, and clear it away so new growth can find the sunlight.',
          reversed:
            'Pick one object, habit or story that has completed its mission. The Shedding, reversed, suggests thanking it, setting it down gently, and taking a slow walk to enjoy the new lightness.',
        },
        'the-mender': {
          upright:
            'Make a gentle blend. Inspired by The Mender, pair something you must do with something you love, and let that little recipe stitch your day into one comfortable piece.',
          reversed:
            'Choose one habit that feels out of proportion. The Mender, reversed, suggests adjusting it by just ten percent this week and trusting small, steady repair to do the rest.',
        },
        'the-tangle': {
          upright:
            'Write a single, honest sentence. Guided by The Tangle, name one habit that holds you too tightly, without blame, and enjoy the first small pull toward freedom.',
          reversed:
            'Throw a tiny party for the strand you have already freed. The Tangle, reversed, then suggests asking one helper to sit with you while you work on the next knot.',
        },
        'the-short-circuit': {
          upright:
            'Let the fizz settle, then pick up one honest brick. After The Short Circuit rattles things, choose what is worth rebuilding and lay the first piece on solid ground.',
          reversed:
            'Name one thing that is already cracking and release it gently today. The Short Circuit, reversed, promises that a chosen change tends to be smaller, softer and far kinder.',
        },
        'the-night-sky-bot': {
          upright:
            'Share a little starlight. With The Night-Sky Bot as guide, offer one hopeful word to someone today; generosity loves company, and the universe is clearly in the mood.',
          reversed:
            'Go stargazing in miniature. The Night-Sky Bot, reversed, suggests noticing one good thing before bed tonight, naming it out loud, and letting that small light be enough.',
        },
        'the-moon-pool': {
          upright:
            'Do a little moon-gazing. Inspired by The Moon Pool, jot down a dream or a hunch tonight and notice which image keeps rising; it may be guiding you somewhere lovely.',
          reversed:
            'Turn on the lights. The Moon Pool, reversed, suggests writing down your biggest worry, then asking one trusted person or checking one reliable source, and believing what you find.',
        },
        'the-sunrise-engine': {
          upright:
            'Celebrate something. With The Sunrise Engine as guide, name three things going well, share one with a friend, and let that warmth spread like morning across a meadow.',
          reversed:
            'Go find the sun. The Sunrise Engine, reversed, suggests ten minutes outside or by a window doing one joyful thing, letting that light recharge your spirit.',
        },
        'the-reboot': {
          upright:
            'Answer the call. With The Reboot as guide, write down how far you have come, forgive one thing, and say yes to an invitation that makes your heart sit up straight.',
          reversed:
            'Listen for the call with kindness. The Reboot, reversed, suggests naming one thing you have been avoiding, forgiving yourself for waiting, and taking just one step toward it.',
        },
        'the-whole-world': {
          upright:
            'Throw a small celebration. Guided by The Whole World, honor a completed journey, thank someone who helped you, and enjoy the wholeness before your next adventure begins.',
          reversed:
            'Tie up one loose end. The Whole World, reversed, suggests choosing the smallest unfinished piece, completing it today, and letting yourself feel the satisfaction you have earned.',
        },
      },
    },
    cardText: {
      'the-newly-woken': {
        prompt:
          'What bright beginning is the universe holding the door open for?',
      },
      'the-tinkerer': {
        prompt:
          'What small miracle could you build from the treasures already in reach?',
      },
      'the-quiet-archivist': {
        prompt:
          'What secret has the moon been whispering to your inner library?',
      },
      'the-gardener': {
        prompt: 'What blossom in your life is begging for one more sunbeam?',
      },
      'the-lighthouse-keeper': {
        prompt: 'What steady beam would help your ship sail home with joy?',
      },
      'the-storyteller': {
        prompt:
          'Which old legend is cheering you on from the starry bleachers?',
      },
      'the-two-bots': {
        prompt: 'Which choice makes your heart hum like a tuning fork?',
      },
      'the-wayfarer': {
        prompt: 'Where is your bright chariot of wishes eager to carry you?',
      },
      'the-gentle-giant': {
        prompt:
          'Where could your tenderness turn out to be a secret superpower?',
      },
      'the-lantern-bearer': {
        prompt:
          'What shimmering truth appears when you walk slowly under the stars?',
      },
      'the-wheel': {
        prompt: 'Which lucky season is the cosmic wheel spinning your way?',
      },
      'the-fair-scale': {
        prompt: 'What choice would leave the whole sky nodding in approval?',
      },
      'the-upside-down-bot': {
        prompt:
          'What delightful surprise appears when you turn your world upside down?',
      },
      'the-shedding': {
        prompt:
          'What old shell are you ready to bless and release to the stars?',
      },
      'the-mender': {
        prompt:
          'What two ingredients in your life want to become one golden blend?',
      },
      'the-tangle': {
        prompt: 'Which glittering knot are you finally ready to untie?',
      },
      'the-short-circuit': {
        prompt:
          'What dazzling new structure wants to rise from this bright jolt?',
      },
      'the-night-sky-bot': {
        prompt: 'Which star is quietly lighting your path toward hope?',
      },
      'the-moon-pool': {
        prompt: 'What dream is the moon trying to paint across your waters?',
      },
      'the-sunrise-engine': {
        prompt: 'What golden joy is pouring in through your windows today?',
      },
      'the-reboot': {
        prompt: 'What cosmic wake-up call is inviting you to rise and shine?',
      },
      'the-whole-world': {
        prompt:
          'What glorious circle are you ready to celebrate with the whole cosmos?',
      },
      'ace-of-breezes': {
        upright:
          'A brilliant new idea has blown in like a kite string dropped from the clouds into your waiting hand. Grab hold, give it room to rise, and let your words carry fresh, clear air to everyone you meet.',
        reversed:
          'A fresh insight is hovering nearby, but it may need a cleaner sky before it lands. Clear a little mental space, quiet the chatter, and wait for one bright, clear thought to settle on your shoulder.',
        prompt: 'What fresh idea keeps tapping at the window of your mind?',
      },
      'ace-of-cogs': {
        upright:
          'A shiny new gear has rolled to your doorstep, gleaming like a golden coin tossed by a friendly star. Pick it up, fit it into your life, and build something steady around this fresh opportunity.',
        reversed:
          'A new beginning in your work or home may still be warming up its engine. Clear a little space, simplify one corner of your world, and take the next step one gear at a time.',
        prompt:
          'Which practical opportunity is quietly waiting at your doorstep?',
      },
      'ace-of-currents': {
        upright:
          'A brimming cup of tenderness is being offered to your heart, sparkling like a tide pool at sunrise. Accept it with both hands, let your feelings flow freely, and watch fresh connection ripple outward.',
        reversed:
          'A new feeling or friendship is stirring beneath the surface, still shy about breaking into daylight. Make a little quiet room for it, be gentle with your heart, and let the waters settle at their own pace.',
        prompt: 'What new tenderness is quietly asking to be welcomed in?',
      },
      'ace-of-sparks': {
        upright:
          'A brand-new ember has dropped from a passing comet straight into your hands, and it is warm with possibility. Plant it somewhere sunny, let your enthusiasm sing out loud, and share the glow with anyone who wanders near.',
        reversed:
          'Your new spark is real, but it seems to be waiting backstage for its cue, flickering politely. Clear one small corner of your week, give the ember some air, and strike the match again on purpose.',
        prompt: 'Which tiny ember is begging you to fan it into flame?',
      },
      'apprentice-of-breezes': {
        upright:
          "A curious young scholar with ink on their fingers is buzzing around your thoughts like a honeybee in clover. Stay playful, ask everything, and let beginner's eyes notice the clever details that experts often hurry past.",
        reversed:
          'Your curiosity may be fluttering everywhere at once, or hiding behind a shy silence. Choose one question you truly care about, follow it a little further, and let the rest of the chatter fade.',
        prompt:
          'Which question has been circling your mind like a curious bird?',
      },
      'apprentice-of-cogs': {
        upright:
          "A diligent young learner is rolling up their sleeves in your work and home life. Stay playful, ask every practical question, and let beginner's eyes discover clever shortcuts that experts often miss.",
        reversed:
          'Your curiosity about practical matters may be scattered or hesitant. Pick one useful skill you genuinely want to learn, follow it a little further, and build your confidence step by step.',
        prompt: 'Which practical skill would you love to learn next?',
      },
      'apprentice-of-currents': {
        upright:
          'A curious young dreamer is wading into your feelings with a bucket full of questions. Stay playful and open, ask your heart what it truly wants, and let fresh eyes reveal tenderness that worldly wisdom overlooks.',
        reversed:
          'Your emotional curiosity may be scattered like minnows, or hiding shyly behind a rock. Choose one heartfelt question you genuinely care about, follow it gently, and be tender with yourself as it unfolds.',
        prompt: 'What would your heart ask if it felt completely safe?',
      },
      'apprentice-of-sparks': {
        upright:
          "A wide-eyed apprentice has arrived to poke at your creative fire with wonderful questions. Stay playful, ask everything twice, and let beginner's eyes notice the shimmering details that seasoned experts stroll right past.",
        reversed:
          'Your curiosity may be flitting like a firefly in a jar, bright but scattered, or hiding shyly under a leaf. Pick one question that thrills you and follow its glow a few steps further.',
        prompt: 'Which question would you chase if nobody were watching?',
      },
      'eight-of-breezes': {
        upright:
          'Your mind is becoming a beautifully tuned instrument through study, writing and careful practice. Each repetition sharpens your words like wind polishing a mountain, so keep going and enjoy the music.',
        reversed:
          'Learning may feel like a dull drill lately, or the practice may have blown away entirely. Reconnect with the joy of thinking for its own sake, and quiet the noise until a single bright idea sparkles.',
        prompt: 'What subject makes your mind light up like a lantern?',
      },
      'eight-of-cogs': {
        upright:
          'You are becoming a true artisan, honing your skills one careful stitch at a time. Each focused repetition turns effort into mastery, like a clockmaker coaxing a tiny gear into perfect rhythm.',
        reversed:
          'Your daily practice may feel like a grind lately, or it may have slipped away entirely. Rediscover the simple joy of making things with care, and rebuild the habit one gear at a time.',
        prompt: 'Which skill in your hands is quietly becoming a superpower?',
      },
      'eight-of-currents': {
        upright:
          'You are practicing the delicate art of connection, one honest conversation at a time. Each attentive moment polishes your emotional craft like sea glass tumbling in the surf, finer with every pass.',
        reversed:
          'Tending your relationships may feel like a chore lately, or the habit has drifted out to sea. Rediscover the joy of simply being with people, and be gentle with your heart while it relearns the rhythm.',
        prompt: 'Which small habit of kindness brings you the most joy?',
      },
      'eight-of-sparks': {
        upright:
          'Your hands are learning a secret language, one patient practice session at a time. Each repetition polishes your creative fire like a river smoothing a stone, so keep going and enjoy how fine the work becomes.',
        reversed:
          'Practice may feel like a treadmill lately, or it may have wandered off entirely. Find the delight hidden inside the craft itself, play for five minutes with no goal, and let your fire remember why it loves this.',
        prompt: 'Which part of your craft makes you lose track of time?',
      },
      'elder-of-breezes': {
        upright:
          'A wise counselor with sky-bright eyes is guiding your thoughts and words. Lead with calm reason, make fair decisions, and share your knowledge generously; your clear voice helps everyone find their way.',
        reversed:
          'Your wisdom may have stiffened into insisting on being right. Stay open to new ideas, let others lead the conversation sometimes, and quiet the chatter until a fresh, clear thought arrives.',
        prompt: 'Which new idea could you welcome with an open mind?',
      },
      'elder-of-cogs': {
        upright:
          'A seasoned builder with flour on their sleeves and star maps in their pockets is guiding your work and resources. Lead with calm experience, make fair decisions, and share your practical wisdom generously.',
        reversed:
          'Your mastery over work, home or money may have hardened into tight control. Stay open to fresh approaches, let others lead sometimes, and loosen your grip like a kite string on a fine day.',
        prompt:
          'Which part of your domain could someone else lead for a while?',
      },
      'elder-of-currents': {
        upright:
          'A wise, steady heart is guiding your feelings, like a calm sea captain who has weathered many tides and still whistles at dawn. Lead with emotional maturity, make fair decisions, and share your hard-won compassion generously.',
        reversed:
          "Your emotional wisdom may have hardened into wanting to steer every feeling, yours and everyone else's. Stay open to new perspectives, let others take the helm sometimes, and be gentle with your heart.",
        prompt: "Where could you let someone else's feelings guide the course?",
      },
      'elder-of-sparks': {
        upright:
          'A seasoned leader with comet dust on their sleeves is guiding your creative fire. Lead with calm experience, make fair choices, and share your hard-won wisdom generously; your example is a beacon others can steer by.',
        reversed:
          'Your mastery may have stiffened into a firm grip on the steering wheel. Loosen your hands, welcome a surprising new idea, and let someone else lead the parade for a while; your fire will thank you.',
        prompt: 'Whose fresh idea could you welcome into your bright domain?',
      },
      'five-of-breezes': {
        upright:
          'A blustery season of crossed words and tangled thoughts is testing you, yet every gust eventually tires itself out. These challenges are teaching you which ideas and conversations are truly worth keeping.',
        reversed:
          'The loudest mental storm is calming, and the sky is starting to clear in ribbons of blue. Accept a helpful word from someone kind, mend any bent conversations, and notice how much wiser your words have become.',
        prompt:
          'Which hard conversation taught you something you want to keep?',
      },
      'five-of-cogs': {
        upright:
          'A lean stretch is testing your work, home or resources, but even the coldest winter gives way to crocus season. These challenges are revealing what you truly need, and showing you how resourceful you are.',
        reversed:
          'The leanest part of this season is easing, and warmth is creeping back into the hearth. Accept the help being offered, mend what was bent, and notice how much practical wisdom you have gained.',
        prompt: 'Which kind of support could you accept with an open hand?',
      },
      'five-of-currents': {
        upright:
          'Choppy waters are testing your feelings and friendships, but these waves are passing weather, not your forever. Each splash is teaching you which bonds and joys are truly worth keeping close to your heart.',
        reversed:
          "The roughest emotional tide is ebbing, and the beach is reappearing, pebble by shining pebble. Accept a friend's steady hand, mend what got bent, and notice how much tenderness and wisdom you gathered.",
        prompt: 'Which bond held you steady when the water grew choppy?',
      },
      'five-of-sparks': {
        upright:
          'A gusty stretch is rattling your lanterns, but storms like this blow through and leave the air sparkling. Each challenge is quietly showing you which flames are truly yours to keep, so stay bright and share your warmth.',
        reversed:
          'The strongest winds around your ambitions are finally settling, and the sky is clearing at its edges. Accept a helping hand, mend whatever got bent, and admire how much brighter and wiser your flame has become.',
        prompt: 'Which part of your fire proved stronger than you expected?',
      },
      'four-of-breezes': {
        upright:
          'Your busy mind has found a hammock strung between two stars, and it deserves a long, restful sway. Enjoy the clarity you have earned, take a quiet pause, and let your thoughts drift by like clouds.',
        reversed:
          'Your mental rest may have turned into restless spinning, or a quiet that feels stuck. Choose a pause that truly clears your head, like a slow walk under open sky, and find one calm thought.',
        prompt: 'What would truly give your thoughts room to breathe?',
      },
      'four-of-cogs': {
        upright:
          'Your home and resources have settled into a cozy, steady season, like a warm kitchen on a snowy evening. Appreciate the solid foundation you have built and enjoy a well-earned, restoring pause.',
        reversed:
          'Your security may have turned into clutching tightly or into a stillness that feels stuck. Choose a pause that truly restores you, and loosen your grip just enough to let new air in.',
        prompt:
          'What would help you feel secure without holding on so tightly?',
      },
      'four-of-currents': {
        upright:
          'Your heart has drifted into a calm, moonlit cove where nothing needs to happen right away. Rest in the steady ground of your relationships, float awhile on borrowed moonlight, and let restoring quiet fill you up.',
        reversed:
          'Your emotional calm may have turned into a still pond that is starting to feel a little stuck. Choose a pause that genuinely refreshes you, perhaps with someone kind, and let fresh water trickle in.',
        prompt: 'What would make your quiet hours feel truly nourishing?',
      },
      'four-of-sparks': {
        upright:
          'Your inner fire has earned a cozy hearth night, with lanterns, cocoa and nothing urgent on the calendar. Celebrate the solid ground you have built, take a long, restoring pause, and let the coals glow softly.',
        reversed:
          'Your rest may have turned fidgety, like a cat that keeps circling but never settles on the cushion. Choose a pause that truly refuels you, then rekindle your flame deliberately when you feel the warmth return.',
        prompt: 'What kind of rest would make your inner fire glow brighter?',
      },
      'keeper-of-breezes': {
        upright:
          'A thoughtful guardian is watching over your ideas and words, choosing each with care. Your wise, warm presence helps others think more clearly, like a lighthouse sweeping kindly over a foggy bay.',
        reversed:
          'Helping everyone else untangle their thoughts may have left your own mind feeling drained. Turn some of that patient care inward, refill your quiet, and find one clear thought just for you.',
        prompt: 'What does your own mind need to hear from you today?',
      },
      'keeper-of-cogs': {
        upright:
          'A nurturing guardian is tending your home, work and resources with warm, capable hands. Your steady presence makes everything around you flourish, like a kitchen garden that feeds the whole neighborhood.',
        reversed:
          "Caring for everyone's practical needs may have left your own pantry running low. Turn some of that nurturing inward, refill your own cup, and simplify your load wherever you can.",
        prompt: 'What practical comfort could you give yourself this week?',
      },
      'keeper-of-currents': {
        upright:
          'A compassionate guardian is holding the lantern over your friendships and feelings. Your warmth and wisdom act like a calm harbor, and everyone nearby seems to breathe easier and bloom in your company.',
        reversed:
          "Caring for everyone's feelings may have left your own well running shallow. Turn some of that beautiful tenderness inward, refill your cup with rest and joy, and let your heart settle softly.",
        prompt: 'What would it look like to comfort yourself today?',
      },
      'keeper-of-sparks': {
        upright:
          'A warm-hearted guardian is tending your creative hearth, feeding it with wisdom and kindness. Your steady presence makes everything nearby bloom, like a garden that leans toward the one who always remembers to water it.',
        reversed:
          "You have been keeping everyone else's candles lit, and your own wick may be running short. Turn that lovely nurturing inward, refill your cup with something joyful, and let your flame rest before it rises again.",
        prompt: "How could you tend your own fire as lovingly as others'?",
      },
      'nine-of-breezes': {
        upright:
          'Your long project of thought is nearly complete, the final pages fluttering into place like moths around a porch light. Pause to admire the understanding you have gathered, and trust your clear mind through the last stretch.',
        reversed:
          'The final chapter of your thinking may seem strangely far away. Ease up on worry, ask someone to read over your shoulder, and remember that good enough words can still sing beautifully.',
        prompt: 'What have you already figured out that deserves applause?',
      },
      'nine-of-cogs': {
        upright:
          'Your hard work is nearly finished, ripening like an orchard heavy with golden fruit and humming honeybees. Pause to appreciate the comfort and skill you have gathered, and trust yourself through the final stretch.',
        reversed:
          'Completion in your work or home may seem strangely far off. Ease up on worry, ask for practical support, and let good enough be enough as you finish one small task at a time.',
        prompt:
          'What comforts have you built that deserve your grateful attention?',
      },
      'nine-of-currents': {
        upright:
          "Your heart's long voyage is almost home, and the harbor lights are twinkling just ahead. Pause to cherish the friendships and feelings you have gathered, and trust the gentle current through the final stretch.",
        reversed:
          'Emotional fulfillment may seem oddly far, like a shoreline that keeps shimmering just out of reach. Ease up on worry, lean on someone who loves you, and let good enough feel wonderfully enough.',
        prompt: 'Which treasure of the heart have you already brought home?',
      },
      'nine-of-sparks': {
        upright:
          "Your creative journey is rounding the final bend, and the finish ribbon is fluttering just ahead like a streamer on a comet's tail. Pause to admire everything you have gathered, then trust your momentum to carry you home.",
        reversed:
          'The finish line may seem to keep sliding away like a mischievous mirage. Loosen your grip on worry, ask a friend to jog beside you, and remember that good enough is often gloriously enough.',
        prompt:
          'What have you already gathered that deserves a proper celebration?',
      },
      'seven-of-breezes': {
        upright:
          'Your convictions are being tested, like a kite holding steady through a long, gusty afternoon. Stay patient and keep speaking your truth; your thoughtful, steady effort is quietly gaining altitude.',
        reversed:
          'A few clouds of doubt are muddying your thinking. Revisit the reasons you started, decide which ideas still deserve your attention, and quiet the chatter until one clear thought shines through.',
        prompt:
          'Which belief of yours is worth defending with gentle patience?',
      },
      'seven-of-cogs': {
        upright:
          'You have planted your seeds and now comes the patient part, like a gardener waiting for pumpkins to swell under harvest moons. Hold steady, keep tending, and trust that your quiet effort is already paying off.',
        reversed:
          'Doubt may be creeping into your work or home plans, like weeds in a sleepy garden. Revisit why you started, choose which commitments still deserve your energy, and tend the rest with patience.',
        prompt:
          'Which slow-growing project deserves a little more patience from you?',
      },
      'seven-of-currents': {
        upright:
          'Your heart is being asked to trust, like a sailor holding course through silver mist toward a harbor only felt. Stay patient; your loyal, steady care is quietly reaching the people who matter most.',
        reversed:
          'Small doubts may be lapping at the shores of your friendships. Remember why you first opened your heart, choose which bonds still deserve your devotion, and let yourself settle gently into that choice.',
        prompt:
          'Which relationships still make your heart feel safe and known?',
      },
      'seven-of-sparks': {
        upright:
          'Your faith is being tested, like a lighthouse keeper on a foggy night, and you are doing beautifully. Hold your ground with patience; your steady effort is already glinting on the horizon, quietly paying off.',
        reversed:
          'A little fog of doubt has drifted around your ambitions and dimmed the view. Remember the first thrill that set you in motion, then choose which promises still deserve your precious fire, and let the rest rest.',
        prompt: 'What first lit your fire, and does it still burn true?',
      },
      'six-of-breezes': {
        upright:
          'Ideas and kind words are fluttering back and forth like paper airplanes between friends. Every encouraging thing you say gets carried back to you on the wind, so keep the conversation generous and bright.',
        reversed:
          'Lately you may be doing most of the listening, or most of the talking, and the exchange feels uneven. Let yourself be heard as well as hear others, and keep the conversation balanced and kind.',
        prompt:
          'Who deserves to hear the encouraging words you have been saving?',
      },
      'six-of-cogs': {
        upright:
          'Resources are flowing freely through your hands like coins tossed into a wishing well that pays you back. Generosity returns to you, and every bit of kindness you share keeps happily circulating.',
        reversed:
          'The balance of giving and receiving in your practical life may feel one-sided. Let yourself accept help as well as offer it, and keep the circle fair, bright and easy to join.',
        prompt: 'Where might generosity flow more evenly in your daily life?',
      },
      'six-of-currents': {
        upright:
          'Kindness is flowing in both directions like a happy little river, carrying gifts between you and the people you love. Whatever warmth you share now keeps circling back, sweeter each time it returns.',
        reversed:
          'The tide of affection may feel lopsided, with you doing most of the giving. Let yourself be cared for too, receive with an open heart, and keep the circle of your friendships fair and gentle.',
        prompt: 'How might you let love flow back toward you today?',
      },
      'six-of-sparks': {
        upright:
          'Generosity is pouring through your creative life like honey through a sun-warmed hive. Every spark you share comes buzzing back to you, so keep trading encouragement, ideas and applause with the beautiful people around you.',
        reversed:
          "Lately your fire may be warming everyone's hands except your own, and the exchange feels lopsided. Let someone return the favor, receive their kindness without fuss, and keep your circle of warmth fair and glowing.",
        prompt:
          "Where could you let someone else's warmth reach you this week?",
      },
      'ten-of-breezes': {
        upright:
          'Your mind is full to the brim with ideas, a whole season of learning gathered like dandelion seeds in a jar. Savor this richness, and share the thinking so it stays a joyful blessing.',
        reversed:
          'Your thoughts may be crowded with worries that belong to other people. Set down the mental load that is not yours to carry, keep the ideas that delight you, and find one clear thought.',
        prompt: 'Which thoughts could you set down to make room for wonder?',
      },
      'ten-of-cogs': {
        upright:
          'A whole cycle of effort has been gathered into a bountiful home, warm and full like a family feast. Savor this abundance, and share the load generously so it stays a blessing for everyone.',
        reversed:
          'Your practical life may be piled high with responsibilities that are not truly yours. Set down what you were never meant to carry, keep what still brings you life, and wave the rest off gratefully.',
        prompt:
          'Which responsibilities truly belong on your shelf, and which belong elsewhere?',
      },
      'ten-of-currents': {
        upright:
          'A full rainbow of belonging is arching over your heart, a whole cycle of love gathered in. Savor the abundance of your people, and share the caring so this blessing keeps overflowing for everyone.',
        reversed:
          'Your heart may be carrying a heavier tide than it was ever meant to hold. Set down the feelings that belong to others, keep the connections that bring you life, and rest your tender heart awhile.',
        prompt: 'Which feelings are yours to hold, and which can you release?',
      },
      'ten-of-sparks': {
        upright:
          'A whole season of passion is harvested and heaped high, glowing like a bonfire of gathered dreams. Savor this abundance, and share the carrying so the blessing stays light enough to dance with.',
        reversed:
          'Your arms may be overflowing with torches that belong to other people. Gently set down what is not yours to carry, keep the flames that still make you feel alive, and give your shoulders a rest.',
        prompt: 'Which torch could you hand back so you can travel lighter?',
      },
      'three-of-breezes': {
        upright:
          'Your ideas are taking first flight, and a flock of clever companions is ready to fly beside you. Brainstorm out loud, share your words freely, and let teamwork lift this young notion into something sturdy.',
        reversed:
          'Your thinking may be circling alone in a small room with the windows shut. Invite another mind into the conversation, let them add their notes, and quiet the swirl until one clear idea emerges.',
        prompt:
          'Whose fresh perspective could open the windows of your thinking?',
      },
      'three-of-cogs': {
        upright:
          'Your practical projects are taking shape, like the first bricks of a castle you can actually live in. Teamwork and shared skill turn this young foundation into something sturdy, lasting and quietly magnificent.',
        reversed:
          'You may be building alone, hauling every brick yourself, and progress has slowed. Invite collaborators onto the site, let others add their craft, and watch the walls rise together.',
        prompt: 'Who could bring their tools to help your project grow?',
      },
      'three-of-currents': {
        upright:
          'Your friendships are sprouting like sea grass in a sunlit lagoon, swaying together in one rhythm. Shared laughter and gathered effort help this tender growth become something real, so call your people and celebrate.',
        reversed:
          'You may be trying to carry the whole emotional tide alone, and the growth has slowed. Invite your friends to add their part, let them hold a corner of the net, and be tender with yourself meanwhile.',
        prompt: 'Which friend would love to help you carry this feeling?',
      },
      'three-of-sparks': {
        upright:
          'Green shoots are rising from your creative soil, and a whole chorus of helpers is ready to water them. Shared effort turns this little sprout into a sturdy sunflower, so invite the crowd and let your enthusiasm spread.',
        reversed:
          'Your bold idea has been growing in a greenhouse built for one, and it is craving more company. Open the door to a collaborator or two, let them add their colors, and rest your spark between sessions.',
        prompt: 'Who could you invite to help your bright idea grow taller?',
      },
      'two-of-breezes': {
        upright:
          'Two ideas are swirling together like swallows tracing loops through the evening sky. A thoughtful choice or a happy meeting of minds is clearing the path ahead, so speak clearly and let the fresh air in.',
        reversed:
          'Your thoughts may be tugging between two directions, leaving you spinning like a weathervane in a mixed wind. Name both options honestly, then quiet the chatter until one clear thought rises.',
        prompt: 'What would you choose if you trusted your clearest thought?',
      },
      'two-of-cogs': {
        upright:
          'Your daily life is juggling two spinning wheels with surprising grace, like a street performer under fairy lights. A thoughtful choice or helpful partnership will keep everything rolling forward smoothly.',
        reversed:
          'Your work, home or budget may feel wobbly, like a cart with one wheel slightly off. Name both options honestly before choosing, simplify where you can, and let the cart roll on gently.',
        prompt: 'Which two priorities are asking for a kinder balance?',
      },
      'two-of-currents': {
        upright:
          'Two hearts are drifting toward each other like little boats finding the same harbor light. A sweet partnership or a thoughtful choice in love and friendship is opening the way, so let the connection deepen.',
        reversed:
          'Your heart may be bobbing between two shores, unsure which tide to trust. Name both longings honestly and kindly before you choose, and give your feelings some soft, unhurried time to settle.',
        prompt: 'Which connection makes your heart feel most like itself?',
      },
      'two-of-sparks': {
        upright:
          'Two bright flames are circling each other like binary stars, curious about a shared orbit. A wise choice or a spirited partnership is lighting the path ahead, so follow the warmth and let your excitement lead the dance.',
        reversed:
          'Your fire seems split between two horizons, and the indecision is making both flames sputter a little. Say each option out loud, honestly and kindly, then let your inner furnace rest before you pick a direction.',
        prompt:
          'Which two bright possibilities are asking you to choose a dance partner?',
      },
      'wanderer-of-breezes': {
        upright:
          'A quick-witted traveler is racing across your thoughts on the back of a brisk wind. Chase your ideas with energy, speak up boldly, and let decisive action blow open doors that were stuck shut.',
        reversed:
          'Your thoughts may be sprinting ahead of your plans or idling at the crossroads. Check your direction before you speed up again, and quiet the chatter until one clear thought points the way.',
        prompt: 'Where would a bold, clear word take you next?',
      },
      'wanderer-of-cogs': {
        upright:
          'A steady traveler with a well-packed satchel is moving purposefully through your work and resources. Pursue your goals with energy, because each practical action you take opens a new and promising door.',
        reversed:
          'Your progress may be racing ahead without a map or stalled at the side of the road. Check your direction before speeding up again, and take the journey one sensible gear at a time.',
        prompt:
          'Which practical step would move you meaningfully forward today?',
      },
      'wanderer-of-currents': {
        upright:
          'A romantic traveler with a heart full of songs is drifting through your relationships. Follow what moves you with warm energy; a heartfelt invitation or a brave confession might open a beautiful new door.',
        reversed:
          'Your heart may be racing toward a feeling too quickly or paddling in circles. Pause to check your direction, listen to what you truly need, and set out again when the waters feel kind.',
        prompt: 'Where is your heart longing to travel next?',
      },
      'wanderer-of-sparks': {
        upright:
          'A bold traveler with a lantern and very good boots is striding through your ambitions. Chase what calls you with gusto, because action is the key that opens doors you did not even know existed.',
        reversed:
          'Your adventurous spirit may be galloping too fast or idling at the crossroads, unsure where to point its horse. Check your compass against your heart, then set off again at a pace you can enjoy.',
        prompt: 'Where is your restless spirit trying to take you next?',
      },
    },
  },
}
