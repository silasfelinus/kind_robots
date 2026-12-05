import { chooseLetter, LETTER_CHOICES, letterArchiveEcho } from './earthLetters'
import { letterProgressFromEarthChoices } from './earthLetterBinding'
import {
  replayTrainEncounters,
  TRAIN_CHOICES,
  trainConsequences,
} from './lastTrain'
import type { EarthReality } from './earthAct'

type LetterScene = keyof typeof LETTER_CHOICES
type TrainScene = keyof typeof TRAIN_CHOICES
type PacketScene = LetterScene | TrainScene

type Packet = {
  world: EarthReality
  key: string
  scene: PacketScene
  title: string
  opening: string
  choices: readonly {
    id: string
    label: string
    outcome: string
    image: string
  }[]
}

export function earthPacketArtPath(scene: PacketScene): string {
  return '/images/memory-dungeon/earth-packets/' + scene.toLowerCase() + '.webp'
}

export function earthPacketChoiceArtPath(choiceId: string): string {
  return (
    '/images/memory-dungeon/earth-packets/choices/' +
    choiceId.replaceAll('.', '-') +
    '.webp'
  )
}

function choices(
  ids: readonly string[],
  text: readonly (readonly [string, string])[],
) {
  return ids.map((id, index) => ({
    id,
    label: text[index]![0],
    outcome: text[index]![1],
    image: earthPacketChoiceArtPath(id),
  }))
}

// Optional second encounters at existing compatible locations. Never replace a
// primary map encounter, its saved choice IDs, photograph or exit.
export const EARTH_PACKETS: readonly Packet[] = [
  {
    world: 'e03',
    key: '2,1',
    scene: 'e03Door',
    title: 'The Door With a Red Handle',
    opening:
      'The last train has stopped. A conductor grips the emergency release while a teenager with a bleeding hand waits for their guardian beyond the doors. Opening them without authorization may cost the conductor their job.',
    choices: choices(TRAIN_CHOICES.e03Door, [
      [
        'Help pull the release',
        'The teenager reaches their guardian. You give a truthful statement and receive a brass transit token.',
      ],
      [
        'Stay and call for help',
        'You improvise a bandage and keep the teenager talking. The conductor gives you an annotated route slip.',
      ],
      [
        'Point out the medical kit and leave',
        'The conductor chooses independently. You do not learn what they decided.',
      ],
    ]),
  },
  {
    world: 'e03',
    key: '4,1',
    scene: 'e03Timetable',
    title: 'The Timetable That Wasn’t Printed',
    opening:
      'A passenger offers a folded timetable whose margins record the riders who wait for one another. They ask if the conductor should see it.',
    choices: choices(TRAIN_CHOICES.e03Timetable, [
      [
        'Share a copy with consent',
        'The conductor arranges a last-car check; passengers’ routines become easier to surveil.',
      ],
      [
        'Return the original',
        'Their trust network remains private, but coordination stays fragile.',
      ],
      [
        'Redact names with consent',
        'The meeting points survive without individual names. The map is less precise.',
      ],
    ]),
  },
  {
    world: 'e04',
    key: '2,1',
    scene: 'e04Platform',
    title: 'Platform Zero',
    opening:
      'There are no tracks. A red handle floats in the air, and announcements speak in the voices of people Morrow once disappointed.',
    choices: choices(TRAIN_CHOICES.e04Platform, [
      [
        'Pull the handle',
        'A corridor opens toward living witnesses. You recover an echo fragment.',
      ],
      [
        'Listen between announcements',
        'A breathing voice leads you out. You recover an echo fragment.',
      ],
      [
        'Take the maintenance stairs',
        'You leave the mechanism untouched. The announcements sound less certain.',
      ],
    ]),
  },
  {
    world: 'e04',
    key: '4,1',
    scene: 'e04Carriage',
    title: 'The Carriage of Empty Coats',
    opening:
      'A faceless inspector demands that Morrow read the names pinned inside empty coats. A coat is not proof of a person.',
    choices: choices(TRAIN_CHOICES.e04Carriage, [
      [
        'Read only consenting passengers’ names',
        'Only the coats belonging to present passengers fall still.',
      ],
      [
        'Describe safe exits and meeting points',
        'The carriage finds its way out without a roll call.',
      ],
      [
        'Decline and prop the door open',
        'Anyone may leave without being named. The inspector stamps an empty ticket.',
      ],
    ]),
  },
  {
    world: 'e03',
    key: '7,6',
    scene: 'e03Letter',
    title: 'The Envelope With No Address',
    opening:
      'An unplugged dryer coughs up a sealed envelope in Rowan’s handwriting. Its name has been rubbed away. Nobody else seems surprised.',
    choices: choices(LETTER_CHOICES.e03Letter, [
      [
        'Leave it in lost property',
        'You have given a stranger a chance to decide.',
      ],
      [
        'Ask for temporary custody',
        'A delay is not an answer, but it can be a kindness.',
      ],
      [
        'Photograph the sealed envelope',
        'Proof can protect someone. It can also follow them.',
      ],
    ]),
  },
  {
    world: 'e03',
    key: '2,3',
    scene: 'e03Witness',
    title: 'The Research Assistant’s Question',
    opening:
      'Outside the library, a student recognizes Rowan and holds out a broken lab keycard. They ask why he stopped answering.',
    choices: choices(LETTER_CHOICES.e03Witness, [
      [
        'Ask what they needed answered',
        'A grievance becomes a question someone might answer.',
      ],
      [
        'Refuse to speak for Rowan',
        'You kept your boundary. They still have theirs to carry.',
      ],
      [
        'Suggest keeping an independent record',
        'You offered a method, not ownership of their story.',
      ],
    ]),
  },
  {
    world: 'e04',
    key: '7,6',
    scene: 'e04Archive',
    title: 'The Filing Cabinet That Breathes',
    opening:
      'An archive cabinet stands beside the shelter’s dryers. Its drawers open on the inhale. It remembers the envelope without revealing its contents.',
    choices: choices(LETTER_CHOICES.e04Archive, [
      [
        'Open the drawers toward the street',
        'You cannot choose where every page lands.',
      ],
      ['Seal the cabinet', 'Silence is not the same as safety.'],
      [
        'Annotate the uncertain record',
        'Doubt has become a door, not a verdict.',
      ],
    ]),
  },
  {
    world: 'e04',
    key: '2,3',
    scene: 'e04Return',
    title: 'The Door Marked Return to Sender',
    opening:
      'Behind a door in the library corridor, somebody rehearses Rowan’s voice. They keep getting the laugh wrong.',
    choices: choices(LETTER_CHOICES.e04Return, [
      [
        'Offer them their own voice',
        'You offered an exit without demanding a confession.',
      ],
      [
        'Pass the door without opening it',
        'Not every threshold belongs to you.',
      ],
      ['Wait while they decide', 'Witnessing is a promise with an end.'],
    ]),
  },
]

