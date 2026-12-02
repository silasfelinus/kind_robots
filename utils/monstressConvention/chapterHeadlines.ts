// /utils/monstressConvention/chapterHeadlines.ts
//
// The site header's title and one-line tagline while a chapter is being
// played. The tab's own frontmatter (content/channels/arcade/monstrique.md)
// keeps "Monstrique · The Last Call" for the title screen; in play the title
// is the chapter's name alone, so a phone's narrow header still shows it. The
// header is on screen before each chapter's reveal, so no tagline names or
// hints at the killer, and Chapter Six's does not point at anyone.
import type { CaseChapter } from './prologue'

export type ChapterHeadline = { title: string; subtitle: string }

export const CHAPTER_HEADLINES: Record<CaseChapter, ChapterHeadline> = {
  1: {
    title: 'The Last Call',
    subtitle: 'Two ghost witnesses. One suspicious motel.',
  },
  2: {
    title: 'Beach Hex',
    subtitle: 'A 1964 surf movie. A prop knife that cut for real.',
  },
  3: {
    title: 'Brine Bottoms',
    subtitle: 'A bayou trailer park. A face sold to fish sticks.',
  },
  4: {
    title: 'Silver Bite',
    subtitle: 'Couture, a Fang Heights mansion and an alibi on tape.',
  },
  5: {
    title: 'Six Decades of Screams',
    subtitle: 'Sixty years of monster stars. One sewer hatch.',
  },
  6: {
    title: 'Last Call Again',
    subtitle: "Back to the motel. The case isn't closed yet.",
  },
}
