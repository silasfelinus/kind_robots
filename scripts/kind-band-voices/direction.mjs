// How each line of the night is read. A number between parts is a rest in
// seconds; *stars* lean on a word. `push` is how hard he is projecting.
export const CAST = {
  sully: {
    blend: { am_fenrir: 1 },
    second: { am_fenrir: 0.8, am_puck: 0.2 },
    speed: 1,
    pitch: 0,
  },
  herman: {
    blend: { am_michael: 0.8, am_onyx: 0.2 },
    speed: 0.88,
    pitch: -1.2,
  },
  announcer: {
    blend: { am_onyx: 0.6, bm_george: 0.2, bm_lewis: 0.2 },
    speed: 0.82,
    pitch: -1.5,
  },
}

const S = {
  whisper: { speed: 1, push: 0 },
  shout: { speed: 1.12, push: 1 },
}
export const READINGS = {
  'pre-1': [
    {
      say: [
        'Five minutes, please.',
        0.55,
        'Five minutes.',
        0.7,
        'The *triangle* is in the building.',
      ],
    },
  ],
  'pre-2': [{ say: ['Beater.', 0.45, 'Spare beater.', 0.5, 'Clean shirt.'] }],
  'pre-3': [
    { say: ['Nobody here has to know.', 0.4, 'It is *only* a triangle.'] },
  ],
  'pre-4': [
    {
      say: [
        'Ladies and gentlemen.',
        0.7,
        'Strings, by the orchestra.',
        0.5,
        'Brass, by the orchestra.',
      ],
    },
  ],
  'pre-5': [{ say: ['On the triangle.', 1, 'Herman.'], speed: 0.95 }],
  'debut-1': [{ say: ['Thirteen notes.', 0.35, 'You *practised*.'] }],
  'debut-4': [{ say: ['They heard that at the *back*.'] }],
  'debut-2': [
    { say: ['That was a cough.', 0.08, 'Somebody *coughed*.'], speed: 1.25 },
  ],
  'debut-5': [{ say: ['Leaves.', 0.5, 'There are no leaves in here.'] }],
  'debut-3': [{ say: ['Who turned the lights down?'], speed: 0.95 }],
  'warn-1': [{ say: ['Herman.', 0.3, '*Herman!*', 0.15, 'Get down.'] }],
  'warn-2': [
    {
      say: [
        "Charlie's out there.",
        0.2,
        'Right in that treeline.',
        0.3,
        'Not a *sound*, okay?',
      ],
    },
  ],
  'warn-3': [
    {
      say: ['Same treeline.', 0.25, 'Same rule.', 0.3, 'Not a sound.'],
      speed: 0.95,
    },
  ],
  'ting-1': [
    { say: ['What was *that*?'] },
    { say: ['*What* was that?'], speed: 0.92 },
  ],
  'ting-2': [
    { say: ['Herman.', 0.28, 'Was that *you*?'], speed: 0.92 },
    { say: ['Herman.', 0.12, 'Was *that* you?'], speed: 0.96 },
  ],
  'ting-3': [
    { say: ['Is that a *triangle*?'] },
    { say: ['Is that', 0.25, 'a *triangle*?'] },
  ],
  'ting-4': [
    { say: ['*Why* do you have a triangle?'] },
    { say: ['Why do you *have* a triangle?'], speed: 0.93 },
  ],
  'ting-14': [
    { say: ['Who *issued* you a triangle?'] },
    { say: ['*Who* issued you a triangle?'], speed: 0.94 },
  ],
  'ting-5': [
    { say: ['Put the triangle *down*, Herman.'], speed: 0.88 },
    { say: ['Put the triangle down,', 0.3, 'Herman.'], speed: 0.92 },
  ],
  'ting-6': [
    { say: ['You did it *again!*'], speed: 1.05, push: 0.15 },
    { say: ['You *did* it again!'], speed: 0.97, push: 0.15 },
  ],
  'ting-15': [
    { say: ['There is a *war* on, Herman.'], push: 0.15 },
    { say: ['There is a war on,', 0.3, 'Herman.'], speed: 0.95, push: 0.15 },
  ],
  'ting-7': [
    {
      say: ['What part of not a sound was *unclear?*'],
      speed: 1.12,
      push: 0.2,
    },
    {
      say: ['What part of', 0.15, 'not a *sound*', 0.15, 'was unclear?'],
      speed: 1.02,
      push: 0.2,
    },
  ],
  'ting-8': [
    { say: ['Stop.', 0.4, 'Tinging.'], speed: 0.92, push: 0.3 },
    { say: ['*Stop.*', 0.25, '*Tinging.*'], push: 0.3 },
  ],
  'ting-16': [
    {
      say: ['Give me the stick.', 0.3, 'Give me the *little* stick.'],
      push: 0.35,
    },
    {
      say: ['Give me the *stick*.', 0.2, 'Give me the little stick.'],
      speed: 1.08,
      push: 0.35,
    },
  ],
  'ting-9': [
    { say: ['Why is it getting *faster?*'], speed: 1.1, push: 0.4 },
    { say: ['*Why* is it getting faster?'], speed: 1.18, push: 0.4 },
  ],
  'ting-17': [
    { say: ['Why do I *know* this one?'], push: 0.45 },
    { say: ['Why do *I* know this one?'], speed: 1.08, push: 0.45 },
  ],
  'ting-10': [
    { say: ["What do you mean, it's on the *beat?*"], speed: 1.15, push: 0.5 },
    {
      say: ['What do you *mean*,', 0.12, "it's on the beat?"],
      speed: 1.08,
      push: 0.5,
    },
  ],
  'ting-11': [
    {
      say: ["I don't *care* what the conductor wants!"],
      speed: 1.15,
      push: 0.65,
    },
    {
      say: ["I don't care what the *conductor* wants!"],
      speed: 1.08,
      push: 0.65,
    },
  ],
  'ting-18': [
    {
      say: ['There is no conductor!', 0.15, "It's a *jungle!*"],
      speed: 1.12,
      push: 0.7,
    },
    {
      say: ['There *is* no conductor!', 0.1, "It's a jungle!"],
      speed: 1.18,
      push: 0.7,
    },
  ],
  'ting-12': [
    { say: ['Okay, that one was lovely.', 0.45, '*Stop it!*'], push: 0.7 },
    {
      say: ['Okay,', 0.25, 'that one was *lovely*.', 0.3, 'Stop it!'],
      speed: 1.05,
      push: 0.7,
    },
  ],
  'ting-13': [
    { say: ['Herman, I am *begging* you!'], speed: 1.05, push: 0.9 },
    { say: ['Herman,', 0.2, 'I am begging *you!*'], speed: 1.1, push: 0.9 },
  ],
  'hush-1': [
    { say: ['Good.', 0.3, 'Nice and quiet.'], speed: 0.92 },
    { say: ['Good.', 0.2, 'Nice and *quiet*.'] },
  ],
  'hush-2': [
    { say: ['Thank you, Herman.'], speed: 0.92 },
    { say: ['*Thank* you, Herman.'] },
  ],
  'hush-3': [
    { say: ['See?', 0.18, 'Was that so *hard?*'], speed: 0.95 },
    { say: ['See?', 0.1, 'Was *that* so hard?'], speed: 0.9 },
  ],
  'hush-4': [
    { say: ['Beautiful.', 0.35, 'Not one sound.'], speed: 0.92 },
    { say: ['*Beautiful.*', 0.25, 'Not *one* sound.'] },
  ],
  'fine-1': [
    {
      say: ['That was perfect.', 0.3, 'I *hate* that it was perfect.'],
      push: 0.3,
    },
    {
      say: ['That was *perfect*.', 0.2, 'I hate that it was perfect.'],
      speed: 1.08,
      push: 0.3,
    },
  ],
  'fine-2': [
    { say: ['You never rush.', 0.3, 'Why do you *never* rush?'], push: 0.25 },
    {
      say: ['You *never* rush.', 0.2, 'Why do you never rush?'],
      speed: 1.08,
      push: 0.25,
    },
  ],
  'fine-3': [
    { say: ["When we get home, I'm buying a *ticket*."], push: 0.2 },
    {
      say: ['When we get home,', 0.25, "I'm *buying* a ticket."],
      speed: 0.95,
      push: 0.2,
    },
  ],
  'off-1': [
    { say: ["That one wasn't even on the *beat!*"], speed: 1.12, push: 0.45 },
    { say: ["That one wasn't *even* on the beat!"], speed: 1.05, push: 0.45 },
  ],
  'off-2': [
    {
      say: ["If you're going to do it,", 0.15, 'do it *right!*'],
      speed: 1.12,
      push: 0.45,
    },
    {
      say: ["If you're going to *do* it, do it right!"],
      speed: 1.08,
      push: 0.45,
    },
  ],
  found: [
    {
      say: [
        '*Herman!*',
        0.12,
        'Great.',
        0.1,
        'Now they *know*.',
        0.1,
        '*Run!*',
      ],
      ...S.shout,
    },
    {
      say: ['Herman!', 0.1, '*Great.*', 0.12, 'Now they know.', 0.08, '*Run!*'],
      speed: 1.18,
      push: 1,
    },
  ],
  slipped: [
    {
      say: ["It wasn't you.", 0.12, "I *know* it wasn't you.", 0.12, '*Run!*'],
      ...S.shout,
    },
    {
      say: ["It *wasn't* you.", 0.1, "I know it wasn't you.", 0.1, '*Run!*'],
      speed: 1.06,
      push: 1,
    },
  ],
  'flee-1': [
    {
      say: ["Don't stop *now!*", 0.08, 'They already know!'],
      speed: 1.2,
      push: 1,
    },
    {
      say: ["*Don't* stop now!", 0.08, 'They *already* know!'],
      speed: 1.15,
      push: 1,
    },
  ],
  'flee-2': [
    { say: ['Why is there a *faster* part?'], speed: 1.22, push: 1 },
    { say: ['*Why* is there a faster part?'], speed: 1.16, push: 1 },
  ],
  'flee-3': [
    {
      say: ['Is that the *end?*', 0.12, 'Tell me that is the end!'],
      speed: 1.15,
      push: 1,
    },
    {
      say: ['Is *that* the end?', 0.1, 'Tell me that is the *end!*'],
      speed: 1.2,
      push: 1,
    },
  ],
  'water-1': [
    { say: ['In here.', 0.25, 'In the water.', 0.3, 'Up to your *chin*.'] },
  ],
  'water-2': [{ say: ['The shirt is *rented*.'] }],
  'marsh-1': [{ say: ['Breathe, Herman.', 0.5, 'Slow.'], speed: 0.88 }],
  'marsh-2': [
    { say: ['Light coming.', 0.2, 'Go under.', 0.25, 'Triangle stays *up*.'] },
  ],
  'marsh-3': [
    {
      say: [
        'Keep it out of the water.',
        0.25,
        "If it rusts, I'll *never* hear the end of it.",
      ],
      speed: 1.08,
    },
  ],
  'marsh-7': [
    { say: ['Nobody heard that but me.', 0.5, 'It was *nice*.'], speed: 0.92 },
  ],
  'marsh-8': [{ say: ['Take your time.', 0.4, '*Swans* do.'], speed: 0.92 }],
  'marsh-5': [
    { say: ['There is a red velvet seat in the water.', 0.6, 'Fine.'] },
  ],
  'marsh-4': [{ say: ['Still with me?', 0.7, 'Good.'], speed: 0.93 }],
  'road-1': [
    { say: ["There's a road.", 0.3, "There's a *light* on the road."] },
  ],
  'road-2': [{ say: ['That is not a light.'], speed: 0.92 }],
  'village-3': [
    {
      say: [
        'The exits are at the back of the *hall*.',
        0.45,
        'The *hall* is on fire.',
      ],
    },
  ],
  'village-1': [
    {
      say: ['Everybody got *out*, Herman.', 0.2, 'Keep moving.'],
      speed: 1.04,
      push: 0.45,
    },
  ],
  'village-5': [
    { say: ["You're all right.", 0.2, 'That one was far.'], push: 0.35 },
  ],
  'village-6': [
    {
      say: ["That's it.", 0.2, 'Louder than the *fire*.'],
      speed: 1.04,
      push: 0.55,
    },
  ],
  'village-2': [{ say: ["Don't look back.", 0.25, 'Just *play*.'], push: 0.4 }],
  'village-4': [
    { say: ['Page four.', 0.35, '*Where* is page four?'], speed: 1.08 },
  ],
  'edge-1': [
    { say: ['Stay close.', 0.35, "I can't see my own *hands*."], speed: 0.96 },
  ],
  'edge-2': [{ say: ['I can see the *exit* sign.'], speed: 0.95 }],
  'dark-1': [{ say: ['Can you see *anybody?*'], speed: 0.96 }],
  'dark-4': [{ say: ['Shoot at the dark.', 0.45, '*Only* the dark.'] }],
  'dark-2': [{ say: ["I can't see *anybody!*"], speed: 1.06, push: 0.7 }],
  'dark-6': [
    { say: ["It's all right.", 0.25, "It's only *loud*."], push: 0.4 },
  ],
  'dark-5': [{ say: ['Was that the *drums?*'], speed: 0.95 }],
  'dark-3': [
    {
      say: [
        'Hold it.',
        0.35,
        'Hold it.',
        0.7,
        "There's nobody out there, Herman.",
      ],
      speed: 0.88,
    },
  ],
  'answer-1': [{ say: ['Listen.', 0.7, 'What do you *hear?*'], speed: 0.88 }],
  'answer-2': [{ say: ['Strings.'], speed: 0.95 }],
  'answer-3': [{ say: ['There are no strings out here.'], speed: 0.9 }],
  'answer-4': [{ say: ['No.'], speed: 0.9 }],
  'answer-5': [{ say: ['So where *are* you?'], speed: 0.88 }],
  'answer-6': [{ say: ['Carnegie Hall.'], speed: 0.9 }],
  'answer-7': [{ say: ['Then what are we *whispering* for?'], push: 0.6 }],
  'end-5': [
    { say: ['It says cannon.', 0.35, 'It is *written* in the score.'] },
  ],
  'end-1': [
    {
      say: [
        "That's only the music, Herman.",
        0.2,
        "It's only the cannon in the *music*.",
      ],
      speed: 1.04,
      push: 0.5,
    },
  ],
  'end-2': [
    { say: ["You don't have to be quiet any more."], speed: 0.9, push: 0.35 },
  ],
  'end-7': [
    {
      say: ["That's my friend!", 0.12, "That's my friend on the *triangle!*"],
      ...S.shout,
    },
  ],
  'end-8': [
    {
      say: ['Never mind *that* one!', 0.1, "There's another one coming!"],
      ...S.shout,
    },
  ],
  'end-3': [{ say: ['Loud as you *want!*'], ...S.shout }],
  'end-6': [{ say: ['Everybody is still *here*.'], speed: 0.92 }],
  'end-4': [{ say: ['Go on.', 0.7, 'One more.'], speed: 0.88 }],
  'bow-1': [
    { say: ['Ladies and gentlemen.', 0.9, 'The triangle.'], speed: 0.95 },
  ],
  'home-1': [{ say: ['That was *loud*.'], speed: 0.95 }],
  'home-1b': [{ say: ['You missed a few.'], speed: 0.95 }],
  'home-1c': [{ say: ['That was *quiet*.'], speed: 0.88 }],
  'home-2': [{ say: ['You said I *could*.'] }],
  'home-2b': [{ say: ['I ducked.'] }],
  'home-2c': [{ say: ['You asked me to.'] }],
  'home-3': [{ say: ["I did, didn't I."], speed: 0.95 }],
  'home-4': [{ say: ['I kept you a seat.', 0.45, 'Row F.'] }],
  'home-5': [
    {
      say: [
        'I know.',
        0.3,
        'Good seat.',
        0.3,
        'You could really *hear* the triangle.',
      ],
      speed: 0.96,
    },
  ],
  'home-6': [
    {
      say: [
        'I made a noise.',
        0.7,
        'Out there.',
        1,
        'I always thought it was me.',
      ],
      speed: 0.9,
    },
  ],
  'home-7': [
    { say: ["It wasn't you.", 0.6, 'I told you so at the time.'], speed: 0.9 },
  ],
  'home-8': [{ say: ['You also told me to *run*.'], speed: 1.06 }],
  'home-9': [
    {
      say: [
        'And you ran.',
        0.4,
        'And you learned the *triangle*.',
        0.45,
        'I call that a good life.',
      ],
      speed: 0.95,
    },
  ],
  'home-10': [{ say: ['Thirteen notes.'] }],
  'home-11': [
    {
      say: [
        'Every one of them on the beat.',
        0.4,
        'It drove me up the *wall*.',
      ],
      speed: 0.95,
    },
  ],
  'home-12': [{ say: ['Good night, Sully.'], speed: 0.94 }],
  'home-13': [
    { say: ['Go home, Herman.', 0.6, 'Leave the light on.'], speed: 0.88 },
  ],
  'home-14': [{ say: ['Lovely.'], speed: 0.88 }],
  'act-1': [{ say: ['The debut.', 0.6, 'Tchaikovsky, with *triangle*.'] }],
  'act-2': [
    { say: ['Not a sound.', 0.6, 'Grieg, with *triangle*, against advice.'] },
  ],
  'act-3': [
    {
      say: [
        'The marsh.',
        0.6,
        'Tchaikovsky, with *triangle*,',
        0.25,
        'held above the water.',
      ],
    },
  ],
  'act-4': [{ say: ['The village.', 0.6, 'Verdi, with *triangle*.'] }],
  'act-5': [
    {
      say: [
        'Into the dark.',
        0.6,
        'Wagner, with *triangle*,',
        0.35,
        'at nobody.',
      ],
    },
  ],
  'act-6': [
    {
      say: [
        'Every cannon.',
        0.6,
        'Tchaikovsky, with sixteen cannon.',
        0.6,
        'And *triangle*.',
      ],
    },
  ],
  'encore-1': [
    { say: ['The house has asked for the triangle', 0.3, '*again*.'] },
  ],
  'encore-2': [
    {
      say: [
        'Thank you.',
        0.6,
        'There is no *more* triangle.',
        0.7,
        'Good night.',
      ],
    },
  ],
  'loud-1': [
    { say: ['Shh!', 0.2, "That's too *much*."], push: 0.1 },
    { say: ['Shh!', 0.12, "*That's* too much."], speed: 1.06, push: 0.1 },
  ],
  'loud-2': [
    { say: ['Only the ones in the *music*.', 0.3, 'Only *those*.'] },
    { say: ['*Only* the ones in the music.', 0.2, 'Only those.'], speed: 1.06 },
  ],
  'loud-3': [
    { say: ['They can hear us in *Ohio*, Herman.'], push: 0.3 },
    { say: ['They can hear us in Ohio,', 0.3, 'Herman.'], push: 0.3 },
  ],
  'loud-4': [
    {
      say: ['One more like that', 0.12, "and it's the *whole* treeline."],
      speed: 1.12,
      push: 0.5,
    },
    {
      say: ["One *more* like that and it's the whole treeline."],
      speed: 1.15,
      push: 0.5,
    },
  ],
  'room-1': [
    { say: ['Who *said* that?', 0.35, 'Was that you?'] },
    { say: ['Who said *that*?', 0.25, 'Was that *you?*'], speed: 1.05 },
  ],
  'room-2': [
    { say: ['*Whoever* that is,', 0.2, 'shh!'] },
    { say: ['Whoever that *is*,', 0.3, 'shh!'], speed: 0.95 },
  ],
  'room-3': [
    {
      say: [
        'That was *not* a triangle.',
        0.4,
        'I know what a triangle sounds like *now*.',
      ],
      push: 0.2,
    },
    {
      say: [
        'That was not a *triangle*.',
        0.3,
        'I *know* what a triangle sounds like now.',
      ],
      speed: 1.05,
      push: 0.2,
    },
  ],
  'room-4': [
    { say: ["That's *it*.", 0.4, 'Not even a breath.'], speed: 0.92 },
    { say: ["That's it.", 0.3, 'Not even a *breath*.'], speed: 0.95 },
  ],
  'fall-1': [
    {
      say: [
        'They heard us.',
        0.35,
        "Everybody's *fine*.",
        0.35,
        'Go back,',
        0.15,
        'and *quieter* this time.',
      ],
      speed: 1.05,
      push: 0.2,
    },
  ],
  'fall-2': [
    {
      say: [
        'And *again*.',
        0.4,
        "Everybody's *still* fine.",
        0.35,
        'Still *quieter*, please.',
      ],
      push: 0.2,
    },
  ],
  'fall-3': [
    {
      say: ['Not one *sound*.', 0.5, 'That was the best night of my life.'],
      speed: 0.92,
    },
  ],
  'fall-4': [
    { say: ["You're all right, Herman.", 0.4, 'Take it from the *top*.'] },
  ],
  'stop-1': [
    {
      say: ['One moment, please.', 0.7, 'The triangle is collecting himself.'],
    },
  ],
  'stop-2': [
    {
      say: [
        'The orchestra will go back.',
        0.6,
        'The *triangle* will go with it.',
      ],
    },
  ],
  'bow-2': [
    { say: ['Ladies and gentlemen.', 0.9, '*That* was the triangle.'] },
  ],
  'bow-3': [{ say: ['Ladies and gentlemen.', 0.9, 'You may sit down.'] }],
  'home-1d': [{ say: ['Herman.', 0.45, 'They *stood* up.'], speed: 0.92 }],
  'home-2d': [{ say: ['I thought they were *leaving*.'] }],
  'home-3d': [{ say: ['Nobody *left*.'], speed: 0.88 }],
  'home-1e': [{ say: ['They asked for you *again*.'], speed: 0.95 }],
  'home-2e': [{ say: ['You asked me to *stop*.'] }],
  'home-3e': [{ say: ['I was wrong about the *triangle*.'], speed: 0.9 }],
  'home-13b': [
    {
      say: ['Come back and play it again, Herman.', 0.6, 'Leave the light on.'],
      speed: 0.9,
    },
  ],
}
