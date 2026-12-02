import { identityFor } from '../cometAcademy/identityArcs'
import type { SignaturePowerId } from '../cometAcademy/specialPowers'
import { personalPartnerCast } from './personalCasts'
import type { SceneNode } from './sceneGraph'

type View = 'hero' | 'villain'
type Outcome = 'rescue' | 'evidence' | 'command'
type Voice = {
  opening: string
  pressure: string
  rescue: string
  evidence: string
  command: string
  defeat: string
}
type ChapterVoices = readonly Voice[]

const STERLING_HERO: ChapterVoices = [
  {
    opening:
      'I knew it was an emergency because the bell said so. Anyway, I put on my emergency trousers.',
    pressure:
      'There were two ways in. I was hoping there was a third way that involved lunch.',
    rescue:
      'We remembered the people, which is why I keep a list of things to remember. People is at the top, just above batteries.',
    evidence:
      'Evidence is basically homework that somebody else gets in trouble for.',
    command:
      'We had an official version of events. The unofficial version seemed to have more people in it.',
    defeat:
      'For legal reasons, I call this the first half of a win. Unfortunately the second half has not happened.',
  },
  {
    opening:
      "Science is complicated cooking where you mustn't eat the soup. I figured that out before almost anyone told me.",
    pressure:
      'The scientists made a choice sound urgent. I was ready to vote for both, which is not how two choices work.',
    rescue:
      'Opening the doors was brilliant. Doors are the main reason people on the other side of doors are on the other side.',
    evidence:
      'Incriminating files! I used to think they came from Crimea. Apparently crimes are a different thing.',
    command:
      'I wanted a clean laboratory report. Groundtruth kept asking about the bits that were not on the report.',
    defeat:
      'The scientific method involves repeating experiments. I wish ours had been a less painful experiment.',
  },
  {
    opening:
      'The brilliant thing about a crossing is you can cross it from either side. Double the options!',
    pressure:
      'Traffic lights have three colors and somehow none of them mean please stop shooting.',
    rescue:
      'Helping the medics was an excellent idea. An ambulance is like a taxi that gets very upset if you ask for the scenic route.',
    evidence:
      'We had a traffic recording. I asked if the red light could be called as a witness.',
    command:
      "I wanted to say everybody got across. Groundtruth says I shouldn't say things just because they fit on a bumper sticker.",
    defeat:
      'I did not understand the right of way. I now understand the wrong of way quite well.',
  },
  {
    opening:
      'The engineer said the transmitter was on the air. I checked underneath it. Definitely on the roof.',
    pressure:
      'I know broadcasting. I have accidentally broadcast myself ordering a sandwich to an entire board meeting.',
    rescue:
      'A warning is a very useful kind of announcement. It tells people what to do before they have to do it.',
    evidence:
      'The recording was important. I resisted the urge to add a theme song, which I consider personal growth.',
    command:
      'We had the microphone. This is not the same as everyone agreeing with us. I learned that at karaoke.',
    defeat:
      'Our broadcast was interrupted by a technical difficulty. The technical difficulty was losing.',
  },
  {
    opening:
      'Containment is putting a thing in a container. I suggested a bigger container, which was a technically different suggestion.',
    pressure:
      'I was told not to touch the reactor controls. This was difficult because every button looked extremely touchable.',
    rescue:
      'Ventilation! Very important. I have a feature for that in my trousers.',
    evidence:
      'A buried record is a record nobody wants you to find. You do not necessarily need a shovel.',
    command:
      'We had the keys. I have a lot of keys, but usually they just open things. These keys seemed to close a lot of things.',
    defeat:
      'The tunnels taught me that underground is a direction, not a strategy.',
  },
  {
    opening:
      'At last, prom. I brought a tuxedo, a spare tuxedo and a third tuxedo for emergencies involving the other two.',
    pressure:
      'I had practiced a speech. Unfortunately it was a speech for cutting a ribbon on a swimming pool.',
    rescue:
      'They said we saved the day. I checked tomorrow on my calendar and it was still there. Good news all round.',
    evidence:
      'I brought a blank notebook to write down the truth. It was reassuringly easy to carry.',
    command:
      'I thought getting the microphone meant we could sing. Apparently a microphone can be a much more serious thing.',
    defeat:
      'I had prepared a victory dance. I have reluctantly postponed the dance.',
  },
]
const STERLING_VILLAIN: ChapterVoices = [
  {
    opening:
      'I arrived with a plan, a suit and a spare plan in case the suit was the only part that worked.',
    pressure:
      'An emergency is a great opportunity to decide who is in charge. It is also an emergency, so I should probably hurry.',
    rescue:
      'People are not spare parts. Even a terrible business plan should be able to accommodate that.',
    evidence:
      'The files might make somebody very expensive to insure. I hope it is not me.',
    command:
      'It turns out issuing an order and earning obedience are very different budget categories.',
    defeat:
      'My armor warranty specifically excludes embarrassment. I am checking the fine print.',
  },
  {
    opening:
      'I offered to fund the research. Then I read the word lockdown and decided to keep the checkbook in my pocket.',
    pressure:
      'A laboratory with two bad options is what my board calls a strategic opportunity.',
    rescue:
      'Researchers are the people who do the researching. Replacing them with a press release does not work.',
    evidence:
      'I have seen the inside of a legal folder. I prefer when it contains someone else’s name.',
    command: 'Owning a room does not tell you what happened inside it.',
    defeat:
      'I am classifying the laboratory incident as an unfavorable quarterly result.',
  },
  {
    opening:
      'I had considered buying the crossing. Nobody could tell me where to put it once I owned it.',
    pressure:
      'A jammed intersection looks like a board meeting with automobiles.',
    rescue:
      'The medics made their priorities clear. Nobody asked for my business card.',
    evidence:
      'The traffic recording has more value than the traffic signal. Strange little economy we live in.',
    command: 'Control of a road is not control of the people who need it.',
    defeat:
      'I would like to appeal the road’s decision. Apparently the road has no appeals department.',
  },
  {
    opening:
      'I had once bought airtime. I did not know the air came with a roof attached.',
    pressure:
      'There is a difference between a public announcement and a public threat. Our reputation could use the distinction.',
    rescue:
      'A warning is bad advertising for disaster and rather good advertising for survival.',
    evidence:
      'Recordings are awkward. You can put the microphone away, but not the things it heard.',
    command:
      'Owning the loudest voice does not mean we own everybody’s opinion.',
    defeat:
      'I am cancelling the press conference on account of having nothing impressive to announce.',
  },
  {
    opening:
      'The underground facility looked like something my company would build and then decline to discuss.',
    pressure:
      'I wanted to know who owned the valves. It seemed rather more urgent to know what they controlled.',
    rescue: 'People should not have to sign a release form to breathe.',
    evidence:
      'The records were a reminder that a seal is not a confidentiality agreement.',
    command:
      'Having the keys is satisfying until somebody asks who is locked up.',
    defeat: 'We cannot call that an expansion into the underground market.',
  },
  {
    opening:
      'My tuxedo has a pocket for an emergency contract. Rebar asked why. I said emergencies are unpredictable.',
    pressure:
      'The ballroom was the wrong place to settle a hostile takeover. Even I knew that, eventually.',
    rescue: 'A room full of people is not an asset to be liquidated.',
    evidence:
      'The record is more permanent than the expensive suit. That was a disappointing lesson in tailoring.',
    command:
      'The microphone was power, not applause. I had to learn the distinction.',
    defeat: 'This was not the sort of prom that makes a good annual report.',
  },
]
const GROUNDTRUTH_HERO: ChapterVoices = [
  {
    opening:
      'The bell was an alarm. The useful question was who locked the doors.',
    pressure: 'We had two approaches, not two versions of the truth.',
    rescue:
      'The people mattered before anyone could put their testimony on record.',
    evidence:
      'A record is a start. It is not a substitute for the people who lived through it.',
    command: 'A clear corridor does not make a clear conscience.',
    defeat:
      'The attempt failed. Start with that, or the next attempt will repeat it.',
  },
  {
    opening:
      'A laboratory is a workplace. The shutters mattered because people were behind them.',
    pressure:
      'The choice concerned lives and evidence. Neither was an abstraction.',
    rescue:
      'A rescue is not a press release. The researchers deserve to be heard in their own words.',
    evidence:
      'The files can establish responsibility. They cannot tell us what every witness felt.',
    command: 'The official account will need more than the word secured.',
    defeat: 'The shutters did not care how noble our intentions were.',
  },
  {
    opening:
      'A crossing belongs to the people who cross it, not to the force that occupies it.',
    pressure:
      'Every minute spent arguing costs the people waiting at the barriers.',
    rescue:
      'The medics knew the city as a collection of people, not territory.',
    evidence:
      'The signal trace establishes a mechanism. The people establish the cost.',
    command: 'A quiet road is not proof that everyone got home.',
    defeat:
      'The result tells us the route was wrong. It does not make the people less worth reaching.',
  },
  {
    opening:
      'A warning and an order to obey are not the same thing. Listen before you celebrate a microphone.',
    pressure: 'A transmitter amplifies a voice, not its honesty.',
    rescue: 'A warning gives people a choice. That is why it matters.',
    evidence:
      'Keep the recording. Memory is useful, but corroboration is better.',
    command: 'Silence can be imposed. Do not confuse it with agreement.',
    defeat: 'There will be no victory speech from me. We did not earn one.',
  },
  {
    opening:
      'Containment sounds neutral until someone decides who is inside it.',
    pressure:
      'The valves and the records both matter. A decision has to account for the people in the tunnels.',
    rescue:
      'Permission to breathe was never something we should have been able to grant.',
    evidence:
      'A buried account can explain a great deal without excusing anything.',
    command:
      'The people with the keys have a particular responsibility. They rarely mention it themselves.',
    defeat: 'The failed operation belongs in the record too.',
  },
  {
    opening:
      'Prom was supposed to be a celebration. Nobody came to be an argument about authority.',
    pressure: 'Let the people in the room decide what their graduation means.',
    rescue:
      'An open door is a more valuable achievement than a standing ovation.',
    evidence:
      'History is not the property of whoever stands nearest the microphone.',
    command: 'The power to give orders is not the right to give them.',
    defeat: 'We lost. It matters what we choose to do with that fact.',
  },
]
const GROUNDTRUTH_VILLAIN: ChapterVoices = [
  {
    opening:
      'I signed on to learn who owned the alarm. Loyalty does not oblige me to swallow the official story.',
    pressure:
      'If my employer wants blind obedience, they have hired the wrong witness.',
    rescue:
      'We made a decision that valued the people. I will not let anyone recast it as mere tactical convenience.',
    evidence: 'Evidence is leverage, but leverage does not authorize a lie.',
    command:
      'A command is a claim about authority. I keep the claims as well as their consequences.',
    defeat: 'Our side failed. I have no interest in falsifying the minutes.',
  },
  {
    opening:
      'I have read enough sealed files to distrust a laboratory that seals its people along with them.',
    pressure: 'Our mandate is not the whole moral universe.',
    rescue: 'The researchers were not collateral on a balance sheet.',
    evidence:
      'I will keep a copy of the files even if our side dislikes what they say.',
    command: 'Who benefits from the official account? Begin there.',
    defeat:
      'The loss is part of the account. Burying it would be a second failure.',
  },
  {
    opening:
      'The crossing offered an elegant way to exercise control. Elegance was not the reason to exercise it.',
    pressure:
      'A traffic light is an instruction. The people obeying it are not property.',
    rescue: 'Medical assistance is not surrender. I insist on the distinction.',
    evidence: 'The recording may incriminate an ally. It remains evidence.',
    command:
      'Control of an intersection is a temporary thing. The damage to trust may not be.',
    defeat:
      'Our control of the crossing proved inadequate. Record the cost, not the excuse.',
  },
  {
    opening:
      'I agreed to help acquire a transmitter. I did not agree that our voice was the only one worth hearing.',
    pressure: 'Every side has a justification. Only some survive scrutiny.',
    rescue:
      'The warning was a choice, not a renunciation of everything else we believe.',
    evidence:
      'An incriminating recording does not change its meaning depending on who possesses it.',
    command:
      'We acquired a means of speaking. I will remember the people it prevented from speaking.',
    defeat: 'Our signal failed. The facts have not gone away.',
  },
  {
    opening: 'A sealed chamber is a terrible place to hide a moral argument.',
    pressure: 'I am loyal to a person, not to every lock they might close.',
    rescue: 'Air is not a reward for compliance.',
    evidence:
      'The records belong in the account even if they weaken our claim to authority.',
    command:
      'Our keys carried obligations. We should not pretend they were ornaments.',
    defeat:
      'The breach defeated us. There is nothing shameful about recording it accurately.',
  },
  {
    opening:
      'I came to prom as a witness to our ambitions. That is not the same as an endorsement.',
    pressure: 'We can claim the room, but not the thoughts of everyone in it.',
    rescue: 'Our allegiance did not prevent us from valuing an exit.',
    evidence: 'The record must survive every side’s attempt to own it.',
    command:
      'I can tell you who held the microphone. I cannot tell you that everyone consented.',
    defeat: 'We lost the confrontation. Let that remain a fact, not a grudge.',
  },
]

