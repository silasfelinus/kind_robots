// /utils/slimeCity/radio/songs.ts
//
// The canon Slime City Radio songs. Style tags describe sound in genre terms
// only; the pitch carries the inspiration. All lyrics are original.

import type { RadioEntrySeed } from './doc'

const BLOODFAIRIES = 'Queen Pin & the Bloodfairies'
const ANARKISS = 'ANARKISS (The Beautiful Catastrophe cast)'

export const RADIO_SONGS: RadioEntrySeed[] = [
  {
    slug: 'song-small-wings-big-amps',
    kind: 'song',
    station: 'kslm',
    sortOrder: 20,
    title: 'Small Wings, Big Amps',
    artist: BLOODFAIRIES,
    genre: 'Glam punk anthem',
    styleTags:
      'glam punk rock anthem, raspy female lead vocal, crunchy power chords, handclaps, gang vocal shouts, stomping drums, 1980s rock radio, 140 bpm',
    pitch:
      "The Bloodfairies' signature single and the crew motto turned into a fist in the air. It is the three-chord, hand-clap stomp of Joan Jett with a blood-magic swarm screaming the backups. Queen Pin wrote it after a club owner said the band was too small to headline. It's the song the whole Needle Alley swarm screams back, and the reason every other station in the city has to turn its volume down.",
    song: {
      bpm: 140,
      durationSec: 165,
      keyscale: 'E major',
      lyrics: [
        {
          kind: 'verse',
          lines: [
            'They said we were too small to fill the room',
            'Too small to rattle windows on the moon',
            'So we plugged into the streetlight and the sewer and the rain',
            'And the whole of Needle Alley started screaming out our name',
          ],
        },
        {
          kind: 'pre-chorus',
          lines: ['Hey! Hey! Turn it up!', 'Hey! Hey! Fill my cup!'],
        },
        {
          kind: 'chorus',
          lines: [
            'Small wings, big amps',
            'Safety pins and glitter stamps',
            'We are tiny but we are loud',
            'Bleeding all over the crowd',
            'Small wings, big amps',
          ],
        },
        {
          kind: 'verse',
          lines: [
            'The landlord wants the rent in raw red meat',
            'The cops want us all quiet on the street',
            'But a fairy with a Marshall stack is a hurricane in heels',
            'So you can keep your curfew, baby, we know how freedom feels',
          ],
        },
        {
          kind: 'pre-chorus',
          lines: ['Hey! Hey! Turn it up!', 'Hey! Hey! Never stop!'],
        },
        {
          kind: 'chorus',
          lines: [
            'Small wings, big amps',
            'Safety pins and glitter stamps',
            'We are tiny but we are loud',
            'Bleeding all over the crowd',
            'Small wings, big amps',
          ],
        },
        {
          kind: 'bridge',
          lines: [
            'One, two, three, four',
            'Kick the stage door off the floor',
            'Every rooftop, every drain',
            'Sing it with us one more time again',
          ],
        },
        {
          kind: 'chorus',
          lines: [
            'Small wings, big amps',
            'We are tiny but we are loud',
            'Small wings, big amps',
            'Bleeding all over the crowd',
          ],
        },
      ],
    },
  },
  {
    slug: 'song-safety-pin-crown',
    kind: 'song',
    station: 'kslm',
    sortOrder: 60,
    title: 'Safety Pin Crown',
    artist: BLOODFAIRIES,
    genre: 'Arena rock power anthem',
    styleTags:
      'female power rock anthem, soaring belted female vocal, arena rock, chorus pedal guitars, big snare reverb, synth pads, defiant, 1980s rock radio, 124 bpm',
    pitch:
      "Queen Pin's coronation song: a Pat Benatar-sized belter about building your own crown out of the cheapest thing in the junk drawer. It's the slow-build, fists-up song of the set, with a soaring chorus that makes everyone in the Needle music hall hold up a lighter, or a small flaming fairy. Queen Pin's lyrics are about refusing every crown the Meat Exchange tries to sell her. If the Bloodfairies have a hit, this is it.",
    song: {
      bpm: 124,
      durationSec: 180,
      keyscale: 'A minor',
      lyrics: [
        {
          kind: 'verse',
          lines: [
            'Gold is for the bankers in the tower made of bone',
            'They offered me a velvet throne, I said I made my own',
            'Out of fishhooks, out of feedback, out of every broken string',
            'You can buy yourself a kingdom, but you cannot buy a king',
          ],
        },
        {
          kind: 'pre-chorus',
          lines: [
            'So bow if you want to',
            'I never will',
            'I wear what I fought for',
            'And I am fighting still',
          ],
        },
        {
          kind: 'chorus',
          lines: [
            'Safety pin crown',
            'Holding all my pieces together',
            'Safety pin crown',
            'Sharp enough to last forever',
            'You can try to take it down',
            'But it is pinned right through my heart',
            'My safety pin crown',
          ],
        },
        {
          kind: 'verse',
          lines: [
            'Every girl who ever bled into a microphone',
            'Every kid who ran away and found a band to call a home',
            'I am pinning you beside me, every tear and every scar',
            'We are the royal family of a stolen electric guitar',
          ],
        },
        {
          kind: 'chorus',
          lines: [
            'Safety pin crown',
            'Holding all my pieces together',
            'Safety pin crown',
            'Sharp enough to last forever',
            'You can try to take it down',
            'But it is pinned right through my heart',
            'My safety pin crown',
          ],
        },
        {
          kind: 'bridge',
          lines: [
            'It cost me nothing',
            'It cost me everything',
            'It cost me nothing at all',
          ],
        },
        {
          kind: 'chorus',
          lines: [
            'Safety pin crown',
            'Sharp enough to last forever',
            'You can try to take it down',
            'My safety pin crown',
          ],
        },
      ],
    },
  },
  {
    slug: 'song-encore-or-die',
    kind: 'song',
    station: 'kslm',
    sortOrder: 100,
    title: 'Encore or Die',
    artist: BLOODFAIRIES,
    genre: 'Hardcore punk',
    styleTags:
      'fast hardcore punk, shouted female vocals, gang vocal chants, buzzsaw guitars, blast beat drums, raw garage production, 190 bpm',
    pitch:
      "Ninety seconds of a tour van on fire. This is the song the Bloodfairies play when the venue cuts the power, and the crowd lights the stage with lighters and bad decisions. It's named after the card that brings the whole band back for one more round. The breakdown is literally a mosh-pit instruction manual. Best heard at a volume that is technically a crime in Crown Market.",
    song: {
      bpm: 190,
      durationSec: 120,
      keyscale: 'E minor',
      lyrics: [
        {
          kind: 'intro',
          lines: ['One more! One more! One more!'],
        },
        {
          kind: 'verse',
          lines: [
            'They pulled the plug, we played it louder',
            'Lit the stage with fairy powder',
            'Bouncer says the night is done',
            'Bouncer never met anyone',
          ],
        },
        {
          kind: 'chorus',
          lines: [
            'Encore or die!',
            'Encore or die!',
            'Stomp the floor and tell the sky',
            'Encore or die!',
          ],
        },
        {
          kind: 'verse',
          lines: [
            'Sweat on the ceiling, blood on the drums',
            'Here comes the swarm and here it comes',
            'Hearts in the rafters, fists in the air',
            'One more song and we will meet you there',
          ],
        },
        {
          kind: 'chorus',
          lines: [
            'Encore or die!',
            'Encore or die!',
            'Stomp the floor and tell the sky',
            'Encore or die!',
          ],
        },
        {
          kind: 'bridge',
          lines: [
            'Left side, right side, crash in the middle',
            'Pick up the fallen, help out the little',
            'Circle the pit and spin it around',
            'Nobody stays on the ground',
          ],
        },
        {
          kind: 'chorus',
          lines: ['Encore or die!', 'Encore or die!', 'Encore or die!'],
        },
      ],
    },
  },
  {
    slug: 'song-blood-moon-headliner',
    kind: 'song',
    station: 'kslm',
    sortOrder: 140,
    title: 'Blood Moon Headliner',
    artist: 'The Bloodsprites (Bloodfairies backup screamers)',
    genre: 'Emo / post-hardcore',
    styleTags:
      'emo post-hardcore, emotional male and female vocals trading lines, screamed backing vocals, twinkly clean guitar intro, loud distorted chorus, heartfelt, 150 bpm',
    pitch:
      "The Bloodsprites are Queen Pin's backup screamers, and this is their side project, recorded on the roof between sets. It's emo in the purest sense: twinkly guitars, a quiet confession, then a chorus that turns into a scream. It's about being the voice behind the frontwoman and singing your whole heart into somebody else's spotlight. The Bloodsprites insist they are 'just doing this for fun'. It is the most played song in Chimera Heights.",
    song: {
      bpm: 150,
      durationSec: 170,
      keyscale: 'D major',
      lyrics: [
        {
          kind: 'verse',
          lines: [
            'I sing the harmony nobody hears',
            'Behind your voice for seven years',
            'The moon came up the color of a wound',
            'And I forgot the words, but I remembered the tune',
          ],
        },
        {
          kind: 'chorus',
          lines: [
            'Under the blood moon',
            'I am headlining my heart',
            'One night on the rooftop',
            'Tearing it apart',
            'Scream it like you mean it',
            'Scream it like you do',
            'I am the backup singer',
            'But I was singing it for you',
          ],
        },
        {
          kind: 'verse',
          lines: [
            'The tour van smells like gasoline and plums',
            'You fell asleep on the bass drum',
            'And every light in Needle Alley blinked',
            'Like the whole city was trying to tell me what I think',
          ],
        },
        {
          kind: 'chorus',
          lines: [
            'Under the blood moon',
            'I am headlining my heart',
            'One night on the rooftop',
            'Tearing it apart',
            'Scream it like you mean it',
            'Scream it like you do',
            'I am the backup singer',
            'But I was singing it for you',
          ],
        },
        {
          kind: 'bridge',
          lines: [
            'Turn off the spotlight',
            'Turn off the spotlight',
            'I can see better in the dark',
          ],
        },
        {
          kind: 'outro',
          lines: ['I was singing it for you', 'I was singing it for you'],
        },
      ],
    },
  },
  {
    slug: 'song-tour-van-radio',
    kind: 'song',
    station: 'kslm',
    sortOrder: 180,
    title: 'Tour Van Radio',
    artist: BLOODFAIRIES,
    genre: 'Rock and roll',
    styleTags:
      'classic rock and roll, driving eighth note guitar riff, honky tonk piano, raspy female lead vocal, call and response backing vocals, road song, feel good, 132 bpm',
    pitch:
      "The road-trip song. It's pure three-chord rock and roll with a bar-room piano, about the Bloodfairies' van and its one working speaker, which can only pick up pirate stations. Every verse lands on a different Slime City district, so it doubles as a map. It's the song you put on when the boss fight is over and you're driving home through the Slag Causeway with the windows down and the acid rain off.",
    song: {
      bpm: 132,
      durationSec: 160,
      keyscale: 'G major',
      lyrics: [
        {
          kind: 'verse',
          lines: [
            'Left the Needle Alley at a quarter to three',
            'Drummer in the back seat sleeping on me',
            'Down the Slag Causeway where the chrome lizards run',
            'The van has one headlight and the radio has one',
          ],
        },
        {
          kind: 'chorus',
          lines: [
            'Turn up the tour van radio',
            'Pirate signal coming in slow',
            'Static in the speaker, rhythm in the road',
            'Turn up the tour van radio',
          ],
        },
        {
          kind: 'verse',
          lines: [
            'Past the Crown Market where they sell you by the pound',
            'Through the Foundry fire where the hammers pound',
            'Under the big top where the cannons sing',
            'The tour van radio is the only thing',
          ],
        },
        {
          kind: 'chorus',
          lines: [
            'Turn up the tour van radio',
            'Pirate signal coming in slow',
            'Static in the speaker, rhythm in the road',
            'Turn up the tour van radio',
          ],
        },
        {
          kind: 'bridge',
          lines: [
            'Out in the Undertow they can hear us coming',
            'Frog on the corner, his little foot drumming',
            'Every dial on the city tuned to one sweet sound',
            'The Bloodfairies rolling into town',
          ],
        },
        {
          kind: 'chorus',
          lines: [
            'Turn up the tour van radio',
            'Pirate signal coming in slow',
            'Turn up the tour van radio',
          ],
        },
      ],
    },
  },
  {
    slug: 'song-union-of-the-damned',
    kind: 'song',
    station: 'kslm',
    sortOrder: 220,
    title: 'Union of the Damned',
    artist: BLOODFAIRIES,
    genre: 'Street punk / oi',
    styleTags:
      'street punk, oi chant gang vocals, mid tempo stomping drums, distorted power chords, raspy female lead vocal, sing along, anthemic, 120 bpm',
    pitch:
      "Queen Pin is a frontwoman and the union leader of the damned, and this is her picket-line anthem. It's a mid-tempo stomp built for a hundred voices, with an oi chant that the Ironjaw strikers have adopted as their own. That makes it the only song both crews' fans agree on. The lyrics read like meeting minutes from a union of roadies, ghosts and backup singers. Play it loud near a landlord.",
    song: {
      bpm: 120,
      durationSec: 165,
      keyscale: 'D major',
      lyrics: [
        {
          kind: 'verse',
          lines: [
            'We carry the amps, we carry the dead',
            'We carry the band when the band goes to bed',
            'We sweep up the glitter, we stitch up the wings',
            'And nobody ever says thank you for things',
          ],
        },
        {
          kind: 'chorus',
          lines: [
            'Oi! Oi! Union of the damned!',
            'Every roadie, every ghost, every hand',
            'Oi! Oi! Hold the line and stand',
            'We are the union of the damned!',
          ],
        },
        {
          kind: 'verse',
          lines: [
            'The bosses want meat and the bosses want more',
            'They want us to sweep up and smile at the door',
            'So we put down the brooms and we picked up the mic',
            'And the whole of Slime City is out on strike',
          ],
        },
        {
          kind: 'chorus',
          lines: [
            'Oi! Oi! Union of the damned!',
            'Every roadie, every ghost, every hand',
            'Oi! Oi! Hold the line and stand',
            'We are the union of the damned!',
          ],
        },
        {
          kind: 'bridge',
          lines: [
            'What do we want? Weekends!',
            'When do we want them? Forever!',
            'What do we want? Weekends!',
            'When do we want them? Forever!',
          ],
        },
        {
          kind: 'chorus',
          lines: [
            'Oi! Oi! Union of the damned!',
            'Hold the line and stand',
            'We are the union of the damned!',
          ],
        },
      ],
    },
  },
  {
    slug: 'song-curfew-on-joy',
    kind: 'song',
    station: 'big-top',
    sortOrder: 20,
    title: 'Curfew on Joy (Overture)',
    artist: ANARKISS,
    genre: 'New wave ska rock opera overture',
    styleTags:
      'frantic new wave ska, punchy brass section, marimba, fast staccato guitars, theatrical male and female ensemble vocals, rock opera overture, manic carnival energy, 168 bpm',
    pitch:
      "The opening number of ANARKISS's rock opera The Beautiful Catastrophe. It's a manic new wave ska overture in the Oingo Boingo tradition, with horns, marimba and a cast of thirty yelling the plot at you. The city council has banned fun after midnight, and the circus announces it will be performing anyway. It's catchy enough that the council tried to ban the song, which turned out to be the second verse.",
    song: {
      bpm: 168,
      durationSec: 175,
      keyscale: 'C minor',
      lyrics: [
        {
          kind: 'intro',
          lines: ['Ladies! Gentlemen! Everyone else!'],
        },
        {
          kind: 'verse',
          lines: [
            'The council met at midnight in a room without a door',
            'They passed a little law that says that joy is now a chore',
            'No dancing in the alleys and no singing in the rain',
            'No laughing after twelve unless you file it with the drain',
          ],
        },
        {
          kind: 'chorus',
          lines: [
            'Curfew on joy! Curfew on joy!',
            'Lock up the girl, lock up the boy',
            'Lock up the clowns and the cannonball too',
            'Curfew on joy, but not on you!',
          ],
        },
        {
          kind: 'verse',
          lines: [
            'So we put up a tent in the ruins of the square',
            'We hung up a trapeze from a skeleton chair',
            'And the council came marching with the warrants in their hands',
            'And we sold them all tickets and we put them in the band',
          ],
        },
        {
          kind: 'chorus',
          lines: [
            'Curfew on joy! Curfew on joy!',
            'Lock up the girl, lock up the boy',
            'Lock up the clowns and the cannonball too',
            'Curfew on joy, but not on you!',
          ],
        },
        {
          kind: 'bridge',
          lines: [
            'And now the show begins',
            'Forgive us all our sins',
            'The fuse is lit, the curtain parts',
            'Get Anarkissed and break your hearts',
          ],
        },
        {
          kind: 'outro',
          lines: ['Curfew on joy! Curfew on joy!'],
        },
      ],
    },
  },
  {
    slug: 'song-get-anarkissed',
    kind: 'song',
    station: 'big-top',
    sortOrder: 60,
    title: 'Get Anarkissed',
    artist: ANARKISS,
    genre: 'Glam rock stomp',
    styleTags:
      'glam rock stomp, big boot stomp drums, handclaps, fuzzy glam guitars, theatrical lead vocal, crowd chant chorus, cabaret piano, rock opera, 112 bpm',
    pitch:
      "The rock opera's big audience-participation number, and the closest thing ANARKISS has to a national anthem. A boot-stomping glam rocker you can hear from three districts away. Saint Kaboom leads the crowd through the steps of getting Anarkissed: glitter, a vow and a small controlled explosion. It's sung by the whole cast with the audience joining in, as the midnight-movie tradition demands. Wear fishnets.",
    song: {
      bpm: 112,
      durationSec: 165,
      keyscale: 'A major',
      lyrics: [
        {
          kind: 'verse',
          lines: [
            'Put a little glitter on the end of your nose',
            'Put a little thunder in the tip of your toes',
            'Throw your rules away like a cigarette',
            'Darling, you have not been kissed like this yet',
          ],
        },
        {
          kind: 'chorus',
          lines: [
            'Get Anarkissed! Get Anarkissed!',
            'Make a fist and blow a kiss',
            'Light the fuse and take the risk',
            'Get Anarkissed!',
          ],
        },
        {
          kind: 'verse',
          lines: [
            'Take a step to the left and a leap of faith',
            'Take a corset and a cannon and a chair and a safe',
            'Now shimmy to the right while the building burns',
            'And bow to the saint when it is your turn',
          ],
        },
        {
          kind: 'chorus',
          lines: [
            'Get Anarkissed! Get Anarkissed!',
            'Make a fist and blow a kiss',
            'Light the fuse and take the risk',
            'Get Anarkissed!',
          ],
        },
        {
          kind: 'bridge',
          lines: [
            'Everybody now!',
            'Stomp, stomp, clap',
            'Stomp, stomp, clap',
            'Boom!',
          ],
        },
        {
          kind: 'chorus',
          lines: [
            'Get Anarkissed! Get Anarkissed!',
            'Light the fuse and take the risk',
            'Get Anarkissed!',
          ],
        },
      ],
    },
  },
  {
    slug: 'song-spies-in-sequins',
    kind: 'song',
    station: 'big-top',
    sortOrder: 100,
    title: 'Spies in Sequins',
    artist: ANARKISS,
    genre: 'Spy surf new wave duet',
    styleTags:
      'spy surf rock, reverb twang guitar, walking bass, bongos, sultry new wave duet, male and female vocals trading lines, cinematic, 128 bpm',
    pitch:
      "Act two of The Beautiful Catastrophe: two performers find out that both of them are spies, from rival crews, and neither will admit it. It's a reverb-drenched surf-spy duet with a bass line that slinks like a getaway car. The punch line is that every number in the show has secretly been a coded message, including this one. Lynchian, with a wink and a switchblade.",
    song: {
      bpm: 128,
      durationSec: 170,
      keyscale: 'E minor',
      lyrics: [
        {
          kind: 'verse',
          lines: [
            'You wear a wire under your rhinestones',
            'I wear a knife under my smile',
            'You tell me you are from the Pitworks',
            'You have not been to the Pitworks in a while',
          ],
        },
        {
          kind: 'chorus',
          lines: [
            'Spies in sequins',
            'Dancing in the dark',
            'Every word a secret',
            'Every kiss a mark',
            'Spies in sequins',
            'Nobody tells the truth',
            'I am reporting back to my handler',
            'And my handler, love, is you',
          ],
        },
        {
          kind: 'verse',
          lines: [
            'The frog in the front row is taking notes',
            'The butcher in the balcony is counting coats',
            'Every spotlight in the big top is a lens',
            'And we were only ever pretending to be friends',
          ],
        },
        {
          kind: 'chorus',
          lines: [
            'Spies in sequins',
            'Dancing in the dark',
            'Every word a secret',
            'Every kiss a mark',
            'Spies in sequins',
            'Nobody tells the truth',
            'I am reporting back to my handler',
            'And my handler, love, is you',
          ],
        },
        {
          kind: 'bridge',
          lines: [
            'Code word: cannonball',
            'Code word: midnight',
            'Code word: I think I am falling for you',
          ],
        },
        {
          kind: 'outro',
          lines: ['Spies in sequins', 'Spies in sequins'],
        },
      ],
    },
  },
  {
    slug: 'song-hold-my-sequins',
    kind: 'song',
    station: 'big-top',
    sortOrder: 140,
    title: 'Hold My Sequins',
    artist: ANARKISS,
    genre: 'Patter song / new wave',
    styleTags:
      'fast comedic patter song, new wave, bouncy synth bass, brass stabs, xylophone, tongue twister male vocal, theatrical rock opera, quirky, 150 bpm',
    pitch:
      "Every rock opera needs a list song, and this one is a stunt performer's checklist delivered at a speed that should be illegal. It's named after the card and the famous last words before the stunt. It's nervous new wave with xylophone runs, and every verse adds one more impossible thing to do before the cannon fires. The audience yells 'HOLD MY SEQUINS' at each pause. It gets faster every night.",
    song: {
      bpm: 150,
      durationSec: 150,
      keyscale: 'F major',
      lyrics: [
        {
          kind: 'verse',
          lines: [
            'I have got to jump a shark and juggle seven knives',
            'Dodge a falling chandelier and save a dozen lives',
            'Ride a unicycle up a waterfall of meat',
            'And land it on a teacup with my eyes closed and bare feet',
          ],
        },
        {
          kind: 'chorus',
          lines: [
            'Hold my sequins!',
            'Hold my drink!',
            'Do not tell me what you think!',
            'Hold my sequins, hold my hat!',
            'I have never tried that!',
          ],
        },
        {
          kind: 'verse',
          lines: [
            'I have got to swing across a pit of angry bees',
            'Sign an Exchange contract with my elbows and my knees',
            'Light a fuse with a kiss and catch a cannonball',
            'Then curtsy to the critics as I plummet through the wall',
          ],
        },
        {
          kind: 'chorus',
          lines: [
            'Hold my sequins!',
            'Hold my drink!',
            'Do not tell me what you think!',
            'Hold my sequins, hold my hat!',
            'I have never tried that!',
          ],
        },
        {
          kind: 'bridge',
          lines: [
            'Insurance? No.',
            'Rehearsal? No.',
            'A plan? Oh no, oh no, oh no!',
          ],
        },
        {
          kind: 'outro',
          lines: ['Hold my sequins! Ta-da!'],
        },
      ],
    },
  },
  {
    slug: 'song-the-last-cannonball',
    kind: 'song',
    station: 'big-top',
    sortOrder: 180,
    title: 'The Last Cannonball',
    artist: ANARKISS,
    genre: 'Rock opera power ballad',
    styleTags:
      'rock opera power ballad, emotional female lead vocal, grand piano intro, slow build, soaring electric guitar solo, string section, big drums, cathartic, 76 bpm',
    pitch:
      "The emotional heart of The Beautiful Catastrophe. The circus's oldest human cannonball climbs into the barrel for her last flight and sings to the city she has flown over a thousand times. It starts as a piano confession and ends with the whole band, strings and a guitar solo that sounds like flying. It's the moment when Slime City's most cynical crowd goes quiet. Firebrand Dolly has never made it through rehearsal without crying.",
    song: {
      bpm: 76,
      durationSec: 200,
      keyscale: 'C major',
      lyrics: [
        {
          kind: 'verse',
          lines: [
            'I have seen the city from above a thousand times',
            'The neon and the gutters and the tangled power lines',
            'I have seen the lizards marching and the fairies in the rain',
            'And every single time I fly, I fall in love again',
          ],
        },
        {
          kind: 'pre-chorus',
          lines: ['So light the fuse slowly', 'Let me look one more time'],
        },
        {
          kind: 'chorus',
          lines: [
            'This is the last cannonball',
            'This is the highest I will fly',
            'Catch me if I fall',
            'Or let me light up the sky',
            'This is the last cannonball',
            'And I am not afraid at all',
          ],
        },
        {
          kind: 'verse',
          lines: [
            'The tent is full of strangers who will cheer and then go home',
            'But for one burning second, darling, none of us are alone',
            'I will hang above the chaos like a comet or a prayer',
            'And everyone who looks up will remember I was there',
          ],
        },
        {
          kind: 'chorus',
          lines: [
            'This is the last cannonball',
            'This is the highest I will fly',
            'Catch me if I fall',
            'Or let me light up the sky',
            'This is the last cannonball',
            'And I am not afraid at all',
          ],
        },
        {
          kind: 'bridge',
          lines: ['Three', 'Two', 'One'],
        },
        {
          kind: 'outro',
          lines: ['I am not afraid at all'],
        },
      ],
    },
  },
  {
    slug: 'song-the-last-curtain',
    kind: 'song',
    station: 'big-top',
    sortOrder: 220,
    title: 'The Last Curtain (Finale)',
    artist: ANARKISS,
    genre: 'Glam rock finale',
    styleTags:
      'epic glam rock finale, full choir, stacked harmonies, brass fanfare, crashing cymbals, theatrical lead vocal, anthemic singalong, rock opera grand finale, 100 bpm',
    pitch:
      "The grand finale of The Beautiful Catastrophe, in which the whole cast blows up the stage on purpose. It's a choir-backed glam anthem in the great rock opera tradition: brass fanfares, stacked harmonies and a key change you can feel in your teeth. Its message is the circus's whole philosophy: the show must go on, especially when it shouldn't. Saint Kaboom's final bow happens during the last chord. Nobody knows where Saint Kaboom goes after that.",
    song: {
      bpm: 100,
      durationSec: 190,
      keyscale: 'D major',
      lyrics: [
        {
          kind: 'verse',
          lines: [
            'The sequins are scattered, the cannon is cold',
            'The tickets are torn and the story is told',
            'But nobody leaves when the music is through',
            'Because the beautiful catastrophe was you',
          ],
        },
        {
          kind: 'chorus',
          lines: [
            'Bring down the last curtain',
            'Light it on fire',
            'Sing it to the rafters',
            'Raise it up higher',
            'The show must go on',
            'Even when it should not',
            'Bring down the last curtain',
            'It is all that we have got',
          ],
        },
        {
          kind: 'verse',
          lines: [
            'To the frog in the front row and the lizard on the stairs',
            'To the fairy in the rafters and the butcher in the chairs',
            'You came here for a riot and you stayed here for a song',
            'And the city tried to stop us, but the city was wrong',
          ],
        },
        {
          kind: 'chorus',
          lines: [
            'Bring down the last curtain',
            'Light it on fire',
            'Sing it to the rafters',
            'Raise it up higher',
            'The show must go on',
            'Even when it should not',
            'Bring down the last curtain',
            'It is all that we have got',
          ],
        },
        {
          kind: 'bridge',
          lines: [
            'Goodnight, Slime City',
            'Goodnight, Redline Riot',
            'Goodnight, you beautiful catastrophe',
          ],
        },
        {
          kind: 'outro',
          lines: ['The show must go on', 'Boom'],
        },
      ],
    },
  },
  {
    slug: 'song-escaped-mutated-unionized',
    kind: 'song',
    station: 'union-radio',
    sortOrder: 20,
    title: 'Escaped, Mutated, Unionized',
    artist: 'The Ironjaw Shift Crew',
    genre: 'Rap rock / old school hip hop',
    styleTags:
      'old school hip hop rap rock, three male rappers trading verses, shouted call and response, funky drum breaks, distorted guitar riff, scratching turntable, brass hits, playful, 100 bpm',
    pitch:
      "Three mutant lizard MCs from the foundry floor trading bars in the Beastie Boys tradition: shouty, funny, tag-team rhymes over a breakbeat and a fuzzed-out riff. It's the Ironjaw motto turned into a hip hop origin story, from the lab tank to the sewer to the union hall. Forewoman Rivet appears in the bridge, hissing the demands. It's the most requested song at every Foundry shift change.",
    song: {
      bpm: 100,
      durationSec: 165,
      keyscale: 'A minor',
      lyrics: [
        {
          kind: 'intro',
          lines: ['Yo! Shift change! Clock in!'],
        },
        {
          kind: 'verse',
          lines: [
            'Born in a beaker in a lab on the hill',
            'They fed us chrome flakes and they called it a pill',
            'Busted out the tank with a tail and a grin',
            'Slid down the drain and the sewer let us in',
          ],
        },
        {
          kind: 'chorus',
          lines: [
            'Escaped! Mutated! Unionized!',
            'Cold blood, warm heart, chrome on the side',
            'Escaped! Mutated! Unionized!',
            'Ironjaw, Ironjaw, shift crew ride!',
          ],
        },
        {
          kind: 'verse',
          lines: [
            'I got scales like steel and a jaw like a vise',
            'I eat rivets for breakfast, I eat lunch twice',
            'Mic in my claw and a hard hat tilted',
            'Took the factory back from the fools who built it',
          ],
        },
        {
          kind: 'chorus',
          lines: [
            'Escaped! Mutated! Unionized!',
            'Cold blood, warm heart, chrome on the side',
            'Escaped! Mutated! Unionized!',
            'Ironjaw, Ironjaw, shift crew ride!',
          ],
        },
        {
          kind: 'bridge',
          lines: [
            'Eight hour shift! Hiss!',
            'Dental plan! Hiss!',
            'Heat lamps in the break room! Hiss!',
            'Union strong!',
          ],
        },
        {
          kind: 'outro',
          lines: ['Shift crew ride! Clock out!'],
        },
      ],
    },
  },
  {
    slug: 'song-back-to-the-sewer',
    kind: 'song',
    station: 'union-radio',
    sortOrder: 60,
    title: 'Back to the Sewer',
    artist: 'Old Basker',
    genre: 'Grunge',
    styleTags:
      'grunge, quiet verse loud chorus, muddy distorted guitars, sludgy bass, raw strained male vocal, heavy pounding drums, melancholy, 1990s alternative rock, 116 bpm',
    pitch:
      "Old Basker is the oldest lizard on the line, and this is his quiet-loud grunge confession, in the Nirvana tradition: a mumbled verse, a chorus like a dropped engine block. It's named after the beaten shout Ironjaw players hear when they lose. The song is about the comfort of failure, warm wet darkness and starting over. Somehow it's the most romantic song on Foundry Union Radio.",
    song: {
      bpm: 116,
      durationSec: 180,
      keyscale: 'D minor',
      lyrics: [
        {
          kind: 'verse',
          lines: [
            'Tail is broken, it grows back',
            'Shed my skin in a paper sack',
            'Lost the fight and lost the bet',
            'Have not found the bottom yet',
          ],
        },
        {
          kind: 'chorus',
          lines: [
            'Back to the sewer',
            'Back where it is warm',
            'Back to the sewer',
            'Hiding from the storm',
            'Everybody falls down',
            'Everybody drowns',
            'Back to the sewer',
            'Where I am safe and sound',
          ],
        },
        {
          kind: 'verse',
          lines: [
            'Cold blood running slow',
            'Heat lamp burning low',
            'You said see you on the line',
            'Yeah, I know, I will be fine',
          ],
        },
        {
          kind: 'chorus',
          lines: [
            'Back to the sewer',
            'Back where it is warm',
            'Back to the sewer',
            'Hiding from the storm',
            'Everybody falls down',
            'Everybody drowns',
            'Back to the sewer',
            'Where I am safe and sound',
          ],
        },
        {
          kind: 'bridge',
          lines: [
            'Down, down, down',
            'Down, down, down',
            'I will come back up',
          ],
        },
        {
          kind: 'outro',
          lines: ['Safe and sound', 'Safe and sound'],
        },
      ],
    },
  },
  {
    slug: 'song-the-ledger-bleeds',
    kind: 'song',
    station: 'the-ledger',
    sortOrder: 20,
    title: 'The Ledger Bleeds',
    artist: 'The Collections Choir',
    genre: 'Industrial',
    styleTags:
      'dark industrial rock, distorted mechanical drum machine, grinding synth bass, whispered verses, screamed chorus, metallic percussion, glitchy noise, ominous, 96 bpm',
    pitch:
      "What the meat market listens to while it counts. It's a crawling industrial track in the Trent Reznor tradition: whispered verses over grinding machines, then a chorus that tears the ledger open. The lyrics are an audit performed by something that has never once lost money. The percussion was sampled from Crown Market cleavers. It's the Meat Exchange's official hold music, which explains a lot about the Meat Exchange.",
    song: {
      bpm: 96,
      durationSec: 180,
      keyscale: 'C minor',
      lyrics: [
        {
          kind: 'verse',
          lines: [
            'Sign here',
            'And here',
            'Initial where it hurts',
            'Every debt is sacred',
            'Every promise comes in thirds',
          ],
        },
        {
          kind: 'chorus',
          lines: [
            'The ledger bleeds',
            'The ledger feeds',
            'Everything you owe',
            'Is everything it needs',
            'The ledger bleeds',
          ],
        },
        {
          kind: 'verse',
          lines: [
            'Candles in the counting room',
            'Hooks along the wall',
            'The interest is compounding',
            'And it compounds us all',
          ],
        },
        {
          kind: 'chorus',
          lines: [
            'The ledger bleeds',
            'The ledger feeds',
            'Everything you owe',
            'Is everything it needs',
            'The ledger bleeds',
          ],
        },
        {
          kind: 'bridge',
          lines: [
            'Balance due',
            'Balance due',
            'The contract is older than you',
          ],
        },
        {
          kind: 'outro',
          lines: ['Paid in full', 'Paid in full'],
        },
      ],
    },
  },
  {
    slug: 'song-hymn-for-the-thing-that-hungers',
    kind: 'song',
    station: 'the-ledger',
    sortOrder: 60,
    title: 'Hymn for the Thing That Hungers',
    artist: 'Auditor Prime Gilt & the Drowned Saints',
    genre: 'Gothic lounge hymn',
    styleTags:
      'gothic lounge crooner, deep male baritone vocal, cathedral pipe organ, slow jazz brushes drums, upright bass, choir of monks, candlelit, eerie and romantic, 68 bpm',
    pitch:
      "The Meat Exchange's Sunday-night sermon set to a jazz lounge band. A velvet-voiced crooner and a choir of drowned monks serenade the thing beneath Crown Market like it's a lover at a corner table. It is beautiful and completely wrong. Imagine a Lynch roadhouse singer performing at a funeral for the concept of money. Gilt insists it's a love song. The thing beneath the market has not said otherwise.",
    song: {
      bpm: 68,
      durationSec: 190,
      keyscale: 'G minor',
      lyrics: [
        {
          kind: 'verse',
          lines: [
            'Darling, under the market where the candles never die',
            'You are waiting in the water with a thousand open eyes',
            'I have brought you every promise that the city ever made',
            'Wrapped in butcher paper, darling, every single one is paid',
          ],
        },
        {
          kind: 'chorus',
          lines: [
            'Oh, thing that hungers',
            'Hold me in the deep',
            'Count me with the numbers',
            'Sing me to sleep',
            'Oh, thing that hungers',
            'I am yours to keep',
          ],
        },
        {
          kind: 'verse',
          lines: [
            'They say that you are older than the stars above the bay',
            'They say you ate the moon once on a quiet Saturday',
            'But I have seen you smiling in the ledger late at night',
            'And darling, when you smile, the whole account comes out right',
          ],
        },
        {
          kind: 'chorus',
          lines: [
            'Oh, thing that hungers',
            'Hold me in the deep',
            'Count me with the numbers',
            'Sing me to sleep',
            'Oh, thing that hungers',
            'I am yours to keep',
          ],
        },
        {
          kind: 'bridge',
          lines: ['Amen', 'Amount due', 'Amen'],
        },
        {
          kind: 'outro',
          lines: ['I am yours to keep'],
        },
      ],
    },
  },
  {
    slug: 'song-we-already-saw-you',
    kind: 'song',
    station: 'dead-air',
    sortOrder: 20,
    title: 'We Already Saw You',
    artist: 'Static Listener',
    genre: 'Darkwave / synth emo',
    styleTags:
      'darkwave, cold analog synths, gated reverb drums, melancholic male vocal, chorus guitar, haunting, nocturnal, 1980s post punk, 118 bpm',
    pitch:
      "A surveillance love song from the Undertow. The singer has been watching you through the streetlights and thinks that's romantic. It's cold darkwave with a warm, broken heart: chorus guitars, gated drums and a melody that sticks like the Frog Trooper's tongue. It's named after the Undertow motto. Every lyric is a real Undertow report filed under 'personal'. Creepy, gorgeous and very danceable.",
    song: {
      bpm: 118,
      durationSec: 175,
      keyscale: 'F# minor',
      lyrics: [
        {
          kind: 'verse',
          lines: [
            'You left your house at seven with your collar turned up high',
            'You bought a can of noodles and you did not say goodbye',
            'I was listening from the lamppost, I was waiting in the drain',
            'I know the way you hum when you are walking in the rain',
          ],
        },
        {
          kind: 'chorus',
          lines: [
            'We already saw you',
            'We already know',
            'Every step you take',
            'Every place you go',
            'We already saw you',
            'Leaving in the dark',
            'Every little secret',
            'Written on my heart',
          ],
        },
        {
          kind: 'verse',
          lines: [
            'The microphones are humming like a lullaby tonight',
            'I filed you under tender and I filed you under bright',
            'The Oracle says forget you, says you are a waste of tape',
            'But I play you back at midnight and I never let you escape',
          ],
        },
        {
          kind: 'chorus',
          lines: [
            'We already saw you',
            'We already know',
            'Every step you take',
            'Every place you go',
            'We already saw you',
            'Leaving in the dark',
            'Every little secret',
            'Written on my heart',
          ],
        },
        {
          kind: 'bridge',
          lines: ['Recalculating', 'Recalculating', 'Still in love'],
        },
        {
          kind: 'outro',
          lines: ['We already saw you'],
        },
      ],
    },
  },
  {
    slug: 'song-the-frequency-for-falling',
    kind: 'song',
    station: 'dead-air',
    sortOrder: 60,
    title: 'The Frequency for Falling',
    artist: 'Sister Sump',
    genre: 'Emo ballad',
    styleTags:
      'emo acoustic ballad, fingerpicked acoustic guitar, soft breathy female vocal, distant radio static, building to distorted wall of guitars, heartbreaking, 84 bpm',
    pitch:
      "Named after a canon story chapter, this is the Undertow's late-night heartbreaker. Sister Sump sings it alone into the microphone she guards, to a frequency nobody is supposed to be listening to. It starts as a whispered acoustic confession over radio static and ends in a wall of guitars. It's pure emo catharsis for anyone who ever called into a radio show at 4 a.m.",
    song: {
      bpm: 84,
      durationSec: 185,
      keyscale: 'B minor',
      lyrics: [
        {
          kind: 'verse',
          lines: [
            'There is a station at the bottom of the dial',
            'Where nobody talks and nobody smiles',
            'I leave the microphone on every night',
            'In case you are listening, in case you are right',
          ],
        },
        {
          kind: 'chorus',
          lines: [
            'This is the frequency for falling',
            'This is the sound of letting go',
            'If you can hear me, I am calling',
            'From the bottom of the undertow',
            'This is the frequency for falling',
            'And I am falling, falling slow',
          ],
        },
        {
          kind: 'verse',
          lines: [
            'The city sleeps above me like a giant made of glass',
            'I hear every heartbeat, I hear every car that passes',
            'But I have never heard you say my name',
            'So I hum it to the static and the static hums the same',
          ],
        },
        {
          kind: 'chorus',
          lines: [
            'This is the frequency for falling',
            'This is the sound of letting go',
            'If you can hear me, I am calling',
            'From the bottom of the undertow',
            'This is the frequency for falling',
            'And I am falling, falling slow',
          ],
        },
        {
          kind: 'bridge',
          lines: ['Is anybody out there', 'Is anybody out there', 'Is anybody'],
        },
        {
          kind: 'outro',
          lines: ['Falling slow', 'Falling slow'],
        },
      ],
    },
  },
  {
    slug: 'song-nine-lives-zero-patents',
    kind: 'song',
    station: 'purr-fm',
    sortOrder: 20,
    title: 'Nine Lives, Zero Patents',
    artist: 'The Gene Riot Litter',
    genre: 'Pop punk',
    styleTags:
      'energetic pop punk, bright distorted guitars, fast punchy drums, bratty female vocals, gang vocal woahs, catchy hooks, palm muted verses, 176 bpm',
    pitch:
      "The Gene Riot Catgirls' anthem: bratty, bouncy pop punk about being an escaped lab experiment who refuses to be anyone's intellectual property. It's all palm-muted verses, woah-oh choruses and a breakdown that's just the band hissing. Catchy enough to get stuck in your head for nine lifetimes. Calico Nine plays it at the start of every Nine Lives Advice hour.",
    song: {
      bpm: 176,
      durationSec: 150,
      keyscale: 'E major',
      lyrics: [
        {
          kind: 'verse',
          lines: [
            'They wrote my name on a barcode tag',
            'Kept me in a cage with a laundry bag',
            'Patent pending on my nine-tail spine',
            'Well I am pending, baby, I am mine',
          ],
        },
        {
          kind: 'chorus',
          lines: [
            'Nine lives, zero patents',
            'Woah oh, woah oh',
            'Scratched my way out of the lab and the cage',
            'Woah oh, woah oh',
            'Nine lives, zero patents',
            'Nobody owns me now',
          ],
        },
        {
          kind: 'verse',
          lines: [
            'Spliced with a tiger and a neon sign',
            'Landed on my feet every single time',
            'Doctor Bell said sit and stay',
            'I knocked his coffee off the desk and ran away',
          ],
        },
        {
          kind: 'chorus',
          lines: [
            'Nine lives, zero patents',
            'Woah oh, woah oh',
            'Scratched my way out of the lab and the cage',
            'Woah oh, woah oh',
            'Nine lives, zero patents',
            'Nobody owns me now',
          ],
        },
        {
          kind: 'bridge',
          lines: ['Hiss!', 'Hiss!', 'Nobody owns me now!'],
        },
        {
          kind: 'chorus',
          lines: [
            'Nine lives, zero patents',
            'Woah oh, woah oh',
            'Nobody owns me now',
          ],
        },
      ],
    },
  },
  {
    slug: 'song-laser-pointer',
    kind: 'song',
    station: 'purr-fm',
    sortOrder: 60,
    title: 'Laser Pointer',
    artist: 'Neon Lynx',
    genre: 'New wave synth punk',
    styleTags:
      'new wave synth punk, bouncy analog synth arpeggio, jittery staccato guitar, quirky female vocal, handclaps, dance beat, playful and frantic, 1980s new wave, 138 bpm',
    pitch:
      "A jittery new wave love song about the red dot: the one thing in the universe a genetically engineered super-cat can't resist. Twitchy synth arpeggios chase the melody around the room the way the dot does. Neon Lynx sings it while sprinting. The verses get more desperate and the chorus never catches the hook, which is the joke and the reason you'll play it again.",
    song: {
      bpm: 138,
      durationSec: 150,
      keyscale: 'A major',
      lyrics: [
        {
          kind: 'verse',
          lines: [
            'There it is on the wall',
            'There it is in the hall',
            'There it is on the ceiling',
            'I have got that feeling',
          ],
        },
        {
          kind: 'chorus',
          lines: [
            'Laser pointer, laser pointer',
            'Little red dot, I love you a lot',
            'Laser pointer, laser pointer',
            'Almost got it, almost got it, not',
          ],
        },
        {
          kind: 'verse',
          lines: [
            'I can bench press a truck',
            'I can hack any lock',
            'I was built in a lab to be faster than light',
            'But you have been beating me every single night',
          ],
        },
        {
          kind: 'chorus',
          lines: [
            'Laser pointer, laser pointer',
            'Little red dot, I love you a lot',
            'Laser pointer, laser pointer',
            'Almost got it, almost got it, not',
          ],
        },
        {
          kind: 'bridge',
          lines: [
            'Left, right, up, down',
            'Spinning all around the town',
            'Who is holding it? Who is holding it?',
            'Oh no. It is me.',
          ],
        },
        {
          kind: 'outro',
          lines: ['Almost got it', 'Not'],
        },
      ],
    },
  },
]
