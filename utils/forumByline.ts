/** Presentation only: stored text and provenance are never changed. Supply a
 * name from the trusted ForumBotAuthor row, not a name parsed from the body. */
export function compactScheduledBotBody(content: string, name: string): string {
  if (!name || /[\r\n]/.test(name)) return content
  const trimmed = content.trimEnd()
  const split = trimmed.lastIndexOf('\n\n')
  if (split < 0) return content
  const suffix = trimmed.slice(split + 2)
  const opening = '_' + name + ' is an AI character made by '
  if (!suffix.startsWith(opening)) return content
  const note = suffix.slice(opening.length)
  const makerAndDisclosure =
    /^([\p{L}\p{N}_.-]{1,80})\. (?:Written|Imagined and drawn|Directed) automatically by models on a home computer\.(?: (Picked from the open ideas(?: with [1-9]\d{0,6} votes?)?\.))?_$/u
  const match = makerAndDisclosure.exec(note)
  if (!match) return content
  const body = trimmed.slice(0, split).trimEnd()
  // The vote credit is editorial information, not an account byline.
  return match[2] ? [body, match[2]].filter(Boolean).join('\n\n') : body
}

export type ForumBylinePost = {
  id: number
  room: string
  botId: number
  userId: number
}
export type ForumBylineRun = {
  postId: number | null
  room: string
  botId: number
  textJobId: number | null
}
export type ForumBylineTextJob = {
  id: number
  userId: number
  provider: string
}

export function verifiedForumModelLabels(
  posts: readonly ForumBylinePost[],
  runs: readonly ForumBylineRun[],
  jobs: readonly ForumBylineTextJob[],
): Map<number, string> {
  const byPost = new Map(posts.map((post) => [post.id, post]))
  const byJob = new Map(jobs.map((job) => [job.id, job]))
  const result = new Map<number, string>()
  for (const run of runs) {
    if (run.postId === null || run.textJobId === null) continue
    const post = byPost.get(run.postId)
    const job = byJob.get(run.textJobId)
    if (
      !post ||
      post.room !== run.room ||
      post.botId !== run.botId ||
      !job ||
      job.userId !== post.userId ||
      result.has(post.id)
    )
      continue
    const label =
      job.provider === 'ollama'
        ? 'Ollama'
        : job.provider === 'comfy'
          ? 'ComfyUI'
          : null
    if (label) result.set(post.id, label)
  }
  return result
}