export type StorytellerRelationship =
  | 'unmet'
  | 'platonic'
  | 'interested'
  | 'reciprocated'
  | 'partnered'
  | 'declined'
  | 'separated'
  | 'non-monogamous'

export type StorytellerRelationshipContext = {
  partner: SignaturePowerId
  relationship: StorytellerRelationship
  source?: 'player-conversation' | 'partner-refusal' | 'agreement-ended'
}

const RELATIONSHIP_TESTIMONY: Record<
  'tech-birthright' | 'psychic-earth',
  Record<StorytellerRelationship, string>
> = {
  'tech-birthright': {
    unmet:
      'I had not met them yet. I had already rehearsed a very impressive introduction, which was not an introduction to anybody.',
    platonic:
      'We were friends. I was proud of that, even if friendship did not come with a matching set of armor.',
    interested:
      'I rather hoped there might be a date. I was careful not to put one in both our calendars before asking.',
    reciprocated:
      'We both wanted to see where this might go. I suggested a map. Apparently that was not the kind of where.',
    partnered:
      'Being together did not mean agreeing about everything. Otherwise we could have saved a lot of money on radios.',
    declined:
      'They said no to dating. That is a very short word, and even I know exactly what it means.',
    separated:
      'We were no longer together. I could still respect their decisions without trying to make that a reason to get back together.',
    'non-monogamous':
      'Everyone had agreed to the arrangement. I remembered that agreement was something each person gave, not something one person could issue to the whole group.',
  },
  'psychic-earth': {
    unmet:
      'We had not met at that point. I will not turn a later familiarity into evidence of an earlier connection.',
    platonic:
      'Our friendship was not a lesser version of a romance. It had its own obligations and pleasures.',
    interested:
      'I knew what I hoped for. I did not yet know what the other person wanted, and I owed them the freedom to tell me.',
    reciprocated:
      'We had admitted a mutual interest. An invitation to discover something is not a promise that it must become something.',
    partnered:
      'We were together. Affection did not relieve me of the duty to question their decisions, or them of the right to question mine.',
    declined:
      'They declined the invitation. There was nothing ambiguous about that answer and no debt created by it.',
    separated:
      'The relationship had ended. I could remember it without treating the memory as permission to resume it.',
    'non-monogamous':
      'The agreement was freely made by everyone involved. None of us was entitled to turn another person’s consent into an unlimited authorization.',
  },
}

