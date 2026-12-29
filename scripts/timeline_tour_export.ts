// /scripts/timeline_tour_export.ts
//
// Write everything a private video of a Timeline of Everything tour needs,
// apart from the pictures themselves. The same data always gives the same film.
//
//   npx tsx scripts/timeline_tour_export.ts OUT [short|long|everything] [stops]
//
// "stops" keeps that many evenly spaced stops in each chapter, for a sample. It
// still ends where the tour ends.
// OUT gets:
//
//   shots.json    every shot in order: start, hold, camera, frame name
//   captions.srt  the words on each card, timed
//   credits.txt   source, picture credit and license of every stop
//   chapters.txt  ffmpeg metadata with one marker for each chapter
//   frames.txt    the ffmpeg playlist
//
// Then save each frame as a 1280x720 screenshot of the atlas in OUT/frames:
// open the atlas with ?event=ID for an event, and use a tour's own chapter card
// for a chapter. In OUT:
//
//   ffmpeg -f concat -i frames.txt -i captions.srt -i chapters.txt \
//     -map 0:v -map 1:s -map_metadata 2 -map_chapters 2 -r 25 \
//     -c:v libx264 -pix_fmt yuv420p -c:s mov_text tour.mp4
//
// The film stays private. Nothing here uploads or publishes it.

import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { ATLAS_EVENTS } from '../utils/timelineOfEverything/events'
import { chapterAt, CHAPTERS } from '../utils/timelineOfEverything/time'
import {
  CHAPTER_MS,
  formatLength,
  tourEvents,
  tourLength,
  tourShots,
  TOURS,
} from '../utils/timelineOfEverything/tour'

const [out, name = 'short', perChapter] = process.argv.slice(2)
const tour = TOURS.find(({ id }) => id === name)
const wanted = Number(perChapter ?? Infinity)
if (!out || !tour || !(wanted > 0)) {
  console.error('Usage: timeline_tour_export.ts OUT [tour] [stops per chapter]')
  process.exit(1)
}

const all = tourEvents(ATLAS_EVENTS, tour.id)
const events = CHAPTERS.flatMap((chapter) => {
  const inside = all.filter((event) => chapterAt(event.moment) === chapter)
  if (inside.length <= wanted) return inside
  const kept = Array.from(
    { length: wanted },
    (_, i) => inside[Math.floor(((i + 0.5) * inside.length) / wanted)]!,
  )
  if (chapter === CHAPTERS.at(-1)) kept.splice(-1, 1, inside.at(-1)!)
  return kept
})

const clock = (ms: number) =>
  new Date(ms).toISOString().slice(11, 23).replace('.', ',')
const frames: { frame: string; at: number; hold: number }[] = []
const shots = tourShots(events).map(
  ({ event, opens, at, hold, zoom }, index) => {
    const frame = `${String(index + 1).padStart(4, '0')}.png`
    if (opens)
      frames.push({
        frame: `chapter-${opens.id}.png`,
        at: at - CHAPTER_MS,
        hold: CHAPTER_MS,
      })
    frames.push({ frame, at, hold })
    return {
      frame,
      id: event.id,
      chapter: opens?.id,
      at,
      hold,
      camera: event.at ? { lon: event.at[0], lat: event.at[1], zoom } : null,
      when: event.when,
      title: event.title,
      place: event.place,
      text: event.text,
      dispute: event.dispute,
    }
  },
)
const total = tourLength(events)

const captions = shots.map(
  ({ at, hold, when, title, text, dispute }, index) =>
    `${index + 1}\n${clock(at)} --> ${clock(at + hold - 1)}\n${when}. ${title}.\n${text}${dispute ? `\nNot settled: ${dispute}` : ''}\n`,
)
const credits = events.map(({ title, source, picture, image }) =>
  [
    title,
    `  Text: ${source?.name}, ${source?.url}`,
    picture
      ? `  Picture: ${picture.credit}, ${picture.license}, ${picture.page}`
      : `  Picture: ${image ? 'Kind Robots illustration' : 'none'}`,
  ].join('\n'),
)
const opened = shots.filter(({ chapter }) => chapter)
const chapters = opened.map(({ chapter, at }, index) => {
  const end = (opened[index + 1]?.at ?? total + CHAPTER_MS) - CHAPTER_MS
  const title = CHAPTERS.find(({ id }) => id === chapter)!.name
  return `[CHAPTER]\nTIMEBASE=1/1000\nSTART=${at - CHAPTER_MS}\nEND=${end}\ntitle=${title}`
})
const playlist = frames.map(
  ({ frame, hold }) => `file 'frames/${frame}'\nduration ${hold / 1000}`,
)

mkdirSync(join(out, 'frames'), { recursive: true })
const write = (file: string, text: string) =>
  writeFileSync(join(out, file), `${text}\n`)
write('shots.json', JSON.stringify({ tour: tour.id, total, shots }, null, 2))
write('captions.srt', captions.join('\n'))
write('credits.txt', credits.join('\n\n'))
write(
  'chapters.txt',
  `;FFMETADATA1\ntitle=A Timeline of Everything\n${chapters.join('\n')}`,
)
write(
  'frames.txt',
  `ffconcat version 1.0\n${playlist.join('\n')}\nfile 'frames/${frames.at(-1)!.frame}'`,
)
console.log(
  `${events.length} stops, ${frames.length} frames, ${formatLength(total)}`,
)
