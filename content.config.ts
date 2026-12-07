// /content.config.ts
import { defineCollection, defineContentConfig } from '@nuxt/content'
import * as z from 'zod'

const narratorSchema = z.union([
  z.string(),
  z.object({
    type: z.enum(['bot', 'character']).optional(),
    slug: z.string(),
  }),
])

const navigationRoleSchema = z.enum([
  'SYSTEM',
  'USER',
  'ASSISTANT',
  'ADMIN',
  'GUEST',
  'BOT',
  'DESIGNER',
  'CHILD',
  'FAMILY',
])

const navigationPermissionSchema = z.enum([
  'authenticated',
  'member',
  'family',
  'mature',
  'adult',
  'admin',
])

const navigationCardSchema = z.object({
  key: z.string(),
  label: z.string(),
  description: z.string().optional(),
  icon: z.string().optional(),
  image: z.string().optional(),
  route: z.string().optional(),
  action: z.string().optional(),
})

const tutorialSectionSchema = z.object({
  key: z.string(),
  title: z.string(),
  body: z.string(),
  image: z.string().optional(),
  underConstruction: z.boolean().optional(),
})

const tutorialSchema = z.object({
  enabled: z.boolean().optional(),
  title: z.string().optional(),
  overview: z.string().optional(),
  tagline: z.string().optional(),
  hero: z.string().optional(),
  earnings: z.string().optional(),
  body: z.string().optional(),
  image: z.string().optional(),
  underConstruction: z.boolean().optional(),
  sections: z.array(tutorialSectionSchema).optional(),
})

const contentNavigationSchema = z.union([
  z.boolean(),
  z.object({
    title: z.string(),
    icon: z.string(),
    description: z.string(),
  }),
])

const sharedNavigationSchema = z.object({
  title: z.string().optional(),
  label: z.string().optional(),
  room: z.string().optional(),
  subtitle: z.string().optional(),
  description: z.string().optional(),
  icon: z.string().optional(),
  image: z.string().optional(),
  /*
   * TITLE ART: a stylized wordmark the header shows in place of the icon,
   * title and subtitle (Silas, 2026-12-07 PT: "All our front ends should
   * have this stylized front end title image to link to nav"). Clicking it
   * still opens the navigation launcher. Wide and transparent works best.
   */
  titleArt: z.string().optional(),
  /*
   * PAGE BACKDROP ART, one per breakpoint.
   *
   * Distinct from `image` above, which is a THUMBNAIL — nav tabs and the
   * workspace sheet render it at chip size. These are full-bleed art rendered
   * behind the page by components/ui/kr-page-backdrop.vue.
   *
   * Three named breakpoints rather than orientation, per Silas 2026-08-05:
   * "backgroundMobile, backgroundTablet, and background desktop would be less
   * ambiguous". They line up with Tailwind's defaults — mobile <768,
   * tablet 768-1023, desktop >=1024.
   *
   * All three are optional and independently so: the backdrop falls back
   * across variants, so a page shipping only `backgroundDesktop` still shows
   * it on a phone rather than nothing.
   */
  backgroundMobile: z.string().optional(),
  backgroundTablet: z.string().optional(),
  backgroundDesktop: z.string().optional(),
  tooltip: z.string().optional(),
  /*
   * The line the workspace header shows beside the tab picker on wide screens.
   *
   * IT MUST BE DECLARED HERE TO EXIST AT ALL. Nuxt Content validates frontmatter
   * against this schema and drops every key it does not know, so `tabMessage:`
   * in a markdown file without this line parses to nothing and the header falls
   * back to blank -- which is exactly what shipped: content/index.md carried a
   * tabMessage from the day the header started reading one, and Silas
   * (2026-08-29) still reported "no information and a very large tab selector".
   * The renderer was never the problem; the field was being thrown away one
   * layer earlier.
   */
  tabMessage: z.string().optional(),
  silasSays: z.string().optional(),
  dottiTip: z.string().optional(),
  amiTip: z.string().optional(),
  // Simple author-facing narrator selector. The page loader normalizes this
  // into the richer `narrator` reference used by the narrator system.
  narratorSlug: z.string().optional(),
  // NOTE: SQLite column names are case-insensitive, so a lowercase `dottitip`/
  // `amitip` field here collides with `dottiTip`/`amiTip` above and makes the
  // collection's CREATE TABLE fail ("duplicate column name"), which leaves the
  // content tables uncreated and 500s every page. Keep a single canonical
  // camelCase key; legacy lowercase frontmatter is normalized in content files.
  summary: z.string().optional(),
  narrative: z.string().optional(),
  sort: z.union([z.string(), z.number()]).optional(),
  channelKey: z.string().optional(),
  tabKey: z.string().optional(),
  parentTabKey: z.string().optional(),
  dashboardKey: z.string().optional(),
  dashboardTab: z.string().optional(),
  defaultTab: z.string().optional(),
  route: z.string().optional(),
  component: z.string().optional(),
  modelType: z.string().optional(),
  cards: z.union([z.string(), z.array(navigationCardSchema)]).optional(),
  tutorial: tutorialSchema.optional(),
  requiredBeforeNext: z.array(z.string()).optional(),
  requiredRole: navigationRoleSchema.optional(),
  requiredPermission: navigationPermissionSchema.optional(),
  allowDirectAccess: z.boolean().optional(),
  visible: z.boolean().default(true),
  status: z.string().optional(),
  loadingMessage: z.string().optional(),
  refreshLabel: z.string().optional(),
})

const pageSchema = sharedNavigationSchema.extend({
  contentType: z.enum(['page', 'channel', 'tab']).default('page'),
  narrator: narratorSchema.optional(),
  artPrompt: z.string().optional(),
  footer: z.string().optional(),
  footerState: z.string().optional(),
  navigation: contentNavigationSchema.default(false),
})

const channelSchema = sharedNavigationSchema.extend({
  contentType: z.enum(['channel', 'tab']),
  channelKey: z.string(),
  // Channel tabs are navigable unless frontmatter explicitly opts them out.
  // This matches resolveTabItem()'s `item.navigation !== false` contract.
  navigation: contentNavigationSchema.default(true),
})

export type ContentType = z.infer<typeof pageSchema>
export type ChannelContentType = z.infer<typeof channelSchema>

export type PageNarratorRef =
  | string
  | {
      type?: 'bot' | 'character'
      slug: string
    }

export type PageBrief = {
  title: string
  room: string
  subtitle: string
  description: string
  icon: string
  image: string
  tooltip: string
  tabMessage?: string
  silasSays?: string
  dottiTip: string
  amiTip: string
  narratorSlug?: string
  narrator?: PageNarratorRef
  artPrompt: string
  channelKey?: string
  tabKey?: string
  dashboardKey?: string
  summary?: string
  dashboardTab?: string
  cards?: string | z.infer<typeof navigationCardSchema>[]
  tutorial?: z.infer<typeof tutorialSchema>
  loadingMessage?: string
  refreshLabel?: string
}

export default defineContentConfig({
  collections: {
    content: defineCollection({
      type: 'page',
      source: {
        include: '**/*.md',
        exclude: ['channels/**'],
      },
      schema: pageSchema,
    }),
    channels: defineCollection({
      type: 'page',
      source: 'channels/**/*.md',
      schema: channelSchema,
      indexes: [
        { columns: ['contentType'] },
        { columns: ['channelKey'] },
        { columns: ['channelKey', 'tabKey'] },
        { columns: ['sort'] },
      ],
    }),
  },
})
