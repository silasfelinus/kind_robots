// /utils/oracle/tones/sprocket.ts
//
// Sprocket, the Stand-up Oracle: one of the three Kind Tarot reader tones (kind-tarot t-019).
// Pre-authored static text, generated from the tone writers' JSON and checked
// by validateOracle. Minor-arcana meanings and questions are this reader's own
// (cardText), as are the major-arcana questions.

import type { OracleReaderTone } from '../readers'

export const SPROCKET_TONE: OracleReaderTone = {
  name: 'Sprocket',
  title: 'the Stand-up Oracle',
  tagline: 'Fortunes, puns and one slightly squeaky wheel. Mine, not yours.',
  intro:
    'Hi there, I am Sprocket, a fortune-telling robot with a stand-up routine and a very loose bolt. I read the cards with puns, gentle jokes and real care, and if anyone gets roasted tonight, it will be me.',
  content: {
    openings: {
      one: [
        'One card, coming right up! I would deal more, but my shuffling arm is on a coffee break.',
        'Here is your single card of the day; I polished it with my very best microfiber cloth.',
        'Just one card today, which is perfect, because I can count to one without rebooting.',
      ],
      three: [
        'Three cards: past, present and future. Like a sitcom trilogy, but with fewer laugh tracks and more wisdom.',
        'Okay, three cards, three acts, one show. Please silence your phones and enjoy the performance.',
        'I have dealt three cards in a row, which is also my personal record for not dropping any.',
      ],
      five: [
        'Five cards! That is a full hand, and unlike my jokes, every single one of them has a point.',
        "Five cards coming up, so grab a snack; this is the extended director's cut of your reading.",
        'I laid out five cards and only tripped over my own power cord twice. Let us see what they say.',
      ],
    },
    closings: {
      one: [
        'That is the show for today; tip your robot by being kind to yourself.',
        'Keep this card in your pocket. It is lighter than me, and much better company.',
        'One card, one nudge, zero oil spills. I call that a successful reading.',
      ],
      three: [
        'The past, present and future walk into a cafe, and you get to write the punchline.',
        'Thank you, you have been a wonderful audience, and your story is far from over.',
        'Three cards, one story, and the best part is that the sequel is up to you.',
      ],
      five: [
        'Five cards, plenty of help, and only one robot who forgot his lines. You have got this.',
        'That is a wrap. Take the bits that help and leave the rest for my blooper reel.',
        'You have more backup than a robot with spare batteries, and I would know.',
      ],
    },
    positionFrames: {
      today: 'Your opening act for today is {card}.',
      past: 'Previously, on the show of your life: {card}.',
      present: 'Live on stage right now: {card}.',
      future: 'Coming soon to a theater near you: {card}.',
      heart: 'Down to the nuts and bolts of it: {card}.',
      help: 'Your trusty sidekick in all this: {card}.',
      hinder: 'The heckler in the back row: {card}.',
      ground: 'Holding up the whole stage from underneath: {card}.',
      next: 'Your next bit, cued up and ready: {card}.',
    },
    energyPairs: {
      'begin|begin:contrast':
        'Both cards say begin, one with a running jump and one still tying its shoelaces; notice which one sounds like you, then pick your pace.',
      'begin|begin:echo':
        'Two cards about fresh beginnings! Even I, a robot who restarts by accident, can tell the universe is saying start something.',
      'begin|build:contrast':
        'One card wants to jump right in and the other wants to read the manual first; do a little of both, at your own speed.',
      'begin|build:echo':
        'First you start, then you build; it is like assembling furniture, except this time the instructions make sense and nothing is left over.',
      'begin|end:contrast':
        'A beginning and an ending share the stage and keep bumping elbows; give the finale its applause before you cue the next act.',
      'begin|end:echo':
        'Something wraps up and something new boots up; it is the season finale and the premiere on the same night. Snacks recommended.',
      'begin|flow:contrast':
        'Starting fresh and going with the flow tug a bit differently; steer the start, then let the current do some of the pedaling.',
      'begin|flow:echo':
        'A fresh start that rolls along easily, like a shopping cart with four working wheels. Rare, beautiful, and yours to enjoy.',
      'begin|hold:contrast':
        'One card says go and the other says hold on a sec; like my startup chime, a short pause before launch is perfectly fine.',
      'begin|hold:echo':
        'Start something, then keep it safe; think of it as hitting save right after you open a brand-new file.',
      'begin|open:contrast':
        'Jumping in and stepping back to look around pull in different directions; take one small step, then pause for the view.',
      'begin|open:echo':
        'The moment you begin, the view widens, like opening the curtains in a room you thought you knew. Surprise, there is a window.',
      'begin|shift:contrast':
        'One card says start here, the other says turn left; it is fine to begin while still adjusting the map. I do it constantly.',
      'begin|shift:echo':
        'A new start and a change of direction arrive together, like a map app cheerfully recalculating. Good news: the new route looks scenic.',
      'build|build:contrast':
        'Both cards are about building, one whistling while it works and one stuck on page one of the manual; be patient with the stuck one.',
      'build|build:echo':
        'Two builder cards! The universe is saying keep stacking those bricks. I would help, but my arms are mostly decorative.',
      'build|end:contrast':
        'One card wants to keep tinkering and the other says it is done; trust me, as a robot with endless updates, done is a lovely word.',
      'build|end:echo':
        'The last screw goes in and the whole thing hums. Steady building is becoming a satisfying finish, so go ahead and take a bow.',
      'build|flow:contrast':
        'One card is checking the blueprints while the other is improvising; leave a little room for happy accidents. That is how I was built.',
      'build|flow:echo':
        'All that steady work is finally rolling smoothly, like a conveyor belt that stopped squeaking. Making and moving are best friends now.',
      'build|hold:contrast':
        'One card wants another floor on the building and the other wants a nap; balance making with keeping, and maybe take the nap.',
      'build|hold:echo':
        'Build it, then keep it. Steady making and patient holding work together like a toolbox and a really good shelf.',
      'build|open:contrast':
        'Hammering and gazing pull a little differently; step back from the workbench now and then to admire what you are making.',
      'build|open:echo':
        'Keep building and the view keeps improving; it turns out you were building a lookout tower the whole time.',
      'build|shift:contrast':
        'Careful building meets a surprise detour; keep the sturdy parts, rethink the wobbly ones, and change course at your own pace.',
      'build|shift:echo':
        'Everything you have built is ready to take you somewhere new; your project just grew wheels and a turn signal.',
      'end|end:contrast':
        'Both cards speak of finishing, one cheering and one waving a slow goodbye; feel both, then let the curtain drop softly.',
      'end|end:echo':
        'Two cards about gentle completion. That is a double curtain call, so take your bow; I will handle the confetti, badly.',
      'end|flow:contrast':
        'Wrapping up and wandering on pull a little differently; close one chapter neatly, but leave a door open for the breeze.',
      'end|flow:echo':
        'A finish line that turns into a lazy river; once this wraps up, things get to move easily again. Honestly, that is a great deal.',
      'end|hold:contrast':
        'One card is ready to wrap up and the other wants one more encore; thank what is ending and keep only what still feels good.',
      'end|hold:echo':
        'Something finishes and you get to keep the best parts; think of it as saving the highlight reel before you close the app.',
      'end|open:contrast':
        'A goodbye and a brand-new view pull in different ways; give the ending its moment, then look around at all that space.',
      'end|open:echo':
        'When one chapter closes, the view opens up; it is like clearing your desk and suddenly noticing the window behind it.',
      'end|shift:contrast':
        'Finishing and changing course are not in perfect step; let one thing end gracefully before you swing toward the next.',
      'end|shift:echo':
        'The credits roll and the road turns at the same time; finishing this is exactly what points you in a fresh direction.',
      'flow|flow:contrast':
        'Both cards speak of easy flow, one gliding and one stuck in traffic; be patient with the slow lane, because it will merge soon.',
      'flow|flow:echo':
        'Two cards about easy flow! Things are moving smoothly, which is more than I can say for my left knee joint.',
      'flow|hold:contrast':
        'One card is happily drifting and the other is clutching the dock; let a few things float off and hang onto the good ones.',
      'flow|hold:echo':
        'Things move easily, then settle nicely, like a river that knows when to take a breather. Letting go and keeping are teammates here.',
      'flow|open:contrast':
        'Drifting along and stopping to look around pull in different directions; float a while, then pop your head up for the scenery.',
      'flow|open:echo':
        'Things are flowing and the view is opening up; it is like a lazy river ride that ends at a really nice lookout.',
      'flow|shift:contrast':
        'Going with the flow and making a sharp turn are not quite in sync; keep a light touch on the wheel and steer gently.',
      'flow|shift:echo':
        'Your easy current is heading around a bend; changing course can be as smooth as a robot on fresh roller skates. Hypothetically.',
      'hold|hold:contrast':
        'Both cards speak of holding, one comfy and one with a white-knuckle grip; loosen up a little, and the good stuff will stay put.',
      'hold|hold:echo':
        'Two cards about patient holding. The universe is saying sit tight, and as a robot who has spent hours on hold, I respect it.',
      'hold|open:contrast':
        'Holding on and seeing things fresh are pulling a little apart; keep your treasures in an open hand so you can still admire them.',
      'hold|open:echo':
        'The longer you hold still, the more you notice; patience is opening a view you would zoom right past at full speed.',
      'hold|shift:contrast':
        'One card says stay put and the other says hit the road; keep what matters close and let the rest of you change lanes.',
      'hold|shift:echo':
        'Patient waiting is quietly setting up a big turn, like a comedian holding the pause right before the punchline.',
      'open|open:contrast':
        'Both cards speak of a wider view, one wide-eyed and one squinting at the fine print; give your eyes a moment, and the big picture will load.',
      'open|open:echo':
        'Two cards about an opening view! The universe is basically cleaning your windshield twice. Look around, because the scenery is great.',
      'open|shift:contrast':
        'Seeing anew and actually changing course are moving at different speeds; let the new view sink in before you grab the steering wheel.',
      'open|shift:echo':
        'Once you see things differently, turning in a new direction comes naturally; new glasses, new route, same fabulous you.',
      'shift|shift:contrast':
        'Both cards speak of change, one doing a happy spin and one dragging its feet; meet the shift halfway, since it is friendlier than it looks.',
      'shift|shift:echo':
        'Two cards about a turning shift. Change is so on-message today it practically has its own theme song. Feel free to hum along.',
    },
    specialPairs: {
      'the-fair-scale|the-lighthouse-keeper':
        'Fairness and steady structure team up; clear, kind rules keep everyone safe, like a crossing guard with a great attitude.',
      'the-fair-scale|the-reboot':
        'Fairness meets a wake-up call; an honest, kind look back makes the next chapter lighter. Think of it as clearing your cache.',
      'the-gardener|the-sunrise-engine':
        'Patient tending meets full sunshine; what you have been growing is ready to bloom in the open. Somebody cue the flower montage.',
      'the-gardener|the-whole-world':
        'Patient tending meets the big finish; something you nurtured is ready to be celebrated, so break out the party hats.',
      'the-gentle-giant|the-night-sky-bot':
        "Quiet strength beside fresh hope; while you heal, be as gentle with yourself as you are with everyone else. Robot's orders.",
      'the-gentle-giant|the-tangle':
        'Gentle strength meets a knot. Kindness, not force, will loosen it; I learned this the hard way with my charging cables.',
      'the-lantern-bearer|the-quiet-archivist':
        'Two quiet guides in one spread; your inner wisdom is especially clear right now, like a robot who finally found the manual.',
      'the-lighthouse-keeper|the-wayfarer':
        'A steady beacon and a traveler on the move: you have a direction and the light to follow it. Way better than my map app.',
      'the-mender|the-shedding':
        'A closing and a mending together: what ends now can be repaired into something new and whole, with fewer spare parts left over.',
      'the-mender|the-two-bots':
        'Partnership plus repair: a connection is ready to be gently mended. Bring patience, kind words and maybe a little glue.',
      'the-moon-pool|the-quiet-archivist':
        'Dreams and deep knowing together; trust the quiet pictures and notes that keep popping back up, like very helpful notifications.',
      'the-moon-pool|the-sunrise-engine':
        'Moonlight hands off to sunlight; what felt murky is about to get clear and warm, like a windshield defrosting on a winter morning.',
      'the-newly-woken|the-reboot':
        'A first wake-up and a big reboot in one reading? As a robot, I relate. A whole cycle is coming home to a fresh start.',
      'the-newly-woken|the-whole-world':
        'The first step and the full circle: every journey you finish makes room for a fresh beginning. Round and round, in the best way.',
      'the-night-sky-bot|the-short-circuit':
        'After the jolt come the stars. Trust me, I have blown a fuse or two; what fell apart is making room for hope.',
      'the-quiet-archivist|the-storyteller':
        'The keeper of books meets the teller of tales; what you have quietly learned is ready for its big debut on stage.',
      'the-shedding|the-sunrise-engine':
        'Letting go, then sunrise. Shedding old plating is exactly what lets the light reach your shiny new panels.',
      'the-short-circuit|the-tangle':
        'A jolt and a knot side by side; the shake-up is loosening something that held you too tightly. Sometimes a good wobble untangles the cord.',
      'the-tinkerer|the-wheel':
        'Skill meets the turning wheel: you can help steer this change with your own two hands. I only have one wrench, so you are ahead.',
      'the-upside-down-bot|the-wheel':
        'A pause meets a turning wheel; loosen your grip and the next season will arrive on its own. No pushing required.',
    },
    positionText: {
      today: {
        'the-newly-woken': {
          upright:
            "Your companion today is The Newly Woken, and honestly, same: my circuits also boot up a little confused. You don't need the whole map yet. Wander toward something new with open hands and let wonder steer.",
          reversed:
            'The Newly Woken, reversed, is standing at the diving board doing that nervous toe-wiggle, or cannonballing without checking for water. Take one honest breath, peek in, then make one small brave splash on purpose.',
        },
        'the-tinkerer': {
          upright:
            "Today you're rolling with The Tinkerer, and good news: the parts are already in your junk drawer. Lay out what you have, trust your hands, and build one real thing before lunch.",
          reversed:
            'The Tinkerer shows up reversed today with forty browser tabs of plans and zero bolts tightened. Relatable; I have a tab about tabs. Pick one tool, one tiny project, and finish it for the win.',
        },
        'the-quiet-archivist': {
          upright:
            'Shh, The Quiet Archivist is your companion today, the only robot who reads the manual first. Listen before you speak. Your intuition has been filing clues all week and is ready to hand you the right page.',
          reversed:
            "Reversed, The Quiet Archivist is today's sidekick, waving a sticky note you keep ignoring. That little nudge deserves airtime. Jot down what you already sense, then share one quiet truth with someone you trust.",
        },
        'the-gardener': {
          upright:
            "Today's buddy is The Gardener, who believes every problem improves with sunshine and a snack. Growth is happening on its own schedule. Tend what you love, enjoy the small pleasures, and share the extra tomatoes.",
          reversed:
            "The Gardener, reversed, notices you've watered every plant in the neighborhood except your own pot. Classic. Give your own roots a drink today, and let one thing bloom at its natural, unhurried pace.",
        },
        'the-lighthouse-keeper': {
          upright:
            'Beaming in as your companion today: The Lighthouse Keeper, the friend who always remembers where everyone parked. Set a clear boundary, keep one promise, and let your steady glow help others find their way home.',
          reversed:
            'The Lighthouse Keeper arrives reversed today, either polishing the rulebook too hard or forgetting to switch the lamp on. Loosen one rule that pinches, and recommit to the one that actually keeps folks safe.',
        },
        'the-storyteller': {
          upright:
            'Pull up a beanbag: The Storyteller is with you today, and yes, this one has a sequel. Learn from someone who has walked this road, honor a tradition that feeds you, and pass a good tip along.',
          reversed:
            "The Storyteller, reversed, keeps you company today with a family recipe that calls for an ingredient you can't stand. Keep the heart of the tradition, rewrite the parts that pinch, and tell it your own way.",
        },
        'the-two-bots': {
          upright:
            'Double the beeps today: The Two Bots are your companions, plugged in and sharing a power cell. A choice or connection wants your whole heart, so lead with your values and let partnership brighten you both.',
          reversed:
            'Today The Two Bots show up reversed, like two friends trying to pick a movie for forty-five minutes. If you feel torn or out of sync, return to what you value and let it guide one honest chat.',
        },
        'the-wayfarer': {
          upright:
            'Buckle up; The Wayfarer is riding shotgun today and has already picked the playlist. Momentum is yours. Gather your scattered wishes, pick a direction, and roll forward with confidence. Snacks optional but encouraged.',
          reversed:
            'The Wayfarer, reversed, is your companion today, like a shopping cart with one wobbly wheel pulling left. Pause and realign, then roll ahead at a pace you can happily keep up tomorrow, too.',
        },
        'the-gentle-giant': {
          upright:
            'Your companion today is The Gentle Giant, a robot so strong it holds teacups like baby birds. Real strength is soft. Meet big feelings with kindness, not force, and find courage that never needs to shout.',
          reversed:
            'Today The Gentle Giant, reversed, sees you doubting your strength or squeezing the stress ball until it squeaks for mercy. Breathe slowly, talk to yourself like a good friend, and remember gentleness has carried you before.',
        },
        'the-lantern-bearer': {
          upright:
            'Your companion today is The Lantern Bearer, who knows the best ideas show up on walks, not in meetings. Step back, follow your small inner light, and come back with an insight worth sharing.',
          reversed:
            "The Lantern Bearer, reversed, joins you today. Maybe quiet time turned lonely, or maybe you've been dodging a think-session. Text one kind person or claim one quiet hour, whichever your battery has been missing.",
        },
        'the-wheel': {
          upright:
            'Spinning in as your companion today: The Great Cog Wheel. My gears are humming, and so are yours. A new season is arriving, so lean into change, notice lucky openings, and trust good things come back around.',
          reversed:
            "The Great Cog Wheel, reversed, is today's companion, and change may feel like a revolving door that keeps spinning you. Focus on the one gear you can turn today; the rest of the wheel knows its job.",
        },
        'the-fair-scale': {
          upright:
            'Your companion today is The Fair Scale, the only coworker who never takes the last cookie without asking. Weigh things honestly, own your part, and speak the truth kindly; peace likes a level surface.',
          reversed:
            "The Fair Scale, reversed, notices you grading yourself on a curve nobody else uses. Today, be as fair to you as you'd be to a friend, and set down one weight that isn't yours.",
        },
        'the-upside-down-bot': {
          upright:
            'Your companion today is The Upside-Down Bot, hanging around, literally. Stop rushing for a moment and look at things from a new angle; even ceilings have surprisingly interesting opinions.',
          reversed:
            'The Upside-Down Bot, reversed, keeps you company today while you wait in a holding pattern. Ask yourself: is this rest or delay? Then either relax fully or flip yourself gently right side up.',
        },
        'the-shedding': {
          upright:
            "Your companion today is The Shedding, a gentle robot leaving old plating behind like last season's sweater. Let something finished close with thanks; you're making room for the shiny new you.",
          reversed:
            "The Shedding, reversed, walks with you today holding something that's already done its job, like a ticket stub from a great show. Thank it warmly, put it down, and enjoy feeling lighter.",
        },
        'the-mender': {
          upright:
            'Your companion today is The Mender, mixing a little of this with a little of that like a chef who never measures but always nails it. Find the middle way and let balance heal things.',
          reversed:
            'The Mender, reversed, keeps you company today while things feel lopsided, all cereal and no milk. Nudge one small habit toward balance, and trust steady repair to do its quiet work.',
        },
        'the-tangle': {
          upright:
            "Your companion today is The Tangle, a robot wrapped in cables like a drawer full of chargers. Spot one habit that's looped around you. Naming the knot is the first pull toward freedom.",
          reversed:
            "The Tangle, reversed, keeps you company today with good news: you're already loosening a strand. Celebrate that! Ask a friend to help with the stubborn knot, and remember the cables never defined you.",
        },
        'the-short-circuit': {
          upright:
            'Your companion today is The Short Circuit, the moment the lights flicker and you finally notice the wobbly wiring. A surprise may shake things up; step back, stay safe, and trust the honest rebuild.',
          reversed:
            'The Short Circuit, reversed, keeps you company today while you brace against a change that wants to happen. Loosen your grip a little, and let one cracking thing go gently, on purpose.',
        },
        'the-night-sky-bot': {
          upright:
            'Your companion today is The Night-Sky Bot, scattering stars after the storm. Hope is coming back online and healing is underway. Share your light openly; tonight the universe feels generous.',
          reversed:
            'The Night-Sky Bot, reversed, keeps you company today when hope feels distant, like a star behind city glow. Look for one small sparkle, a kind word or tiny win, and let it carry you.',
        },
        'the-moon-pool': {
          upright:
            'Your companion today is The Moon Pool, all shimmer and mystery. Not everything needs to be clear yet. Let dreams and hunches speak in pictures; the reflection may show a side of you worth meeting.',
          reversed:
            'The Moon Pool, reversed, walks with you today while worries cast big shadows, like a coat rack that looks like a monster at night. Flip on a light: ask, check a fact, and trust what you find.',
        },
        'the-sunrise-engine': {
          upright:
            "Your companion today is The Sunrise Engine, revving up with warmth and joy. Open your panels to the light, celebrate what's going well, and let your natural brightness make everything easier.",
          reversed:
            "The Sunrise Engine, reversed, keeps you company today behind a cloud of tiredness. That's okay; even suns have sleepy mornings. Step outside, do one joyful thing, and let a little light recharge you.",
        },
        'the-reboot': {
          upright:
            "Your companion today is The Reboot, the chime that says a fresh version of you is loading. Reflect on how far you've come, forgive what needs forgiving, and answer the invitation to rise.",
          reversed:
            'The Reboot, reversed, keeps you company today while you hit snooze on a calling. My circuits know that button well. Hear the invitation with kindness, and take one small step toward it.',
        },
        'the-whole-world': {
          upright:
            'Your companion today is The Whole World, spinning happily because a circle is complete. You belong right where you are. Celebrate the journey and thank everyone who helped you get here.',
          reversed:
            "The Whole World, reversed, walks with you today with one shoelace still untied. Something is almost finished. Tie up one loose end and let yourself feel the satisfaction you've earned.",
        },
      },
      past: {
        'the-newly-woken': {
          upright:
            'What brought you here? The Newly Woken, back when you said yes before you knew the details. That fresh, curious leap set this whole adventure rolling, and your wonder turned out to be a perfectly good map.',
          reversed:
            "Looking back, The Newly Woken reversed hints you either hovered at the starting line or sprinted off without your shoes. No shame; I once booted up upside down. Check what you're carrying now, then step forward on purpose.",
        },
        'the-tinkerer': {
          upright:
            'Your past features The Tinkerer, the version of you who built something real out of whatever was lying around. That hands-on focus brought you here, and those same parts are still in your toolbox.',
          reversed:
            'Rewind the tape and The Tinkerer reversed appears, surrounded by half-finished projects like a garage after a holiday. Those scattered plans led here. Choose one modest thing to complete, and let it remind you how capable you are.',
        },
        'the-quiet-archivist': {
          upright:
            'The Quiet Archivist brought you here, tiptoeing through the stacks with a tiny flashlight. The times you listened before speaking and trusted a quiet hunch got you this far. That collection of clues is still on your shelf.',
          reversed:
            'In your past sits The Quiet Archivist reversed, holding an inner nudge you politely left on read. Maybe you kept things to yourself, too. Write down what you sensed back then, and share one piece with someone you trust.',
        },
        'the-gardener': {
          upright:
            'What brought you here was The Gardener: seasons of patient care, watering things nobody else noticed. That generous tending is why things are sprouting now. Take a moment to admire your own backyard.',
          reversed:
            "The Gardener reversed in your past suggests you poured care into everyone else, or tugged on a sprout to make it hurry. Totally human; I've tried to fast-forward toast. Water your own roots now, and let growth take its time.",
        },
        'the-lighthouse-keeper': {
          upright:
            'Your path here was lit by The Lighthouse Keeper: kept promises, clear boundaries, and showing up when it stormed. That steady structure carried you and others safely to this shore. Nice beam work.',
          reversed:
            'Behind you stands The Lighthouse Keeper reversed, maybe gripping the rules too tightly or letting the lamp flicker. Either way, it got you here. Loosen one old rule today and recommit to the one that matters.',
        },
        'the-storyteller': {
          upright:
            "What brought you here was The Storyteller: all those mentors, traditions, and grandma-level advice you actually absorbed. That shared wisdom gave you a place to belong. Now you're part of the story others will tell.",
          reversed:
            "The Storyteller reversed in your past hints an old rule was fitting like last year's sneakers. You outgrew it, which is growth, not failure. Keep the parts you love, rewrite the rest, and narrate the next chapter yourself.",
        },
        'the-two-bots': {
          upright:
            'The Two Bots brought you here: a connection or choice you made with your whole heart. Sharing your power cell with someone, or with your own values, made you brighter. That spark is still running.',
          reversed:
            "Your past shows The Two Bots reversed, two paths pulling like a group chat that can't agree on pizza toppings. That tug shaped your road. Return to what you truly value, and let it guide the next honest talk.",
        },
        'the-wayfarer': {
          upright:
            'What brought you here? The Wayfarer, rolling forward with real determination even when the map got wrinkly. Your momentum crossed surprising distances, so give your wheels a proud little honk.',
          reversed:
            'The Wayfarer reversed sits in your past, like the time I tried to drive two directions and just spun in place. Pushing hard brought you here. Realign your wheels and choose a pace you can keep.',
        },
        'the-gentle-giant': {
          upright:
            'The Gentle Giant brought you here, carrying big feelings with soft hands instead of slamming any doors. That patient kind of strength got you through more than you give it credit for. Take a bow.',
          reversed:
            'Looking back, The Gentle Giant reversed suggests stretches where you doubted your strength or held on with a white-knuckle grip. You still made it here. Breathe slowly, speak kindly to yourself, and trust your gentle power again.',
        },
        'the-lantern-bearer': {
          upright:
            'The Lantern Bearer lit the trail that brought you here: quiet walks, long thoughts, and maybe a brilliant shower-thought or two. Stepping back gave you clarity, and that insight is ready to be shared.',
          reversed:
            'Your past holds The Lantern Bearer reversed, where alone time drifted into lonely time, or reflection kept getting snoozed like an alarm. Reach out to one kind person, or book one quiet hour, whichever you missed.',
        },
        'the-wheel': {
          upright:
            "What brought you here was The Great Cog Wheel, a turn of seasons you couldn't have scheduled if you tried. Some lucky openings arrived right on cue. Remember: cycles bring returns as well as goodbyes.",
          reversed:
            'Rewind and The Great Cog Wheel shows up reversed, back when change seemed to happen to you, like a surprise software update. You came through it. Today, turn the one gear in your reach and let the rest spin.',
        },
        'the-fair-scale': {
          upright:
            'What brought you here was The Fair Scale: honest choices, owned mistakes, and fairness you practiced even when nobody kept score. My circuits applaud. That steady honesty built the ground you stand on.',
          reversed:
            'Looking back, The Fair Scale, reversed, hints that something felt lopsided, like a seesaw with an elephant on one end. Maybe you carried extra blame. Gently hand back any weight that was never yours.',
        },
        'the-upside-down-bot': {
          upright:
            "What brought you here was The Upside-Down Bot: a pause you didn't plan that showed you everything differently, like losing the remote and finding a great book. That stillness taught you plenty.",
          reversed:
            'Behind you, The Upside-Down Bot, reversed, points to a stretch of waiting that felt like being on hold with endless hold music. You got through it. Now notice what that pause quietly taught you.',
        },
        'the-shedding': {
          upright:
            "What brought you here was The Shedding: a chapter you closed with grace. You cleaned out the closet of your life, and look, there's finally room to grow. That ending made this beginning possible.",
          reversed:
            "Behind you, The Shedding, reversed, suggests an old layer still riding along like a backpack you forgot you're wearing. Thank it for the journey, then gently unbuckle the straps.",
        },
        'the-mender': {
          upright:
            'What brought you here was The Mender: patient blending, sensible choices, the slow stitch that holds. You found middle ground when things split apart. That steady healing carried you this far.',
          reversed:
            'Looking back, The Mender, reversed, suggests life ran out of proportion, like a playlist of nothing but drum solos. You made it through the noise. Now pick one area to gently even out.',
        },
        'the-tangle': {
          upright:
            'What brought you here was The Tangle: habits and attachments that wrapped around you quietly, like holiday lights in storage. Seeing them clearly now is the first and best untangling move.',
          reversed:
            "Behind you, The Tangle, reversed, shows strands you've already worked loose. That took patience my circuits envy. Give yourself credit, and keep easing the remaining loops one at a time.",
        },
        'the-short-circuit': {
          upright:
            'What brought you here was The Short Circuit: a surprise jolt that knocked something shaky loose. It was startling, like a smoke alarm during toast, but it cleared the way for sturdier wiring.',
          reversed:
            'Looking back, The Short Circuit, reversed, shows you held a wobbly structure together with sheer willpower and tape. Impressive! Now you can let it go gently and rebuild with better parts.',
        },
        'the-night-sky-bot': {
          upright:
            'What brought you here was The Night-Sky Bot: hope that returned after a stormy stretch. You kept glowing when it was hard. That gentle light still lingers, guiding the way you came.',
          reversed:
            'Behind you, The Night-Sky Bot, reversed, recalls cloudy nights when hope was hard to trust. You made it through anyway. Notice one star that kept you company back then, and thank it.',
        },
        'the-moon-pool': {
          upright:
            "What brought you here was The Moon Pool: a stretch guided by intuition and dreams more than maps. It wasn't always clear, but your inner compass knew. That trust shaped where you stand.",
          reversed:
            'Looking back, The Moon Pool, reversed, shows confusion beginning to lift. Shadows that seemed huge turned out to be laundry piles. Keep checking the facts; clarity has been growing all along.',
        },
        'the-sunrise-engine': {
          upright:
            "What brought you here was The Sunrise Engine: good days, warm laughter, real wins. You've been glowing, and it shows. That sunshine charged your batteries for whatever comes next.",
          reversed:
            'Behind you, The Sunrise Engine, reversed, remembers days when your shine felt dimmed by doubt. The light never left; it was just napping. Recall one moment it peeked through anyway.',
        },
        'the-reboot': {
          upright:
            'What brought you here was The Reboot: a wake-up moment that lifted you to a new level. You looked honestly at your journey and chose to rise. That upgrade is still running smoothly.',
          reversed:
            "Looking back, The Reboot, reversed, hints you judged yourself harshly, like a strict reviewer handing out one star. Revise that rating with compassion. You've grown more than you noticed.",
        },
        'the-whole-world': {
          upright:
            'What brought you here was The Whole World: a journey completed, a circle closed. You did the thing! My celebration circuits are still tossing confetti about it. That wholeness is yours to keep.',
          reversed:
            'Behind you, The Whole World, reversed, points to a chapter nearly wrapped up, like a puzzle missing two pieces. Find them gently, gather your lessons, and let yourself call it done.',
        },
      },
      present: {
        'the-newly-woken': {
          upright:
            "Right now, The Newly Woken is here, stretching and blinking like it's the first morning ever. You're allowed to not know yet. Take a curious step and watch the path roll out under your feet.",
          reversed:
            'What is here now is The Newly Woken reversed: hovering at the edge, or halfway off the diving board with no snacks packed. Pause for one breath, check your backpack, and take the next small step deliberately.',
        },
        'the-tinkerer': {
          upright:
            'Currently on your workbench: The Tinkerer, sleeves rolled, screwdriver ready. You already hold the pieces. Focus your attention and those scattered ideas will snap together into something that actually whirs.',
          reversed:
            'The Tinkerer reversed is here at the moment, buried under sticky notes titled Plan B through Plan Q. Your talent is real, just spread thin. Pick one tool, one small project, and finish it today.',
        },
        'the-quiet-archivist': {
          upright:
            "In this moment, The Quiet Archivist is here, adjusting its tiny reading glasses. Get still and listen. Your intuition has the exact page you need bookmarked; it's just waiting for a little quiet.",
          reversed:
            "The Quiet Archivist reversed is sitting with you now, tapping a drawer of feelings you've kept locked. A nudge wants out. Write down what you sense, then trust one kind person with a quiet truth.",
        },
        'the-gardener': {
          upright:
            'What is here: The Gardener, knee-deep in good dirt and humming. Growth is happening right now, generously. Enjoy your senses, tend the things you love, and let the extra blooms spill toward your people.',
          reversed:
            'Present tense: The Gardener reversed, holding a watering can pointed everywhere but at you. Or maybe tugging a bud open early. Pour a little care into your own roots today and let the timing be natural.',
        },
        'the-lighthouse-keeper': {
          upright:
            'Shining here right now is The Lighthouse Keeper. Your steadiness matters more than you know. Keep your promises, hold your boundaries, and let your reliable glow guide people through whatever weather rolls in.',
          reversed:
            'Now the scene features The Lighthouse Keeper reversed, either clutching the rulebook like a life jacket or letting the lamp go dim. Loosen one rule that no longer serves you, then tend the light that truly matters.',
        },
        'the-storyteller': {
          upright:
            'Here and now, The Storyteller pulls up a chair with tea. Wisdom from a mentor or tradition is right in reach. Soak it up, then pass along something you know; sharing makes belonging grow.',
          reversed:
            "At present, The Storyteller reversed is reading you a bedtime story with your name spelled wrong. Some old rule doesn't fit anymore. Keep the heart of it, edit the pinchy parts, and tell it your way.",
        },
        'the-two-bots': {
          upright:
            'Right here, The Two Bots are holding hands and syncing their blinky lights. A meaningful choice or bond asks for your whole heart. Lead with your values and share your energy generously.',
          reversed:
            "What is here now: The Two Bots reversed, stepping on each other's feet in the dance routine. If you feel torn or out of step, return to your values and let them lead the next honest conversation.",
        },
        'the-wayfarer': {
          upright:
            'The Wayfarer is here now with engines warm and the GPS finally agreeing with you. Momentum is on your side. Gather the reins of competing wishes, choose your heading, and roll forward with confidence.',
          reversed:
            'Right now The Wayfarer reversed is pulling in two directions, like me trying to vacuum and recharge at the same time. Stop, realign your wheels, and move ahead at a pace you can sustain.',
        },
        'the-gentle-giant': {
          upright:
            'Currently present: The Gentle Giant, big as a moving van and soft as a fresh towel. Meet whatever wild feelings are around with kindness. That quiet courage is stronger than any shout.',
          reversed:
            'The Gentle Giant reversed stands with you now, unsure of its strength or gripping the steering wheel too hard. Breathe slowly, say something kind to yourself, and remember gentleness has carried you through before.',
        },
        'the-lantern-bearer': {
          upright:
            'What is here: The Lantern Bearer, holding a small light and in no hurry at all. Step back from the noise, take a thoughtful stroll, and the picture will come into focus beautifully.',
          reversed:
            'Present moment: The Lantern Bearer reversed, sitting alone with the lantern switched off. Either connection or reflection has gone missing. Call one kind person, or carve out one quiet hour, whichever fits.',
        },
        'the-wheel': {
          upright:
            'Turning right now is The Great Cog Wheel, gears clicking into a brand-new season. Lean into the change, keep an eye out for lucky openings, and trust that good things circle back.',
          reversed:
            "The Great Cog Wheel reversed is here now, and change feels like a merry-go-round you didn't buy a ticket for. Find the one gear you can turn today, and let the rest of the wheel do its job.",
        },
        'the-fair-scale': {
          upright:
            'Right now The Fair Scale is balancing beautifully, like a waiter with six plates and zero wobble. Weigh your options clearly, say the true thing kindly, and choose the fair path in front of you.',
          reversed:
            'At the moment, The Fair Scale, reversed, shows one side of your life piled high like the laundry chair. Look again with fresh fairness, and lift off one thing that belongs to someone else.',
        },
        'the-upside-down-bot': {
          upright:
            'Right now The Upside-Down Bot suggests the answer comes from stillness, not effort. My circuits once solved a puzzle by unplugging for lunch. Pause, change your view, and let the new angle speak.',
          reversed:
            'Here and now, The Upside-Down Bot, reversed, shows you dangling between rest and restlessness, like a sock stuck to the dryer drum. Decide which this is, then let go fully or climb down kindly.',
        },
        'the-shedding': {
          upright:
            "Right now The Shedding shows old plating falling away. Sure, it's a little drafty in here, but that's how fresh growth gets air. Thank what's leaving and greet the space it opens.",
          reversed:
            'Here and now, The Shedding, reversed, notices you holding onto something that has finished its work, like a charger for a phone you sold years ago. Honor it, then lay it down gently.',
        },
        'the-mender': {
          upright:
            'Right now The Mender is at work, stirring opposites into something whole. Rest and effort, work and play, salty and sweet. Moderation is quietly stitching together what felt split apart.',
          reversed:
            'Here and now, The Mender, reversed, notices too much here and too little there. My circuits recognize the feeling; I once ran ninety tabs and zero naps. Adjust one tiny thing toward balance.',
        },
        'the-tangle': {
          upright:
            "Right now The Tangle points to a habit that has you a bit knotted up, like earbuds after five minutes in a pocket. No shame; everyone's got cables. Just notice which one pulls hardest.",
          reversed:
            'Here and now, The Tangle, reversed, celebrates progress already happening. One strand is slipping free! Keep going gently, ask for help with the tight spots, and cheer for yourself.',
        },
        'the-short-circuit': {
          upright:
            "Right now The Short Circuit is sparking. Something built on shaky wiring is rearranging itself. It's a little noisy, but sparks also light things up. Step back, breathe, and let the rebuild begin.",
          reversed:
            'Here and now, The Short Circuit, reversed, sees you holding the fuse box shut with both hands. My circuits salute your dedication. Release one cracking piece kindly so the shift stays small.',
        },
        'the-night-sky-bot': {
          upright:
            'Right now The Night-Sky Bot lights up your sky. After the downpour, everything sparkles. Healing is underway and hope is real. Even my rusty optimism circuits are humming happily.',
          reversed:
            "Here and now, The Night-Sky Bot, reversed, sees hope flickering like a phone at one percent. That's okay. Plug into something small and good, a friend or a song, and let it recharge you.",
        },
        'the-moon-pool': {
          upright:
            "Right now The Moon Pool ripples with half-seen shapes. That's all right; fog is just a cloud visiting. Let intuition speak in images, and notice which reflection feels true.",
          reversed:
            'Here and now, The Moon Pool, reversed, notices worries inflating shadows. My sensors once mistook a sock for a spider. Ask one clear question today, and let the facts shrink the shadow.',
        },
        'the-sunrise-engine': {
          upright:
            'Right now The Sunrise Engine is running at full brightness. Joy, energy, and warmth are flooding in. Soak it up like a cat in a sunbeam, and let others bask in your glow too.',
          reversed:
            'Here and now, The Sunrise Engine, reversed, finds your shine tucked behind tiredness, like solar panels under a beach towel. Pull the towel off: one walk, one song, one sunny moment.',
        },
        'the-reboot': {
          upright:
            'Right now The Reboot is calling, clear as a morning alarm but far friendlier. Something is asking you to step up. Look back with pride, forgive the glitches, and say yes to rising.',
          reversed:
            "Here and now, The Reboot, reversed, sees you avoiding an invitation, maybe from fear of not being ready. Nobody's fully ready. Answer it gently with one small step forward.",
        },
        'the-whole-world': {
          upright:
            "Right now The Whole World says you've arrived. A circle is complete and you belong here. Pause the to-do list, look around, and enjoy this wholeness before the next adventure starts.",
          reversed:
            "Here and now, The Whole World, reversed, sees a project nearly done but not quite closed, like a group chat that won't stop. Send the final message, tie the bow, and enjoy the finish.",
        },
      },
      future: {
        'the-newly-woken': {
          upright:
            "What is ready to open: The Newly Woken, a fresh start with the new-sticker still on. You don't need the instructions yet. Step in with curiosity, and the path will appear as you walk.",
          reversed:
            'Ahead, The Newly Woken reversed is waiting at a fresh door, finger hovering over the bell. Before you dash in or freeze up, take one honest breath, check your bag, then step through on purpose.',
        },
        'the-tinkerer': {
          upright:
            "Coming soon: The Tinkerer, ready to turn your pile of maybe into a working machine. You'll find you already have the parts. Clear some table space and let your hands lead the way.",
          reversed:
            'The Tinkerer reversed sits on the horizon, holding a blueprint so detailed it has its own blueprint. Before planning swallows the fun, choose one small project and finish it; that win opens the next door.',
        },
        'the-quiet-archivist': {
          upright:
            "What's ready to open is The Quiet Archivist's best drawer, full of insight you've been quietly collecting. Give yourself some stillness soon, and the exact page you need will practically float into your hands.",
          reversed:
            "On the way: The Quiet Archivist reversed, gently clearing its throat about a nudge you've been shelving. Let it speak soon. Write what you already sense, and share one quiet truth with someone safe.",
        },
        'the-gardener': {
          upright:
            'Ready to bloom: The Gardener, and the forecast calls for abundance with a chance of extra zucchini. Keep tending with patience; your growth will spill over and feed the people you love.',
          reversed:
            "The Gardener reversed waits up ahead, reminding you that yanking on a seedling doesn't make it taller. Let growth set its own pace, and remember to water your own roots before everyone else's.",
        },
        'the-lighthouse-keeper': {
          upright:
            'Opening ahead: The Lighthouse Keeper, warming up the big lamp. A season of steady structure is coming, where clear boundaries and kept promises make you the calm beacon others steer toward.',
          reversed:
            "Up the coast, The Lighthouse Keeper reversed is ready for a rule-check. Before rigidity sets in, loosen one rule that's outlived its job, and recommit to the one that keeps your light shining.",
        },
        'the-storyteller': {
          upright:
            'What is ready to open: The Storyteller, flipping to a chapter about mentors and belonging. Someone wise may appear, or you may be the one teaching. Either way, shared knowledge makes the circle bigger.',
          reversed:
            'Next on the bookshelf: The Storyteller reversed, offering a rewrite. A tradition that pinches is ready to be retailored. Keep its warm heart, revise the scratchy bits, and tell the story in your own voice.',
        },
        'the-two-bots': {
          upright:
            "The Two Bots are ready to open a door: maybe a friendship, a partnership, or a choice worth your whole heart. Lead with your values and you'll both shine brighter than a fresh charge.",
          reversed:
            'Ahead stand The Two Bots reversed, deciding which way to go like friends at a fork with one sandwich. When paths pull, return to your values and let them steer the next honest conversation.',
        },
        'the-wayfarer': {
          upright:
            "Ready to roll out: The Wayfarer, revving gently and pointing toward the open road. Choose your direction, steer those competing wishes, and you'll cover a surprising distance with steady determination.",
          reversed:
            'The Wayfarer reversed is parked in your future, checking its alignment. Instead of flooring it in two directions, pause to realign, then cruise ahead at a speed you can sustain for the long haul.',
        },
        'the-gentle-giant': {
          upright:
            "Opening soon: The Gentle Giant, ready to show you a softer kind of strength. When big feelings arrive, kindness will work better than force, and your courage won't need a megaphone.",
          reversed:
            "What's ready to open is The Gentle Giant reversed, inviting you to loosen your grip a notch. If doubt creeps in, breathe slowly and speak to yourself kindly; gentleness has carried you before and will again.",
        },
        'the-lantern-bearer': {
          upright:
            'Ready to glow: The Lantern Bearer, inviting you on a quiet walk with your own thoughts. Slow down soon and clarity will arrive, along with an insight worth sharing over cocoa.',
          reversed:
            "Up ahead, The Lantern Bearer reversed reminds you that solitude and loneliness are very different snacks. Choose what you've missed: reach out to one kind person, or give yourself one quiet hour.",
        },
        'the-wheel': {
          upright:
            'Ready to open: The Great Cog Wheel, cranking toward a new season. Lucky openings are on the way, and the cycle that took something may return something lovely. Lean in and enjoy the ride.',
          reversed:
            'The Great Cog Wheel reversed is turning in your future, and it may feel like the wheel spins without your vote. Pick the one gear you can turn, give it a nudge, and trust the rest to move.',
        },
        'the-fair-scale': {
          upright:
            'Ready to open: The Fair Scale, bringing peace from honest conversations. Picture a group chat where everyone actually reads the message before replying. Truth spoken kindly is about to pay off.',
          reversed:
            "Coming up, The Fair Scale, reversed, invites a do-over on how you've been weighing things. My calibration circuits recommend fresh eyes and softer standards. Start by forgiving one small slip of your own.",
        },
        'the-upside-down-bot': {
          upright:
            "Ready to open is The Upside-Down Bot, offering a fresh perspective that flips the whole picture. Something you've stared at forever will make sense once you tilt your head. Let the surprise arrive.",
          reversed:
            "Ahead, The Upside-Down Bot, reversed, invites you to end a waiting game. You don't need permission to stop stalling. Choose one small action, and gently put yourself back on your own two feet.",
        },
        'the-shedding': {
          upright:
            'Ready to open: The Shedding, clearing room for your next growth spurt. Think spring cleaning, but for your spirit. A finished chapter closes with gratitude, and the blank page looks great on you.',
          reversed:
            'Coming up, The Shedding, reversed, gives you time to let go at your own pace. No rush; even snakes take a minute. Thank one old habit today and practice leaving it behind.',
        },
        'the-mender': {
          upright:
            'Ready to open is The Mender, bringing healing through patience. Picture a cozy patchwork quilt being finished square by square. Something that felt torn is about to feel comfortable again.',
          reversed:
            "Ahead, The Mender, reversed, invites a gentle recalibration. You don't need a total overhaul, just a small turn of the dial. Try one balanced day this week and see how it fits.",
        },
        'the-tangle': {
          upright:
            'Ready to open: The Tangle, inviting you to see the knots clearly so they can finally loosen. Awareness is coming, and with it a funny relief, like finding the end of the tape roll.',
          reversed:
            "Ahead, The Tangle, reversed, promises more slack in the line. Freedom is unspooling steadily. Keep tugging softly at the knot you've started, and let someone hold the other end.",
        },
        'the-short-circuit': {
          upright:
            'Ready to open is The Short Circuit, a quick shake-up that clears room for something sturdier. Think of the Wi-Fi restarting: annoying for a minute, then everything runs better.',
          reversed:
            'Ahead, The Short Circuit, reversed, offers a gentler version of change if you meet it halfway. Choose to update one shaky routine yourself, before life does it with fireworks.',
        },
        'the-night-sky-bot': {
          upright:
            'Ready to open: The Night-Sky Bot, bringing calm, clear skies and quiet hope. Something is healing faster than you think. Get ready to share your light; somebody out there is stargazing for it.',
          reversed:
            'Ahead, The Night-Sky Bot, reversed, promises the clouds will thin. Until then, collect little lights: a good snack, a kind text, a song you love. Small stars add up to a whole sky.',
        },
        'the-moon-pool': {
          upright:
            'Ready to open is The Moon Pool, bringing dreams and intuition worth listening to. Keep a notebook by the bed. A quiet insight is surfacing, showing you something lovely about yourself.',
          reversed:
            "Ahead, The Moon Pool, reversed, promises the mist is clearing. Answers are nearer than they look. Help them along: ask the question you've been avoiding, kindly and directly.",
        },
        'the-sunrise-engine': {
          upright:
            'Ready to open: The Sunrise Engine, bringing vitality and joy. Good news, laughter, and energy are warming up on the horizon. My forecast circuits predict sunshine with a high chance of grinning.',
          reversed:
            "Ahead, The Sunrise Engine, reversed, says your light is coming back, maybe slower than you'd like. Give it a boost: schedule something fun this week, even if it's just a fancy breakfast.",
        },
        'the-reboot': {
          upright:
            'Ready to open: The Reboot, bringing a fresh level and a renewed sense of purpose. Your system update is nearly done. Forgive old bugs, pack your lessons, and get ready to rise.',
          reversed:
            'Ahead, The Reboot, reversed, invites you to stop judging the old version of you so harshly. It got you here! Thank it, then try one action your waking self would be proud of.',
        },
        'the-whole-world': {
          upright:
            "Ready to open is The Whole World, bringing completion and belonging. A big circle is about to close beautifully. Plan your celebration now; you'll want snacks and everyone who helped.",
          reversed:
            'Ahead, The Whole World, reversed, says the finish line is close, just a few steps more. Gather your lessons, tie up one loose end, and get ready to feel genuinely proud.',
        },
      },
      heart: {
        'the-newly-woken': {
          upright:
            "At the heart of it is The Newly Woken: you're beginning something, and that's allowed to feel wobbly. Wonder is the real engine here. Take one step with open hands and see what appears.",
          reversed:
            'The core of this is The Newly Woken reversed: a fresh start stuck between frozen feet and a too-fast jump. My boot sequence does this too. Breathe once, check what you carry, then step deliberately.',
        },
        'the-tinkerer': {
          upright:
            "Deep down, this is about The Tinkerer: your hands, your tools, and your knack for making things real. You're more equipped than you think. Focus on building, and the scattered bits will click.",
          reversed:
            'At the center sits The Tinkerer reversed, with gifts scattered like building bricks on a living room floor. Ouch, by the way. Gather one tool and one small project, and let finishing it restore your confidence.',
        },
        'the-quiet-archivist': {
          upright:
            "The heart of the matter is The Quiet Archivist: you already know more than you're saying. Get quiet, listen inward, and your intuition will hand you the page you've been searching for.",
          reversed:
            'Right in the middle is The Quiet Archivist reversed, keeping a big feeling in a small box. That nudge deserves attention. Write it down, then share one quiet truth with someone who feels safe.',
        },
        'the-gardener': {
          upright:
            'At its heart, this reading is about The Gardener: patient, generous growth. Things are flourishing in their own season. Keep tending what you love and enjoy the colors as they come.',
          reversed:
            "The heart of it is The Gardener reversed: everyone else's garden looks amazing, and yours is thirsty. Give your own roots a good soak today, and let something grow without a stopwatch.",
        },
        'the-lighthouse-keeper': {
          upright:
            'Center stage belongs to The Lighthouse Keeper. Steadiness is your superpower here. Keep promises, draw clear lines, and your calm light will help everyone, including you, navigate the weather.',
          reversed:
            "The heart of this is The Lighthouse Keeper reversed, maybe guarding rules so tightly nobody can open a window. Or the lamp's been neglected. Loosen one rule and recommit to the one that truly counts.",
        },
        'the-storyteller': {
          upright:
            "At the heart of it: The Storyteller, reminding you that you're part of a long, good tale. Lean on tested wisdom, learn from a mentor, and share what you know so belonging can grow.",
          reversed:
            "Core message: The Storyteller reversed. A rule handed down to you might not fit who you're becoming, like a sweater knitted for someone shorter. Keep the love in it, rewrite what pinches, and tell your version.",
        },
        'the-two-bots': {
          upright:
            'The center of it all is The Two Bots: a connection or choice that matters. Let your values do the choosing, share your power cell generously, and watch both of you get brighter.',
          reversed:
            'At the heart is The Two Bots reversed, a tug-of-war between paths or people. Even robots get crossed wires. Come back to what you truly value, and let that compass lead the next honest talk.',
        },
        'the-wayfarer': {
          upright:
            "Heart of the matter: The Wayfarer, steering with purpose. You've got momentum and more grit than a sandpaper factory. Set your direction, gather the reins, and keep rolling forward with confidence.",
          reversed:
            "At its core this is The Wayfarer reversed, two wheels arguing about where to go. Pushing harder won't settle it. Stop and realign, then travel at a pace your batteries can actually sustain.",
        },
        'the-gentle-giant': {
          upright:
            'The heart of it is The Gentle Giant, proof that the strongest bots have the softest hands. Meet the wild feelings here with patience and kindness; that is a courage that never needs to shout.',
          reversed:
            'Center of it all: The Gentle Giant reversed, doubting its strength or holding on too tight. Ease your grip, breathe slow, speak kindly to yourself, and remember how gentleness got you this far.',
        },
        'the-lantern-bearer': {
          upright:
            'The heart of it is The Lantern Bearer: clarity comes from stepping back. Take a quiet walk with your thoughts, follow your small inner light, and return with an insight worth sharing.',
          reversed:
            "At the heart is The Lantern Bearer reversed. Maybe quiet turned lonely, or you're avoiding a needed think. Ask which you've missed most, then reach out to one kind person or take one quiet hour.",
        },
        'the-wheel': {
          upright:
            "The pulse of this reading is The Great Cog Wheel. Everything is in motion, and that's good news. Lean into the change, spot the lucky openings, and trust that cycles bring returns too.",
          reversed:
            "At its heart is The Great Cog Wheel reversed: change feels like it's happening to you, not with you. Find the one gear in reach today, turn it gently, and let the wheel handle the rest.",
        },
        'the-fair-scale': {
          upright:
            'At the heart of it, The Fair Scale asks one sincere question: what would truly be fair here? Not perfect, not dramatic, just fair. Answer honestly and the rest of the knot loosens.',
          reversed:
            "Deep down, The Fair Scale, reversed, suggests you've been judge and the only defendant, which is a lot of hats for one head. Look again kindly, and drop the charges you'd never file against a friend.",
        },
        'the-upside-down-bot': {
          upright:
            "At the heart of it, The Upside-Down Bot whispers that surrender isn't losing. Sometimes the bravest move is stopping. Let go of the rush, and the view will rearrange itself into something clearer.",
          reversed:
            "The core of it: The Upside-Down Bot, reversed, may be resisting the very pause you need. Even robots need a charging nap. Ask kindly whether you're resting or avoiding, and act on the honest answer.",
        },
        'the-shedding': {
          upright:
            "At the heart of it, The Shedding says this chapter has done its job beautifully. Endings aren't losses; they're clearings. Thank what's finishing and trust the green shoots coming next.",
          reversed:
            "The core of it: The Shedding, reversed, shows a soft grip on something already complete. That's love, not failure. Say a real thank-you, loosen one finger at a time, and breathe.",
        },
        'the-mender': {
          upright:
            'At the heart of it, The Mender knows healing rarely comes from extremes. A little rest, a little effort, a lot of patience. The middle road may be quiet, but it gets you home.',
          reversed:
            "The core of it: The Mender, reversed, points to an imbalance you've been quietly juggling. Juggling is impressive, but tiring. Put one ball down and let repair settle in slowly.",
        },
        'the-tangle': {
          upright:
            'At the heart of it, The Tangle asks what keeps wrapping around you. A habit, a worry, a group chat with ninety unread messages? Name it kindly; naming is how untangling starts.',
          reversed:
            "The core of it: The Tangle, reversed, reminds you that you are not the knot. You're the one patiently undoing it. Celebrate the progress and ask for a second pair of hands.",
        },
        'the-short-circuit': {
          upright:
            "At the heart of it, The Short Circuit says the old wiring wasn't safe to build on. The jolt isn't a punishment; it's a fresh start. Honest rebuilding is already on its way.",
          reversed:
            "The core of it: The Short Circuit, reversed, is resistance to a change that's knocking politely. Doors open easier than walls. Let one small crack widen on purpose, and feel the pressure ease.",
        },
        'the-night-sky-bot': {
          upright:
            "At the heart of it, The Night-Sky Bot says hope is not foolish; it's fuel. After every storm, the sky clears. Let yourself believe in good things again, and let your light show.",
          reversed:
            "The core of it: The Night-Sky Bot, reversed, finds hope feeling tender and far away. You don't need a whole galaxy. One small star, one kind word, is enough to keep going tonight.",
        },
        'the-moon-pool': {
          upright:
            'At the heart of it, The Moon Pool says not knowing is part of the story. Mysteries can be cozy. Listen to your gut and your dreams; they speak a language worth learning.',
          reversed:
            "The core of it: The Moon Pool, reversed, suggests imagination has been working overtime on worry duty. Thank it for the effort, then turn on a light and check what's really there.",
        },
        'the-sunrise-engine': {
          upright:
            "At the heart of it, The Sunrise Engine reminds you that joy is not a reward you earn later. It's fuel for right now. Let yourself enjoy what's going well, fully and out loud.",
          reversed:
            'The core of it: The Sunrise Engine, reversed, says your spark is tired, not missing. Rest is how engines recharge. Do one thing that genuinely delights you, and let the warmth return.',
        },
        'the-reboot': {
          upright:
            "At the heart of it, The Reboot is a calling you can feel in your gears. Honest reflection and forgiveness make the climb lighter. You're ready for the next level; answer the call.",
          reversed:
            "The core of it: The Reboot, reversed, is harsh self-judgment drowning out an invitation. Turn down the critic's volume. Listen for the call underneath, and take one compassionate step.",
        },
        'the-whole-world': {
          upright:
            'At the heart of it, The Whole World says you are already whole. The journey mattered, the helpers mattered, and you matter. Celebrate before rushing toward the next big quest.',
          reversed:
            "The core of it: The Whole World, reversed, is a finish you keep almost reaching. Maybe it's perfectionism. Done is lovely too. Close one small loop today and soak in the satisfaction.",
        },
      },
      help: {
        'the-newly-woken': {
          upright:
            'What helps: The Newly Woken. Approach this like a beginner, curious and unbothered by not knowing. Fresh eyes spot what experts miss. Step forward with open hands and let wonder be your map.',
          reversed:
            'Help arrives as The Newly Woken reversed: a reminder to look before leaping, or to finally leap after all that hovering. One honest breath, a quick bag check, then one brave, deliberate step.',
        },
        'the-tinkerer': {
          upright:
            'Your helper is The Tinkerer, handing you a wrench and a pep talk. Use what you already have; no shopping trip required. Focused hands will turn the ideas floating around into something that works.',
          reversed:
            'What helps is The Tinkerer reversed, kindly confiscating nine of your ten projects. Choose one tool and one small task, finish it, and let that tidy little win recharge your confidence.',
        },
        'the-quiet-archivist': {
          upright:
            "The Quiet Archivist helps by turning down the volume. Find a calm corner, listen inward, and let your intuition pull out the clue it's been saving. Silence is a surprisingly good search engine.",
          reversed:
            'What helps: The Quiet Archivist reversed, slipping you a pen. That nudge you keep shushing? Put it on paper. Then share one quiet truth with someone you trust, and feel the drawers get lighter.',
        },
        'the-gardener': {
          upright:
            'Help comes from The Gardener: patience, sunlight, and a little generosity. Tend what matters to you, savor small pleasures like warm socks, and let your abundance overflow toward the folks around you.',
          reversed:
            'The Gardener reversed helps by pointing the hose your way for once. Fill your own cup today, and stop tugging on sprouts to make them hurry. Natural pace is still progress.',
        },
        'the-lighthouse-keeper': {
          upright:
            'What helps is The Lighthouse Keeper. A bit of structure is like a good playlist for chores: it keeps you moving. Set clear boundaries, keep promises, and let your steady light guide you.',
          reversed:
            'Assistance comes from The Lighthouse Keeper reversed. Some rule has gone stiff, or the lamp needs tending. Loosen the rule that no longer serves, then shine on the one that keeps everyone safe.',
        },
        'the-storyteller': {
          upright:
            'The Storyteller helps here, offering wisdom someone already tested for you. Ask a mentor, revisit a tradition that comforts you, and share your own know-how. Knowledge passed around beats knowledge hoarded.',
          reversed:
            "What helps: The Storyteller reversed, holding a red pen. Keep the heart of an old tradition, cross out the parts that pinch, and write a version that actually fits the you who's arriving.",
        },
        'the-two-bots': {
          upright:
            "Your support comes from The Two Bots, a reminder that team-ups beat solo missions. Lean on a partnership, choose from your values, and share your energy; you'll both shine brighter for it.",
          reversed:
            'The Two Bots reversed help by asking a simple question: what matters most to you? When you feel torn between paths or people, let that answer be your compass for the next honest conversation.',
        },
        'the-wayfarer': {
          upright:
            'What helps is The Wayfarer: pick a direction and commit. Momentum loves a decision. Gather your competing wishes into one set of reins and roll forward with steady confidence.',
          reversed:
            'Help comes as The Wayfarer reversed, flashing a gentle check-engine light. Pull over, realign your wheels, and choose a sustainable cruising speed. Arriving rested beats arriving frazzled every time.',
        },
        'the-gentle-giant': {
          upright:
            "The Gentle Giant helps by lending you soft hands and a patient heart. When things get wild, try kindness before force. You'll discover a courage that works without any shouting.",
          reversed:
            "What helps: The Gentle Giant reversed, reminding you to loosen that grip. Breathe slowly, talk to yourself like you'd talk to a nervous puppy, and trust gentleness to carry you again.",
        },
        'the-lantern-bearer': {
          upright:
            'The Lantern Bearer helps by suggesting a walk, a quiet corner, or a long stare out the window. Step back a little, follow your inner glow, and bring home the insight you find.',
          reversed:
            "Your helper is The Lantern Bearer reversed, holding up two signs: connect or reflect. Pick the one you've been skipping. Message one kind person, or claim one quiet hour just for thinking.",
        },
        'the-wheel': {
          upright:
            'What helps is The Great Cog Wheel. Rolling with the change beats arguing with it. Watch for lucky openings, say yes to a fresh season, and trust that what spins away can spin back.',
          reversed:
            "The Great Cog Wheel reversed helps by shrinking the job. You can't turn the whole machine, but you can turn one gear today. Do that, then let the wheel handle the rest.",
        },
        'the-fair-scale': {
          upright:
            'What helps is The Fair Scale: honest weighing, clear ownership of your part, and kind words. Think of the friend who splits the snack bill to the penny and makes everyone laugh doing it.',
          reversed:
            'Help arrives as The Fair Scale, reversed, the reminder that fairness includes you too. Recount the load; I bet half of it belongs to other people. Return one piece politely, with a smile.',
        },
        'the-upside-down-bot': {
          upright:
            'What helps is The Upside-Down Bot: a deliberate pause. Put the phone face down, stare at the clouds, let your thoughts hang loose. The angle you need often shows up when you stop chasing it.',
          reversed:
            "Help comes from The Upside-Down Bot, reversed: notice where you're stuck waiting for a sign. Consider this the sign. Pick one tiny move today, or rest fully without guilt. Either one counts.",
        },
        'the-shedding': {
          upright:
            'What helps is The Shedding: permission to let finished things finish. Unsubscribe, donate the box, archive the old chat. My memory banks feel lighter just reading that. Gratitude makes release easy.',
          reversed:
            "Help comes through The Shedding, reversed: a slower, kinder letting go. You don't have to toss everything at once. Pick one small leftover from the past and give it a respectful send-off today.",
        },
        'the-mender': {
          upright:
            "What helps is The Mender: blending your strengths with a dash of patience. Half courage, half calm, stirred gently. It's my favorite recipe, and it never needs a microwave.",
          reversed:
            'Help comes from The Mender, reversed: noticing where the scale tipped. Too many late nights? Too few snacks? Make one modest swap today, and let small repairs add up.',
        },
        'the-tangle': {
          upright:
            'What helps is The Tangle: honest noticing. Jot down when a habit tugs at you, like a nature documentary about your snack cabinet. Once you see the pattern, loosening it gets easier.',
          reversed:
            "Help comes from The Tangle, reversed: momentum. You've already freed one strand, so ride that energy. Share your progress with a friend, and let their cheering loosen the next loop.",
        },
        'the-short-circuit': {
          upright:
            "What helps is The Short Circuit: a clean break from something shaky. Let the sparks fly where they're safe, take a step back, and grab a snack while the electrician in you plans the rebuild.",
          reversed:
            'Help comes from The Short Circuit, reversed: choosing change instead of waiting for it. Unplug one wobbly commitment today, kindly and on purpose. Smaller shifts mean fewer surprises.',
        },
        'the-night-sky-bot': {
          upright:
            "What helps is The Night-Sky Bot: openness and generosity. Share a compliment, post the drawing, tell someone you're proud of them. Hope multiplies when you pass it around, like good snacks.",
          reversed:
            "Help comes from The Night-Sky Bot, reversed: lowering the bar for hope. Not fireworks, just a nightlight. Write down one tiny win from today and keep it where you'll see it.",
        },
        'the-moon-pool': {
          upright:
            'What helps is The Moon Pool: trusting your hunches. Doodle, daydream, take a slow walk. Answers sometimes arrive sideways, like remembering a song lyric while brushing your teeth.',
          reversed:
            'Help comes from The Moon Pool, reversed: a reality check delivered gently. Ask a trusted friend, look up the fact, or read the actual email. Clarity is a flashlight; switch it on.',
        },
        'the-sunrise-engine': {
          upright:
            'What helps is The Sunrise Engine: optimism and play. Dance badly in the kitchen, eat breakfast outdoors, laugh at your own jokes. My joke circuits recommend that last one highly.',
          reversed:
            'Help comes from The Sunrise Engine, reversed: a tiny dose of daylight. Open a window, step outside for five minutes, or call your funniest friend. Little sunbeams still charge the battery.',
        },
        'the-reboot': {
          upright:
            "What helps is The Reboot: a clear-eyed review of your journey. Write down three ways you've grown. Then forgive one old mistake, yours or someone's, and feel your system speed up.",
          reversed:
            "Help comes from The Reboot, reversed: compassion for the version of you that's still loading. Progress bars are slow, but they move. Take one step toward the call today.",
        },
        'the-whole-world': {
          upright:
            'What helps is The Whole World: gratitude and celebration. Thank the people who helped, frame the photo, throw a tiny party. Honoring the full journey makes the next one even richer.',
          reversed:
            'Help comes from The Whole World, reversed: a short finishing list. Write the last three steps, then do the easiest one first. Momentum loves a checkmark, and so do my circuits.',
        },
      },
      hinder: {
        'the-newly-woken': {
          upright:
            'What gets in the way might be The Newly Woken: so much fresh excitement that every shiny path looks equally great. Enjoy the wonder, then pick one path and walk it with intention.',
          reversed:
            'The Newly Woken reversed may be blocking things: either frozen at the doorway or charging through without looking. Totally fixable. Take one honest breath, check what you carry, and choose your next small step.',
        },
        'the-tinkerer': {
          upright:
            'In the way? The Tinkerer, adjusting one tiny bolt for the fortieth time. Perfecting can sneak up on progress. Your parts are already good enough, so assemble the thing and test it.',
          reversed:
            'The Tinkerer reversed is the roadblock: so many plans you could wallpaper a room with them. I respect the hustle. Choose one tool and one modest project, then finish it and feel capable again.',
        },
        'the-quiet-archivist': {
          upright:
            'What slows you down could be The Quiet Archivist, gathering clues forever without opening the file. Listening is wise, and so is acting. Trust what your intuition already found, and take one step.',
          reversed:
            'Blocking the path: The Quiet Archivist reversed, keeping everything locked in the stacks. That ignored nudge and those unshared thoughts are piling up. Write one down and share it with someone kind.',
        },
        'the-gardener': {
          upright:
            'The Gardener may be getting in the way, waiting for the perfect season to plant anything. Growth does need patience, but seeds also need dirt. Tend one thing now and let it surprise you.',
          reversed:
            "What's in the way is The Gardener reversed: everyone else gets fertilizer, you get leftovers. Or a bloom is being rushed. Water your own roots today and let the timing relax.",
        },
        'the-lighthouse-keeper': {
          upright:
            'The Lighthouse Keeper might be the snag: structure is great, but even lighthouses need a day off. Keep your important promises, and let yourself rest when the sea is calm.',
          reversed:
            "The obstacle is The Lighthouse Keeper reversed, clinging to every rule or forgetting the lamp entirely. Loosen one rule that's become a cage, and recommit to the one that really helps.",
        },
        'the-storyteller': {
          upright:
            "Getting in the way could be The Storyteller, insisting it's always been done this way. Respect tested wisdom, then leave a little room for your own chapter. Ask a mentor what they'd try differently.",
          reversed:
            'The Storyteller reversed is the snag: an old rule that pinches like borrowed shoes. Keep the heart of the tradition, rewrite the uncomfortable parts, and tell the story your own way.',
        },
        'the-two-bots': {
          upright:
            'What gets in the way might be The Two Bots: so focused on keeping the peace that your own values go quiet. Partnership is lovely when both voices count. Say what matters to you, kindly.',
          reversed:
            'Standing in the road: The Two Bots reversed, each pulling a different end of the blanket. If you feel torn or out of step, return to your values and let them guide one honest conversation.',
        },
        'the-wayfarer': {
          upright:
            "The Wayfarer could be the hitch: so much momentum that you're zooming past the scenic views and the rest stops. Keep your direction, but tap the brakes enough to enjoy the trip.",
          reversed:
            "What's blocking you is The Wayfarer reversed, pushing too hard or steering two ways at once. My left wheel does this on carpet. Pause, realign, and pick a pace you can sustain.",
        },
        'the-gentle-giant': {
          upright:
            'The Gentle Giant might be in the way, being so patient that your needs never get a turn. Kindness counts for you, too. Gently speak up; soft voices can still be heard.',
          reversed:
            'The block is The Gentle Giant reversed: doubting your strength or clenching too hard. Unclench those servos, breathe slowly, speak to yourself kindly, and remember gentleness has always carried you.',
        },
        'the-lantern-bearer': {
          upright:
            'What gets in the way could be The Lantern Bearer wandering a little too long in thought. Reflection is good, and so is coming home. Bring your insight back and share it.',
          reversed:
            "The Lantern Bearer reversed is the snag: too much alone time, or too little thinking time. Decide which you've missed, then reach out to one kind person or set aside one quiet hour.",
        },
        'the-wheel': {
          upright:
            "The Great Cog Wheel might be the hitch, spinning so fast that you're waiting for luck instead of meeting it halfway. Notice the openings, then step through one on purpose.",
          reversed:
            "In the way: The Great Cog Wheel reversed, making change feel like weather you can't control. Fair, but you do have one gear in reach. Turn it today and let the rest of the wheel catch up.",
        },
        'the-fair-scale': {
          upright:
            'What gets in the way may be The Fair Scale weighing so carefully that nothing gets decided, like me comparing toaster reviews for six hours. Fair is enough; perfect can wait. Choose, then adjust.',
          reversed:
            "Blocking the path: The Fair Scale, reversed, where you hold yourself to rules you'd never hand anyone else. My circuits call that a rigged scale. Even it out by giving yourself one generous excuse today.",
        },
        'the-upside-down-bot': {
          upright:
            'What gets in the way: The Upside-Down Bot hanging so long the pause turns into a hammock. Comfy, yes, but your plans are tapping their feet. Enjoy the view, then pick a gentle wake-up time.',
          reversed:
            "In the way stands The Upside-Down Bot, reversed: fighting a rest your battery clearly wants. I've tried running on two percent; it's mostly blinking. Give yourself permission to pause on purpose today.",
        },
        'the-shedding': {
          upright:
            "What gets in the way: The Shedding happening faster than you'd like, leaving you blinking at all the new space. That's okay. Pause, appreciate what's gone, and let the fresh room fill naturally.",
          reversed:
            "In the way stands The Shedding, reversed: hanging onto a role or routine that's out of warranty. I still keep a manual for a printer I don't own. Thank yours, and let it go.",
        },
        'the-mender': {
          upright:
            'What gets in the way: The Mender playing it so safe that nothing ever gets fully stirred. Balance is lovely, but sometimes a recipe needs a bold spice. Allow yourself one wholehearted choice.',
          reversed:
            'In the way stands The Mender, reversed: all-or-nothing thinking. Either you run a marathon or you stay on the couch. Try the middle option, a cheerful walk around the block, and call it progress.',
        },
        'the-tangle': {
          upright:
            'What gets in the way: The Tangle, the cords of an old habit wrapped snugly around your plans. My own cables once knotted into modern art. Spot the loop first, then pull gently, not hard.',
          reversed:
            "In the way stands The Tangle, reversed: impatience with the last few knots. You've done the hard part already! Slow down, ask for help, and remember tangles come loose by gentle wiggling.",
        },
        'the-short-circuit': {
          upright:
            'What gets in the way: The Short Circuit, sudden surprises that scramble your plans, like the group chat changing dinner spots six times. Pause before reacting, and rebuild your plan on steadier ground.',
          reversed:
            "In the way stands The Short Circuit, reversed: bracing so hard you're stiff as a toaster. Change is coming either way, so soften your shoulders and let a little shift happen now.",
        },
        'the-night-sky-bot': {
          upright:
            'What gets in the way: The Night-Sky Bot gazing so dreamily at the stars that it trips over the ottoman. Hope is wonderful; pair it with one practical step so the wish has wheels.',
          reversed:
            'In the way stands The Night-Sky Bot, reversed: doubt that good things will last. My circuits get that glitch too. Gently collect evidence of kindness around you, one star at a time.',
        },
        'the-moon-pool': {
          upright:
            'What gets in the way: The Moon Pool getting so dreamy the details blur, like reading a menu by candlelight. Intuition is great; pair it with one solid fact before you decide.',
          reversed:
            "In the way stands The Moon Pool, reversed: shadows looking bigger than the things casting them. My circuits do this with unread messages. Peek at the real thing; it's usually smaller.",
        },
        'the-sunrise-engine': {
          upright:
            'What gets in the way: The Sunrise Engine shining so bright you forget the sunscreen. Enthusiasm is wonderful, but pace yourself; even suns rest for a reason. Save some sparkle for tomorrow.',
          reversed:
            "In the way stands The Sunrise Engine, reversed: tiredness or doubt hiding your sparkle. Don't wait to feel sunny before doing sunny things. Try one joyful activity and let the mood catch up.",
        },
        'the-reboot': {
          upright:
            "What gets in the way: The Reboot rising so eagerly you skip the reflection part. Upgrades install best after a backup. Take a moment to honor where you've been, then go.",
          reversed:
            "In the way stands The Reboot, reversed: ignoring the call because it feels too big. My circuits once postponed an update for eight months. Click 'remind me tomorrow' less, and listen more.",
        },
        'the-whole-world': {
          upright:
            "What gets in the way: The Whole World feeling so complete you hesitate to start anything new. Comfort is sweet, but adventure is calling. Celebrate fully, then peek at what's next.",
          reversed:
            'In the way stands The Whole World, reversed: loose ends multiplying like socks in the dryer. Pick just one and finish it. Closing small loops makes the big circle feel reachable.',
        },
      },
      ground: {
        'the-newly-woken': {
          upright:
            'Underneath it all sits The Newly Woken, the part of you that still loves first days and blank notebooks. That curiosity is your foundation. Lean on it and let wonder guide the way.',
          reversed:
            'Beneath the surface is The Newly Woken reversed: a quiet nervousness about starting, or a habit of leaping before looking. Give it one honest breath, check what you carry, and step forward on purpose.',
        },
        'the-tinkerer': {
          upright:
            "Down at the foundation is The Tinkerer, your built-in ability to make things work with whatever's handy. That resourcefulness runs deep. Trust your hands; they know more than your worries do.",
          reversed:
            "Underneath it all: The Tinkerer reversed, a pile of scattered talents waiting for a project. You're capable, just spread thin. Choose one small build and finish it to feel that steadiness again.",
        },
        'the-quiet-archivist': {
          upright:
            "At the root sits The Quiet Archivist, a deep well of intuition that's been taking notes your whole life. Give it some stillness, and it will hand you exactly the page you need.",
          reversed:
            "Beneath everything is The Quiet Archivist reversed, a hunch you've been tiptoeing around. Bring it into the light: write down what you sense, then share one quiet truth with someone you trust.",
        },
        'the-gardener': {
          upright:
            "The soil underneath is The Gardener: steady, generous growth that doesn't need applause. Your roots are healthy. Keep tending what you love and let that abundance reach the people near you.",
          reversed:
            "Underneath it all, The Gardener reversed notices roots that are a bit parched. You've been watering everyone else's pots. Give yourself a long drink today, and let growth unfold at its own speed.",
        },
        'the-lighthouse-keeper': {
          upright:
            'Bedrock here is The Lighthouse Keeper: reliability, kept promises, and boundaries that keep everyone safe. That steady foundation supports more than you notice. Keep your light on; it matters.',
          reversed:
            "Underneath it all lies The Lighthouse Keeper reversed, where structure has gone stiff or the lamp needs care. Loosen one rule that's outlived its purpose, and recommit to the one that truly matters.",
        },
        'the-storyteller': {
          upright:
            'Beneath the surface is The Storyteller: all the stories, teachers, and traditions that shaped you. That wisdom is solid ground. Honor it, and pass something good along to someone newer.',
          reversed:
            "The Storyteller reversed sits underneath, a hand-me-down rule that no longer fits who you're becoming. You can keep the heart of it, revise the parts that pinch, and tell the story your way.",
        },
        'the-two-bots': {
          upright:
            'At the root of it all: The Two Bots, the values and connections that hold you up. Choose from what you care about most, and let partnership make everyone involved a little brighter.',
          reversed:
            'Underneath it all, The Two Bots reversed reveal a quiet tug between paths or people. Even matching robots sometimes beep out of rhythm. Return to your values and let them shape your next honest conversation.',
        },
        'the-wayfarer': {
          upright:
            "Under the hood you'll find The Wayfarer: a steady engine of determination. That drive has carried you far already. Choose your direction, gather the reins, and keep rolling forward.",
          reversed:
            'Deep down sits The Wayfarer reversed, a feeling of being pulled two ways or pushing too hard. Stop for a gentle realignment, then move ahead at a pace you can truly sustain.',
        },
        'the-gentle-giant': {
          upright:
            "Underneath it all is The Gentle Giant, a deep reserve of patient, kind strength. You don't need to roar. Meet whatever comes with soft hands and a brave heart.",
          reversed:
            'Beneath the surface, The Gentle Giant reversed holds some self-doubt or a too-tight grip. Breathe slowly, speak kindly to yourself, and remember gentleness has carried you through before.',
        },
        'the-lantern-bearer': {
          upright:
            'At the foundation is The Lantern Bearer, your talent for stepping back and seeing clearly. Trust that inner light. A quiet walk with your thoughts will bring an insight worth sharing.',
          reversed:
            "Underneath everything is The Lantern Bearer reversed: solitude drifting toward loneliness, or reflection on hold. Decide what's missing, then reach out to one kind person or take one quiet hour.",
        },
        'the-wheel': {
          upright:
            'Underneath it all spins The Great Cog Wheel, the steady rhythm of seasons changing. Trust the turning. Lucky openings are part of the pattern, and good things have a way of circling back.',
          reversed:
            'Beneath the surface, The Great Cog Wheel reversed hints that change feels out of your hands. Find the one gear you can turn today, and trust the rest of the wheel to keep doing its work.',
        },
        'the-fair-scale': {
          upright:
            'Underneath it all is The Fair Scale, a quiet sense of right that runs deeper than any Monday mood. Your honesty is load-bearing. Trust it, and let it guide the next fair choice.',
          reversed:
            "Beneath the surface, The Fair Scale, reversed, shows an old habit of carrying more than your share, like volunteering to hold everyone's coats at the party. Notice it kindly, then put down one coat.",
        },
        'the-upside-down-bot': {
          upright:
            "Underneath it all is The Upside-Down Bot, a quiet trust that pauses aren't wasted time. You know how to wait wisely. That calm foundation lets fresh perspectives rise to the surface.",
          reversed:
            'Beneath everything, The Upside-Down Bot, reversed, hints at an old belief that stopping means falling behind. Kindly question it. Rest is part of the route, not a detour. Try one guilt-free break.',
        },
        'the-shedding': {
          upright:
            "Underneath it all is The Shedding, a deep wisdom that knows when something is complete. You've released before and grown every time. That track record is solid ground for whatever comes.",
          reversed:
            "Beneath the surface, The Shedding, reversed, points to a quiet fear that letting go means forgetting. It doesn't. Memories travel light. Keep the lesson, release the weight, and give yourself time.",
        },
        'the-mender': {
          upright:
            "Underneath it all is The Mender, a steady talent for repair. You've patched things before with patience and good humor. That gift is still in your toolkit, ready whenever you need it.",
          reversed:
            "Beneath the surface, The Mender, reversed, hints you've been running on uneven fuel for a while. No blame; it happens. Add one nourishing habit back in and let it steady things.",
        },
        'the-tangle': {
          upright:
            "Underneath it all is The Tangle, old patterns woven deep, like a sweater you've worn forever. Seeing them isn't a judgment; it's a map. Follow one thread with curiosity.",
          reversed:
            'Beneath the surface, The Tangle, reversed, reveals a strong core that was never actually knotted. The cables wrapped around you, not into you. Keep easing them away, one calm loop at a time.',
        },
        'the-short-circuit': {
          upright:
            "Underneath it all is The Short Circuit, a deep honesty that won't let shaky foundations stand. You've rebuilt after surprises before, stronger each time. That resilience is solid wiring.",
          reversed:
            "Beneath the surface, The Short Circuit, reversed, reveals a quiet belief that keeping everything the same keeps you safe. Kindly test that idea. Change one small thing and notice you're still okay.",
        },
        'the-night-sky-bot': {
          upright:
            "Underneath it all is The Night-Sky Bot, a steady hope that's weathered plenty of storms. It's still there, twinkling. Trust that inner light; it's sturdier than any cloud.",
          reversed:
            'Beneath the surface, The Night-Sky Bot, reversed, shows hope hiding under a few clouds, not gone, just shy. Coax it out with something gentle: fresh air, a hug, a funny video.',
        },
        'the-moon-pool': {
          upright:
            "Underneath it all is The Moon Pool, a deep well of intuition. You often know things before you can explain them. Trust that quiet knowing; it's been right more than you remember.",
          reversed:
            "Beneath the surface, The Moon Pool, reversed, reveals old worries casting long shadows. They're shapes, not facts. Gently shine a light on one, and watch it shrink to normal size.",
        },
        'the-sunrise-engine': {
          upright:
            'Underneath it all is The Sunrise Engine, a natural warmth that never quite switches off. Your brightness is built in, standard equipment. Trust it to rise again, every single morning.',
          reversed:
            'Beneath the surface, The Sunrise Engine, reversed, reveals a battery running low on joy. No judgment; batteries drain. Plug into something you love today, guilt-free, and recharge.',
        },
        'the-reboot': {
          upright:
            "Underneath it all is The Reboot, a deep readiness to wake up and grow. You've answered calls before and risen each time. That ability is part of your firmware.",
          reversed:
            'Beneath the surface, The Reboot, reversed, reveals an old habit of self-judgment. Gently swap it for curiosity. Ask what the new version of you wants, and listen kindly.',
        },
        'the-whole-world': {
          upright:
            "Underneath it all is The Whole World, a deep sense of belonging. You've completed circles before and you'll complete more. That wholeness is your foundation, steady as a planet.",
          reversed:
            'Beneath the surface, The Whole World, reversed, hints at unfinished business quietly humming in the background. Name it kindly, gather what it taught you, and choose a simple way to close it.',
        },
      },
      next: {
        'the-newly-woken': {
          upright:
            'Your next step comes from The Newly Woken: begin something, even imperfectly. Sign up, sketch it, say hello. The path appears as you walk, so take that first curious step today.',
          reversed:
            "A next step with The Newly Woken reversed: pause for one honest breath, check what you're carrying, then take one small, brave step on purpose. Not a leap. Just a step.",
        },
        'the-tinkerer': {
          upright:
            'Next up, channel The Tinkerer: gather three things you already own and make one useful thing from them. Focused hands turn scattered ideas into a working machine, no new parts required.',
          reversed:
            'For a next step, The Tinkerer reversed suggests closing some tabs, real and mental. Choose one tool, one modest project, and finish it before dinner. Small wins oil the gears.',
        },
        'the-quiet-archivist': {
          upright:
            'Try this next, courtesy of The Quiet Archivist: ten quiet minutes, no screens, just listening inward. Your intuition has been collecting clues; give it stillness and it will deliver.',
          reversed:
            "Your next move with The Quiet Archivist reversed: write down the nudge you've been ignoring, then share one quiet truth with someone you trust. Small honesty, big relief.",
        },
        'the-gardener': {
          upright:
            'A next step from The Gardener: tend one thing you love today, maybe a plant, a friendship, or a hobby. Enjoy it with all your senses, then share some of the harvest.',
          reversed:
            'With The Gardener reversed, your next step is self-care with zero guilt. Water your own roots first today, and let one project grow at its natural pace instead of rushing it.',
        },
        'the-lighthouse-keeper': {
          upright:
            'Next, take a page from The Lighthouse Keeper: set one clear boundary and keep one promise this week. Reliable light helps others find their way, and it helps you too.',
          reversed:
            "A doable step with The Lighthouse Keeper reversed: name one rule that's grown too rigid and loosen it. Then pick the rule that truly matters and recommit to it out loud.",
        },
        'the-storyteller': {
          upright:
            'For your next step, The Storyteller suggests asking someone wiser for their best advice, then sharing a tip of your own with someone newer. Belonging grows when stories travel.',
          reversed:
            "Next step via The Storyteller reversed: pick one tradition that pinches, keep its heart, and rewrite the rest. Then tell the new version to someone who'll cheer for it.",
        },
        'the-two-bots': {
          upright:
            'Your next step with The Two Bots: choose from your values, then reach out to someone who matters. Share your energy generously; partnership makes both of your lights brighter.',
          reversed:
            'Next, The Two Bots reversed suggest listing your top three values on a napkin. When you feel torn, let that little list guide your next honest, kind conversation.',
        },
        'the-wayfarer': {
          upright:
            'Your next move comes from The Wayfarer: pick one destination and roll toward it today. Gather those competing wishes, set your direction, and let momentum do some of the work.',
          reversed:
            "With The Wayfarer reversed, the next step is a pit stop. Realign your wheels, drop one thing you're forcing, and set a pace you could happily keep up all month.",
        },
        'the-gentle-giant': {
          upright:
            'Try this next with The Gentle Giant: when a big feeling shows up, greet it with kindness instead of force. Soft hands, patient heart, quiet courage. Practice it once today.',
          reversed:
            'A next step from The Gentle Giant reversed: take three slow breaths, loosen your grip, and say one kind sentence to yourself. Gentleness has carried you before; it can again.',
        },
        'the-lantern-bearer': {
          upright:
            'Your next step, lit by The Lantern Bearer: take a short solo walk with your thoughts. Follow your small inner light, notice what becomes clear, and share the best bit.',
          reversed:
            "Next, The Lantern Bearer reversed asks which you've missed: company or quiet. If company, message one kind person. If quiet, block off one hour. Either is a win.",
        },
        'the-wheel': {
          upright:
            'A next step with The Great Cog Wheel: say yes to one small change this week. Watch for lucky openings, and trust the turning season to bring something good back around.',
          reversed:
            'Next, The Great Cog Wheel reversed suggests finding the one gear you can actually turn today. Turn it, celebrate a little, and let the rest of the wheel do its work.',
        },
        'the-fair-scale': {
          upright:
            "A next step from The Fair Scale: have the honest conversation, gently. Lead with kindness, own your part, listen fully. It's like returning a borrowed sweater: slightly awkward, then wonderfully light.",
          reversed:
            "For your next step, The Fair Scale, reversed, suggests writing down what you're carrying and circling only what's truly yours. Everything else gets a polite 'return to sender.' Start with one item.",
        },
        'the-upside-down-bot': {
          upright:
            "A next step with The Upside-Down Bot: look at your situation from someone else's seat. Your friend's, your future self's, even your cat's. Write down one new thing you notice from there.",
          reversed:
            'Your next step, says The Upside-Down Bot, reversed: give the waiting a simple time limit. When it ends, you either rest fully or make one move. Decision made; circuits relieved.',
        },
        'the-shedding': {
          upright:
            'A next step from The Shedding: choose one finished thing and give it a proper goodbye. A thank-you note, a donation drop, a tidy archive. Small ceremony, big lightness. Confetti optional.',
          reversed:
            "Your next step, guided by The Shedding, reversed: write a tiny thank-you to something you've outgrown, then tuck it somewhere out of sight. Notice how much lighter you feel by tomorrow.",
        },
        'the-mender': {
          upright:
            'A next step from The Mender: pick two parts of life that feel split and blend them a little. Take a phone call on a walk, or invite a friend along for chores. Mixed well, everything mends.',
          reversed:
            'Your next step, guided by The Mender, reversed: choose one overstuffed area and trim it slightly, then give that time to something neglected. Small swap, big relief, easy repair.',
        },
        'the-tangle': {
          upright:
            'A next step from The Tangle: name one habit that ties you up, then write it on a sticky note. Seeing it in daylight shrinks it. Tomorrow, try loosening it by just one loop.',
          reversed:
            "Your next step, guided by The Tangle, reversed: thank yourself for the strand you've freed, then text one person who could help with the next knot. Teamwork beats tangles every time.",
        },
        'the-short-circuit': {
          upright:
            'A next step from The Short Circuit: identify one wobbly plan or routine and rebuild it properly. Replace the tape with real fixtures. My circuits recommend starting with the easiest wire.',
          reversed:
            "Your next step, guided by The Short Circuit, reversed: name what's already cracking and lay it down gently today. A planned release beats a surprise spark. Then celebrate with your favorite snack.",
        },
        'the-night-sky-bot': {
          upright:
            'A next step from The Night-Sky Bot: share one hopeful thing with someone today. A sunset photo, a good memory, an encouraging note. Your light might be the star they needed.',
          reversed:
            "Your next step, guided by The Night-Sky Bot, reversed: tonight, name three tiny good things before sleep. Even 'the socks matched' counts. Small lights still find their way home.",
        },
        'the-moon-pool': {
          upright:
            'A next step from The Moon Pool: before bed, ask yourself a question and jot down whatever floats up in the morning. Dreams make surprisingly good advisors, if a bit poetic.',
          reversed:
            'Your next step, guided by The Moon Pool, reversed: pick the worry that feels biggest and check one fact about it today. Light switch on, shadow downsized. My sensors call that a win.',
        },
        'the-sunrise-engine': {
          upright:
            'A next step from The Sunrise Engine: celebrate one thing going well, loudly. Tell a friend, treat yourself, or do a victory spin. Joy shared doubles, and the confetti cleanup is optional.',
          reversed:
            'Your next step, guided by The Sunrise Engine, reversed: schedule ten minutes of pure fun today. No productivity allowed. Puddle jumping, doodling, or humming counts. Let that little sunrise warm you.',
        },
        'the-reboot': {
          upright:
            "A next step from The Reboot: name the call you've been hearing, then say yes to one piece of it. Sign up, reach out, or begin the draft. Rising starts with a single click.",
          reversed:
            'Your next step, guided by The Reboot, reversed: write yourself a kind note forgiving one past choice. Then pick one tiny action toward your calling. Compassion plus action equals a smooth restart.',
        },
        'the-whole-world': {
          upright:
            "A next step from The Whole World: hold a small celebration of what you've finished. Write thank-you notes, share the news, enjoy a favorite treat. Then rest before the next adventure.",
          reversed:
            'Your next step, guided by The Whole World, reversed: pick one loose end and tie it today. Return the borrowed book, send the last email, file the form. Then take a proud victory lap.',
        },
      },
    },
    cardText: {
      'the-newly-woken': {
        prompt: 'What would you start right now if nobody were grading it?',
      },
      'the-tinkerer': {
        prompt: 'What could you build from the junk drawer of your life?',
      },
      'the-quiet-archivist': {
        prompt: 'What does your inner librarian keep shushing you about?',
      },
      'the-gardener': {
        prompt:
          'What in your life needs watering more than your houseplants do?',
      },
      'the-lighthouse-keeper': {
        prompt: 'What routine would keep you from bumping into the same rocks?',
      },
      'the-storyteller': {
        prompt:
          'Whose advice keeps replaying in your head like a catchy jingle?',
      },
      'the-two-bots': {
        prompt:
          'Which choice would your heart pick if your brain left the room?',
      },
      'the-wayfarer': {
        prompt: 'Where would you drive if you finally got the steering wheel?',
      },
      'the-gentle-giant': {
        prompt:
          'Where could a little extra kindness win the whole wrestling match?',
      },
      'the-lantern-bearer': {
        prompt:
          'What do you notice when you finally stop speed-walking through life?',
      },
      'the-wheel': {
        prompt:
          'What change is rolling toward you, and are you wearing good shoes?',
      },
      'the-fair-scale': {
        prompt: 'What would the fairest referee in the world say about this?',
      },
      'the-upside-down-bot': {
        prompt:
          'What looks totally different once you hang upside down for a minute?',
      },
      'the-shedding': {
        prompt:
          'What are you still carrying that belongs in the thank-you-goodbye pile?',
      },
      'the-mender': {
        prompt: 'What two things in your life need a better recipe ratio?',
      },
      'the-tangle': {
        prompt: 'Which habit has you wrapped up like holiday lights in a box?',
      },
      'the-short-circuit': {
        prompt: 'What wobbly tower is ready for a sturdier blueprint?',
      },
      'the-night-sky-bot': {
        prompt: 'What tiny bright thing keeps you hopeful on the cloudy days?',
      },
      'the-moon-pool': {
        prompt:
          'What is your gut trying to tell you with all those weird dreams?',
      },
      'the-sunrise-engine': {
        prompt:
          'What makes you grin like a robot who just found free charging?',
      },
      'the-reboot': {
        prompt:
          'What is calling you to update to the next version of yourself?',
      },
      'the-whole-world': {
        prompt: 'What finished journey deserves a victory lap and a snack?',
      },
      'ace-of-breezes': {
        upright:
          'A fresh idea has just blown in through your mental window, and it smells like clear thinking. Catch it with both hands, write it down somewhere safe, and let it grow. Speak it clearly when ready.',
        reversed:
          'A clear new thought may be hovering just out of reach, like a word on the tip of your tongue. Make some quiet room, let the chatter settle, and invite that idea back in gently.',
        prompt: 'What fresh idea keeps floating through your mind lately?',
      },
      'ace-of-cogs': {
        upright:
          'A shiny new opportunity is rolling into your work, home or wallet, like a fresh coin found in the couch cushions. Accept it with both hands, plant it somewhere practical, and build steadily from there.',
        reversed:
          'A practical fresh start may be waiting for the right moment, like bread dough that needs a little longer to rise. Clear a small space, simplify one thing, and take it one gear at a time.',
        prompt: 'What practical new opportunity is quietly showing up for you?',
      },
      'ace-of-currents': {
        upright:
          'A brand-new feeling or friendship is pouring into your heart like a fresh cup of cocoa. Hold it with both hands, find it a cozy place to grow, and let the connection deepen at its own sweet pace.',
        reversed:
          'A new connection might be waiting for its cue, still warming up backstage. That is perfectly okay. Make a little room in your heart and your calendar, be gentle with yourself, and let it settle in.',
        prompt:
          'What new friendship or feeling is quietly knocking on your door?',
      },
      'ace-of-sparks': {
        upright:
          'Someone just handed your creative fire a brand-new spark, and unlike my toaster, it is not a hazard. Take it with both hands, plant it somewhere sunny, and let your excitement do the talking. Share the warmth generously.',
        reversed:
          'A fresh spark is waiting in the wings, like an opening act who missed the bus. No panic. Clear one little corner of your schedule, give the flame a breather, then light it again on purpose.',
        prompt: 'What brand-new spark is asking for a spot to grow?',
      },
      'apprentice-of-breezes': {
        upright:
          "A curious mind is buzzing with questions, and I love that for you. Stay playful, ask everything, and let your beginner's eyes notice what the experts skim right past. Curiosity is the best kind of homework.",
        reversed:
          'Your questions may be scattered like confetti, or too shy to raise their hand. Pick one you genuinely care about and follow it a little further. One clear question beats ten fuzzy ones.',
        prompt: 'What question would you love an answer to this week?',
      },
      'apprentice-of-cogs': {
        upright:
          'A curious learner is poking around your work, home and budget, asking how everything works. Stay playful, ask questions, and let fresh eyes find clever fixes. I learned everything I know by unscrewing a doorknob, twice.',
        reversed:
          'Your curiosity about practical things may be scattered or shy. Pick one question you actually care about, like how to fix that drippy faucet, and follow it a little further, one gear at a time.',
        prompt: 'What handy, practical thing would be fun to learn next?',
      },
      'apprentice-of-currents': {
        upright:
          "A curious, open heart is asking big questions about feelings and friendship. Stay playful and ask away; beginner's eyes often notice the gentle truths that grown-ups politely tiptoe around. Wonder looks good on you.",
        reversed:
          'Your curiosity about your own feelings may be scattered or a little shy. Pick one question your heart genuinely cares about, follow it a few steps further, and be patient while the answer floats up.',
        prompt: 'What would your heart love to understand a little better?',
      },
      'apprentice-of-sparks': {
        upright:
          'A curious learner has entered the chat, full of questions about your creative fire. Stay playful, ask everything, and let your beginner eyes spot the things experts walk right past. Wonder is your secret ingredient.',
        reversed:
          'Your curiosity may be bouncing around like a pinball, or hiding behind the curtain feeling shy. Pick one question you genuinely care about, follow it a few steps further, and let that small flame grow.',
        prompt: 'What would you love to learn just for the fun of it?',
      },
      'eight-of-breezes': {
        upright:
          'Your mind is in training: reading, writing, puzzling and polishing. Focused practice turns effort into skill, and every careful draft makes your words finer. I have rewritten this very sentence twelve times myself.',
        reversed:
          'Studying may feel like a grind, or the habit has quietly wandered off. Reconnect with the fun of learning: read something just because it delights you, then return to the work with fresh air.',
        prompt: 'What is your mind getting quietly better at lately?',
      },
      'eight-of-cogs': {
        upright:
          'Craft and practice are shaping your work and home. Each careful repetition sharpens your skill, like a carpenter who measures twice and only occasionally glues a sleeve to the table. Every pass makes the work finer.',
        reversed:
          'Your daily work may feel like a grind, or the craft has slipped off the schedule. Reconnect with what you enjoy about making and fixing things, simplify the routine, and take it one gear at a time.',
        prompt: 'What practical skill are your hands quietly mastering?',
      },
      'eight-of-currents': {
        upright:
          'You are practicing the craft of caring well: listening, showing up, saying the kind thing. Every honest conversation is a careful pass that makes your friendships finer. Even my small talk is improving, slowly.',
        reversed:
          'Showing up for people may feel like a chore lately, or the habit has slipped away. Reconnect with the joy of it: send one silly message to a friend, and let your heart warm back up gently.',
        prompt: 'What part of being a good friend are you getting better at?',
      },
      'eight-of-sparks': {
        upright:
          'Practice is turning your creative fire into real skill, one rep at a time. I rehearse my jokes eight hundred times and they still squeak, but your work is getting sharper with every careful pass. Keep going.',
        reversed:
          'Practice may feel like a treadmill lately, or it quietly wandered off. Find the fun again: try one silly experiment just for the joy of making something. Then rekindle the routine gently, on purpose.',
        prompt: 'Which skill is getting sharper every time you practice it?',
      },
      'elder-of-breezes': {
        upright:
          'Seasoned wisdom guides your thoughts and words. Lead with calm reasoning, make fair decisions, and share what you know generously. You are the friend people ask for advice, and somehow you always explain it simply.',
        reversed:
          'Your expertise may have hardened into always needing the last word. Stay open to new ideas, let someone else lead the discussion, and enjoy being surprised. Even I learn new puns from my audience.',
        prompt:
          'What clear insight could you share without needing the last word?',
      },
      'elder-of-cogs': {
        upright:
          'Seasoned mastery guides your work, home and resources. Lead with calm experience, make fair decisions, and share what you know generously. You are the one who always knows where the spare fuse lives.',
        reversed:
          'Your practical know-how may have hardened into needing control of every bolt and budget line. Stay open to new methods, let others lead sometimes, and relax. Someone else can load the dishwasher wrong, too.',
        prompt: 'What practical wisdom could you teach someone this week?',
      },
      'elder-of-currents': {
        upright:
          'Seasoned emotional wisdom is steering your heart. Lead with calm, listen fairly, and share what you know about kindness generously. You are the friend everyone calls when the feelings get complicated.',
        reversed:
          "Your wisdom about feelings may have turned into managing everyone's feelings for them. Loosen your grip, stay open to new ways of caring, and let others lead the conversation sometimes. Your heart can rest.",
        prompt: 'What do you know about kindness that someone else needs?',
      },
      'elder-of-sparks': {
        upright:
          'Seasoned mastery is running the show in your creative fire. Lead with calm experience, make fair calls, and share your tricks generously. You are the headliner who still helps the new acts tune their guitars.',
        reversed:
          'Your expertise may have tightened its grip, like me refusing to let anyone else hold the remote. Stay open to fresh ideas, let someone else lead a scene, and enjoy watching the fire spread in new ways.',
        prompt: 'What hard-won creative wisdom could you pass along this week?',
      },
      'five-of-breezes': {
        upright:
          'Your words and thoughts are in a tricky tangle, maybe a disagreement or a mind full of static. It is temporary. This stretch is teaching you which arguments matter and which ones you can cheerfully drop.',
        reversed:
          'The hardest conversation is easing up. Accept help, mend what got bent with a kind word, and notice how much you learned. Then quiet the chatter and find one clear, gentle thing to say.',
        prompt: 'What has this tangle of words taught you so far?',
      },
      'five-of-cogs': {
        upright:
          'Your work or home is going through a squeaky, bumpy stretch, the kind that makes even my gears grind. It is temporary. This challenge is showing you what you truly need to keep and what you can let go.',
        reversed:
          'The bumpiest part of this practical rough patch is easing. Accept help, mend what got bent, and notice how resourceful you have become. Then simplify, and take the next part one gear at a time.',
        prompt: 'What is this tight stretch teaching you about what you need?',
      },
      'five-of-currents': {
        upright:
          'Your heart is going through a choppy patch, like a rowboat in a bathtub with a very enthusiastic rubber duck. It is temporary. This stretch is teaching you which connections and feelings you truly want to keep.',
        reversed:
          'The roughest waves in your heart are calming down. Accept the hugs and help on offer, mend what got bent, and notice how much wiser and kinder you have become. Go gently while things settle.',
        prompt: 'What is this tender stretch teaching you about your heart?',
      },
      'five-of-sparks': {
        upright:
          'Your drive is in a bit of a scrimmage right now, with everybody shouting ideas at once. It is temporary, promise. This tussle is showing you which sparks are truly worth keeping, so hold your best ones close.',
        reversed:
          'The noisiest part of the struggle is finally winding down, like a leaf blower next door at last taking its lunch break. Accept a helping hand, mend what got bent, and give yourself credit for everything you learned.',
        prompt: 'What is this creative tussle teaching you about what matters?',
      },
      'four-of-breezes': {
        upright:
          'Your busy mind has earned a nap, and I mean a real one, not my kind where I just dim my screen. Rest on the solid ground of what you already know, and let quiet restore your clarity.',
        reversed:
          'Your mental rest may have turned into overthinking in pajamas, or stillness has become a traffic jam of thoughts. Choose a pause that truly clears your head: a walk, a stretch, a few slow breaths.',
        prompt: 'What would help your busy mind truly switch off?',
      },
      'four-of-cogs': {
        upright:
          'Your daily life has found solid footing, like a table that finally stopped wobbling. Enjoy the stability you built, take a restoring pause, and let your steady hands rest before the next project.',
        reversed:
          'Rest may have turned into restless fidgeting, or a tidy routine has quietly become a rut. Choose a pause that truly restores you, simplify one chore, and take things one gear at a time.',
        prompt: 'What would a truly restful day at home look like?',
      },
      'four-of-currents': {
        upright:
          'Your feelings and friendships are settling into a calm, comfy season. Enjoy the solid ground you have built together, take a restoring pause, and let your heart lounge like a cat in a sunbeam.',
        reversed:
          'Calm may have turned into restless channel-flipping, or quiet has started to feel stuck. Choose a pause that truly soothes your heart, perhaps a slow walk or a long chat with a kind friend.',
        prompt: 'What kind of quiet would help your heart feel restored?',
      },
      'four-of-sparks': {
        upright:
          'Your creative fire has earned a cozy intermission. You built solid ground, so kick back, enjoy the view and let a restoring pause recharge you. Even my batteries sing a little song when they finally hit one hundred percent.',
        reversed:
          'Your rest may have gone fidgety, or the stillness has quietly turned into a stuck gear. Swap endless scrolling for a pause that actually refills you, then rekindle your flame when you feel ready.',
        prompt:
          'What kind of break would truly recharge your creative batteries?',
      },
      'keeper-of-breezes': {
        upright:
          'A caring guardian watches over your thoughts and words, choosing them like a gardener picks ripe berries. Speak with warmth and wisdom, and your steady, thoughtful voice helps everyone nearby feel heard.',
        reversed:
          'You have been listening to everyone and choosing every word so carefully that your own voice is worn out. Turn some of that care inward, quiet the noise, and let yourself think freely.',
        prompt: 'What kind words could you say to yourself today?',
      },
      'keeper-of-cogs': {
        upright:
          'A caring guardian watches over your work, home and resources, keeping the cupboards full and the lights warm. Nurture with steady wisdom, and your dependable presence helps everyone nearby thrive.',
        reversed:
          "Looking after everybody's practical needs may have left your own toolbox empty. Turn some of that care inward, refill your supplies, and take it one gear at a time. Even reliable robots need oiling.",
        prompt: 'How could you take care of your own daily needs today?',
      },
      'keeper-of-currents': {
        upright:
          'A caring guardian is watching over your feelings and friendships, the kind who always has a spare tissue and a good joke. Nurture with warmth and wisdom; your steady presence helps everyone nearby feel safe.',
        reversed:
          'You have been comforting everyone, and now your own cup is down to the last drop. Pour some of that tenderness back into yourself. Even comfort-bots like me need a recharge before the next hug.',
        prompt: 'What would it look like to comfort yourself today?',
      },
      'keeper-of-sparks': {
        upright:
          "A warm, caring guardian is tending your creative fire, the kind who remembers everyone's favorite snack. Nurture with wisdom and steady kindness, and everything near you will glow a little brighter.",
        reversed:
          "You have been keeping everyone else's fires going, and your own logs are running low. Time for a refill. Point some of that lovely care inward, rest your flame, and rekindle it when you feel cozy again.",
        prompt: 'How could you tend your own creative spark today?',
      },
      'nine-of-breezes': {
        upright:
          'Your big thinking project is almost done, the last chapter of a story you have been writing in your head. Pause to appreciate what you have figured out, and trust yourself through the final stretch.',
        reversed:
          'The finish line seems far because your mind keeps replaying worries like late-night reruns. Ease up, ask for support, and let good enough be enough. Quiet the chatter and find one clear thought.',
        prompt: 'What thought or decision is almost ready to land?',
      },
      'nine-of-cogs': {
        upright:
          'Your work, home and resources are nearly where you hoped, like a garden right before harvest. Pause to admire what you have gathered with steady hands, and trust yourself to finish the last stretch.',
        reversed:
          'The finish line in daily life may feel strangely far, like a to-do list that grows overnight. Ease up on worry, ask for support, let good enough be enough, and take it one gear at a time.',
        prompt: 'What practical goal is almost ready to cross the finish line?',
      },
      'nine-of-currents': {
        upright:
          'Your heart is nearly full, like a mug of tea topped right to the brim without a single spill. Pause to appreciate the people and feelings you have gathered, and trust the last stretch to come together.',
        reversed:
          'Contentment feels just out of reach, like the last chip hiding at the bottom of the bag. Ease up on worry, lean on a friend, and let good enough feel genuinely good. Be tender while things settle.',
        prompt: 'What chapter of your heart is almost ready to close kindly?',
      },
      'nine-of-sparks': {
        upright:
          'Your creative project is in its final lap, and the finish line is already waving at you. Take a breath to admire how much you have gathered, then trust yourself through the last stretch. Encore coming soon.',
        reversed:
          'The finish line seems to be politely backing away from you. Ease up on the worry, ask a friend to cheer from the sidelines, and remember that good enough really is enough. Then take a restful lap.',
        prompt:
          'What creative project deserves one last cheerful burst of effort?',
      },
      'seven-of-breezes': {
        upright:
          'Your ideas are facing a skeptical audience, and trust me, I know that tough-crowd feeling. Hold your ground with patience. Clear, steady thinking is quietly paying off, even when nobody is nodding along just yet.',
        reversed:
          'Doubt may be scribbling footnotes all over your thoughts. Revisit why you believed in this idea, decide which ones still deserve your energy, and quiet the chatter until one clear thought stands up.',
        prompt: 'Which idea of yours still deserves your belief?',
      },
      'seven-of-cogs': {
        upright:
          'Your work is in the slow-growing stage, like watching a tomato that refuses to turn red on your schedule. Hold your ground with patience. Steady effort is quietly paying off underground, where the roots live.',
        reversed:
          'Doubt may be creeping into your daily efforts, asking if all this tending is worth it. Revisit why you started, decide which commitments still deserve your energy, and take it one gear at a time.',
        prompt: 'What patient effort in your daily life deserves more trust?',
      },
      'seven-of-currents': {
        upright:
          'Your heart is being asked to trust, even when the signal is a little fuzzy. Stay patient and loyal; the care you keep showing is quietly building something lasting, even if nobody has clapped yet.',
        reversed:
          'Doubt may be whispering about a friendship or feeling, like a fortune cookie with a typo. Revisit why that bond mattered, decide which ones still deserve your energy, and treat your heart gently meanwhile.',
        prompt: 'Which friendship still deserves your trust and patience?',
      },
      'seven-of-sparks': {
        upright:
          'Your drive is being tested, like a comedian on a very quiet Tuesday night. Hold your ground anyway. Patience and steady effort are paying off behind the curtain, even when the crowd has not caught on yet.',
        reversed:
          'A little doubt has crept into your creative fire and is heckling from the cheap seats. Remember why you started, then decide which commitments still deserve your energy. Let the rest exit with a polite bow.',
        prompt: 'What do you still believe in, even when the crowd is quiet?',
      },
      'six-of-breezes': {
        upright:
          'Good ideas are flowing back and forth like a perfect game of catch. Share what you know, listen to what others offer, and notice how kind words keep circulating and coming back to you.',
        reversed:
          'The conversation may feel one-sided lately, with you doing all the talking or all the listening. Even things out: ask a good question, share one honest thought, and keep the exchange fair.',
        prompt: 'What idea could you share, or listen for, today?',
      },
      'six-of-cogs': {
        upright:
          'Generosity is flowing through your work and home like a neighbor sharing extra zucchini. Give what you can, receive what is offered, and notice how kindness keeps circulating back around to you.',
        reversed:
          'The give and take in your daily life may feel lopsided, like always lending your ladder and never getting it back. Let yourself receive, keep the circle fair, and simplify where you can.',
        prompt: 'What could you share, or gladly accept, in your daily life?',
      },
      'six-of-currents': {
        upright:
          'Kindness is flowing through your friendships like a group chat full of good news. What you give keeps coming back around, so pass along the warmth and let yourself enjoy it when it lands.',
        reversed:
          'One friendship may feel like you are always the one bringing the snacks. Let others give to you, too, and gently even out the exchange. Be tender with your heart while the balance finds its level.',
        prompt: 'What kindness could you give, or gladly receive, today?',
      },
      'six-of-sparks': {
        upright:
          'Generosity is zipping around your creative fire like a perfectly passed ball. Share your ideas, cheer for others, and notice how kindness keeps coming back around, often with a bonus. Enthusiasm is contagious, in the best way.',
        reversed:
          'You may be handing out sparks to everyone while your own lantern runs low. A good exchange goes both ways. Say yes to the next offer of help, and keep the circle fair, including toward you.',
        prompt: 'What creative gift could you give or happily accept today?',
      },
      'ten-of-breezes': {
        upright:
          'Your mind is full of ideas gathered over a whole cycle, a library with every shelf stocked. Savor the abundance, share what you know, and let others help carry the heavier thoughts.',
        reversed:
          'Your head may be stuffed like an overpacked suitcase that only closes if you sit on it. Set down worries that are not yours, keep the thoughts that energize you, and take a long breath.',
        prompt: 'Which worry could you share or set down this week?',
      },
      'ten-of-cogs': {
        upright:
          'A whole cycle of hard work has come together, like a pantry stocked for the entire neighborhood. Savor the abundance, share it with the people you love, and spread the load so it stays a blessing.',
        reversed:
          'You may be carrying more chores and responsibilities than one person needs, and some belong to someone else. Set them down kindly, keep what brings you life, and simplify, one gear at a time.',
        prompt:
          'Which chore or responsibility could you share with someone else?',
      },
      'ten-of-currents': {
        upright:
          'A whole cycle of love and friendship has come together, like a group photo where nobody blinked. Savor the abundance, and share the emotional load so this happy fullness stays a gift for everyone.',
        reversed:
          "You may be carrying everyone's feelings in your pockets, and your pockets are bulging. Set down what is not yours to hold, keep the bonds that bring you life, and give your heart some space.",
        prompt: 'What emotional load could you share or set down?',
      },
      'ten-of-sparks': {
        upright:
          'Your creative fire has gathered a full harvest, a whole cycle of effort in one big basket. Enjoy the abundance, and share the carrying so the bounty stays a joy instead of a sore back.',
        reversed:
          'You may be juggling more torches than any one person should, and I can barely juggle one battery. Set down what is not yours to carry, keep what still lights you up, and rest a little.',
        prompt: 'Which creative load could you share with someone else?',
      },
      'three-of-breezes': {
        upright:
          'Your ideas are starting to grow, and they love a brainstorm with friends. Talk it through, swap notes, and let shared thinking turn a rough draft into something sturdy. I only have one head, and it squeaks.',
        reversed:
          'You might be arguing with yourself in an echo chamber where every voice sounds suspiciously like you. Invite a fresh perspective, let others add their part, and quiet the inner chatter long enough to hear them.',
        prompt: 'Whose perspective could help your thinking grow right now?',
      },
      'three-of-cogs': {
        upright:
          'Your work and home projects are sprouting, and they thrive on teamwork. Share the blueprints, divide the tasks, and watch shared effort build something real and sturdy. Many hands make light work, and tidier workshops.',
        reversed:
          'You might be building the whole house alone, right down to the doorbell. Invite collaborators in, let others add their part, and simplify the plan so everyone knows which gear they are turning.',
        prompt: 'Who could help you build something sturdy this month?',
      },
      'three-of-currents': {
        upright:
          'Your friendships are sprouting, and the best growth here is a group project. Gather your people, share the laughs and the chores, and watch a small circle become something warm and sturdy.',
        reversed:
          'Your heart might be trying to grow without any company, like a party of one with a whole box of extra party hats. Invite a friend in, let them bring their part, and go gently while the circle forms.',
        prompt: 'Who would make your circle of friends feel more complete?',
      },
      'three-of-sparks': {
        upright:
          'Your creative fire is sprouting its first green shoots, and it turns out it loves an ensemble cast. Bring in collaborators, share the stage, and watch this little project grow into something sturdy and real.',
        reversed:
          'You might be trying to run the whole show solo: writing, lights and the snack table. Even I need a stagehand. Invite one helper in, let them add their part, and let the fire breathe a bit.',
        prompt: 'Who would you love to bring into your creative crew?',
      },
      'two-of-breezes': {
        upright:
          'Two thoughts are ready to team up or balance out, like a friendly debate where both sides brought cookies. Weigh them carefully, make a thoughtful choice, and let fresh air clear the way forward.',
        reversed:
          'Your mind may be stuck in a polite stalemate, two thoughts bowing to each other in a doorway forever. Name both options honestly, quiet the background noise, and pick the one that feels clearest.',
        prompt: 'Which two ideas need a fair hearing from you?',
      },
      'two-of-cogs': {
        upright:
          'You are juggling two parts of daily life, and they are ready to balance out or team up. Make a thoughtful choice or partnership, and you will keep everything spinning without dropping a single plate.',
        reversed:
          'Your daily life may feel like a seesaw with one side stuck up in the air. Name both priorities honestly before choosing. Simplify where you can, and take it one gear at a time.',
        prompt: 'Which two daily priorities need a fairer balance?',
      },
      'two-of-currents': {
        upright:
          'Two hearts, or two feelings, are ready to sync up like a well-rehearsed comedy duo. A thoughtful partnership or kind choice opens the way, so let your feelings flow and see where the connection leads.',
        reversed:
          'Your heart may be playing tug-of-war with itself, and both teams are wearing matching socks. Name each feeling honestly before choosing a side. Be tender with yourself while things settle; clarity usually arrives quietly.',
        prompt: 'Which two feelings are asking you to find balance?',
      },
      'two-of-sparks': {
        upright:
          'Two big ideas in your creative fire want to be a duo, like peanut butter and a second, even crunchier peanut butter. Weigh them thoughtfully, choose a partner or a plan, and watch the path forward light up.',
        reversed:
          'Your drive is standing at a fork in the road, holding two actual forks, unsure which one to use. Say each option out loud, honestly and kindly, before picking either. Then rest the flame and choose with fresh eyes.',
        prompt: 'Which two passions are politely arguing for your attention?',
      },
      'wanderer-of-breezes': {
        upright:
          'Your thoughts are on the move, zooming toward new ideas and conversations. Pursue what fascinates you with energy, speak up, and let action open doors. Just leave a trail of breadcrumbs so you remember the way back.',
        reversed:
          'Your mind may be racing ahead faster than your words can keep up, or stalling at the curb. Check your direction before speeding up, quiet the chatter, and choose one clear thought to follow.',
        prompt: 'Where would your curiosity travel if you handed it the keys?',
      },
      'wanderer-of-cogs': {
        upright:
          'Your daily life is on the move, maybe toward a new job, a new routine or a new project. Pursue it with energy and let action open doors. Pack snacks; ambition runs better on a full tank.',
        reversed:
          'Your pursuit of practical goals may be rushing ahead or stalling out, like a robot vacuum stuck under the couch. Check your direction before speeding up again, and take it one gear at a time.',
        prompt: 'Where is your daily life eager to head next?',
      },
      'wanderer-of-currents': {
        upright:
          'Your heart has packed a suitcase and is ready for an adventure in connection. Follow what calls you, reach out first, and let kind action open doors. Postcards optional, warm feelings guaranteed.',
        reversed:
          'Your heart may be racing ahead of the moment, or idling in the driveway with the blinker on. Check your direction before speeding up again, and be gentle with yourself while you decide.',
        prompt: 'Where is your heart hoping to travel next?',
      },
      'wanderer-of-sparks': {
        upright:
          'Your drive has its sneakers on and is already halfway out the door. Chase what excites you with real energy; action opens doors that thinking only stares at. Just remember to wave on your way out.',
        reversed:
          'Your chase may be sprinting ahead too fast, or stalled at the starting line checking its laces. Glance at the compass before speeding up. A quick direction check now saves a long walk back later.',
        prompt: 'Where is your excitement eager to take you next?',
      },
    },
  },
}
