// /utils/slimeCity/radio/segments.ts
//
// The canon Slime City Radio segments: news, commercials, public service
// announcements, call-in shows and skits. Speakers are voice card ids
// (voices.ts); { sfx } lines are procedural effects (wav.ts).

import type { RadioEntrySeed } from './doc'

export const RADIO_SEGMENTS: RadioEntrySeed[] = [
  {
    slug: 'seg-kslm-sign-on',
    kind: 'segment',
    segmentType: 'dj',
    station: 'kslm',
    sortOrder: 10,
    title: 'Mother Static Signs On',
    artist: 'Mother Static',
    genre: 'DJ',
    styleTags: '',
    pitch:
      'The voice that holds the whole radio together. Mother Static opens the overnight shift like a bedtime story told by someone who has seen what is under the bed and made friends with it. It sets the tone: calm, funny and slightly wrong.',
    segment: {
      script: [
        { sfx: 'static' },
        {
          speaker: 'mother-static',
          text: 'Good evening, Slime City. Or good morning. Time is a rumor down here, and we do not repeat rumors before midnight.',
        },
        {
          speaker: 'mother-static',
          text: 'This is Mother Static on KSLM, sixty six point six, The Ooze. Rock and roll from the bottom of the gutter.',
        },
        {
          speaker: 'mother-static',
          text: 'The acid rain is gentle tonight. The lizards are on strike. And somewhere in Needle Alley, a very small fairy is plugging into a very large amplifier.',
          direction: 'with quiet delight',
        },
        {
          speaker: 'mother-static',
          text: 'If you are driving, keep your windows up. If you are walking, keep walking. If you hear a voice coming up from the storm drain, that is not me. Do not answer it.',
          direction: 'slower, a little ominous',
        },
        {
          speaker: 'mother-static',
          text: 'Here is Queen Pin and the Bloodfairies. Turn it up until the neighbors become fans.',
        },
        { sfx: 'sting' },
      ],
    },
  },
  {
    slug: 'seg-news-top-of-the-hour',
    kind: 'segment',
    segmentType: 'news',
    station: 'kslm',
    sortOrder: 40,
    title: 'Slime City News at the Top of the Hour',
    artist: 'Rex Ransom & Dee Dee Dumpster',
    genre: 'News',
    styleTags: '',
    pitch:
      "The news desk, where Rex Ransom reads catastrophes in the voice of a man announcing a new bridge. Dee Dee Dumpster files live from the Grand Pit while the Grand Pit tries to eat her. It's the recurring news format the whole station orbits.",
    segment: {
      script: [
        { sfx: 'sting' },
        {
          speaker: 'rex-ransom',
          text: 'Good evening. This is Slime City News at the top of the hour. I am Rex Ransom.',
        },
        {
          speaker: 'rex-ransom',
          text: 'Our top story. The city council has extended the curfew on joy for another fiscal quarter. Laughter after midnight now requires a permit, a witness and a small blood sample.',
        },
        {
          speaker: 'rex-ransom',
          text: 'In response, the anarchy circus known as ANARKISS has announced a free show tonight in the ruins of the square. The council has called this a public safety threat. ANARKISS has called it a matinee.',
        },
        {
          speaker: 'rex-ransom',
          text: 'For more, we go live to Dee Dee Dumpster at the Grand Pit. Dee Dee?',
        },
        { sfx: 'static' },
        {
          speaker: 'dee-dee-dumpster',
          text: 'Thanks, Rex! I am here at the Grand Pit, where the crowd is, uh, very enthusiastic, and the floor is, I think, moving?',
          direction: 'shouting over a crowd, nervous',
        },
        {
          speaker: 'dee-dee-dumpster',
          text: 'Officials say the Pit is not hungry, it is just stretching. I have been asked to stand very still and not smell like Meat.',
        },
        {
          speaker: 'dee-dee-dumpster',
          text: 'Rex, something just grabbed my shoe. I am going to keep reporting. This is Dee Dee Dumpster, live, and hopefully later!',
          direction: 'rising panic, still chipper',
        },
        {
          speaker: 'rex-ransom',
          text: 'Thank you, Dee Dee. We wish her shoe well.',
          direction: 'completely unbothered',
        },
        {
          speaker: 'rex-ransom',
          text: 'In other news, the Undertow reminds residents that they already saw you. That is all. Back to the music.',
        },
        { sfx: 'sting' },
      ],
    },
  },
  {
    slug: 'seg-ad-meat-loans',
    kind: 'segment',
    segmentType: 'commercial',
    station: 'the-ledger',
    sortOrder: 10,
    title: 'Meat Exchange Easy Loans',
    artist: 'Auditor Prime Gilt & the Masked Announcer',
    genre: 'Commercial',
    styleTags: '',
    pitch:
      "The Meat Exchange's flagship commercial: a payday loan ad where the collateral is your soul. Gilt is reverent, the announcer is a used-car salesman, and the fine print takes a speed-read that ends in a scream. It explains the whole economy in forty seconds.",
    segment: {
      script: [
        { sfx: 'register' },
        {
          speaker: 'announcer',
          text: 'Short on Meat? Card packs cost a hundred and your wallet costs nothing? Friend, you need the Meat Exchange!',
        },
        {
          speaker: 'auditor-gilt',
          text: 'At the Meat Exchange, we believe every citizen deserves credit. And every debt deserves to be collected. Lovingly. By candlelight.',
        },
        {
          speaker: 'announcer',
          text: 'Easy terms! No credit check! We do not need to check your credit. We already know where you sleep!',
        },
        {
          speaker: 'auditor-gilt',
          text: "Simply sign in your own hand. Or someone else's hand. We accept most hands.",
          direction: 'soft and polite, like a priest',
        },
        {
          speaker: 'announcer',
          text: 'Meat Exchange loans are subject to approval by the Thing That Hungers. Interest compounds hourly, spiritually and in the flesh. Collateral may include teeth, years, memories, your firstborn song, or one ordinary Tuesday. Not valid in the Undertow, where they already saw you sign.',
          direction: 'rattle this disclaimer off at top speed, one breath',
        },
        {
          speaker: 'auditor-gilt',
          text: 'The Meat Exchange. The contract is older than the city.',
        },
        { sfx: 'chime' },
      ],
    },
  },
  {
    slug: 'seg-ad-discount-archangel',
    kind: 'segment',
    segmentType: 'commercial',
    station: 'kslm',
    sortOrder: 80,
    title: "Discount Archangel's Halo Outlet",
    artist: 'Discount Archangel',
    genre: 'Commercial',
    styleTags: '',
    pitch:
      "Slime City's saddest spokesperson: a heavenly being whose halo is on clearance, selling salvation at a markdown. Celestial reverb meets used-car desperation, and it's funnier every time it airs.",
    segment: {
      script: [
        { sfx: 'chime' },
        {
          speaker: 'discount-archangel',
          text: 'Hello. I am the Discount Archangel. I have come down from the heavens to tell you about a sale.',
          direction: 'heavenly, then audibly tired',
        },
        {
          speaker: 'discount-archangel',
          text: 'Halos. Slightly used. Some of them still glow. Most of them flicker, but you know what? So do we all.',
        },
        {
          speaker: 'discount-archangel',
          text: 'Wings, forty percent off. Harps, seventy percent off. One harp has a raccoon living in it. That harp is free. Please take the raccoon.',
          direction: 'pleading',
        },
        {
          speaker: 'discount-archangel',
          text: 'Blessings are two for one Meat. Miracles are by appointment, and the appointment book was eaten by the Pit.',
        },
        {
          speaker: 'discount-archangel',
          text: "Discount Archangel's Halo Outlet. Corner of Gilt Gate and Spike Stair. We are open every day, because I am not allowed to go back up.",
          direction: 'a long sigh before the last clause',
        },
        { sfx: 'chime' },
      ],
    },
  },
  {
    slug: 'seg-ad-sewer-sommelier',
    kind: 'segment',
    segmentType: 'commercial',
    station: 'the-ledger',
    sortOrder: 40,
    title: 'The Sewer Sommelier Tasting Hour',
    artist: 'Brine the Janitor & the Masked Announcer',
    genre: 'Commercial / skit',
    styleTags: '',
    pitch:
      "A fine-dining commercial for ancient drainwater 'with the tears of landlords'. The announcer sells luxury; Brine the janitor, who mops the tasting room, quietly undercuts every claim. A two-hander in the Tarantino tradition of people arguing about the details of something disgusting.",
    segment: {
      script: [
        {
          speaker: 'announcer',
          text: 'This season, treat yourself to the finest vintage in Slime City. The Sewer Sommelier presents: Reserve Drainwater, aged in the Long Drain since before the city was a city.',
        },
        {
          speaker: 'announcer',
          text: 'Notes of rust, regret and the tears of landlords.',
          direction: 'luxurious, whispering',
        },
        {
          speaker: 'brine',
          text: 'I mop that room. It is not aged. It is the same water. It goes around.',
        },
        {
          speaker: 'announcer',
          text: 'Each glass is poured by hand, from a hand-carved spigot!',
        },
        {
          speaker: 'brine',
          text: 'That is the toilet in the Foundry break room. They put a little ribbon on it.',
          direction: 'deadpan, mopping',
        },
        {
          speaker: 'announcer',
          text: 'Tasting flights start at only thirty Meat!',
        },
        {
          speaker: 'brine',
          text: 'You know what, though? It is pretty good. Tastes like being young. Tastes like the night I met my wife. She was a pipe.',
          direction: 'softening, oddly sentimental',
        },
        {
          speaker: 'announcer',
          text: 'The Sewer Sommelier. Drink deep. Drink downstream.',
        },
      ],
    },
  },
  {
    slug: 'seg-psa-we-already-heard-you',
    kind: 'segment',
    segmentType: 'psa',
    station: 'dead-air',
    sortOrder: 10,
    title: 'Undertow PSA: We Already Heard You',
    artist: 'The Drain Oracle & Sister Sump',
    genre: 'Public service announcement',
    styleTags: '',
    pitch:
      "A public service announcement from the city's spies, reminding you, warmly, that privacy is a myth. Sister Sump reads a few of tonight's 'highlights' like bedtime stories. It's pure Lynch: kindly, slow and deeply unsettling.",
    segment: {
      script: [
        { sfx: 'static' },
        {
          speaker: 'drain-oracle',
          text: 'This is a public service announcement from Undertow Intelligence.',
          direction: 'very slow',
        },
        {
          speaker: 'drain-oracle',
          text: 'You do not need to report suspicious activity. We already heard it.',
        },
        {
          speaker: 'sister-sump',
          text: 'Here are some of the lovely things we heard today.',
          direction: 'sweetly, like reading to children',
        },
        {
          speaker: 'sister-sump',
          text: 'A gentleman on Hiss Row told his cactus that he loves it more than his brother. That is okay. The cactus listens better.',
        },
        {
          speaker: 'sister-sump',
          text: 'Someone in Chimera Heights practiced an apology eleven times in the mirror and then did not apologize. We are proud of you for trying.',
        },
        {
          speaker: 'sister-sump',
          text: 'And a little girl in the Foundry asked the moon if it was lonely. The moon did not answer. But we wrote it down.',
          direction: 'tender, almost tearful',
        },
        {
          speaker: 'drain-oracle',
          text: 'Remember. Every streetlight is a friend. Every drain is an ear. Sleep well, Slime City. We will stay up.',
        },
        { sfx: 'static' },
      ],
    },
  },
  {
    slug: 'seg-psa-hostile-parking-meter',
    kind: 'segment',
    segmentType: 'psa',
    station: 'kslm',
    sortOrder: 120,
    title: 'PSA: Hostile Parking Meters',
    artist: 'The Masked Announcer & Dee Dee Dumpster',
    genre: 'Public service announcement',
    styleTags: '',
    pitch:
      "A safety announcement about the city's parking meters, which have become aggressive. Bureaucratic advice for an absurd threat, with Dee Dee in the field getting bitten. Its rhythm is the tone of the whole city: rules invented after the disaster.",
    segment: {
      script: [
        { sfx: 'siren' },
        {
          speaker: 'announcer',
          text: 'This has been a message from the Department of Streets and Unpleasantness.',
        },
        {
          speaker: 'announcer',
          text: 'Citizens are reminded that parking meters in Crown Market are now hostile. Do not make eye contact. Do not feed them after midnight. Do not, under any circumstances, ask them for change.',
        },
        {
          speaker: 'dee-dee-dumpster',
          text: 'Hi! I am demonstrating the correct way to approach a meter. You crouch, you show it your empty palms, and you say: I come in peace and with exact change!',
          direction: 'cheerful, outdoors',
        },
        { sfx: 'register' },
        {
          speaker: 'dee-dee-dumpster',
          text: 'Ow! Okay! It took the exact change and also my glove! And part of a finger! This is fine, I have nine and a half!',
          direction: 'yelping, trying to stay upbeat',
        },
        {
          speaker: 'announcer',
          text: 'If a meter follows you home, do not let it in. It will want to stay. It will want the good chair.',
        },
        {
          speaker: 'announcer',
          text: 'The Department of Streets and Unpleasantness. We put the meter in mutiny.',
        },
      ],
    },
  },
  {
    slug: 'seg-nine-lives-advice',
    kind: 'segment',
    segmentType: 'talk',
    station: 'purr-fm',
    sortOrder: 40,
    title: 'Nine Lives Advice: The Grandmother Line',
    artist: 'Calico Nine & Clockwork Grandmother',
    genre: 'Call-in talk show',
    styleTags: '',
    pitch:
      "Purr FM's call-in hour, where Calico Nine, who has died eight times, gives blunt life advice. Tonight's regular caller is the Clockwork Grandmother, a retired mercenary asking how to tell her grandchildren about her past. Wholesome and murderous in exactly equal amounts.",
    segment: {
      script: [
        {
          speaker: 'calico-nine',
          text: 'You are listening to Nine Lives Advice on Purr FM. I have died eight times and I regret four of them. You are on the air.',
        },
        {
          speaker: 'clockwork-grandmother',
          text: 'Oh, hello dear! Is this the cat lady? It is me, the Grandmother. From the clockwork building. With the knitting.',
          direction: 'sweet, slightly too loud on the phone',
        },
        {
          speaker: 'calico-nine',
          text: 'Grandmother. Welcome back. What is it this week?',
        },
        {
          speaker: 'clockwork-grandmother',
          text: 'Well, my grandchildren found a box in the attic. It had my old garrote in it, and some medals, and a list of names with lines through them.',
        },
        {
          speaker: 'clockwork-grandmother',
          text: 'And now they want to know what Grandma did before she retired. I do not want to lie to them, dear. But I also do not want them to know I once killed a man with a knitting needle at a wedding.',
          direction: 'cheerfully, as if discussing a recipe',
        },
        {
          speaker: 'calico-nine',
          text: 'Here is what you do. You tell them the truth, but you tell it like a story. Kids love stories. Change the names. Keep the needle.',
          direction: 'wry and confident',
        },
        {
          speaker: 'clockwork-grandmother',
          text: 'Oh, that is lovely. And if they tell their friends?',
        },
        {
          speaker: 'calico-nine',
          text: 'Then you bake those friends cookies. Regular cookies, Grandmother. Regular.',
          direction: 'firm, a warning purr',
        },
        {
          speaker: 'clockwork-grandmother',
          text: 'Mostly regular, dear. Thank you! Tick tock!',
        },
        {
          speaker: 'calico-nine',
          text: 'That is Nine Lives Advice. Land on your feet, Slime City.',
        },
      ],
    },
  },
  {
    slug: 'seg-man-in-the-drain',
    kind: 'segment',
    segmentType: 'skit',
    station: 'kslm',
    sortOrder: 160,
    title: 'The Man in the Drain Calls In',
    artist: 'Mother Static & the Man in the Drain',
    genre: 'Skit',
    styleTags: '',
    pitch:
      'The recurring Lynchian heart of the radio: an anonymous caller who phones in from beneath the street, polite and dreamlike, describing things no one should be able to see. Mother Static always takes his call. Nobody knows why the line is always open.',
    segment: {
      script: [
        {
          speaker: 'mother-static',
          text: 'We have a caller. Go ahead, you are on KSLM.',
        },
        { sfx: 'static' },
        {
          speaker: 'man-in-the-drain',
          text: 'Hello, Mother. It is me again. I am calling from below the street.',
          direction: 'very slow, dreamy, far away',
        },
        {
          speaker: 'mother-static',
          text: 'Hello again. How is it down there tonight?',
          direction: 'gentle, unbothered',
        },
        {
          speaker: 'man-in-the-drain',
          text: 'It is beautiful. The water is singing. There is a light down here that has no source. I have named it Gerald.',
        },
        {
          speaker: 'man-in-the-drain',
          text: 'I wanted to request a song. The one about the cannonball. The lady who flies. I can hear her from down here, and the rats stop eating when she sings.',
        },
        {
          speaker: 'mother-static',
          text: 'I can do that. Is there anyone you want to dedicate it to?',
        },
        {
          speaker: 'man-in-the-drain',
          text: 'To the woman on Fuse Street who drops her keys every night at eleven fourteen. Tell her I have been keeping them safe. Tell her the keys are happy.',
          direction: 'warm and sincere, which makes it worse',
        },
        {
          speaker: 'mother-static',
          text: 'You heard him, Fuse Street. Your keys are happy. Maybe check the drain. Maybe do not.',
        },
        {
          speaker: 'man-in-the-drain',
          text: 'Goodnight, Mother. The streetlights send their love. Some of them are watching.',
        },
        { sfx: 'static' },
      ],
    },
  },
  {
    slug: 'seg-pitworks-sports-hour',
    kind: 'segment',
    segmentType: 'talk',
    station: 'kslm',
    sortOrder: 200,
    title: 'Pitworks Sports Hour',
    artist: 'Grandmaster Gutterball & Rex Ransom',
    genre: 'Sports talk',
    styleTags: '',
    pitch:
      "Sports radio for a card-battle coliseum. The undefeated keeper of the Grand Pit does color commentary on last night's CLASH bouts and keeps steering everything back to his own glory days. Rex plays the straight man. Every crew gets roasted.",
    segment: {
      script: [
        { sfx: 'sting' },
        {
          speaker: 'rex-ransom',
          text: 'Welcome to the Pitworks Sports Hour. With me as always is the undefeated keeper of the Grand Pit, Grandmaster Gutterball.',
        },
        {
          speaker: 'gutterball',
          text: 'Undefeated, Rex! Two thousand bouts! I once beat a man using only a sandwich and a strong opinion!',
          direction: 'loud, proud',
        },
        {
          speaker: 'rex-ransom',
          text: 'Last night, the Ironjaw lizards took on the Gene Riot catgirls in a five-alley CLASH. Your thoughts?',
        },
        {
          speaker: 'gutterball',
          text: 'Rex, the lizards had armor, but the cats had nine lives. You cannot outlast a cat, Rex. I tried in eighty seven. Still have the scars. Still have the cat.',
        },
        {
          speaker: 'rex-ransom',
          text: 'And the Meat Exchange versus ANARKISS?',
        },
        {
          speaker: 'gutterball',
          text: 'The Exchange called in a debt on the circus mid-match, and the circus answered by firing the debt collector out of a cannon! Beautiful! That is the Pit, Rex! That is the Pit!',
          direction: 'nearly crying with joy',
        },
        {
          speaker: 'rex-ransom',
          text: 'And the Undertow?',
        },
        {
          speaker: 'gutterball',
          text: 'Nobody saw the Undertow play. The Undertow says it won. I am choosing to believe them, because they know where I live.',
          direction: 'suddenly quiet and nervous',
        },
        {
          speaker: 'rex-ransom',
          text: 'Wise. That is the Pitworks Sports Hour. Remember, folks: the Pit always wins.',
        },
      ],
    },
  },
  {
    slug: 'seg-acid-drizzle-weather',
    kind: 'segment',
    segmentType: 'weather',
    station: 'kslm',
    sortOrder: 240,
    title: 'Acid Drizzle Weather Report',
    artist: 'Dee Dee Dumpster',
    genre: 'Weather',
    styleTags: '',
    pitch:
      'The weather in Slime City is mostly bad decisions falling from the sky. Dee Dee does the forecast from a rooftop, as always, too close to the weather. Short, punchy and a reliable laugh between songs.',
    segment: {
      script: [
        { sfx: 'chime' },
        {
          speaker: 'dee-dee-dumpster',
          text: 'Here is your Slime City weather! Tonight, light acid drizzle across Chimera Heights. Bring an umbrella you do not love.',
          direction: 'bright, windy rooftop',
        },
        {
          speaker: 'dee-dee-dumpster',
          text: 'In the Foundry, scattered sparks with a chance of molten slag. Lizards, please keep your tails indoors.',
        },
        {
          speaker: 'dee-dee-dumpster',
          text: 'Over Crown Market, a heavy fog of incense and debt. Visibility zero. Morality also zero.',
        },
        {
          speaker: 'dee-dee-dumpster',
          text: 'And above Redline Riot, a ninety percent chance of human cannonballs. If one lands on you, you are now part of the show!',
        },
        {
          speaker: 'dee-dee-dumpster',
          text: 'Tomorrow: more of the same, but louder. Back to you, Mother Static! Oh no, my umbrella just dissolved!',
          direction: 'cheerful into a yelp',
        },
      ],
    },
  },
  {
    slug: 'seg-meat-futures-report',
    kind: 'segment',
    segmentType: 'news',
    station: 'the-ledger',
    sortOrder: 80,
    title: 'Meat Futures Market Report',
    artist: 'Auditor Prime Gilt',
    genre: 'Market report',
    styleTags: '',
    pitch:
      "The Meat Exchange's market report, read like a liturgy: futures, indices and the mood of the Thing That Hungers. It's what the meat market listens to between hymns, and it makes the city's ridiculous economy feel ancient and holy.",
    segment: {
      script: [
        { sfx: 'register' },
        {
          speaker: 'auditor-gilt',
          text: 'This is the Meat Futures report, from the counting room beneath Crown Market.',
        },
        {
          speaker: 'auditor-gilt',
          text: 'Prime cuts closed up three percent. Ground chuck is flat. Mystery meat is down, as the mystery has been solved, and we do not wish to discuss it.',
        },
        {
          speaker: 'auditor-gilt',
          text: 'Teeth are trading steady. Memories are volatile. A childhood summer sold today for four hundred Meat, which we consider a bargain.',
          direction: 'cold, quiet satisfaction',
        },
        {
          speaker: 'auditor-gilt',
          text: 'The Thing That Hungers Index rose sharply at midnight. Analysts attribute this to its appetite. Analysts are no longer available for comment.',
        },
        {
          speaker: 'auditor-gilt',
          text: 'Remember, citizens: past performance does not guarantee future flesh. But it helps.',
        },
        { sfx: 'chime' },
      ],
    },
  },
  {
    slug: 'seg-big-top-break-in',
    kind: 'segment',
    segmentType: 'dj',
    station: 'big-top',
    sortOrder: 10,
    title: 'Saint Kaboom Hijacks the Signal',
    artist: 'Saint Kaboom',
    genre: 'Pirate DJ',
    styleTags: '',
    pitch:
      "ANARKISS takes over every frequency in the city to announce tonight's performance of The Beautiful Catastrophe. Saint Kaboom is the most theatrical voice on the dial and treats a radio hijack as both a crime and a love letter.",
    segment: {
      script: [
        { sfx: 'static' },
        { sfx: 'bleep' },
        {
          speaker: 'saint-kaboom',
          text: 'Good evening, Slime City! Please do not adjust your radio. We have adjusted it for you!',
          direction: 'grand, thrilled',
        },
        {
          speaker: 'saint-kaboom',
          text: 'This is Saint Kaboom, patron saint of bad ideas, broadcasting live from inside the big top on a transmitter we absolutely did not steal from the Undertow.',
        },
        {
          speaker: 'saint-kaboom',
          text: 'Tonight, in the ruins of the square, ANARKISS proudly presents its rock opera, The Beautiful Catastrophe! Thirty performers! Twelve songs! One cannon, and it is loaded!',
        },
        {
          speaker: 'saint-kaboom',
          text: 'The council says joy is now illegal after midnight. Darlings, so is everything we do. Come anyway! Bring fishnets. Bring a friend. Bring a fire extinguisher, as a treat.',
        },
        {
          speaker: 'saint-kaboom',
          text: 'And now, from the original cast recording, the overture. Get Anarkissed!',
          direction: 'building to a roar',
        },
        { sfx: 'sting' },
      ],
    },
  },
  {
    slug: 'seg-ad-angry-bees',
    kind: 'segment',
    segmentType: 'commercial',
    station: 'big-top',
    sortOrder: 120,
    title: 'Bag of Very Angry Bees',
    artist: 'The Masked Announcer',
    genre: 'Commercial',
    styleTags: '',
    pitch:
      "A late-night infomercial for a product that is exactly what it says. The announcer sells home security, conflict resolution and party favors, all of which are one bag of very angry bees. It's the best kind of stupid.",
    segment: {
      script: [
        {
          speaker: 'announcer',
          text: 'Are your enemies getting too close? Is your landlord knocking? Is your ex at the door with a guitar?',
        },
        {
          speaker: 'announcer',
          text: 'Introducing: a Bag of Very Angry Bees!',
          direction: 'enormous excitement',
        },
        {
          speaker: 'announcer',
          text: 'Simply open the bag and walk away. The bees will handle the rest. The bees always handle the rest.',
        },
        {
          speaker: 'announcer',
          text: 'Use it for home security! Use it to end an argument! Use it as a birthday surprise for someone you used to love!',
        },
        {
          speaker: 'announcer',
          text: 'Order now and get a second bag, absolutely free! The second bag is also bees. They are angrier. They know about the first bag.',
        },
        {
          speaker: 'announcer',
          text: 'Warning: bees are not a toy, a pillow, a hat or a business partner. Do not shake the bag. Do not talk to the bag. If the bag talks to you, run.',
          direction: 'rapid fine print',
        },
        {
          speaker: 'announcer',
          text: 'Bag of Very Angry Bees. Because some problems need a buzz.',
        },
      ],
    },
  },
  {
    slug: 'seg-exact-change',
    kind: 'segment',
    segmentType: 'skit',
    station: 'kslm',
    sortOrder: 280,
    title: 'Exact Change',
    artist: 'Grandmaster Gutterball & Brine the Janitor',
    genre: 'Skit',
    styleTags: '',
    pitch:
      "Two old men in a Pitworks back hallway get into an escalating philosophical argument over whether a vending machine has to accept Meat as legal tender. It's a Tarantino-style digression: tense, petty and completely sincere. It ends with the most Slime City answer possible.",
    segment: {
      script: [
        {
          speaker: 'gutterball',
          text: 'It took my Meat, Brine. It took my Meat and it gave me nothing.',
          direction: 'quietly furious',
        },
        {
          speaker: 'brine',
          text: 'That machine does not take Meat. It says so. Right there. Coins only.',
        },
        {
          speaker: 'gutterball',
          text: "Meat is the currency of this city. It is printed on the Exchange's own blood contracts. Legal tender. It has to take it.",
        },
        {
          speaker: 'brine',
          text: 'It does not have to do anything. It is a machine. It is free.',
          direction: 'calm, philosophical',
        },
        {
          speaker: 'gutterball',
          text: 'Free? Free? It is bolted to the floor, Brine!',
        },
        {
          speaker: 'brine',
          text: 'So are you. You have not left the Pit in forty years.',
        },
        {
          speaker: 'gutterball',
          text: 'That is a choice!',
          direction: 'shouting',
        },
        {
          speaker: 'brine',
          text: 'Maybe the machine made a choice too.',
        },
        { sfx: 'pause' },
        {
          speaker: 'gutterball',
          text: 'You know what? I am going to fight it.',
        },
        {
          speaker: 'brine',
          text: 'It is undefeated.',
        },
        {
          speaker: 'gutterball',
          text: 'So am I!',
        },
        { sfx: 'register' },
        {
          speaker: 'brine',
          text: 'Well. Now one of you is not.',
          direction: 'dry, mopping',
        },
      ],
    },
  },
  {
    slug: 'seg-union-hall-bulletin',
    kind: 'segment',
    segmentType: 'psa',
    station: 'union-radio',
    sortOrder: 40,
    title: 'Union Hall Bulletin',
    artist: 'Forewoman Rivet',
    genre: 'Union bulletin',
    styleTags: '',
    pitch:
      "Forewoman Rivet reads the strike update on a bullhorn: grievances, victories and heat-lamp policy. It's what working-class lizard radio sounds like: proud, funny and furious about lunch breaks.",
    segment: {
      script: [
        { sfx: 'siren' },
        {
          speaker: 'forewoman-rivet',
          text: 'This is Forewoman Rivet with the Union Hall Bulletin. Listen up, line!',
        },
        {
          speaker: 'forewoman-rivet',
          text: 'Day forty of the strike. Management offered us a pizza party. We ate the pizza. We ate the party. We are still on strike.',
        },
        {
          speaker: 'forewoman-rivet',
          text: 'Grievance number nine: heat lamps in the break room. Lizards are cold-blooded. Without heat lamps, we fall asleep on the conveyor belt and get shipped to the Meat Exchange. That is not a career path!',
          direction: 'bullhorn rage',
        },
        {
          speaker: 'forewoman-rivet',
          text: 'Victory! The tail-regrowth dental plan has been approved. If you lose your tail on the job, the union covers the new one. Even the weird ones.',
        },
        {
          speaker: 'forewoman-rivet',
          text: 'Old Basker turns one hundred and twelve this week. He has shed his skin four hundred times and never once missed a shift. Hiss for Basker!',
          direction: 'proud, warm',
        },
        {
          speaker: 'forewoman-rivet',
          text: 'Escaped. Mutated. Unionized. Rivet out.',
        },
      ],
    },
  },
  {
    slug: 'seg-queen-pin-interview',
    kind: 'segment',
    segmentType: 'talk',
    station: 'kslm',
    sortOrder: 300,
    title: 'Queen Pin in the Studio',
    artist: 'Mother Static & Queen Safety Pin',
    genre: 'Interview',
    styleTags: '',
    pitch:
      "The frontwoman of the Bloodfairies drops by the KSLM studio to talk about the new single, the union and why the Meat Exchange keeps trying to buy her crown. Mother Static's calm meets Queen Pin's punk energy, with the censor bleep doing heavy lifting.",
    segment: {
      script: [
        {
          speaker: 'mother-static',
          text: 'I am here with the frontwoman of Queen Pin and the Bloodfairies. Your Majesty.',
        },
        {
          speaker: 'queen-pin',
          text: 'Do not call me that. I wear a crown made of safety pins. That is the opposite of royalty.',
          direction: 'laughing, raspy',
        },
        {
          speaker: 'mother-static',
          text: 'I hear the Meat Exchange offered to buy it from you.',
        },
        {
          speaker: 'queen-pin',
          text: 'Auditor Gilt came backstage in a velvet robe and offered me ten thousand Meat. I told him to take his offer and',
        },
        { sfx: 'bleep' },
        {
          speaker: 'queen-pin',
          text: 'with a',
        },
        { sfx: 'bleep' },
        {
          speaker: 'queen-pin',
          text: 'and then sideways.',
          direction: 'proud',
        },
        {
          speaker: 'mother-static',
          text: 'That is very anatomically ambitious.',
          direction: 'dry',
        },
        {
          speaker: 'queen-pin',
          text: 'The new single is for every roadie and backup singer in this city. Every person who carries the amps and never gets the spotlight. You are the band. We are just the loud part.',
          direction: 'sincere, a little choked up',
        },
        {
          speaker: 'mother-static',
          text: 'Then let us hear it. Here is Safety Pin Crown.',
        },
      ],
    },
  },
  {
    slug: 'seg-ad-rooftop-dentist',
    kind: 'segment',
    segmentType: 'commercial',
    station: 'purr-fm',
    sortOrder: 80,
    title: 'The Rooftop Dentist',
    artist: 'The Masked Announcer & Calico Nine',
    genre: 'Commercial',
    styleTags: '',
    pitch:
      "A dental office that only operates on rooftops, at night, in the rain. Calico Nine provides a testimonial, Purr FM's sponsor read in its purest form. It's the bargain-basement trust of late-night local radio ads.",
    segment: {
      script: [
        {
          speaker: 'announcer',
          text: 'Toothache? Fang trouble? Accidentally bit a Chrome Scrapper?',
        },
        {
          speaker: 'announcer',
          text: 'Come see the Rooftop Dentist! No appointment, no anesthetic, no ground floor!',
        },
        {
          speaker: 'calico-nine',
          text: 'I went to the Rooftop Dentist after I chipped a fang on a lizard. He fixed it in the rain, under a full moon, with a staple gun. Best smile I have had in three lives.',
          direction: 'genuine endorsement, purring',
        },
        {
          speaker: 'announcer',
          text: 'Find us on whichever roof has a dentist chair on it! Just climb! The Rooftop Dentist accepts Meat, teeth and favors.',
        },
        {
          speaker: 'announcer',
          text: 'The Rooftop Dentist is not a licensed dentist, roofer or person. Please do not fall off the roof. If you fall off the roof, you were not a patient.',
          direction: 'speed read',
        },
        {
          speaker: 'calico-nine',
          text: 'Tell him Calico sent you. He will not care. But tell him.',
        },
      ],
    },
  },
  {
    slug: 'seg-ad-edible-kevlar',
    kind: 'segment',
    segmentType: 'commercial',
    station: 'union-radio',
    sortOrder: 80,
    title: 'Edible Kevlar',
    artist: 'The Masked Announcer & Forewoman Rivet',
    genre: 'Commercial',
    styleTags: '',
    pitch:
      'The snack that protects you from the inside out. A breakfast-cereal commercial for body armor that you eat, with Forewoman Rivet as reluctant celebrity spokeslizard. The Ironjaw armor mechanic as a jingle-free cereal ad.',
    segment: {
      script: [
        {
          speaker: 'announcer',
          text: 'Mornings in Slime City are dangerous. Cannonballs! Hostile meters! Bees!',
        },
        {
          speaker: 'announcer',
          text: 'That is why you need a part of this complete breakfast: Edible Kevlar! Crunchy, chewy and rated to stop a small-caliber disappointment.',
        },
        {
          speaker: 'forewoman-rivet',
          text: 'I eat Edible Kevlar before every shift. Then a hammer fell on me. Did not feel it. Also cannot feel my teeth. Union approved.',
          direction: 'gruff, reading from a card, not enjoying this',
        },
        {
          speaker: 'announcer',
          text: 'Now in three flavors: Original, Honey Nut and Chrome!',
        },
        {
          speaker: 'forewoman-rivet',
          text: 'Do I get paid for this or not?',
          direction: 'aside, to someone off-mic',
        },
        {
          speaker: 'announcer',
          text: 'Edible Kevlar! Armor up from the inside! Do not eat more than one bowl per day, or you will become a door.',
          direction: 'cheery, the last clause fast',
        },
      ],
    },
  },
  {
    slug: 'seg-undertow-lost-and-found',
    kind: 'segment',
    segmentType: 'skit',
    station: 'dead-air',
    sortOrder: 40,
    title: 'Undertow Lost and Found',
    artist: 'Sister Sump & the Man in the Drain',
    genre: 'Skit',
    styleTags: '',
    pitch:
      "The Undertow's lost-and-found hour, in which Sister Sump gently reads out items recovered from the sewers. Each object is a tiny horror story or an unexpected heartbreak. The Man in the Drain calls in to claim something. It's the most Lynch the radio gets.",
    segment: {
      script: [
        { sfx: 'chime' },
        {
          speaker: 'sister-sump',
          text: 'Welcome to the Undertow Lost and Found. These are the things the city dropped this week. If they are yours, you may come and collect them. If you can find us.',
          direction: 'soft, kind',
        },
        {
          speaker: 'sister-sump',
          text: 'Item one. A single red shoe, still warm. It has been walking on its own since Tuesday. It seems happy.',
        },
        {
          speaker: 'sister-sump',
          text: 'Item two. A wedding ring engraved with the words, until the contract expires. The Meat Exchange has asked us to hold it as collateral.',
        },
        {
          speaker: 'sister-sump',
          text: 'Item three. A cassette tape labeled do not play. We played it. It was a recording of you, reading this list, tomorrow.',
          direction: 'gentle, a little sad',
        },
        { sfx: 'static' },
        {
          speaker: 'man-in-the-drain',
          text: 'Sister. That tape is mine. I lost it in a dream.',
          direction: 'very slow, from far away',
        },
        {
          speaker: 'sister-sump',
          text: 'Of course it is. You may have it back. Please stop leaving your dreams in the pipes. They clog.',
        },
        {
          speaker: 'man-in-the-drain',
          text: 'Thank you, Sister. I will leave a light on for Gerald.',
        },
        { sfx: 'static' },
      ],
    },
  },
]
