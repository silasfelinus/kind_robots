// Real recordings, for the sounds that ought to be recognised. One long file holds every take, one
// after another, and a list says where each begins, what note it is and whose recording it was.
import type { Origin, Take } from './recipe'

export type Kit = {
  rate: number
  takes: readonly {
    recipe: string
    take: number
    note: number | null
    /** Where, in samples. */ at: number
    long: number
    src: readonly string[]
  }[]
  sources: Record<string, { title: string; by: string; license: string }>
}
/** Which recording to use in place of a recipe, and how much faster. */
export type Instead = Record<string, string | readonly [string, number]>
/** How long a breath or a bow takes to be half as loud as it is going to be in its first sixth of a second: whoever plays it on the beat has to start that much sooner. */
export function leadOf(x: Float32Array, rate: number): number {
  const step = Math.max(1, Math.round(rate / 200)),
    loud: number[] = []
  for (let i = 0; i + step <= x.length && i < rate / 6; i += step) {
    let e = 0
    for (let j = i; j < i + step; j++) e += x[j]! ** 2
    loud.push(e)
  }
  const most = Math.max(0, ...loud)
  return Math.min(
    0.1,
    (Math.max(
      0,
      loud.findIndex((e) => e >= most / 4),
    ) *
      step) /
      rate,
  )
}
/** Cuts the long file up. It may have been decoded at another rate than it was made at. */
export function unpack(kit: Kit, long: Float32Array, rate = kit.rate): Take[] {
  const k = rate / kit.rate
  return kit.takes.map((t) => {
    const samples = long.slice(
      Math.round(t.at * k),
      Math.round((t.at + t.long) * k),
    )
    return {
      id: `${t.recipe}.r${t.take + 1}`,
      recipe: t.recipe,
      take: t.take,
      note: t.note,
      samples,
      lead: leadOf(samples, rate),
    }
  })
}
export const originsOf = (kit: Kit): Origin[] =>
  kit.takes.map((t) => ({
    id: `${t.recipe}.r${t.take + 1}`,
    recipe: t.recipe,
    family: 'kitchen',
    kind: 'organic',
    tags: ['recorded'],
    take: t.take,
    seed: 0,
    version: 1,
    note: t.note,
    rate: kit.rate,
    by: 'recording',
    from: t.src
      .map((s) => {
        const o = kit.sources[s]
        return o
          ? `“${o.title}” by ${o.by}, ${o.license}, freesound.org/s/${s}`
          : s
      })
      .join('; '),
  }))

/** What is asked for: a list, and the long file it names, from the first of these places that has both whole. */
export type KitFile = Kit & {
  version: 1
  file: string
  bytes: number
  sha256: string
  /** A click this many seconds in, since a decoder may add a little silence of its own. */ click: number
}
async function whole(data: ArrayBuffer, k: KitFile) {
  if (data.byteLength !== k.bytes) return false
  // Only a page opened over plain http lacks this; the size still has to fit.
  if (!globalThis.crypto?.subtle) return true
  return (
    [...new Uint8Array(await crypto.subtle.digest('SHA-256', data))]
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('') === k.sha256
  )
}
export async function fetchKit(
  places: readonly string[],
  fetcher: typeof fetch = fetch,
): Promise<{ kit: KitFile; sound: ArrayBuffer } | null> {
  for (const place of places)
    try {
      const signal = AbortSignal.timeout(60_000),
        list = await fetcher(`${place}/kit.json`, {
          credentials: 'omit',
          signal,
        })
      if (!list.ok) continue
      const kit = (await list.json()) as KitFile
      if (
        kit.version !== 1 ||
        !/^[a-z0-9-]+\.mp3$/.test(kit.file) ||
        !(kit.bytes > 0 && kit.bytes < 12e6) ||
        !Array.isArray(kit.takes)
      )
        continue
      const file = await fetcher(`${place}/${kit.file}`, {
        credentials: 'omit',
        signal,
      })
      if (!file.ok) continue
      const sound = await file.arrayBuffer()
      if (await whole(sound, kit)) return { kit, sound }
    } catch {
      /* the next place, then */
    }
  return null
}
/** Where the click turned up, less where it ought to be, in samples. */
export function lateness(
  long: Float32Array,
  click: number,
  rate: number,
): number {
  let at = 0
  for (let i = 0; i < Math.min(long.length, click * 2 * rate); i++)
    if (Math.abs(long[i]!) > Math.abs(long[at]!)) at = i
  return Math.abs(long[at] ?? 0) > 0.2 ? at - Math.round(click * rate) : 0
}
/** The long file, as numbers, at the rate everything else is made at. */
export async function decodeKit(
  kit: KitFile,
  sound: ArrayBuffer,
  rate = kit.rate,
): Promise<Float32Array> {
  const heard = await new OfflineAudioContext(1, 1, rate).decodeAudioData(
      sound,
    ),
    long = heard.getChannelData(0),
    late = lateness(long, kit.click, rate)
  return late > 0 ? long.subarray(late) : long
}