export function storytellerRelationshipTestimony(
  lead: string,
  chosen: unknown,
  context?: StorytellerRelationshipContext,
): string {
  if (!context || context.partner !== chosen) return ''
  const cast = personalPartnerCast(lead, chosen)
  if (!cast || cast.allies[0] !== context.partner) return ''
  if (
    context.partner !== 'tech-birthright' &&
    context.partner !== 'psychic-earth'
  )
    return ''
  if (
    context.relationship === 'interested' &&
    context.source === 'player-conversation'
  )
    return context.partner === 'tech-birthright'
      ? 'We had a conversation about feelings. I did not put a date in both calendars. That takes two calendars and two yeses.'
      : 'We spoke about feelings, not an agreement. I asked for time; neither of us owed the other an answer before we were ready.'
  if (
    context.source === 'partner-refusal' &&
    context.relationship === 'declined'
  )
    return context.partner === 'tech-birthright'
      ? 'I said no to a date. A remarkably short word for something that deserves a complete answer.'
      : 'I declined the invitation. I do not owe a romance in exchange for a partnership.'
  if (
    context.source === 'agreement-ended' &&
    context.relationship === 'separated'
  )
    return context.partner === 'tech-birthright'
      ? 'We cancelled the date, not the entire calendar. There were still other things we could choose to do.'
      : 'Our agreement to explore dating ended. We were each free to withdraw it.'
  const table = RELATIONSHIP_TESTIMONY[context.partner]
  return Object.hasOwn(table, context.relationship)
    ? table[context.relationship]
    : ''
}

