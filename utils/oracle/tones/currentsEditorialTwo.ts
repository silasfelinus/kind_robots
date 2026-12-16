import type { OracleReaderId } from '../types'

type Voice = readonly [string, string, string]

export const CURRENTS_EDITORIAL_TWO: Record<
  OracleReaderId,
  Record<string, Voice>
> = {
  kind: {
    'eight-of-currents': [
      'An arrangement can have been good for you and still be finished. Identify what you have outgrown, make a considerate plan for leaving, and preserve what you learned without promising to stay indefinitely.',
      'Before leaving a familiar situation, distinguish the difficulty you hope to escape from the change you actually want. Try one honest conversation or small adjustment if it is safe and useful.',
      'What would you move toward, rather than merely away from?',
    ],
    'nine-of-currents': [
      'Notice a wish that has actually been fulfilled, even if it no longer feels remarkable. Give yourself time to enjoy it today, and tell someone whose contribution you appreciate exactly what made a difference.',
      'If the thing you wanted has not brought the satisfaction you expected, examine what you hoped it would provide. Find a simpler way to meet that need rather than immediately acquiring something else.',
      'What pleasure have you acquired but not made time to enjoy?',
    ],
    'ten-of-currents': [
      'A shared sense of belonging is built through ordinary dependable moments. Plan a small activity that welcomes the people you consider family, and ask what would make the time enjoyable for them as well.',
      'A picture of a happy household can conceal important differences in what people need. Invite an honest conversation about one recurring tension, and make room for a solution that does not require forced cheerfulness.',
      'What ordinary shared ritual makes your people feel at home?',
    ],
    'apprentice-of-currents': [
      'A new feeling or creative impulse may be worth exploring without knowing exactly where it leads. Write a few lines, make a sketch, or share a small expression with someone who will receive it kindly.',
      'If expressing a feeling seems embarrassing, begin in private. Write what you would say without an audience, then decide whether there is a trusted person with whom you would like to share it.',
      'What feeling could you express through a small creative experiment?',
    ],
    'wanderer-of-currents': [
      'An invitation can communicate affection more clearly than a grand declaration. Suggest a specific shared activity, make it easy for the other person to decline, and let their actual response guide what happens next.',
      'If an idealized relationship or project is absorbing your attention, examine the difference between its promise and its actual behavior. Ask one direct question and avoid making commitments based only on imagined possibilities.',
      'What affectionate gesture would suit the actual person receiving it?',
    ],
    'keeper-of-currents': [
      'Listening can help someone without requiring you to solve their problem. Ask whether they want advice or company, give them your attention, and be honest about how much support you can offer.',
      "If another person's distress is occupying all your attention, check what you need to remain steady. Offer a specific amount of support rather than unlimited availability, and reserve time for your own care.",
      'What kind of support would be genuinely helpful without exhausting you?',
    ],
    'elder-of-currents': [
      'A difficult situation benefits from someone who can acknowledge strong emotions without acting on every impulse. Name what you feel, give yourself time to settle, and choose a response consistent with the outcome you want.',
      'If remaining composed means concealing everything important, find a safer and more honest way to speak. Name the concern, avoid accusations, and make one request before frustration accumulates into a larger conflict.',
      'What would a steady but emotionally honest response sound like?',
    ],
  },
  celestine: {
    'eight-of-currents': [
      'A river need not apologize for leaving a beautiful bend behind. Name what you have loved about a familiar chapter, then make one practical preparation for the landscape you want to explore next.',
      'Before packing your imaginary suitcase, look carefully at the place you want to leave. Does it need a different arrangement or a genuine farewell? Test a small change before deciding which.',
      'What would make your next chapter worth the journey?',
    ],
    'nine-of-currents': [
      'Some wishes arrive quietly enough that we forget to notice. Make a little celebration of one ordinary desire that came true, and share the delight with someone who will understand its significance.',
      'A golden goblet may be lovely without making its contents delicious. Ask what you expected your latest achievement to feel like, and arrange an experience that offers that feeling more directly.',
      'Which fulfilled wish deserves a small celebration of its own?',
    ],
    'ten-of-currents': [
      'The most beautiful family portrait may be a kitchen full of mismatched cups. Invite your people into one uncomplicated ritual, and make room for each person to belong without needing to resemble the others.',
      "A rainbow need not arrange its colors according to somebody else's photograph. Ask the people you love which shared expectation feels uncomfortable, and create a small tradition that fits the family you actually have.",
      'What tradition would make your particular people feel more at home?',
    ],
    'apprentice-of-currents': [
      'An unexpected little fish has appeared in your cup, and it has a question about imagination. Follow one playful feeling into a drawing, a song, or an affectionate note without demanding a masterpiece.',
      'The fish has hidden beneath a saucer because somebody might criticize its singing. Give your own tentative expression a private rehearsal, and choose whether sharing it would make the experience more delightful.',
      'What surprising feeling could become a tiny work of art today?',
    ],
    'wanderer-of-currents': [
      'Send a little invitation into the world: a walk, a song, an afternoon of making something together. Give the other person room to answer honestly, and enjoy the sincerity of offering it.',
      'A lovely painting of a boat does not guarantee that the boat floats. Before investing in an appealing promise, look at what has actually happened and ask one practical question about the journey.',
      'What invitation would make room for a genuine response rather than a fantasy?',
    ],
    'keeper-of-currents': [
      'A quiet cup of tea can be a remarkably generous gift when accompanied by undivided attention. Ask someone what kind of support they would welcome, and offer the part you can give freely.',
      'Even a beautiful reservoir needs a little rain of its own. Protect time to replenish your attention, and offer help within a limit that allows the kindness to remain a willing gift.',
      'Which form of care would feel generous rather than draining today?',
    ],
    'elder-of-currents': [
      "A harbor shelters boats without demanding that the sea become still. Make room for someone's strong feelings, including your own, and choose one calm action that protects what you both care about.",
      'A perfectly polished harbor wall is not much use if nobody can dock. Let a trustworthy person know one feeling you have been keeping out of sight, and ask for the response you need.',
      'Which feeling could you express without surrendering your composure?',
    ],
  },
  sprocket: {
    'eight-of-currents': [
      'Madame Depart has packed eight teacups and forgotten where she is going. Learn from her luggage: choose a destination, make one practical preparation, and thank the old situation for whatever it taught you.',
      'The escape hatch is splendidly decorated, but the sign above it reads Somewhere Else. Before pulling the lever, identify what you want to change and whether an ordinary conversation could change it.',
      'What destination belongs on the label of your imaginary suitcase?',
    ],
    'nine-of-currents': [
      'The Sultan of Snacks has nine magnificent desserts and is reading reviews of a tenth. Put the menu down. Taste something you already have, thank the cook, and enjoy being temporarily sufficient unto yourself.',
      'Sir Wishlist got the enormous golden bathtub and discovered he prefers showers. Name the feeling you hoped your prize would deliver, then find a less elaborate way to experience it.',
      'Which wish has been fulfilled without receiving its ceremonial spoonful of appreciation?',
    ],
    'ten-of-currents': [
      'The House of Ten Cups serves breakfast to a vampire, two robots, and a cousin who insists on toast. Nobody has to match. Make one shared occasion where your actual people can enjoy themselves.',
      'The family portrait has been smiling for so long that the frame needs a chiropractor. Stop staging perfection, ask what one person genuinely needs, and make a shared arrangement that allows honest answers.',
      'Which family ritual could lose the compulsory smile and gain some real enjoyment?',
    ],
    'apprentice-of-currents': [
      'Young Madame Gloop received a love letter from a fish with atrocious spelling. The fish gets points for trying. Express something sincere in a small, original way before your inner editor confiscates the stationery.',
      'A shy octopus has composed eight drafts of a two-sentence compliment. Let one draft escape into a private notebook, or send it to somebody safe if you genuinely want to share it.',
      'What honest little message deserves freedom from its eight anxious drafts?',
    ],
    'wanderer-of-currents': [
      'Sir Swoon has delivered a serenade to the wrong window and is blaming the moon. Check the recipient, offer a specific invitation, and remember that excellent romance includes an opportunity to say no.',
      'Count Dazzle has promised a castle, a carriage, and a moon of his own. Ask whether he has arrived for lunch when he said he would. Grand promises are less useful than ordinary evidence.',
      'Which grand declaration could be replaced by a thoughtful and realistic invitation?',
    ],
    'keeper-of-currents': [
      'Madame Empathy has installed an umbrella over every sad person in town and is standing in the rain. Ask what help someone wants, share what you can, and retain one umbrella for yourself.',
      "The emotional weather station is reporting everybody's clouds except its own. Check your actual capacity, offer a limited kindness, and close the station for a well-deserved interval when you need it.",
      'Which kindness could you offer without donating your entire weather station?',
    ],
    'elder-of-currents': [
      'King Stillwater keeps a dignified throne afloat while his subjects argue about biscuits. Borrow his steadiness: acknowledge the feeling, decline the impulsive speech, and choose a response that helps solve the actual dispute.',
      'His Majesty has sealed every emotion in a jar and is startled by the rattling cabinet. Open one jar safely: tell someone what concerns you and make a reasonable request before the cabinet starts walking.',
      'Which emotion needs a sensible hearing instead of another sealed jar?',
    ],
  },
  nocturne: {
    'eight-of-currents': [
      'Leaving need not be an accusation against what you once loved. Admit which part of a familiar life no longer satisfies you, then make a deliberate plan that respects your obligations and your needs.',
      'Sometimes the impulse to leave is a wish to stop feeling uncomfortable. Distinguish what you cannot change from what you have been reluctant to address, and decide which deserves your attention first.',
      'Which departure would represent growth rather than a refusal to confront difficulty?',
    ],
    'nine-of-currents': [
      'Satisfaction is often quieter than anticipation. Consider one desire you have already met and spend time experiencing its actual benefits, without requiring the achievement to prove anything about your worth.',
      'A fulfilled ambition can expose the need it was intended to satisfy. Name that underlying need and consider a more direct way to meet it, without judging yourself for wanting something different now.',
      'What did you hope your achievement would allow you to feel?',
    ],
    'ten-of-currents': [
      "Belonging does not require a perfect account of the people who share your life. Notice which small repeated acts create trust, offer one of them deliberately, and accept another person's contribution without comparison.",
      'An appearance of harmony can make conflict difficult to acknowledge. Choose one tension that could be discussed safely, describe its practical effects, and seek an arrangement that honors the people rather than the image.',
      'What would make your shared life kinder beneath its outward appearance?',
    ],
    'apprentice-of-currents': [
      'Sensitivity is valuable when it allows you to notice a feeling without immediately defending against it. Try giving the feeling a form in a private piece of writing, music or visual art.',
      'Fear of ridicule can prevent an innocent impulse from ever becoming visible. Choose a protected place to express it without judgment, then decide for yourself whether anyone else needs to see it.',
      'Which tender expression have you withheld before anyone could respond?',
    ],
    'wanderer-of-currents': [
      'Romance can be an act of attention rather than a performance. Notice what someone actually enjoys, offer a specific gesture that respects their freedom, and let their response belong entirely to them.',
      "Idealization can make another person's ordinary behavior difficult to see. Compare the person or project you imagine with its repeated actions, and postpone major commitments until that difference becomes clearer.",
      'Which expectation belongs to your imagination rather than the person before you?',
    ],
    'keeper-of-currents': [
      'Compassion begins with hearing another person without making their feelings your responsibility to manage. Ask what they need, respect their answer, and remember that your own boundaries are part of the relationship.',
      "Care can become a way of postponing contact with your own feelings. Notice where another person's needs have displaced yours, and reserve a quiet period in which you owe nobody emotional reassurance.",
      'Which feeling of your own has been waiting while you listen to everybody else?',
    ],
    'elder-of-currents': [
      'Emotional maturity is not the absence of powerful feeling. Recognize what is moving through you, allow it time to settle, and choose a response that does not transfer its burden to somebody else.',
      'Composure can become a respectable disguise for emotional withdrawal. Identify a concern you have communicated only through silence, and express it directly to someone who can respond without requiring you to perform indifference.',
      'Which silence communicates less honestly than a carefully chosen sentence?',
    ],
  },
  'cosmic-rebel': {
    'eight-of-currents': [
      'Past investment does not obligate you to renew a commitment. Compare its current value with the realistic alternatives, account for your responsibilities, and make a deliberate exit plan if leaving makes sense.',
      'Escaping an annoying arrangement is not automatically a strategy for obtaining a better one. Define the problem you want solved, check whether a limited repair is possible, and compare that with leaving.',
      'What outcome would justify the cost of leaving your current arrangement?',
    ],
    'nine-of-currents': [
      'Before moving your target again, check whether you have already obtained something you wanted. Use it, enjoy it, and record why it matters instead of reflexively upgrading the requirement to something more expensive.',
      'If your reward has become another object gathering dust, the original specification may have been wrong. Identify the experience you wanted, and test an inexpensive way of getting it before ordering version two.',
      'Which reward would benefit from actual use instead of another upgrade?',
    ],
    'ten-of-currents': [
      'A functional household or chosen family is a collaborative project, not a publicity photograph. Identify one ritual that genuinely benefits the participants, share the work of maintaining it, and protect the time it requires.',
      'If everybody must pretend to enjoy the arrangement, your satisfaction survey has a design flaw. Ask a specific question about one recurring problem and change the routine based on honest answers.',
      'Which shared arrangement would improve if honest feedback became welcome?',
    ],
    'apprentice-of-currents': [
      'Curiosity about emotions can generate more useful information than an instant theory about them. Write down what surprised you, try a small creative response, and check whether the experience clarifies the feeling.',
      'You do not need to submit every first attempt to the court of public opinion. Make a private draft, evaluate whether it expresses what you intended, and choose its audience only afterward.',
      'What could you express without recruiting an audience to validate it?',
    ],
    'wanderer-of-currents': [
      'A charming proposal is not a substitute for knowing what its recipient wants. Make a concrete invitation with an easy refusal, pay attention to the answer, and stop optimizing the presentation once the message is clear.',
      'A promise should be evaluated against behavior, not the elegance of its delivery. Identify one expectation you have inferred rather than established, ask a direct question, and update your enthusiasm based on the answer.',
      'Which seductive promise needs evidence rather than a better soundtrack?',
    ],
    'keeper-of-currents': [
      'Empathy is useful when it helps you understand what another person actually needs. Ask whether they want listening, advice or practical help, and deliver only the support you have capacity to provide.',
      'If your support system relies on you being permanently available, it has a single point of failure. State when you can help, encourage other sources of support, and reserve time for your own needs.',
      'Which support commitment needs a defined scope rather than unlimited availability?',
    ],
    'elder-of-currents': [
      'A strong feeling deserves acknowledgment without being automatically promoted to decision maker. Identify the trigger, wait until you can evaluate the options, and choose a response based on consequences rather than immediate relief.',
      'Emotional suppression is not the same thing as emotional regulation. Name the concern you are concealing, communicate its practical implications, and make a specific request instead of requiring other people to decode your silence.',
      'Which feeling would become easier to manage if you communicated it plainly?',
    ],
  },
}
