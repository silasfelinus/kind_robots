import type { OracleReaderId } from '../oracle/types'

type ReaderWorld = {
  theme: string
  title: string
  kicker: string
  invitation: string
  description: string
}

export const TAROT_READER_WORLDS: Record<OracleReaderId, ReaderWorld> = {
  kind: {
    theme: 'kind-tarot',
    title: 'Kind Tarot',
    kicker: 'A moment for yourself',
    invitation: 'Find your corner of the stars',
    description:
      'A gentle space to be curious, find perspective and carry a little kindness into your day.',
  },
  'celestine': {
    theme: 'tarot-dawn',
    title: 'The Dawn Observatory',
    kicker: 'A brighter horizon',
    invitation: 'Follow the light',
    description: 'A fresh perspective, a little wonder, and a sky full of possibility.',
  },
  'sprocket': {
    theme: 'tarot-cabaret',
    title: 'The Midnight Cabaret',
    kicker: 'Tonight's headliner',
    invitation: 'Pick an act',
    description: 'The cards have spoken. The microphone is still on.',
  },
  'nocturne': {
    theme: 'tarot-archive',
    title: 'The Moonlit Archive',
    kicker: 'Enter the quiet',
    invitation: 'Explore the archive',
    description: 'Find a little clarity in the places light does not reach.',
  },
  'cosmic-rebel': {
    theme: 'tarot-pirate',
    title: 'Pirate Signal',
    kicker: 'Incoming transmission',
    invitation: 'Choose your frequency',
    description: 'Question the script. Tune in to the improbable.',
  },
}

export function readerWorldArtKey(reader: OracleReaderId, key: string) {
  if (reader === 'kind') return key
  if (key.startsWith('spreads-')) return `${reader}-scenes-readings`
  return `${reader}-${key}`
}

export function readerWorldArtSrc(
  art: Readonly<Record<string, string>>,
  reader: OracleReaderId,
  key: string,
  kindFallback = '',
  readerPortrait = '',
): string {
  return (
    art[readerWorldArtKey(reader, key)] ||
    (reader === 'kind'
      ? kindFallback
      : key === 'scenes-hero'
        ? readerPortrait
        : '')
  )
}