export function earthPacketAt(world: string, key: string): Packet | undefined {
  return EARTH_PACKETS.find(
    (packet) => packet.world === world && packet.key === key,
  )
}

export function earthPacketLedgers(
  day: Readonly<Record<string, string>>,
  night: Readonly<Record<string, string>>,
  legacyDay: Readonly<Record<string, string>> = {},
  legacyNight: Readonly<Record<string, string>> = {},
) {
  const legacy = letterProgressFromEarthChoices(legacyDay, legacyNight)
  let letters = { ...legacy, decisions: { ...legacy.decisions } }
  const train: Parameters<typeof replayTrainEncounters>[0][number][] = []
  for (const packet of EARTH_PACKETS) {
    const choice = (packet.world === 'e03' ? day : night)[packet.scene]
    if (!choice || !packet.choices.some((item) => item.id === choice)) continue
    if (Object.hasOwn(LETTER_CHOICES, packet.scene)) {
      const scene = packet.scene as LetterScene
      // Explicit packet decisions take precedence over the old library proxy.
      const { [scene]: _previous, ...decisions } = letters.decisions
      letters = chooseLetter({ ...letters, decisions }, scene, choice)
    } else {
      train.push({
        world: packet.world,
        scene: packet.scene as TrainScene,
        choice,
      })
    }
  }
  return { letters, train: replayTrainEncounters(train) }
}

export function earthPacketEcho(
  scene: PacketScene,
  ledgers: ReturnType<typeof earthPacketLedgers>,
): string {
  const effects = trainConsequences(ledgers.train)
  if (scene === 'e04Archive') return letterArchiveEcho(ledgers.letters)
  if (scene === 'e03Timetable') {
    if (effects.trainDoor === 'opened')
      return 'The passenger recognizes you from the emergency statement.'
    if (effects.trainDoor === 'held')
      return 'The passenger thanks you for staying.'
    if (effects.trainDoor === 'delegated')
      return 'The passenger asks whether you have ridden this line before.'
  }
  if (scene === 'e04Platform') {
    if (effects.trainDoor === 'opened')
      return 'The conductor’s earlier statement is audible beyond the handle.'
    if (effects.trainWitness === 'private')
      return 'The teenager’s steady counting threads through the noise.'
    return 'Somewhere beyond the announcements, a living passenger is walking.'
  }
  if (scene === 'e04Carriage') {
    if (effects.trainLedger === 'shared')
      return 'The inspector offers a list of every rider. You do not need to read it.'
    if (effects.trainLedger === 'redacted')
      return 'The earlier meeting points look familiar.'
    if (effects.trainLedger === 'returned')
      return 'A folded timetable waits beneath the door, unread.'
  }
  return ''
}
