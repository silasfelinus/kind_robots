const LIVE_PROJECTS = new Set(['active', 'continuous', 'playtest'])

export function personalTaskQueueKind(
  value: unknown,
): 'agent' | 'human' | null {
  if (typeof value === 'undefined' || value === 'agent') return 'agent'
  return value === 'human' ? 'human' : null
}

export function personalTaskCategory(kind: 'agent' | 'human') {
  return kind === 'agent' ? ('AGENT' as const) : ('HONEYDO' as const)
}

export function sameCommandCenterVisit(
  capturedAccount: number,
  activeAccount: number | null | undefined,
  capturedGeneration: number,
  activeGeneration: number,
  signedIn: boolean,
) {
  return (
    signedIn &&
    capturedAccount === activeAccount &&
    capturedGeneration === activeGeneration
  )
}

type ProjectTaskPreview = { id: string; title: string; status: string }
type ProjectPreview = {
  slug: string
  name: string
  conductorStatus?: string
  parentSlug?: string
  tasks: ProjectTaskPreview[]
}

export function commandCenterProjects(projects: readonly ProjectPreview[]) {
  return projects.filter(
    (project) =>
      !project.parentSlug &&
      LIVE_PROJECTS.has(project.conductorStatus ?? '') &&
      /^[a-z0-9][a-z0-9-]*$/.test(project.slug),
  )
}

export function activeCommandCenterProjects(
  projects: readonly ProjectPreview[],
) {
  return commandCenterProjects(projects)
    .slice(0, 5)
    .map(({ slug, name, tasks }) => ({
      slug,
      name,
      tasks: tasks
        .filter((task) => task.status === 'claimed' || task.status === 'review')
        .slice(0, 2)
        .map(({ id, title, status }) => ({ id, title, status })),
    }))
}