export type StorytellerBeat = 'opening' | 'pressure' | Outcome | 'defeat'
export type StorytellerLine = {
  signature: SignaturePowerId
  speaker: string
  role: 'sidekick' | 'henchman'
  text: string
}

export function crossfireStorytellers(
  lead: string,
  partner: unknown,
  perspective: string,
  chapter: number,
  beat: StorytellerBeat,
  context?: StorytellerRelationshipContext,
): StorytellerLine[] {
  if (
    lead !== 'alien-earth' ||
    (perspective !== 'hero' && perspective !== 'villain')
  )
    return []
  const cast = personalPartnerCast(lead, partner)
  if (!cast) return []
  const opposite: View = perspective === 'hero' ? 'villain' : 'hero'
  const line = (
    signature: SignaturePowerId,
    view: View,
    allied: boolean,
  ): StorytellerLine | null => {
    const table =
      signature === 'tech-birthright'
        ? view === 'hero'
          ? STERLING_HERO
          : STERLING_VILLAIN
        : view === 'hero'
          ? GROUNDTRUTH_HERO
          : GROUNDTRUTH_VILLAIN
    const authored = table[chapter]?.[beat]
    if (!authored) return null
    const text =
      beat === 'defeat' && !allied
        ? signature === 'tech-birthright'
          ? 'The other patrol lost. I wanted to put that on a trophy, but it seemed a bit rude.'
          : 'The other patrol failed. That is not proof that our side was right.'
        : authored
    return {
      signature,
      speaker: identityFor(signature).hero.alias,
      role: view === 'hero' ? 'sidekick' : 'henchman',
      text:
        allied && beat === 'opening'
          ? [text, storytellerRelationshipTestimony(lead, partner, context)]
              .filter(Boolean)
              .join(' ')
          : text,
    }
  }
  const ally = line(cast.allies[0], perspective, true)
  const rival = line(cast.rivals[1], opposite, false)
  if (!ally || !rival) return []
  // The opposing heroic idiot tells the villain/Groundtruth run.
  return perspective === 'villain' && rival.signature === 'tech-birthright'
    ? [rival, ally]
    : [ally, rival]
}

