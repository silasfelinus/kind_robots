import { chatToolTurn } from './serendipityChatTools'
import {
  NOTE_ACTIONS_PER_PLAN,
  parseNotePlan,
  type NoteToolOffer,
  type PlannedNoteAction,
} from './serendipityNotebook'

const READ_START =
  /^(?:please\s+)?(?:check|find|search|look|list|show me|tell me|what(?:'s|’s|s)?|which|who(?:'s|’s|s)?|how|is|are|any|do|does|did|has|have|can you (?:check|find|see|read|show|look)|could you (?:check|find|see|read|show|look))\b/i
const COMPOUND =
  /[,;!\n]|[.?]\s+\S|\b(?:and|then|also|but|or|after|before|unless|if|while|otherwise)\b/i
const ACTION =
  /\b(?:add|approve|archive|assign|cancel|change|clear|close|create|delete|disable|dispatch|download|draft|edit|enable|execute|fix|generate|install|kill|launch|make|merge|move|pause|publish|remove|rename|repair|replace|restart|resume|run|send|set|shut|skip|start|stop|switch|update|upgrade|wipe|write)\b/i

/**
 * An all-or-nothing shortcut for independent, explicit single-service reads.
 * The ordinary chat router recognizes the lookup; the current notebook offer
 * list and planner validator still decide what can be queued. If any line is
 * ambiguous, compound, or unavailable, preserve the entire batch for planning.
 */
export function directNotebookReadPlan(
  batch: readonly string[],
  offers: readonly NoteToolOffer[],
  projects: readonly string[],
): PlannedNoteAction[] | null {
  if (!batch.length || batch.length > NOTE_ACTIONS_PER_PLAN) return null
  const allowed = new Set(offers.map(({ name }) => name))
  const result: PlannedNoteAction[] = []
  for (const line of batch) {
    if (!READ_START.test(line) || COMPOUND.test(line) || ACTION.test(line))
      return null
    const turn = chatToolTurn(line, { projects })
    if (turn?.reads.length !== 1 || turn.changes.length) return null
    const read = turn.reads[0]!
    if (!allowed.has(read.name)) return null
    // Validate one line at a time: distinct file questions may share a null
    // tool argument, but each must keep its own original search text.
    const plan = parseNotePlan(
      {
        actions: [{ lines: [1], do: read.name, title: line, arg: read.arg }],
      },
      [line],
      offers,
      projects,
    )
    if (plan?.length !== 1 || plan[0]?.kind !== 'TOOL') return null
    result.push(plan[0])
  }
  return result
}
