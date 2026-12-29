type RoadmapTask = { title: string; status: string }

const attention = [
  'blocked',
  'needs-human',
  'waiting',
  'review',
  'claimed',
  'ready',
]

/** Describe the synced roadmap, not the state of a live build or deployment. */
export function projectRoadmapReceipt(
  label: string,
  tasks: readonly RoadmapTask[],
  limit: number,
) {
  const count = (status: string) =>
    tasks.filter((task) => task.status === status).length
  return {
    summary: `The synced Conductor roadmap for ${label} has ${count('ready')} ready, ${count('claimed')} in progress, ${count('review')} in review, ${count('blocked')} blocked, ${count('needs-human')} awaiting human input and ${count('waiting')} waiting. This is roadmap state, not a live release check.`,
    lines: tasks
      .filter((task) => attention.includes(task.status))
      .sort((a, b) => attention.indexOf(a.status) - attention.indexOf(b.status))
      .slice(0, limit)
      .map((task) => `${task.title} (${task.status})`),
  }
}