export function storytellerSceneNodes(
  lines: readonly StorytellerLine[],
): SceneNode[] {
  return lines.map((line, index) => ({
    id: 'storyteller-' + index,
    speaker: line.signature,
    role: line.role,
    emotion: 'neutral',
    camera: 'close',
    text: line.text,
    next: null,
  }))
}

export function storytellerAccount(lines: readonly StorytellerLine[]): string {
  return lines.map((line) => line.speaker + ': “' + line.text + '”').join(' ')
}

const FINALE_TESTIMONY = {
  'tech-birthright': {
    sidekick: [
      'I thought a graduation procession was when everybody followed the same person. Watching those people help each other was much better than a procession.',
      'The recording survived. I put it in a folder marked DO NOT EAT, because I am very serious about preserving evidence.',
      'We still had questions. I wrote mine down in pencil, which is a pen that lets you change your mind.',
      'The person with the microphone had won the room. I would have preferred a little less winning and a great deal more room.',
    ],
    henchman: [
      'A city that organizes its own rescue is a terrible investment for someone selling protection. Perhaps that is the point.',
      'The evidence outlasted every expensive attempt to suppress it. Nobody can invoice the truth into silence.',
      'There is a distinction between an open exit and a settled dispute. We have not bought ourselves the latter.',
      'I have learned how much power a microphone can purchase. I am less sure what that power is worth.',
    ],
  },
  'psychic-earth': {
    sidekick: [
      'The people who received help became the people giving it. That is the part of the record I want the city to keep.',
      'The testimony stands. Let the people who survived speak for themselves.',
      'The doors are open. The questions remain. Do not mistake the first fact for an answer to the second.',
      'The room was secured. Consent was not established. I have recorded both facts.',
    ],
    henchman: [
      'The district networks acted without awaiting orders. Whatever our side intended, that independence is worth preserving.',
      'The evidence is public. Neither our side nor its opponent should be permitted to edit it.',
      'Some people escaped and some questions remain unanswered. I refuse to omit either from the account.',
      'The authority of the person holding the microphone is precisely what the record must question next.',
    ],
  },
} as const

export function crossfireStorytellerFinale(
  lead: string,
  partner: unknown,
  perspective: string,
  ending: number,
  context?: StorytellerRelationshipContext,
): StorytellerLine[] {
  if (!Number.isInteger(ending) || ending < 0 || ending > 3) return []
  return crossfireStorytellers(
    lead,
    partner,
    perspective,
    5,
    'opening',
  ).flatMap((line) => {
    const table =
      FINALE_TESTIMONY[line.signature as keyof typeof FINALE_TESTIMONY]
    const text = table?.[line.role][ending]
    const bond =
      line.signature === partner
        ? storytellerRelationshipTestimony(lead, partner, context)
        : ''
    return text
      ? [{ ...line, text: [text, bond].filter(Boolean).join(' ') }]
      : []
  })
}
