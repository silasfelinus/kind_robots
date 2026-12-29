// utils/serendipityConnections.ts
//
// How the connections page words what the tool registry reports
// (serendipity/t-069): one card per service, the worst of its tools first,
// and the steps that would fix it. Only the names of settings appear here,
// never a value or an address.
import type { ToolConnection } from './serendipityToolHealth'

export type ConnectionState =
  'working' | 'partial' | 'failing' | 'refused' | 'missing' | 'unchecked'

export type Connection = {
  label: string
  icon: string
  state: ConnectionState
  explanation: string
  uses: string[]
  asks: string[]
  tools: string[]
  missing: string[]
  settings: { name: string; present: boolean }[]
  steps: string[]
  checkedAt: string | null
  lastSuccessfulAt: string | null
  checking: boolean
  /** An app on Alexandria nobody has set up. It waits below the others. */
  waiting?: boolean
}

export const CONNECTION_STATE_LABELS: Record<ConnectionState, string> = {
  working: 'Working',
  partial: 'Partly working',
  failing: 'Not answering',
  refused: 'Key refused',
  missing: 'Not set up',
  unchecked: 'Not checked yet',
}

const WORST_FIRST: readonly ConnectionState[] = [
  'missing',
  'refused',
  'failing',
  'partial',
  'unchecked',
  'working',
]

const ICONS: Record<string, string> = {
  ArtQueue: 'kind-icon:palette',
  Ferngrotto: 'kind-icon:robot',
  'Files on your drives': 'kind-icon:folder',
  Sonarr: 'kind-icon:tv',
  Radarr: 'kind-icon:movie',
  Kapowarr: 'kind-icon:book',
  Plex: 'kind-icon:play',
  GitHub: 'kind-icon:git-branch',
  Alexandria: 'kind-icon:server',
  'Kind Robots inbox': 'kind-icon:list',
  'Conductor projects': 'kind-icon:checklist',
  'Agent work orders': 'kind-icon:robot',
  'Your to-do list': 'kind-icon:check-square',
  'Collected news': 'kind-icon:news',
  SABnzbd: 'kind-icon:download',
  qBittorrent: 'kind-icon:download',
  Lidarr: 'kind-icon:music',
  Prowlarr: 'kind-icon:search',
  Overseerr: 'kind-icon:star',
  Tautulli: 'kind-icon:history',
  Bazarr: 'kind-icon:message-square',
  Audiobookshelf: 'kind-icon:bookshelf',
  AudioBookRequest: 'kind-icon:star',
  Calibre: 'kind-icon:book-open',
  Tandoor: 'kind-icon:heart',
  PhotoPrism: 'kind-icon:camera',
  Podgrab: 'kind-icon:microphone',
  Jellyfin: 'kind-icon:movie',
  Netdata: 'kind-icon:heart-pulse',
  Dozzle: 'kind-icon:box',
}

const arr = (label: string, port: number) => [
  `In ${label}, open Settings, then General, and copy the API key.`,
  `Its address is the one you open it at, such as http://192.168.1.10:${port}. Use the server’s number, not localhost.`,
]

/** Finds the apps and their keys on Alexandria itself and saves them there. */
export const SETUP_COMMAND =
  'bash /mnt/user/appdata/kind_robots/scripts/connect-alexandria-services.sh'
const RUN_AGAIN =
  'Then run the one line above again on Alexandria and paste it when asked.'

const WHERE_TO_FIND: Record<string, string[]> = {
  Sonarr: arr('Sonarr', 8989),
  Radarr: arr('Radarr', 7878),
  Kapowarr: arr('Kapowarr', 5656),
  Plex: [
    'In Plex on the web, open any film, choose Get Info, then View XML. The token is the last part of that page’s address, after X-Plex-Token=.',
    'Its address is http://, the server’s number, then :32400. Use the number, not localhost.',
  ],
  GitHub: ['The token needs read access to the three repositories.'],
}

/** Keys only a person can make. The setup line finds the others by itself. */
const MAKE_A_KEY: Record<string, string> = {
  Audiobookshelf:
    'In Audiobookshelf, open Settings, then API Keys, and add one for your own user.',
  AudioBookRequest:
    'In AudioBookRequest, open Settings, then Account, and create an API key.',
  Tandoor: 'In Tandoor, open Settings, then API, and make a new token.',
  PhotoPrism:
    'In PhotoPrism, open Settings, then Account, then Apps and Devices, and add one.',
  Jellyfin: 'In Jellyfin, open the Dashboard, then API Keys, and add one.',
  qBittorrent:
    'It takes the name and password you sign in to qBittorrent’s page with.',
}

const WHERE_TO_PUT =
  'On Alexandria, open Docker, choose KindRobots, then Edit. Use Add another Path, Port, Variable to add each setting as a Variable, then Apply.'

