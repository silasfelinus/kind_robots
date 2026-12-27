export type ChatToolQuestion = { name: string; arg: string | null }

const services: readonly [RegExp, string][] = [
  [/\b(?:art\s*queue|picture generator)\b/i, 'art_queue'],
  [/\b(?:ferngrotto|home computer|local text worker)\b/i, 'home_computer'],
  [/\bsonarr\b/i, 'sonarr_queue'],
  [/\bradarr\b/i, 'radarr_queue'],
  [/\bkapowarr\b/i, 'kapowarr_queue'],
  [/\bplex\b/i, 'plex_sessions'],
  [/\b(?:pull requests?|prs?)\b/i, 'github_pull_requests'],
  [/\b(?:github issues?|open issues?)\b/i, 'github_issues'],
  [/\b(?:unread notices?|kind robots inbox|my inbox)\b/i, 'inbox'],
  [
    /\b(?:agent work orders?|agent tasks?|work with agents)\b/i,
    'agent_work_orders',
  ],
  [/\b(?:my tasks?|my to-do list|my todo list)\b/i, 'my_tasks'],
]

/** Only explicit, single-service reads. General and compound requests stay in
 * chat or the notebook; a read never stands in for a requested mutation. */
export function chatToolQuestion(input: string): ChatToolQuestion | null {
  const text = input
    .trim()
    .replace(/[’‘]/g, "'")
    .replace(/^(?:serendipity|sabrina)[:,]?\s+/i, '')
    .replace(/^(?:please\s+|(?:can|could|would) you\s+)+/i, '')
    .replace(/[?.!]+$/, '')
    .trim()
  if (
    !text ||
    text.length > 200 ||
    /[;\n!?]/.test(text) ||
    /\b(?:and|also|then|or|but|fix|repair|restart|stop|cancel|delete|remove|merge|close|edit|change|start|pause|resume|add|download|install|write|send|approve|create|execute|run|ignore)\b/i.test(
      text,
    )
  )
    return null

  const news =
    /^(?:search|check|find|show(?: me)?) (?:the )?(?:cached )?news (?:about|on|for) (.+)$/i.exec(
      text,
    )
  if (news) return { name: 'news_search', arg: news[1]! }

  const project =
    /^(?:check|show(?: me)?|what(?: is|'s)) (?:the )?(?:status|progress) (?:of|on|for) (?:the )?(.+?) project$/i.exec(
      text,
    )
  if (project) return { name: 'project_status', arg: project[1]! }
  if (
    /^(?:check|show(?: me)?|list) (?:my |the )?(?:active )?projects$/i.test(
      text,
    )
  )
    return { name: 'project_status', arg: null }

  if (
    !/^(?:check|inspect|list|show(?: me)?|what(?: is|'s| are)|which|how (?:is|are|many)|is|are|who is|who's|do (?:i|we) have)\b/i.test(
      text,
    )
  )
    return null
  const matches = services.filter(([pattern]) => pattern.test(text))
  if (matches.length !== 1) return null
  const name = matches[0]![1]
  const repo = name.startsWith('github_')
    ? /\b(?:in|for|on)\s+(?:the\s+)?([\w./-]+)(?:\s+(?:repo|repository))?$/i.exec(
        text,
      )
    : null
  return { name, arg: repo?.[1] ?? null }
}

type ChatToolReceipt =
  | {
      state: 'ok'
      result: {
        summary: string
        checkedAt?: string
        lines?: string[]
        links?: { label: string; url: string }[]
      }
    }
  | { state: string; detail: string }

/** Retain the server-generated summary, not untrusted upstream detail text
 * which would later enter the model's conversation history. */
export function chatToolReceiptText(outcome: ChatToolReceipt): string {
  if ('detail' in outcome)
    return outcome.detail.replace(
      'It will be tried again.',
      'Ask me to check again.',
    )
  return [
    outcome.result.summary,
    outcome.result.checkedAt ? 'Checked: ' + outcome.result.checkedAt : '',
    ...(outcome.result.lines?.length || outcome.result.links?.length
      ? ['For source details, ask the same question in the notebook.']
      : []),
  ]
    .filter(Boolean)
    .join('\n')
}
