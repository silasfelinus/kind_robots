// /stores/helpers/channelContent.ts

export type NavigationCard = {
  key: string
  label: string
  description?: string
  icon?: string
  image?: string
  route?: string
  action?: string
}

export type TutorialSectionContent = {
  key: string
  title: string
  body: string
  image?: string
  underConstruction?: boolean
}

export type TutorialContent = {
  enabled?: boolean
  title?: string
  overview?: string
  tagline?: string
  hero?: string
  earnings?: string
  body?: string
  image?: string
  underConstruction?: boolean
  sections?: TutorialSectionContent[]
}

export type ChannelContentItem = {
  contentType?: 'page' | 'channel' | 'tab'
  channelKey?: string
  tabKey?: string
  parentTabKey?: string
  dashboardKey?: string
  dashboardTab?: string
  label?: string
  title?: string
  room?: string
  subtitle?: string
  description?: string
  summary?: string
  narrative?: string
  tooltip?: string
  silasSays?: string
  icon?: string
  image?: string
  titleArt?: string
  route?: string
  component?: string
  modelType?: string
  defaultTab?: string
  sort?: string | number
  cards?: string | NavigationCard[]
  /** Content and the database may hand back null for an unset tutorial. */
  tutorial?: TutorialContent | null
  requiredBeforeNext?: string[]
  requiredRole?: string
  requiredPermission?: string
  visible?: boolean
  navigation?: boolean
  allowDirectAccess?: boolean
  status?: string
  loadingMessage?: string
  refreshLabel?: string
  dottiTip?: string
  amiTip?: string
  dottitip?: string
  amitip?: string
  path?: string
  stem?: string
  id?: string
}

export type ResolvedTutorialStep = {
  key: string
  title: string
  body: string
  image: string
}

export type ResolvedTutorialSection = {
  key: string
  title: string
  body: string
  image: string
  explicit: boolean
  underConstruction?: boolean
  /** A page tutorial's own illustrated steps (its `tutorial.sections`). */
  steps?: ResolvedTutorialStep[]
}

export type ResolvedTutorialChannel = {
  key: string
  title: string
  hero: string
  overview: string
  tagline: string
  earnings: string
  underConstruction?: boolean
  sectionsSource: 'authored' | 'tabs'
  sections: ResolvedTutorialSection[]
}

export type ResolvedTab = {
  key: string
  channelKey: string
  tabKey: string
  parentTabKey?: string
  dashboardKey: string
  dashboardTab: string
  label: string
  title: string
  room: string
  subtitle: string
  description: string
  summary: string
  narrative: string
  tooltip: string
  icon: string
  image: string
  /** Stylized header wordmark (frontmatter `titleArt`); empty when none. */
  titleArt?: string
  route: string
  component: string
  modelType: string
  sort: number
  cards: string | NavigationCard[] | null
  tutorial: ResolvedTutorialSection | null
  requiredBeforeNext: string[]
  navigation: boolean
  allowDirectAccess?: boolean
  requiredRole: string
  requiredPermission: string
  loadingMessage: string
  refreshLabel: string
  dottiTip: string
  amiTip: string
  silasSays?: string
}

export type ResolvedChannel = {
  key: string
  channelKey: string
  dashboardKey: string
  label: string
  title: string
  room: string
  subtitle: string
  description: string
  summary: string
  narrative: string
  tooltip: string
  icon: string
  image: string
  route: string
  defaultTab: string
  sort: number
  requiredRole: string
  requiredPermission: string
  loadingMessage: string
  refreshLabel: string
  dottiTip: string
  amiTip: string
  silasSays?: string
  tutorial: ResolvedTutorialChannel | null
  tabs: ResolvedTab[]
}

export type ChannelLocationInput = {
  channelKey?: string | null
  tabKey?: string | null
  dashboardKey?: string | null
  dashboardTab?: string | null
  path?: string | null
}

export type ResolvedChannelLocation = {
  channel: ResolvedChannel
  tab: ResolvedTab | null
}

function text(value: unknown): string {
  return typeof value === 'string' ? value.trim() : ''
}

function order(value: unknown): number {
  if (typeof value === 'number' && Number.isFinite(value)) return value
  const parsed = Number(text(value))
  return Number.isFinite(parsed) ? parsed : 0
}

