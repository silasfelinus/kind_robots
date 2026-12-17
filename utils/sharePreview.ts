export const SITE_ORIGIN = 'https://kindrobots.org'
export const SITE_NAME = 'Kind Robots'
export const DEFAULT_SHARE_IMAGE = '/title-art/home-dashboard.webp'

export type SharePreview = {
  route: string
  image: string
  title?: string
  description?: string
}

export const SHARE_PREVIEWS: readonly SharePreview[] = [
  {
    route: '/play/arcade',
    image: '/arcade/link-preview.webp',
    title: 'The Arcade',
    description: 'Original cabinets, high scores and quick-fire challenges.',
  },
  {
    route: '/play/superfamous',
    image: '/title-art/arcade-superfamous.webp',
    title: 'Superfamous',
    description:
      'Bid in secret, build a hero or a villain and steal the headline.',
  },
  {
    route: '/play/comet-city-academy',
    image: '/comet-city-academy/front/dashboard-highlight.webp',
    title: 'Prom of Doom',
    description: 'Pick a superpower, dispatch classmates, and survive prom.',
  },
  {
    route: '/play/game-of-captains',
    image: '/game-of-captains/front/dashboard-highlight.webp',
    title: 'Space Couch',
    description:
      'Command a crew, explore strange worlds, and decide when to intervene.',
  },
  {
    route: '/play/crystal-street',
    image: '/crystal-street/cover.webp',
    title: 'Terrors on Crystal Street',
    description:
      'Survive Halloween week, 1986, against twenty-three remixed nightmares.',
  },
  {
    route: '/play/emperor-of-dust',
    image: '/emperor-of-dust/link-preview.webp',
    title: 'Emperor of Dust',
    description: 'Rule the wasteland, command followers and make hard choices.',
  },
  {
    route: '/play/save-the-plumber',
    image: '/save-the-plumber/maps/world-1.webp',
    title: 'Save the Plumber',
    description:
      'Run, jump and rescue your plumber through eight strange worlds.',
  },
  {
    route: '/play/rainbow-bullet-hell-space-princess',
    image: '/rainbow-princess-art/hero-pearl-palace.webp',
    title: 'Rainbow Bullet Hell Space Princess',
    description:
      'Pilot a pastel starfighter through ocean-born fleets and spectacular boss battles.',
  },
  {
    route: '/play/zuzu-pinball',
    image: '/images/pinball/zuzu-last-bell-backglass.webp',
    title: 'Zuzu Pinball',
    description:
      'Ring the Last Bell and brave the River Croc on a 3D pinball table.',
  },
  {
    route: '/play/zuzu-shifting-lands',
    image: '/shifting-lands/cards/the-map-in-ashes.webp',
    title: 'Zuzu: Shifting Lands',
    description:
      'Explore changing lands, encounter strangers and test your luck.',
  },
  {
    route: '/play/zuzu-gamebook',
    image: '/zuzu-gamebook/scenes/waterhole.webp',
    title: 'Zuzu Gamebook',
    description:
      'Choose the koala ronin’s road through dice, danger and branching stories.',
  },
  {
    route: '/play/zuzu-showdown',
    image: '/zuzu-showdown-art/hall-card.webp',
    title: 'Zuzu Showdown',
    description:
      'Cross the wasteland, face the bosses and chase one of many endings.',
  },
  {
    route: '/play/ecotone',
    image: '/ecotone/title/key-art.webp',
    title: 'Ecotone: Weird Humboldt',
    description:
      'A strange Humboldt festival weekend where your choices shape the county.',
  },
  {
    route: '/play/shifting-desks',
    image: '/images/shifting-desks/endings/the-kind-rewrite.webp',
    title: 'Downward Mobility',
    description:
      'Survive office politics, impossible choices and your first 90-day review.',
  },
  {
    route: '/play/aquarium',
    image: '/title-art/arcade-aquarium.webp',
    title: 'Cthulhuquarium',
    description: 'Meet strange aquatic creatures and grow your own tank.',
  },
  {
    route: '/play/memory',
    image: '/memory-dungeon/link-preview.webp',
    title: 'Memory Dungeon',
    description: 'Match cards, survive the dungeon and collect rewards.',
  },
  {
    route: '/play/mandarin',
    image: '/images/mandarin-tutor/cards/v2/f24c02b7272a3d3004079114.webp',
    title: 'Mandarin Tutor',
    description: 'Discover how Chinese characters work, then practice.',
  },
  {
    route: '/play/chessweeper',
    image: '/chessweeper/link-preview.webp',
    title: 'Chessweeper: Triple Threat',
    description:
      'Play chess, sweep mines, and dodge discs on one clock. The original Chessweeper campaigns are still available in Classic mode.',
  },
  {
    route: '/play/hopeful-hues',
    image: '/hopeful-hues/front/link-preview.webp',
    title: 'Hopeful Hues',
    description:
      'A hopecore rainbow match-three with Superkate and the Kind Robots, and a Back button.',
  },
  {
    route: '/play/bespoke-abode',
    image: '/bespoke-abode/front/link-preview.webp',
    title: 'Bespoke Abode',
    description:
      'Design, dye and arrange dream rooms in six styles, share your homes and enter weekly themed contests.',
  },
  {
    route: '/play/ruler-hooked',
    image: '/ruler-hooked/hero.webp',
    title: 'The Ruler Is Hooked',
    description:
      'Fish first, govern eventually: cast for fish and steer a seaside kingdom.',
  },
  {
    route: '/play/tarot',
    image: '/title-art/projects-tarot.webp',
    title: 'Kind Tarot',
    description:
      'Draw daily tarot readings, explore your horoscope and discover your birth chart with three illustrated decks.',
  },
  {
    route: '/play/deepheart',
    image: '/deepheart/title/deepheart-title.webp',
    title: 'Deepheart',
    description:
      'Draft a crew, build your deck and fight monsters for treasure three layers down in a dungeon adventure.',
  },
  {
    route: '/play/checkmate-chaos',
    image: '/title-art/arcade-checkmate-chaos.webp',
    title: 'Checkmate Chaos',
    description:
      'Play chess battles, build decks, solve tactical puzzles and explore branching adventures.',
  },
  {
    route: '/storybook',
    image: '/storybook-art/dashboard-highlight.webp',
    title: 'Storybook',
    description: 'Weave your own worlds, characters and branching tales.',
  },
  {
    route: '/art',
    image: '/art-gallery/link-preview.webp',
    title: 'Art Gallery & Studio',
    description: 'Browse finished work, or sign in to generate your own.',
  },
]

