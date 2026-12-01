// /utils/slimeCity/radio/stations.ts

export type RadioStation = {
  id: string
  dial: string
  name: string
  crew: string | null
  host: string
  tagline: string
  sound: string
}

export const RADIO_STATIONS: RadioStation[] = [
  {
    id: 'kslm',
    dial: '66.6 FM',
    name: 'KSLM The Ooze',
    crew: null,
    host: 'mother-static',
    tagline: 'Rock and roll from the bottom of the gutter.',
    sound:
      'The city-wide rock station: Bloodfairy singles, crew anthems, news at the top of the hour.',
  },
  {
    id: 'big-top',
    dial: '101.1 pirate',
    name: 'Big Top Pirate FM',
    crew: 'riot',
    host: 'saint-kaboom',
    tagline: 'Unlicensed, uninsured, unforgettable.',
    sound:
      'ANARKISS broadcasting from inside the tent: the full soundtrack of the rock opera The Beautiful Catastrophe.',
  },
  {
    id: 'the-ledger',
    dial: '1313 AM',
    name: 'WMEAT The Ledger',
    crew: 'exchange',
    host: 'auditor-gilt',
    tagline: 'The contract is older than the city. So is the playlist.',
    sound:
      'What the meat market listens to: industrial hymns, candlelit dirges, Meat futures and sponsored sermons.',
  },
  {
    id: 'dead-air',
    dial: '0.0',
    name: 'Undertow Frequency',
    crew: 'undertow',
    host: 'sister-sump',
    tagline: 'We already heard you.',
    sound:
      'A numbers station with feelings: emo, darkwave and public service announcements from the sewer.',
  },
  {
    id: 'union-radio',
    dial: '99 FM',
    name: 'Foundry Union Radio',
    crew: 'ironjaw',
    host: 'forewoman-rivet',
    tagline: 'Escaped. Mutated. On the air.',
    sound:
      'Shift-change rap rock and grunge, broadcast from the foundry floor.',
  },
  {
    id: 'purr-fm',
    dial: '9.9 FM',
    name: 'Purr FM',
    crew: 'catgirls',
    host: 'calico-nine',
    tagline: 'Nine lives. Zero patents. All requests.',
    sound:
      'Chimera Heights pop punk, new wave and the Nine Lives Advice call-in hour.',
  },
]

export const RADIO_STATION_IDS = RADIO_STATIONS.map((station) => station.id)

export function radioStation(id: string): RadioStation | null {
  return RADIO_STATIONS.find((station) => station.id === id) ?? null
}