function stateOf(tool: ToolConnection): ConnectionState {
  switch (tool.state) {
    case 'ok':
      return 'working'
    case 'degraded':
      return 'partial'
    case 'unconfigured':
      return 'missing'
    case 'unauthorized':
      return 'refused'
    case 'unavailable':
      return 'failing'
    default:
      return 'unchecked'
  }
}

const latest = (values: (string | null)[]) =>
  values
    .filter((value) => value !== null)
    .sort()
    .at(-1) ?? null

/** One entry per service, what needs attention first. */
export function connectionsFrom(
  tools: readonly ToolConnection[],
): Connection[] {
  const labels = [...new Set(tools.map(({ label }) => label))]
  return labels
    .map((label) => {
      const own = tools.filter((tool) => tool.label === label)
      const worst = [...own].sort(
        (a, b) =>
          WORST_FIRST.indexOf(stateOf(a)) - WORST_FIRST.indexOf(stateOf(b)),
      )[0]!
      const state = stateOf(worst)
      const optional = own.every((tool) => tool.optional)
      const settings = [
        ...new Map(
          own
            .flatMap(({ requirements }) => requirements ?? [])
            .map((setting) => [setting.name, setting]),
        ).values(),
      ]
      return {
        label,
        icon: ICONS[label] ?? 'kind-icon:link',
        state,
        explanation:
          state === 'working' || state === 'unchecked' ? '' : worst.explanation,
        uses: own.map(({ use }) => use),
        asks: own.map(({ ask }) => ask),
        tools: own.map(({ name }) => name),
        missing: settings
          .filter(({ present }) => !present)
          .map(({ name }) => name),
        settings,
        steps:
          settings.length && (state === 'missing' || state === 'refused')
            ? optional && state === 'missing'
              ? [
                  ...(MAKE_A_KEY[label]
                    ? [MAKE_A_KEY[label], RUN_AGAIN]
                    : ['The one line above finds what it needs.']),
                ]
              : [
                  ...(WHERE_TO_FIND[label] ??
                    (MAKE_A_KEY[label] ? [MAKE_A_KEY[label]] : [])),
                  WHERE_TO_PUT,
                ]
            : [],
        waiting: optional && state === 'missing',
        checkedAt: latest(own.map(({ checkedAt }) => checkedAt)),
        lastSuccessfulAt: latest(
          own.map(({ lastSuccessfulAt }) => lastSuccessfulAt),
        ),
        checking: own.some(({ checking }) => checking),
      }
    })
    .sort((a, b) => WORST_FIRST.indexOf(a.state) - WORST_FIRST.indexOf(b.state))
}

/** What she can’t do yet, and what each would take. */
export const NOT_CONNECTED_YET = [
  {
    label: 'Web search',
    needs:
      'A search service you pick. Until then she only searches news collected here.',
  },
  {
    label: 'Alexandria’s logs',
    needs:
      'She can see whether the apps are running, but not what they write down. Logs can hold private things, so that needs its own rules first.',
  },
  {
    label: 'Pictures, PDFs and videos in your files',
    needs:
      'She finds them by name but can’t read inside pictures and videos yet. PDFs need one small add-on on Ferngrotto.',
  },
  {
    label: 'Changing things for you',
    needs:
      'She can change your files and, with your yes each time, request a film, show or audiobook. Merging and restarting are still yours.',
  },
] as const

export function agoLabel(value: string | null, now: number): string {
  const at = value ? Date.parse(value) : NaN
  if (!Number.isFinite(at)) return ''
  const minutes = Math.max(0, Math.round((now - at) / 60_000))
  if (minutes < 1) return 'just now'
  if (minutes < 60) return `${minutes} min ago`
  const hours = Math.round(minutes / 60)
  if (hours < 48) return `${hours} ${hours === 1 ? 'hour' : 'hours'} ago`
  return `${Math.round(hours / 24)} days ago`
}

/** The page as text, to paste to whoever is helping. */
export function connectionsReport(
  connections: readonly Connection[],
  when: string,
): string {
  const working = connections.filter(({ state }) => state === 'working')
  const waiting = connections.filter(({ waiting }) => waiting)
  return [
    `Serendipity’s connections, ${when}`,
    `Working: ${working.map(({ label }) => label).join(', ') || 'none'}`,
    ...connections
      .filter(({ state, waiting }) => state !== 'working' && !waiting)
      .map(({ label, state, missing, explanation }) =>
        [
          `${label}: ${CONNECTION_STATE_LABELS[state]}.`,
          missing.length ? `Missing ${missing.join(' and ')}.` : explanation,
        ]
          .filter(Boolean)
          .join(' '),
      ),
    ...(waiting.length
      ? [`Not set up: ${waiting.map(({ label }) => label).join(', ')}`]
      : []),
  ].join('\n')
}
