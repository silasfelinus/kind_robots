/**
 * Kind Tarot interface art (tarot-studio t-018): one painted hero and one wide
 * header per reader view. Public ArtImages rendered from conductor
 * projects/tarot-studio/art/UI-1.yaml (krea2 watercolor, 1344x768). The other
 * hero candidate (artimage 283290, the hilltop observatory) stays in the archive.
 */
import type { CollectibleBoardIcons } from '../collectibles/types'

export type TarotInterfaceArt = { src: string; alt: string }

export type TarotArtView =
  | 'readings'
  | 'horoscope'
  | 'chart'
  | 'deck'
  | 'collection'
  | 'circle'
  | 'journal'
  | 'achievements'
  | 'settings'

export const TAROT_SCENE_WIDTH = 1344
export const TAROT_SCENE_HEIGHT = 768

export const TAROT_HERO: TarotInterfaceArt = {
  src: '/images/generated/2026/11/artimage-283289-a7b50e0b.webp',
  alt: 'Three friendly robot tarot readers around a velvet table in a candlelit parlor, glowing panels of starlight fanned above them and a telescope by a starry window',
}

export const TAROT_VIEW_ART: Record<TarotArtView, TarotInterfaceArt> = {
  readings: {
    src: '/images/generated/2026/11/artimage-283291-aaa8a970.webp',
    alt: 'Three glowing panels of starlight laid across a velvet table with candles, a teacup and rose petals',
  },
  horoscope: {
    src: '/images/generated/2026/11/artimage-283292-96a576d0.webp',
    alt: 'A small robot with a telescope on a hillside at dusk under a crescent moon and a string of glowing planets',
  },
  chart: {
    src: '/images/generated/2026/11/artimage-283293-88e398d7.webp',
    alt: 'A brass orrery with glass planets around a glowing amber sun on a desk by a round starlit window',
  },
  deck: {
    src: '/images/generated/2026/11/artimage-283294-ed5f41e6.webp',
    alt: 'A carved shelf holding a velvet pouch, a stack of glowing starlight panels, a crystal ball and a sleeping robot cat',
  },
  collection: {
    src: '/images/generated/2026/11/artimage-283295-09b9157c.webp',
    alt: 'An open scrapbook of pressed flowers and painted moons on a window seat beside candles and a cup of cocoa',
  },
  journal: {
    src: '/images/generated/2026/11/artimage-283296-4e0252d2.webp',
    alt: 'A writing desk by a rainy night window with a moon-clasped journal, a glowing brass lamp and a candle',
  },
  circle: {
    src: '/images/generated/2026/11/artimage-283297-6fe0fda7.webp',
    alt: 'A ring of friendly robots sharing warm drinks around a hilltop campfire under a sky full of stars',
  },
  achievements: TAROT_HERO,
  settings: TAROT_HERO,
}

/**
 * Thematic icons (conductor projects/tarot-studio/art/UI-ICONS-1.yaml, krea2 watercolor on violet), replacing
 * the Moonbeam glyph, the free-pack and streak emoji, the CSS-drawn pack and the ✦ marks.
 */
export const TAROT_STAR_MARK: TarotInterfaceArt = {
  src: '/images/generated/2026/12/artimage-283407-a26018ba.webp',
  alt: '',
}

export const TAROT_COLLECTIBLE_ICONS: CollectibleBoardIcons = {
  currency: {
    src: '/images/generated/2026/12/artimage-283405-2c9dc0e6.webp',
    alt: 'Moonbeams',
  },
  packPass: {
    src: '/images/generated/2026/12/artimage-283392-0254ede6.webp',
    alt: 'Free pack pass',
  },
  streak: {
    src: '/images/generated/2026/12/artimage-283406-54b67c1c.webp',
    alt: 'Daily streak',
  },
  pack: {
    src: '/images/generated/2026/12/artimage-283395-278ff272.webp',
    alt: 'A sealed Kind Tarot pack glowing at its edges',
  },
  mark: TAROT_STAR_MARK,
}
