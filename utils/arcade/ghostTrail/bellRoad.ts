import {
  createOverworldGraph,
  type MapNode,
  type MapPath,
  type WorldMap,
} from '../overworldGraph'
import { ACTS, RELIC_COUNT, STAGES } from './campaign'
import {
  BELL_ROOMS,
  BELL_SHRINES,
  BELL_SPECIAL_ID,
  shrineForSource,
} from './bellShrines'

/** Bell Road initially links the existing authored acts. Later region content
 * can add branches and secret exits without changing the traversal rules. */
const regions: WorldMap[] = STAGES.map((stage) => {
  const acts = ACTS.filter((act) => act.stage === stage.stage)
  const root: MapNode = {
    id: 'bell-road-' + stage.stage,
    name: 'BELL ROAD',
    kind: 'start',
    world: stage.stage,
    x: 28,
    y: 160,
  }
  const nodes: MapNode[] = [
    root,
    ...acts.map((act, i): MapNode => ({
      id: act.id,
      kind: act.boss ? 'castle' : act.exitRelic ? 'house' : 'level',
      world: stage.stage,
      name: act.actName,
      stage: act.id,
      secretExit: !!shrineForSource(act.id),
      x: 85 + i * (190 / Math.max(1, acts.length - 1)),
      y: i % 2 === 0 ? 118 : 160,
    })),
  ]
  const paths: MapPath[] = acts.map((act, i) => ({
    from: nodes[i]!.id,
    to: act.id,
    unlock: i === 0 ? null : { node: nodes[i]!.id, exit: 'normal' },
  }))
  for (const shrine of BELL_ROOMS.filter(
    (entry) => entry.act.stage === stage.stage,
  )) {
    const source = nodes.find((node) => node.id === shrine.source)!
    nodes.push({
      id: shrine.act.id,
      kind: 'bonus',
      world: stage.stage,
      name: shrine.act.actName,
      stage: shrine.act.id,
      x: source.x,
      y: 66,
    })
    paths.push({
      from: shrine.source,
      to: shrine.act.id,
      unlock: { node: shrine.source, exit: 'secret' },
    })
  }
  const last = acts.at(-1)
  if (last && stage.stage < STAGES.length)
    paths.push({
      from: last.id,
      to: 'bell-road-' + (stage.stage + 1),
      unlock: { node: last.id, exit: 'normal' },
      warp: 'right',
    })
  return {
    world: stage.stage,
    name: stage.name,
    special: false,
    plate: null,
    clip: null,
    nodes,
    paths,
  }
})

const lastShrine = BELL_SHRINES.at(-1)!
regions.at(-1)!.paths.push({
  from: lastShrine.act.id,
  to: BELL_SPECIAL_ID,
  unlock: { node: lastShrine.act.id, exit: 'normal' },
  requires: BELL_SHRINES.flatMap((shrine) => [
    { node: shrine.source, exit: 'secret' as const },
    { node: shrine.act.id, exit: 'normal' as const },
  ]),
  warp: 'up',
})

export const BELL_ROAD: WorldMap[] = [
  ...regions,
  {
    world: STAGES.length + 1,
    name: 'THE HUSH BETWEEN BELLS',
    special: true,
    plate: null,
    clip: null,
    nodes: [
      {
        id: BELL_SPECIAL_ID,
        kind: 'special',
        world: STAGES.length + 1,
        name: 'LANTERN BETWEEN WORLDS',
        stage: BELL_SPECIAL_ID,
        x: 160,
        y: 118,
      },
    ],
    paths: [],
  },
]

export const bellRoadGraph = createOverworldGraph(
  BELL_ROAD,
  'bell-road-1',
  (node) => !!node?.stage,
)

export type GhostRoadProgress = {
  done: string[]
  secretExits: string[]
  deaths: number
  ticks: number
  cursor?: string
}

const actIds = new Set([
  ...ACTS.map((act) => act.id),
  ...BELL_ROOMS.map((entry) => entry.act.id),
  BELL_SPECIAL_ID,
])
const secretSources = new Set(BELL_ROOMS.map((entry) => entry.source))
const bounded = (value: unknown) =>
  typeof value === 'number' && Number.isSafeInteger(value) && value >= 0
    ? value
    : 0
const ids = (value: unknown) =>
  Array.isArray(value)
    ? [
        ...new Set(
          value.filter(
            (id): id is string => typeof id === 'string' && actIds.has(id),
          ),
        ),
      ]
    : []

/** V1 saves contain an act/checkpoint, not a clear ledger. Infer only the
 * preceding acts, never a secret exit or a death count that was not recorded. */
export function readGhostRoadProgress(
  act: string,
  raw: unknown,
): GhostRoadProgress {
  const current = ACTS.findIndex((entry) => entry.id === act)
  const legacy = ACTS.slice(0, Math.max(0, current)).map((entry) => entry.id)
  if (!raw || typeof raw !== 'object')
    return { done: legacy, secretExits: [], deaths: 0, ticks: 0 }
  const p = raw as Record<string, unknown>
  const done = [...new Set([...legacy, ...ids(p.done)])]
  const secretExits = ids(p.secretExits).filter((id) => secretSources.has(id))
  const cursor =
    typeof p.cursor === 'string' &&
    bellRoadGraph.nodeReachable(p.cursor, { done, secrets: secretExits })
      ? p.cursor
      : undefined
  return {
    done,
    secretExits,
    deaths: bounded(p.deaths),
    ticks: bounded(p.ticks),
    ...(cursor ? { cursor } : {}),
  }
}

export function bellRoadCompletion(
  progress: Pick<GhostRoadProgress, 'done' | 'secretExits'>,
  relics: readonly unknown[],
) {
  const done = new Set(progress.done)
  const exits = new Set(progress.secretExits)
  const found = new Set(relics)
  const acts = ACTS.filter((act) => done.has(act.id)).length
  const shrines = BELL_ROOMS.filter((s) => done.has(s.act.id)).length
  const secrets = BELL_ROOMS.filter((s) => exits.has(s.source)).length
  const collected = ACTS.reduce(
    (n, act) => n + act.secrets.filter((s) => found.has(s.id)).length,
    0,
  )
  const special = done.has(BELL_SPECIAL_ID) ? 1 : 0
  const total = ACTS.length + RELIC_COUNT + BELL_ROOMS.length * 2 + 1
  const earned = acts + shrines + secrets + collected + special
  return {
    acts,
    shrines,
    secrets,
    relics: collected,
    special,
    percent: Math.floor((earned / total) * 100),
  }
}
