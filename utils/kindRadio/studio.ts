import type { KindRadioStation } from './stations'
import { KIND_RADIO_FAMILIES, KIND_RADIO_STATIONS } from './stations'

export const RADIO_STUDIO_STATIONS = KIND_RADIO_STATIONS.filter(
  (station) => station.source === 'generated',
)

export function radioStudioStation(id: string): KindRadioStation | null {
  return RADIO_STUDIO_STATIONS.find((station) => station.id === id) ?? null
}

export function radioStudioStations(family: string): KindRadioStation[] {
  return RADIO_STUDIO_STATIONS.filter(
    (station) => family === 'all' || station.family === family,
  )
}

export function radioStudioDefaultStation(
  family: string,
  station: string,
): string | null {
  const options = radioStudioStations(family)
  if (options.some((item) => item.id === station)) return station
  const preferred = KIND_RADIO_FAMILIES.find(
    (item) => item.id === family,
  )?.defaultStation
  return (
    options.find((item) => item.id === preferred)?.id ??
    options[0]?.id ??
    null
  )
}

export function radioStudioProjectSlug(station: string): string {
  return radioStudioStation(station)?.family === 'slime-city'
    ? 'slime-city'
    : 'kind-radio'
}