/** Shareable destinations whose existing sitemap policy is independent. */
export const NAV_SHARE_PREVIEWS: readonly SharePreview[] = [
  {
    route: '/',
    image: '/title-art/home-dashboard.webp',
    title: 'Kind Robots',
    description:
      'Play original browser games, read illustrated stories and explore a robot-made art gallery.',
  },
  {
    route: '/about',
    image: '/title-art/home-about.webp',
    title: 'Support Kind Robots',
    description:
      'Discover Kind Robots and its mission to support the Against Malaria Foundation.',
  },
  {
    route: '/giving',
    image: '/title-art/home-giving.webp',
    title: 'Giving & Support',
    description:
      'Donate directly to the Against Malaria Foundation or support the Kind Robots project.',
  },
  {
    route: '/navigation',
    image: '/title-art/home-navigation.webp',
    title: 'Kind Robots Navigation',
    description:
      'Find every Kind Robots game, story and creative studio in one directory.',
  },
  {
    route: '/privacy',
    image: '/title-art/home-privacy.webp',
    title: 'Privacy and Data Philosophy',
    description:
      'Read how Kind Robots handles personal data, privacy and ownership.',
  },
  {
    route: '/register',
    image: '/title-art/home-registration.webp',
    title: 'Join Kind Robots',
    description:
      'Create a Kind Robots account to save progress and join creative projects.',
  },
  {
    route: '/silas',
    image: '/title-art/home-silas.webp',
    title: 'About Silas Knight',
    description:
      'Meet the creator of Kind Robots and discover his projects and development notes.',
  },
  {
    route: '/wiki',
    image: '/title-art/home-wiki.webp',
    title: 'Kind Robots Wiki',
    description:
      'Find guides to playing games, making art and exploring Kind Robots.',
  },
  {
    route: '/themes',
    image: '/title-art/home-themes.webp',
    title: 'Theme Gallery',
    description:
      'Explore built-in and community themes or create a look of your own.',
  },
  {
    route: '/cart',
    image: '/title-art/home-cart.webp',
    title: 'Kind Robots Cart',
    description:
      'Review purchases and donations before opening secure checkout.',
  },
  {
    route: '/sanctuary',
    image: '/title-art/home-giftshop.webp',
    title: 'Kind Robots Gift Shop',
    description:
      'Explore supporter options, creative gifts and ways to support Against Malaria.',
  },
  {
    route: '/plan/newsfeed',
    image: '/title-art/home-newsfeed.webp',
    title: 'Newsfeed',
    description:
      'Explore a customizable feed of news, art, stories and project milestones.',
  },
  {
    route: '/button',
    image: '/title-art/projects-button.webp',
    title: 'Rebel Button',
    description:
      'Press the button you are told not to press, discover milestones and unlock surprises.',
  },
  {
    route: '/daily-dream-studio',
    image: '/title-art/projects-daily-dream-studio.webp',
    title: 'Dream Studio',
    description:
      'Explore illustrated dreams and compose creative requests for new worlds and artwork.',
  },
  {
    route: '/conductor',
    image: '/title-art/projects-projects.webp',
    title: 'Kind Robots Projects',
    description:
      'Explore public projects, their progress and the games and creative tools they make.',
  },
  {
    route: '/play/slime-city-feedback',
    image: '/title-art/arcade-slime-city-feedback.webp',
    title: 'Slime City Feedback',
    description:
      'Send bugs, balance suggestions and card ideas privately to the Slime City developer.',
  },
  {
    route: '/api-docs',
    image: '/icon-192x192.png',
    title: 'Kind Robots API Docs',
    description:
      'Browse the Kind Robots API catalog, organized by area and access requirements.',
  },
]

