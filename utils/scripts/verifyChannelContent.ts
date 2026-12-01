// /utils/scripts/verifyChannelContent.ts
import { readdir, readFile } from 'node:fs/promises'
import { dirname, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { parse as parseYaml } from 'yaml'
import { validateNavManifest, type NavManifestEntry } from '@/utils/navManifest'
import { PROJECT_PLACEMENTS } from '@/utils/projectPlacements'

type FrontMatter = Record<string, string>
type NavigationDocument = {
  file: string
  contentType: string
  channelKey: string
  tabKey: string
  parentTabKey: string
  defaultTab: string
  route: string
  requiredRole: string
  requiredPermission: string
  dashboardKey: string
  dashboardTab: string
  cardsKey: string
}

const expectedChannels = ['arcade', 'projects', 'admin', 'home']
const allowedRoles = new Set([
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
const allowedPermissions = new Set([
  'authenticated',
  'member',
  'family',
  'mature',
  'adult',
  'admin',
])
const navigationKeyPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/
const scriptDirectory = dirname(fileURLToPath(import.meta.url))
const repositoryRoot = resolve(scriptDirectory, '../..')
const contentDirectory = resolve(repositoryRoot, 'content')
const channelsDirectory = resolve(contentDirectory, 'channels')
const componentsDirectory = resolve(repositoryRoot, 'components')
const channelSelectorFile = resolve(
  componentsDirectory,
  'navigation/channel-select.vue',
)

function cleanValue(value: string): string {
  const trimmed = value.trim()
  const quote = trimmed[0]
  return (quote === "'" || quote === '"') && trimmed.endsWith(quote)
    ? trimmed.slice(1, -1)
    : trimmed
}

function parseFrontMatter(source: string): FrontMatter {
  const match = source.match(/^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/)
  if (!match?.[1]) return {}

  const result: FrontMatter = {}
  for (const line of match[1].split(/\r?\n/)) {
    if (!line.trim() || /^\s/.test(line)) continue
    const separator = line.indexOf(':')
    if (separator < 1) continue
    result[line.slice(0, separator).trim()] = cleanValue(
      line.slice(separator + 1),
    )
  }
  return result
}

async function markdownFiles(directory: string): Promise<string[]> {
  const entries = await readdir(directory, { withFileTypes: true })
  return (
    await Promise.all(
      entries.map(async (entry) => {
        const path = resolve(directory, entry.name)
        if (entry.isDirectory()) return markdownFiles(path)
        return entry.isFile() && entry.name.endsWith('.md') ? [path] : []
      }),
    )
  ).flat()
}

/*
 * Every component name an MDC block in a content file may legally mount.
 *
 * nuxt.config.ts registers components with `pathPrefix: false`, so the mount
 * name is the BARE filename -- `components/navigation/navigation-health.vue`
 * mounts as `:navigation-health`, not `:navigation-navigation-health`. Getting
 * that wrong yields a component Vue silently cannot resolve, and the route
 * renders nothing at all.
 *
 * Resolved from the files on disk rather than from `.nuxt/components.d.ts`,
 * because that is a build artifact this script must not depend on -- it runs
 * standalone in CI, before any `nuxi prepare`.
 */
async function componentMountNames(): Promise<Set<string>> {
  const names = new Set<string>()
  const walk = async (directory: string): Promise<void> => {
    const entries = await readdir(directory, { withFileTypes: true })
    for (const entry of entries) {
      const path = resolve(directory, entry.name)
      if (entry.isDirectory()) await walk(path)
      else if (entry.isFile() && entry.name.endsWith('.vue')) {
        names.add(entry.name.slice(0, -'.vue'.length))
      }
    }
  }
  await walk(componentsDirectory)
  return names
}

/*
 * Mount names used by a content file's MDC body.
 *
 * Same block shape verifyLayoutContract.ts already counts for its one-mdc rule
 * (a line that is nothing but `:name` or `::name`), lifted here so the two
 * scripts agree on what a mount is. That script knows which components a page
 * mounts; it just never checked they exist.
 */
function mdcMounts(source: string): string[] {
  const body = source.replace(/^---[\s\S]*?\n---\n/, '')
  return body
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => /^:{1,2}[a-z][a-z0-9-]*$/.test(line))
    .map((line) => line.replace(/^:{1,2}/, ''))
}

async function readDocument(file: string): Promise<NavigationDocument> {
  const frontMatter = parseFrontMatter(await readFile(file, 'utf8'))
  return {
    file: relative(repositoryRoot, file),
    contentType: frontMatter.contentType ?? '',
    channelKey: frontMatter.channelKey ?? '',
    tabKey: frontMatter.tabKey ?? '',
    parentTabKey: frontMatter.parentTabKey ?? '',
    defaultTab: frontMatter.defaultTab ?? '',
    route: frontMatter.route ?? '',
    requiredRole: (frontMatter.requiredRole ?? '').toUpperCase(),
    requiredPermission: (frontMatter.requiredPermission ?? '').toLowerCase(),
    dashboardKey: frontMatter.dashboardKey ?? '',
    dashboardTab: frontMatter.dashboardTab ?? '',
    cardsKey: frontMatter.cards ?? '',
  }
}

function addError(
  errors: string[],
  document: NavigationDocument,
  message: string,
): void {
  errors.push(`${document.file}: ${message}`)
}

function validateAccess(errors: string[], document: NavigationDocument): void {
  if (document.requiredRole && !allowedRoles.has(document.requiredRole)) {
    addError(errors, document, `unknown requiredRole ${document.requiredRole}`)
  }
  // requiredRole is a membership test and a logged-out viewer resolves to USER,
  // so GUEST matches almost nobody and the entry ends up admin-only. Public
  // entries leave requiredRole unset (Silas, 2026-10-07: Play was admin-gated).
  if (document.requiredRole === 'GUEST') {
    addError(
      errors,
      document,
      'requiredRole GUEST hides the entry from everyone but admins; leave requiredRole unset for public entries',
    )
  }
  if (
    document.requiredPermission &&
    !allowedPermissions.has(document.requiredPermission)
  ) {
    addError(
      errors,
      document,
      `unknown requiredPermission ${document.requiredPermission}`,
    )
  }
}

function validateKey(
  errors: string[],
  document: NavigationDocument,
  label: string,
  value: string,
): void {
  if (value && !navigationKeyPattern.test(value)) {
    addError(errors, document, `${label} must use lowercase kebab-case`)
  }
}

function validateChannelDocument(
  errors: string[],
  document: NavigationDocument,
): void {
  if (!document.contentType) addError(errors, document, 'missing contentType')
  if (!document.channelKey) addError(errors, document, 'missing channelKey')
  if (!['channel', 'tab'].includes(document.contentType)) {
    addError(errors, document, `invalid contentType ${document.contentType}`)
  }
  validateKey(errors, document, 'channelKey', document.channelKey)
  validateKey(errors, document, 'tabKey', document.tabKey)
  validateKey(errors, document, 'parentTabKey', document.parentTabKey)
  validateKey(errors, document, 'defaultTab', document.defaultTab)
  validateAccess(errors, document)
}

function validatePageDocument(
  errors: string[],
  document: NavigationDocument,
): void {
  if (document.contentType && document.contentType !== 'page') {
    addError(
      errors,
      document,
      `unexpected page contentType ${document.contentType}`,
    )
  }
  validateKey(errors, document, 'channelKey', document.channelKey)
  validateKey(errors, document, 'tabKey', document.tabKey)
  validateAccess(errors, document)
}

async function validateChannelSelectorOverflow(
  errors: string[],
): Promise<void> {
  const source = await readFile(channelSelectorFile, 'utf8')
  const flyoutClass = source.match(
    /ref="channelFlyout"[\s\S]*?class="([^"]+)"/,
  )?.[1]

  if (!flyoutClass) {
    errors.push(
      'components/navigation/channel-select.vue: channel tab flyout class could not be resolved',
    )
    return
  }

  const classes = new Set(flyoutClass.split(/\s+/))
  for (const requiredClass of [
    'flex-nowrap',
    'overflow-x-hidden',
    'kr-anchor-scroll',
  ]) {
    if (!classes.has(requiredClass)) {
      errors.push(
        `components/navigation/channel-select.vue: channel tab flyout requires ${requiredClass} so long tab lists stay in one vertically scrollable column`,
      )
    }
  }

  if (!source.includes('maxHeight: `${channelFlyoutMaxHeight}px`')) {
    errors.push(
      'components/navigation/channel-select.vue: channel tab flyout must retain its viewport-derived maxHeight',
    )
  }
}

