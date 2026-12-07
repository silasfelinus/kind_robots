import { promArt } from '../cometAcademy/artManifest'
import type { SfEventArtKey } from './art'
import type { SfAttributeId } from './deck'
import type { SfPlayRoleId } from './effects'

export type SfEventKind = 'training' | 'recruit' | 'media' | 'market'

export interface SfEvent {
  id: string
  kind: SfEventKind
  title: string
  text: string
  attribute: SfAttributeId
  art: string | null
  role: SfPlayRoleId | null
}

export const SF_EVENT_KIND_NAMES: Record<SfEventKind, string> = {
  training: 'Training',
  recruit: 'Role draw',
  media: 'Media',
  market: 'Market',
}

const event = (
  id: string,
  kind: SfEventKind,
  title: string,
  text: string,
  attribute: SfAttributeId,
  art: string,
  role: SfPlayRoleId | null = null,
): SfEvent => ({
  id,
  kind,
  title,
  text,
  attribute,
  art: promArt(art),
  role,
})

export const SF_EVENT_DECK: SfEvent[] = [
  event(
    'train-strength-1',
    'training',
    'Demolition Practice',
    'A condemned parking garage and a permit to knock it down.',
    'strength',
    'origins/mutant',
  ),
  event(
    'train-strength-2',
    'training',
    'The Boulder Relay',
    'Carry it up the hill. Carry it back.',
    'strength',
    'affinities/earth',
  ),
  event(
    'train-strength-3',
    'training',
    'Sparring Partner',
    'Your partner hits harder than you. That is the point.',
    'strength',
    'students/mara-positive',
  ),
  event(
    'train-psychic-1',
    'training',
    'The Quiet Room',
    "An hour in a room with no sound but other people's thoughts.",
    'psychic',
    'origins/psychic',
  ),
  event(
    'train-psychic-2',
    'training',
    'Chess Against the Future',
    'Your opponent already knows your next move. Learn theirs.',
    'psychic',
    'affinities/discipline',
  ),
  event(
    'train-psychic-3',
    'training',
    'Staring Contest',
    'First one to blink has their mind read.',
    'psychic',
    'students/veda-neutral',
  ),
  event(
    'train-magic-1',
    'training',
    'Night Class in the Stacks',
    'The restricted shelf is open, and it is reading you back.',
    'magic',
    'origins/magic',
  ),
  event(
    'train-magic-2',
    'training',
    'Candle Drills',
    'Light it, snuff it and light it again, without touching it.',
    'magic',
    'affinities/fire',
  ),
  event(
    'train-magic-3',
    'training',
    'The Borrowed Grimoire',
    'It is overdue, annotated and slightly warm.',
    'magic',
    'students/nix-neutral',
  ),
  event(
    'train-intellect-1',
    'training',
    'All-Nighter in the Lab',
    'Build something that works before the coffee runs out.',
    'intellect',
    'origins/tech',
  ),
  event(
    'train-intellect-2',
    'training',
    'The Unsolved Blackboard',
    'Somebody left a proof half finished. Nobody has slept since.',
    'intellect',
    'affinities/genius',
  ),
  event(
    'train-intellect-3',
    'training',
    'Study Group',
    'Four people, one whiteboard and no agreement.',
    'intellect',
    'students/tessel-positive',
  ),
  event(
    'train-agility-1',
    'training',
    'Rooftop Run',
    'Twelve rooftops, eleven gaps and one stopwatch.',
    'agility',
    'origins/alien',
  ),
  event(
    'train-agility-2',
    'training',
    'Wind Tunnel',
    'Stay on your feet. Then stay on one foot.',
    'agility',
    'affinities/air',
  ),
  event(
    'train-agility-3',
    'training',
    'Tag, at Altitude',
    'You are it. The court is the skyline.',
    'agility',
    'students/drift-positive',
  ),
  event(
    'train-rizz-1',
    'training',
    'Media Training',
    'Three hours of smiling at a camera that asks rude questions.',
    'rizz',
    'affinities/social',
  ),
  event(
    'train-rizz-2',
    'training',
    'Gala Season',
    'Learn which fork to use and whose hand to shake.',
    'rizz',
    'affinities/birthright',
  ),
  event(
    'train-rizz-3',
    'training',
    'Open Mic Night',
    'Five minutes, a hostile room and a broken microphone.',
    'rizz',
    'students/sol-positive',
  ),
  event(
    'recruit-sidekick-1',
    'recruit',
    'Sidekick Auditions',
    'A line around the block, and every one of them brought a costume.',
    'rizz',
    'prom-of-doom/ct-d29-the-guest-list-open-doors-success',
    'sidekick',
  ),
  event(
    'recruit-sidekick-2',
    'recruit',
    'Someone Followed You Home',
    'They saw everything, they want in, and they are surprisingly useful.',
    'agility',
    'prom-of-doom/ct-d29-the-guest-list-steal-access-success',
    'sidekick',
  ),
  event(
    'recruit-sidekick-3',
    'recruit',
    'Intern Fair',
    'Unpaid, overqualified and very keen.',
    'intellect',
    'prom-of-doom/ct-d29-the-guest-list-private-guard-success',
    'sidekick',
  ),
  event(
    'recruit-love-1',
    'recruit',
    'Meet-Cute',
    'You both reached for the same falling civilian.',
    'rizz',
    'prom-of-doom/ct-prom-d29-ballroom-doors',
    'love',
  ),
  event(
    'recruit-love-2',
    'recruit',
    'The Last Dance',
    'One song left, and somebody is walking over.',
    'psychic',
    'prom-of-doom/ct-prom-finale-empty-orchestra',
    'love',
  ),
  event(
    'recruit-love-3',
    'recruit',
    'The Last Boat Home',
    'Two people, one seat and a long crossing.',
    'magic',
    'prom-of-doom/ct-prom-finale-last-boat',
    'love',
  ),
  event(
    'recruit-nemesis-1',
    'recruit',
    'A Nemesis Is Born',
    'You embarrassed someone in public. They took it personally.',
    'strength',
    'prom-of-doom/ct-prom-finale-iron-corsage',
    'nemesis',
  ),
  event(
    'recruit-nemesis-2',
    'recruit',
    'An Old Friend Returns',
    'Same smile, new costume, and a list with your name on it.',
    'intellect',
    'prom-of-doom/ct-prom-finale-a-thousand-keys',
    'nemesis',
  ),
  event(
    'recruit-nemesis-3',
    'recruit',
    'Rival at the Gates',
    'They want everything you have, and they brought a theme.',
    'agility',
    'prom-of-doom/ct-d30-prom-of-doom-destroy-antenna-success',
    'nemesis',
  ),
  event(
    'media-front-page',
    'media',
    'Front Page',
    'A photographer was there at exactly the right second.',
    'rizz',
    'endings/the-rescue-that-counted',
  ),
  event(
    'media-late-night',
    'media',
    'Late Night Sofa',
    'Seven minutes with a host who is hoping you slip.',
    'rizz',
    'endings/the-shield-changes-hands',
  ),
  event(
    'media-awards',
    'media',
    'Award Season',
    "A statuette, a speech and a camera on your rival's face.",
    'rizz',
    'endings/honors-in-the-prom-simulation',
  ),
  event(
    'media-viral',
    'media',
    'Viral Clip',
    'Eleven seconds of you doing the impossible, on every screen in town.',
    'agility',
    'endings/master-of-the-simulation',
  ),
  event(
    'media-telethon',
    'media',
    'Charity Telethon',
    'Lift the car, hold the smile and read out the number.',
    'strength',
    'endings/an-unexpected-reboot',
  ),
  event(
    'media-tell-all',
    'media',
    'The Tell-All Interview',
    'They will ask about the thing. Decide what the thing is.',
    'psychic',
    'endings/the-transmitter-goes-dark',
  ),
  event(
    'market-gadgets',
    'market',
    'Gadget Market',
    'A back room full of things that hum.',
    'intellect',
    'origins/accident',
  ),
  event(
    'market-sponsor',
    'market',
    'Sponsorship Deal',
    'Wear the logo. Take the money.',
    'rizz',
    'endings/the-price-of-a-single-switch',
  ),
  event(
    'market-salvage',
    'market',
    'Salvage Rights',
    'Something big fell out of the sky last night.',
    'strength',
    'endings/the-broken-grid',
  ),
  event(
    'market-charms',
    'market',
    'The Charm Dealer',
    'Small protections, sold by weight.',
    'magic',
    'affinities/water',
  ),
  event(
    'market-refund',
    'market',
    "The Registrar's Refund",
    'A clerical error in your favor. Do not ask whose error.',
    'psychic',
    'villains/null-registrar-portrait',
  ),
]

export function sfEvent(id: string): SfEvent | undefined {
  return SF_EVENT_DECK.find((entry) => entry.id === id)
}

export function sfEventPlate(event: SfEvent): SfEventArtKey {
  switch (event.kind) {
    case 'training':
      return `event-train-${event.attribute}`
    case 'recruit':
      return event.role === 'love'
        ? 'event-recruit-love'
        : event.role === 'nemesis'
          ? 'event-recruit-nemesis'
          : 'event-recruit-sidekick'
    case 'media':
      return event.id === 'media-late-night' || event.id === 'media-tell-all'
        ? 'event-media-sofa'
        : 'event-media-press'
    case 'market':
      return event.id === 'market-sponsor' || event.id === 'market-refund'
        ? 'event-market-sponsor'
        : 'event-market-gadgets'
  }
}

export function sfMatchCardPlate(id: string): SfEventArtKey | null {
  if (id === 'scheme') return 'event-scheme'
  if (id === 'finale') return 'event-finale'
  if (!id.startsWith('event:')) return null
  const event = sfEvent(id.slice('event:'.length))
  return event ? sfEventPlate(event) : null
}