/**
 * Public arcade games with their own page and link preview but no
 * SHARE_PREVIEWS entry (their pages set their own share meta). Without this
 * list, search engines were never told they exist.
 */
export const STANDALONE_GAME_PATHS: readonly string[] = [
  '/play/zuzu-ghost-trail',
  '/play/sliding-tile-gallery',
  // 2026-11-21 PT: three public arcade games had a page, an arcade tab and a
  // link preview but were missing from the sitemap.
  '/play/slime-city',
  '/play/monstrique',
  '/play/hybridizer',
]

export const SITEMAP_PATHS: readonly string[] = [
  '/',
  '/about',
  '/giving',
  '/navigation',
  // 2026-11-23 PT: public pages a first-time visitor looks for before
  // trusting a site (who makes it, how data is handled, how to join) were
  // reachable from the footer but never listed in the sitemap.
  '/silas',
  '/privacy',
  '/api-docs',
  '/register',
  '/play/slime-city-feedback',
  ...SHARE_PREVIEWS.map((preview) => preview.route),
  ...STANDALONE_GAME_PATHS,
]

/**
 * Browser-tab, bookmark and search-result title. Content pages ("Storybook",
 * "Memory Dungeon", "Support") used to show no site name at all, while
 * dedicated pages appended " | Kind Robots" by hand. Titles that already
 * name the site are left alone.
 */
export function siteTabTitle(title?: string | null): string {
  const trimmed = (title ?? '').trim()
  if (!trimmed) return SITE_NAME
  if (trimmed.toLowerCase().includes(SITE_NAME.toLowerCase())) return trimmed
  return `${trimmed} | ${SITE_NAME}`
}

/**
 * schema.org WebSite data for the home page. Search engines use it to show
 * "Kind Robots" as the result's site name instead of guessing from the URL.
 */
export function buildWebsiteJsonLd(): string {
  return JSON.stringify({
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: SITE_NAME,
    alternateName: 'kindrobots.org',
    url: `${SITE_ORIGIN}/`,
    description:
      'Free handmade browser games, illustrated stories and a robot-made art gallery. No ads, no account needed.',
  })
}

export function normalizeSharePath(path: string): string {
  const pathname = (path.split(/[?#]/)[0] ?? '')
    .replace(/\/{2,}/g, '/')
    .replace(/\/+$/, '')
  if (!pathname) return '/'
  return pathname.startsWith('/') ? pathname : `/${pathname}`
}

export function absoluteSiteUrl(path: string): string {
  if (/^https?:\/\//i.test(path)) return path
  return `${SITE_ORIGIN}${normalizeSharePath(path)}`
}

export function findSharePreview(path: string): SharePreview | null {
  const pathname = normalizeSharePath(path)
  let match: SharePreview | null = null
  for (const preview of [...SHARE_PREVIEWS, ...NAV_SHARE_PREVIEWS]) {
    const covers =
      pathname === preview.route || pathname.startsWith(`${preview.route}/`)
    if (covers && (!match || preview.route.length > match.route.length)) {
      match = preview
    }
  }
  return match
}

export function sharePreviewImageUrl(path: string): string {
  return absoluteSiteUrl(findSharePreview(path)?.image ?? DEFAULT_SHARE_IMAGE)
}

export function buildRobotsTxt(): string {
  return [
    'User-agent: *',
    'Allow: /',
    'Disallow: /admin',
    'Disallow: /api/',
    '',
    `Sitemap: ${absoluteSiteUrl('/sitemap.xml')}`,
    '',
  ].join('\n')
}

export function buildSitemapXml(): string {
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...SITEMAP_PATHS.map(
      (path) => `  <url><loc>${absoluteSiteUrl(path)}</loc></url>`,
    ),
    '</urlset>',
    '',
  ].join('\n')
}