/*
 * Nuxt Content parses frontmatter as real YAML, but parseFrontMatter() above
 * reads it line by line. An unquoted value holding ": " (a description like
 * "from a pitch: write lyrics") is a YAML error, so Nuxt Content drops the
 * whole document, while the line reader still sees a valid tab and passes it.
 * The admin Music Video tab vanished from the nav exactly that way
 * (2026-10-06). Parse every content file's frontmatter strictly so that class
 * of break fails CI instead of silently hiding a page.
 */
async function validateStrictFrontMatter(errors: string[]): Promise<void> {
  for (const file of await markdownFiles(contentDirectory)) {
    const match = (await readFile(file, 'utf8')).match(
      /^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/,
    )
    if (!match?.[1]) continue
    try {
      parseYaml(match[1])
    } catch (error) {
      const message =
        error instanceof Error ? error.message.split('\n')[0] : String(error)
      errors.push(
        `${relative(repositoryRoot, file)}: frontmatter is not valid YAML, so Nuxt Content drops the page (${message}). Quote any value that contains ": ".`,
      )
    }
  }
}

function hasText(value: unknown): boolean {
  return typeof value === 'string' && value.trim().length > 0
}

async function validateChannelTutorial(
  errors: string[],
  channel: NavigationDocument,
): Promise<void> {
  const source = await readFile(resolve(repositoryRoot, channel.file), 'utf8')
  const frontMatter = source.match(
    /^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/,
  )?.[1]
  if (!frontMatter) {
    addError(errors, channel, 'missing YAML frontmatter for channel tutorial')
    return
  }

  let metadata: Record<string, unknown>
  try {
    metadata = parseYaml(frontMatter) as Record<string, unknown>
  } catch {
    return
  }

  const tutorial = metadata?.tutorial
  if (!tutorial || typeof tutorial !== 'object' || Array.isArray(tutorial)) {
    addError(errors, channel, 'channel requires an authored tutorial overview')
    return
  }

  const fields = tutorial as Record<string, unknown>
  for (const field of ['title', 'overview', 'hero']) {
    if (!hasText(fields[field])) {
      addError(
        errors,
        channel,
        `tutorial.${field} must contain authored text or a hero image path`,
      )
    }
  }
  if (!Array.isArray(fields.sections) || fields.sections.length === 0) {
    addError(
      errors,
      channel,
      'tutorial.sections requires at least one authored section',
    )
    return
  }

  const seenKeys = new Set<string>()
  for (const [index, rawSection] of fields.sections.entries()) {
    const section =
      rawSection && typeof rawSection === 'object' && !Array.isArray(rawSection)
        ? (rawSection as Record<string, unknown>)
        : {}
    for (const field of ['key', 'title', 'body', 'image']) {
      if (!hasText(section[field])) {
        addError(
          errors,
          channel,
          `tutorial.sections[${index}].${field} is required`,
        )
      }
    }
    if (hasText(section.key)) {
      const key = section.key as string
      if (seenKeys.has(key))
        addError(errors, channel, `duplicate tutorial section key ${key}`)
      seenKeys.add(key)
    }
  }
}