function normalizedRoute(value: unknown): string {
  const route = text(value)
  if (!route) return ''
  if (route === '/') return route
  const prefixed = route.startsWith('/') ? route : `/${route}`
  return prefixed.replace(/\/+$/, '')
}

function normalizedPath(value: unknown): string {
  return normalizedRoute(text(value).split(/[?#]/)[0]) || '/'
}

function imagePath(
  value: unknown,
  channelKey: string,
  tabKey?: string,
  dashboardKey?: string,
  dashboardTab?: string,
): string {
  const explicit = text(value)
  if (explicit) {
    return explicit.startsWith('/') || explicit.startsWith('http')
      ? explicit
      : `/images/${explicit}`
  }

  if (tabKey && dashboardKey && dashboardTab) {
    return `/images/dashboard-tabs/${dashboardKey}/${dashboardTab}.webp`
  }

  return tabKey
    ? `/images/channels/${channelKey}/${tabKey}.webp`
    : `/images/channels/${channelKey}/channel.webp`
}

function tutorialImage(value: unknown, fallback: string): string {
  const explicit = text(value)
  if (!explicit) return fallback
  return explicit.startsWith('/') || explicit.startsWith('http')
    ? explicit
    : `/images/${explicit}`
}

function dialogue(camelCase: unknown, legacy: unknown): string {
  return text(camelCase) || text(legacy)
}

// Content frontmatter keeps a SINGLE `requiredRole` string -- only users became
// plural. So this is a membership test against the viewer's role set, not a
// pair of scalars.
function roleAllows(requiredRole: string, roles: ReadonlySet<string>): boolean {
  if (!requiredRole) return true
  if (roles.has('ADMIN')) return true
  return roles.has(requiredRole.trim().toUpperCase())
}

function resolveTab(
  channel: ResolvedChannel,
  input: ChannelLocationInput,
): ResolvedTab | null {
  const tabKey = text(input.tabKey)
  const dashboardKey = text(input.dashboardKey)
  const dashboardTab = text(input.dashboardTab)
  const path = normalizedPath(input.path)

  if (tabKey) {
    const direct = channel.tabs.find(
      (tab) => tab.tabKey === tabKey || tab.dashboardTab === tabKey,
    )
    if (direct) return direct
  }

  if (dashboardTab) {
    const legacy = channel.tabs.find(
      (tab) =>
        tab.dashboardTab === dashboardTab &&
        (!dashboardKey ||
          !tab.dashboardKey ||
          tab.dashboardKey === dashboardKey),
    )
    if (legacy) return legacy
  }

  const routeMatches = channel.tabs.filter((tab) => tab.route === path)
  if (routeMatches.length === 1) return routeMatches[0] ?? null

  if (routeMatches.length > 1 && dashboardKey) {
    const legacy = routeMatches.find(
      (tab) => !tab.dashboardKey || tab.dashboardKey === dashboardKey,
    )
    if (legacy) return legacy
  }

  return (
    channel.tabs.find((tab) => tab.tabKey === channel.defaultTab) ??
    channel.tabs[0] ??
    null
  )
}

function resolveTabItem(
  item: ChannelContentItem,
  channel: Omit<ResolvedChannel, 'defaultTab' | 'tutorial' | 'tabs'>,
): ResolvedTab | null {
  const tabKey = text(item.tabKey)
  if (!tabKey) return null

  const label = text(item.label) || text(item.title) || tabKey
  const title = text(item.title) || label
  const description = text(item.description) || channel.description
  const summary = text(item.summary) || channel.summary
  const narrative = text(item.narrative) || channel.narrative
  const dashboardKey = text(item.dashboardKey) || channel.dashboardKey
  const dashboardTab = text(item.dashboardTab) || tabKey
  const image = imagePath(
    item.image,
    channel.channelKey,
    tabKey,
    dashboardKey,
    dashboardTab,
  )
  const explicitTutorial =
    item.tutorial != null && item.tutorial.enabled !== false
  const tutorial =
    item.tutorial?.enabled === false
      ? null
      : {
          key: tabKey,
          title: text(item.tutorial?.title) || title,
          body:
            text(item.tutorial?.body) ||
            description ||
            summary ||
            narrative ||
            title,
          image: tutorialImage(item.tutorial?.image, image),
          explicit: explicitTutorial,
          ...(item.tutorial?.sections?.length
            ? {
                steps: item.tutorial.sections.map((step) => ({
                  key: text(step.key),
                  title: text(step.title),
                  body: text(step.body),
                  image: tutorialImage(step.image, ''),
                })),
              }
            : {}),
          underConstruction:
            item.tutorial?.underConstruction === true ||
            text(item.status) === 'under-construction' ||
            undefined,
        }

  const publicDirectLink =
    item.allowDirectAccess === true &&
    !text(item.requiredRole) &&
    !text(item.requiredPermission)

  return {
    key: tabKey,
    channelKey: channel.channelKey,
    tabKey,
    parentTabKey: text(item.parentTabKey),
    dashboardKey,
    dashboardTab,
    label,
    title,
    room: text(item.room) || channel.room,
    subtitle: text(item.subtitle) || channel.subtitle,
    description,
    summary,
    narrative,
    tooltip: text(item.tooltip) || channel.tooltip,
    icon: text(item.icon) || channel.icon,
    image,
    titleArt: text(item.titleArt),
    route: normalizedRoute(item.route),
    component: text(item.component),
    modelType: text(item.modelType),
    sort: order(item.sort),
    cards: item.cards ?? null,
    tutorial,
    requiredBeforeNext: Array.isArray(item.requiredBeforeNext)
      ? item.requiredBeforeNext
      : [],
    navigation: item.navigation !== false,
    allowDirectAccess: item.allowDirectAccess === true,
    requiredRole: publicDirectLink
      ? ''
      : text(item.requiredRole) || channel.requiredRole,
    requiredPermission: publicDirectLink
      ? ''
      : text(item.requiredPermission) || channel.requiredPermission,
    loadingMessage: text(item.loadingMessage) || channel.loadingMessage,
    refreshLabel: text(item.refreshLabel) || channel.refreshLabel,
    dottiTip: dialogue(item.dottiTip, item.dottitip) || channel.dottiTip,
    amiTip: dialogue(item.amiTip, item.amitip) || channel.amiTip,
    silasSays: text(item.silasSays) || channel.silasSays,
  }
}

function isLegacyHolodeckPlayTab(item: ChannelContentItem): boolean {
  return text(item.channelKey) === 'arcade' && text(item.tabKey) === 'holodeck'
}

export function resolveChannels(
  items: ChannelContentItem[],
): ResolvedChannel[] {
  const channelItems = items.filter(
    (item) => item.contentType === 'channel' && item.visible !== false,
  )
  const tabItems = items.filter(
    (item) =>
      item.contentType === 'tab' &&
      item.visible !== false &&
      !isLegacyHolodeckPlayTab(item),
  )

  return channelItems
    .map((item): ResolvedChannel | null => {
      const channelKey = text(item.channelKey)
      if (!channelKey) return null

      const label = text(item.label) || text(item.title) || channelKey
      const base = {
        key: channelKey,
        channelKey,
        dashboardKey: text(item.dashboardKey),
        label,
        title: text(item.title) || label,
        room: text(item.room) || text(item.title) || label,
        subtitle: text(item.subtitle),
        description: text(item.description),
        summary: text(item.summary),
        narrative: text(item.narrative),
        tooltip: text(item.tooltip),
        icon: text(item.icon) || 'kind-icon:folder',
        image: imagePath(item.image, channelKey),
        route: normalizedRoute(item.route) || `/${channelKey}`,
        sort: order(item.sort),
        requiredRole: text(item.requiredRole),
        requiredPermission: text(item.requiredPermission),
        loadingMessage: text(item.loadingMessage) || `Loading ${label}…`,
        refreshLabel: text(item.refreshLabel) || `Refresh ${label}`,
        dottiTip: dialogue(item.dottiTip, item.dottitip),
        amiTip: dialogue(item.amiTip, item.amitip),
        silasSays: text(item.silasSays),
      }

      const tabs = tabItems
        .filter((tab) => text(tab.channelKey) === channelKey)
        .map((tab) => resolveTabItem(tab, base))
        .filter((tab): tab is ResolvedTab => tab !== null)
        .sort((a, b) => a.sort - b.sort || a.label.localeCompare(b.label))

      const requestedDefault = text(item.defaultTab)
      const defaultTab = tabs.some((tab) => tab.tabKey === requestedDefault)
        ? requestedDefault
        : tabs[0]?.tabKey || ''
      const tabTutorialSections = tabs
        .map((tab) => tab.tutorial)
        .filter(
          (section): section is ResolvedTutorialSection => section !== null,
        )
      const authoredTutorialSections = (item.tutorial?.sections ?? []).map(
        (section): ResolvedTutorialSection => ({
          key: text(section.key),
          title: text(section.title),
          body: text(section.body),
          image: tutorialImage(section.image, base.image),
          explicit: true,
          underConstruction: section.underConstruction || undefined,
        }),
      )
      const hasAuthoredTutorialSections = authoredTutorialSections.length > 0
      const tutorialSections = hasAuthoredTutorialSections
        ? authoredTutorialSections
        : tabTutorialSections
      const sectionsSource: ResolvedTutorialChannel['sectionsSource'] =
        hasAuthoredTutorialSections ? 'authored' : 'tabs'
      const tutorial =
        item.tutorial?.enabled === false
          ? null
          : {
              key: channelKey,
              title: text(item.tutorial?.title) || base.title,
              hero: tutorialImage(
                item.tutorial?.hero,
                tutorialSections[0]?.image || base.image,
              ),
              overview:
                text(item.tutorial?.overview) ||
                base.description ||
                base.summary ||
                base.narrative ||
                base.title,
              tagline: text(item.tutorial?.tagline) || base.subtitle,
              earnings: text(item.tutorial?.earnings),
              underConstruction:
                item.tutorial?.underConstruction === true ||
                text(item.status) === 'under-construction' ||
                undefined,
              sectionsSource,
              sections: tutorialSections,
            }

      return {
        ...base,
        defaultTab,
        tutorial,
        tabs,
      }
    })
    .filter((channel): channel is ResolvedChannel => channel !== null)
    .sort((a, b) => a.sort - b.sort || a.label.localeCompare(b.label))
}

/**
 * `roles` accepts a single role or a set of them. The scalar form is kept
 * because the navigation contract verifiers build single-role viewers by hand,
 * and because a caller with one role should not have to wrap it.
 */
export function filterChannelsByRole(
  channels: ResolvedChannel[],
  roles: string | readonly string[],
): ResolvedChannel[] {
  const roleSet = new Set(
    (typeof roles === 'string' ? [roles] : roles)
      .map((role) =>
        String(role ?? '')
          .trim()
          .toUpperCase(),
      )
      .filter(Boolean),
  )

  return channels
    .filter((channel) => roleAllows(channel.requiredRole, roleSet))
    .map((channel) => {
      const tabs = channel.tabs.filter((tab) =>
        roleAllows(tab.requiredRole, roleSet),
      )

      return {
        ...channel,
        tabs,
        tutorial: channel.tutorial
          ? {
              ...channel.tutorial,
              sections:
                channel.tutorial.sectionsSource === 'tabs'
                  ? tabs
                      .map((tab) => tab.tutorial)
                      .filter(
                        (section): section is ResolvedTutorialSection =>
                          section !== null,
                      )
                  : channel.tutorial.sections,
            }
          : null,
      }
    })
}

export function resolveChannelLocation(
  channels: ResolvedChannel[],
  input: ChannelLocationInput,
): ResolvedChannelLocation | null {
  const channelKey = text(input.channelKey)
  const dashboardKey = text(input.dashboardKey)
  const path = normalizedPath(input.path)

  let channel = channelKey
    ? channels.find(
        (item) =>
          item.channelKey === channelKey || item.dashboardKey === channelKey,
      )
    : undefined

  if (!channel && dashboardKey) {
    channel = channels.find((item) => item.dashboardKey === dashboardKey)
  }

  if (!channel) {
    const matches = channels.flatMap((item) =>
      item.tabs
        .filter((tab) => tab.route === path)
        .map((tab) => ({ channel: item, tab })),
    )

    if (matches.length === 1) return matches[0] ?? null

    if (matches.length > 1 && dashboardKey) {
      const legacy = matches.find(
        ({ tab }) => !tab.dashboardKey || tab.dashboardKey === dashboardKey,
      )
      if (legacy) return legacy
    }
  }

  if (!channel) {
    channel = channels.find(
      (item) =>
        item.route === path ||
        (item.route !== '/' && path.startsWith(`${item.route}/`)),
    )
  }

  return channel
    ? {
        channel,
        tab: resolveTab(channel, input),
      }
    : null
}
