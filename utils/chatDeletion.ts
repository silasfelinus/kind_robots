// utils/chatDeletion.ts
//
// What deleting a text or a thread leaves behind (Chat Friend). The queue's
// job rows keep how a reply was written, such as its model and timing, but no
// longer what was said, and a chat that began as a walk-in loses the lines it
// was handed. Pure rules, shared by the server and the test.
import { CHAT_CALL_JOB_PREFIX } from './chatFriendCall'
import { CHAT_FRIEND_JOB_PREFIX } from './chatFriend'
import { CHAT_OPENER_JOB_PREFIX, type ChatScene } from './chatFriendEncounter'
import {
  CHAT_FIRST_TEXT_JOB_PREFIX,
  CHAT_MEMORY_JOB_PREFIX,
} from './chatFriendMemory'
import { CHAT_TITLE_JOB_PREFIX } from './chatThreadTitle'
import { CHAT_TOOL_JOB_PREFIX } from './serendipityChatTools'

/** How the keys of every job that carries a thread's texts begin. */
export function threadJobPrefixes(threadId: number): string[] {
  return [
    CHAT_FRIEND_JOB_PREFIX,
    CHAT_CALL_JOB_PREFIX,
    CHAT_MEMORY_JOB_PREFIX,
    CHAT_FIRST_TEXT_JOB_PREFIX,
    CHAT_OPENER_JOB_PREFIX,
    CHAT_TITLE_JOB_PREFIX,
    CHAT_TOOL_JOB_PREFIX,
  ].map((prefix) => `${prefix}${threadId}:`)
}

function withField(raw: string, field: string, value: unknown): string {
  try {
    const row = JSON.parse(raw) as unknown
    if (!row || typeof row !== 'object' || Array.isArray(row)) return '{}'
    const { sealed: _, ...rest } = row as Record<string, unknown>
    return JSON.stringify({ ...rest, [field]: value })
  } catch {
    return '{}'
  }
}

/** A finished job without the words that went in and came out. */
export function emptiedJob(job: { request: string; result: string | null }) {
  return {
    request: withField(job.request, 'messages', []),
    result: job.result === null ? null : withField(job.result, 'text', ''),
  }
}

const squeezed = (value: string) => value.replace(/\s+/g, ' ').trim()

/** The scene without lines handed over from a deleted text, or from the whole
 * thread when no text is given. Null when nothing in it changes. */
export function sceneWithout(
  scene: ChatScene | null,
  threadId: number,
  content: string | null,
): ChatScene | null {
  if (!scene?.handoff || scene.handoff.fromThreadId !== threadId) return null
  const start = content === null ? '' : squeezed(content).slice(0, 120)
  const lines =
    content === null
      ? []
      : scene.handoff.lines.filter(
          (line) =>
            !start || !line.slice(line.indexOf(': ') + 2).startsWith(start),
        )
  if (content !== null && lines.length === scene.handoff.lines.length)
    return null
  return {
    ...scene,
    handoff: {
      ...scene.handoff,
      lines,
      topic: content === null ? '' : scene.handoff.topic,
    },
  }
}