async function main(): Promise<void> {
  const documents = await Promise.all(
    (await markdownFiles(channelsDirectory)).map(readDocument),
  )
  const errors: string[] = []
  await validateStrictFrontMatter(errors)
  await validateChannelSelectorOverflow(errors)
  const channels = documents.filter((item) => item.contentType === 'channel')
  const tabs = documents.filter((item) => item.contentType === 'tab')
  const channelsByKey = new Map(
    channels.map((channel) => [channel.channelKey, channel]),
  )
  const tabsByLocation = new Map<string, NavigationDocument>()
  const tabsByChannelRoute = new Map<string, NavigationDocument[]>()

  for (const document of documents) validateChannelDocument(errors, document)

  await Promise.all(
    channels.map((channel) => validateChannelTutorial(errors, channel)),
  )

  for (const channel of channels) {
    if (!channel.defaultTab) addError(errors, channel, 'missing defaultTab')
    if (!channel.route.startsWith('/'))
      addError(errors, channel, 'route must start with /')
    if (!expectedChannels.includes(channel.channelKey)) {
      addError(
        errors,
        channel,
        `unexpected top-level channel ${channel.channelKey}`,
      )
    }
  }
  for (const expected of expectedChannels) {
    if (!channelsByKey.has(expected))
      errors.push(`missing required channel ${expected}`)
  }

  for (const tab of tabs) {
    if (!tab.tabKey) {
      addError(errors, tab, 'missing tabKey')
      continue
    }
    if (!channelsByKey.has(tab.channelKey)) {
      addError(errors, tab, `unknown parent channel ${tab.channelKey}`)
    }

    const location = `${tab.channelKey}/${tab.tabKey}`
    const duplicate = tabsByLocation.get(location)
    if (duplicate)
      errors.push(`${tab.file}: duplicates ${location} from ${duplicate.file}`)
    else tabsByLocation.set(location, tab)

    if (tab.route) {
      if (!tab.route.startsWith('/')) {
        addError(errors, tab, 'route must start with /')
      } else {
        const routeLocation = `${tab.channelKey}:${tab.route}`
        const routeTabs = tabsByChannelRoute.get(routeLocation) ?? []
        routeTabs.push(tab)
        tabsByChannelRoute.set(routeLocation, routeTabs)
      }
    }
  }

  for (const tab of tabs) {
    if (tab.parentTabKey) {
      const parentLocation = `${tab.channelKey}/${tab.parentTabKey}`
      const parent = tabsByLocation.get(parentLocation)

      if (!parent) {
        addError(errors, tab, `unknown parent tab ${parentLocation}`)
      } else if (parent.parentTabKey) {
        addError(
          errors,
          tab,
          `nested subtabs deeper than one level are not supported: ${parentLocation}`,
        )
      }

      if (!tab.route.startsWith('/')) {
        addError(errors, tab, 'subtab destinations require a route')
      }
      continue
    }

    const children = tabs.filter(
      (candidate) =>
        candidate.channelKey === tab.channelKey &&
        candidate.parentTabKey === tab.tabKey,
    )
    if (!children.length && !tab.route.startsWith('/')) {
      addError(errors, tab, 'route-less tabs must have at least one subtab')
    }
  }

  for (const channel of channels) {
    const location = `${channel.channelKey}/${channel.defaultTab}`
    const defaultTab = channel.defaultTab
      ? tabsByLocation.get(location)
      : undefined

    if (channel.defaultTab && !defaultTab) {
      addError(errors, channel, `defaultTab does not exist: ${location}`)
    } else if (defaultTab && !defaultTab.route.startsWith('/')) {
      addError(
        errors,
        channel,
        `defaultTab must be a routed destination: ${location}`,
      )
    }
  }

  for (const [slug, placement] of Object.entries(PROJECT_PLACEMENTS)) {
    if (!channelsByKey.has(placement.channelKey)) {
      errors.push(`${slug}: unknown placement channel ${placement.channelKey}`)
    }
    const location = `${placement.channelKey}/${placement.tabKey}`
    if (!tabsByLocation.has(location))
      errors.push(`${slug}: unknown placement tab ${location}`)
  }

  const pageFiles = (await markdownFiles(contentDirectory)).filter(
    (file) => !file.startsWith(channelsDirectory),
  )
  const pageDocuments = await Promise.all(pageFiles.map(readDocument))
  let placedPages = 0
  for (const page of pageDocuments) {
    validatePageDocument(errors, page)
    if (!page.channelKey && !page.tabKey) continue
    placedPages += 1
    if (!page.channelKey || !page.tabKey) {
      addError(errors, page, 'channelKey and tabKey must be declared together')
      continue
    }
    const location = `${page.channelKey}/${page.tabKey}`
    if (!tabsByLocation.has(location))
      addError(errors, page, `references unknown tab ${location}`)
  }

  /*
   * A mount that resolves to no component renders a BLANK page, and until now
   * nothing checked it: this script and verifyNavManifest.ts both read only
   * frontmatter. That is how /navigation-health and /project-placement -- two
   * live admin tabs -- shipped mounting `:navigation-navigation-health` and
   * `:projects-project-placement-manager`, neither of which exists.
   */
  const knownComponents = await componentMountNames()
  let checkedMounts = 0
  for (const file of pageFiles) {
    const mounts = mdcMounts(await readFile(file, 'utf8'))
    for (const mount of mounts) {
      checkedMounts += 1
      if (knownComponents.has(mount)) continue
      const nearest = [...knownComponents].find(
        (name) => mount.endsWith(name) || name.endsWith(mount),
      )
      errors.push(
        `${relative(repositoryRoot, file)}: mounts :${mount}, which is not a component` +
          (nearest
            ? ` (components are registered with pathPrefix:false, so the mount is the bare filename — did you mean :${nearest}?)`
            : ''),
      )
    }
  }

  const manifestEntries: NavManifestEntry[] = tabs
    .filter((tab) => tab.route.startsWith('/'))
    .map((tab) => ({
      file: tab.file,
      channelKey: tab.channelKey,
      tabKey: tab.tabKey,
      dashboardKey: tab.dashboardKey,
      dashboardTab: tab.dashboardTab,
      cardsKey: tab.cardsKey,
      route: tab.route,
    }))
  const manifestIssues = validateNavManifest(manifestEntries)
  const manifestWarnings = manifestIssues.filter(
    (issue) => issue.severity === 'warning',
  )
  const manifestErrors = manifestIssues.filter(
    (issue) => issue.severity === 'error',
  )

  for (const warning of manifestWarnings) {
    console.warn(
      `- ${warning.file} (${warning.channelKey}/${warning.tabKey}): ${warning.message}`,
    )
  }
  if (manifestWarnings.length) {
    console.warn(
      `Channel content contract: ${manifestWarnings.length} nav manifest warning(s) reported above (tracked by interface-vision/t-034, not yet CI-blocking).`,
    )
  }
  for (const error of manifestErrors) {
    errors.push(
      `${error.file} (${error.channelKey}/${error.tabKey}): ${error.message}`,
    )
  }

  if (errors.length) {
    console.error(
      `Channel content contract failed with ${errors.length} error(s):`,
    )
    for (const error of errors) console.error(`- ${error}`)
    process.exitCode = 1
    return
  }

  const sharedRouteGroups = Array.from(tabsByChannelRoute.values()).filter(
    (routeTabs) => routeTabs.length > 1,
  )
  console.log(
    `Channel content contract passed: ${channels.length} channels, ${tabs.length} tabs, ${placedPages} placed pages, ${Object.keys(PROJECT_PLACEMENTS).length} project placements, ${sharedRouteGroups.length} shared-route groups, ${allowedRoles.size} roles, ${allowedPermissions.size} capabilities, ${checkedMounts} MDC mounts resolved, ${manifestWarnings.length} nav manifest warnings, and 0 nav manifest errors.`,
  )
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error)
  process.exitCode = 1
})
