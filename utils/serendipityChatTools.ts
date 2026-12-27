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

/** Parse a single explicit read clause. A read never stands in for a
 * requested mutation. Compound plans are validated separately below. */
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

export type ChatToolRead = ChatToolQuestion & { text: string }

// Only allow exact service aliases as shorthand after an explicit first read.
// Never guess what a fragment of a write request or conversational sentence means.
const bareServices =
  /^(?:art\s*queue|picture generator|ferngrotto|home computer|local text worker|sonarr|radarr|kapowarr|plex|pull requests?|prs?|github issues?|open issues?|unread notices?|kind robots inbox|my inbox|agent work orders?|agent tasks?|my tasks?|my to-do list|my todo list)$/i

/** A bounded, all-or-nothing parser for independent, explicit read clauses. */
export function chatToolReadPlan(input: string): ChatToolRead[] | null {
  const single = chatToolQuestion(input)
  if (single) return [{ ...single, text: input }]
  if (input.length > 600 || /\b(?:or|but)\b/i.test(input)) return null
  const clauses = input.split(/\s*(?:;|\n|\band(?:\s+also)?\b|\bthen\b)\s*/i)
  if (clauses.length < 2 || clauses.length > 4) return null
  const plan: ChatToolRead[] = []
  for (const [index, clause] of clauses.entries()) {
    const text = clause.trim()
    const shorthand = text.replace(/[?.!]+$/, '').trim()
    const question = chatToolQuestion(
      index > 0 && bareServices.test(shorthand) ? 'Check ' + shorthand : text,
    )
    if (!question) return null
    if (
      !plan.some(
        (read) => read.name === question.name && read.arg === question.arg,
      )
    )
      plan.push({ ...question, text })
  }
  return plan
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

/** Keep each source and failure separate; one check cannot mask another. */
export function chatToolReadReceipt(
  read: ChatToolRead,
  outcome: ChatToolReceipt,
): string {
  return [
    'Source: ' + read.name.replace(/_/g, ' '),
    chatToolReceiptText(outcome),
  ].join('\n')
}
