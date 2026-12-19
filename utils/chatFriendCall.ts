// utils/chatFriendCall.ts
//
// Pure rules for Chat Friend voice calls (chat-friend phase 4), shared by the
// Nitro routes, the call store and the contract test: call statuses and end
// reasons, the timers that end a quiet or abandoned call, the spoken-call
// prompt, the partner voices that run in the browser, and the line a finished
// call leaves in the thread.
import { CHAT_EXPRESSIONS } from './chatFriend'

export const CHAT_CALL_TURN_KIND = 'CALL'
export const CHAT_CALL_SUMMARY_KIND = 'CALL_SUMMARY'
export const CHAT_CALL_JOB_PREFIX = 'chat-friend:call:'
export const CHAT_CALL_TURN_TOKENS = 160
export const CHAT_CALL_TURN_PRIORITY = 100
export const CHAT_CALL_TURN_DEADLINE_MS = 3 * 60_000
export const CHAT_CALL_MAX_TURN = 600
export const CHAT_CALL_HISTORY = 20
export const CHAT_CALL_POLL_MS = 1500
export const CHAT_CALL_STALE_MS = 45_000
export const CHAT_CALL_IDLE_MS = 3 * 60_000
export const CHAT_CALL_RING_MS = 6 * 60_000
export const PROTECT_ART_CONTROL_ID = 4

export const CHAT_CALL_STATUSES = ['RINGING', 'CONNECTED', 'ENDED'] as const
export type ChatCallStatus = (typeof CHAT_CALL_STATUSES)[number]

export const CHAT_CALL_END_REASONS = [
  'HUNG_UP',
  'ART_UNPAUSED',
  'ART_PROTECTED',
  'ART_BUSY',
  'IDLE',
  'DROPPED',
  'CHAT_OFF',
  'ERROR',
] as const
export type ChatCallEndReason = (typeof CHAT_CALL_END_REASONS)[number]

export function isLiveCallStatus(status: string): boolean {
  return status === 'RINGING' || status === 'CONNECTED'
}

export function parseEndReason(value: unknown): ChatCallEndReason {
  return (CHAT_CALL_END_REASONS as readonly string[]).includes(String(value))
    ? (value as ChatCallEndReason)
    : 'HUNG_UP'
}

export type CallClock = {
  status: string
  createdAt: Date
  connectedAt: Date | null
  heartbeatAt: Date
  lastTurnAt: Date | null
}

/** Why a live call should end now on its own, or null while it is fine. */
export function callExpiry(
  call: CallClock,
  now: Date,
): ChatCallEndReason | null {
  if (!isLiveCallStatus(call.status)) return null
  const at = now.getTime()
  if (at - call.heartbeatAt.getTime() > CHAT_CALL_STALE_MS) return 'DROPPED'
  if (call.status === 'RINGING')
    return at - call.createdAt.getTime() > CHAT_CALL_RING_MS ? 'ART_BUSY' : null
  const quietSince = (
    call.lastTurnAt ??
    call.connectedAt ??
    call.createdAt
  ).getTime()
  return at - quietSince > CHAT_CALL_IDLE_MS ? 'IDLE' : null
}

export function parseCallTurn(
  value: unknown,
): { content: string; requestId: string } | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null
  const row = value as Record<string, unknown>
  if (typeof row.content !== 'string' || typeof row.requestId !== 'string')
    return null
  const content = row.content.replace(/\s+/g, ' ').trim()
  const requestId = row.requestId.trim().toLowerCase()
  if (!content || content.length > CHAT_CALL_MAX_TURN) return null
  if (!/^[a-f0-9-]{8,64}$/.test(requestId)) return null
  return { content, requestId }
}

export function callJobKey(threadId: number, messageId: number): string {
  return CHAT_CALL_JOB_PREFIX + threadId + ':' + messageId
}

export function callInstruction(viewerName: string): string {
  return [
    `You are on a live voice call with ${viewerName}. Your words are spoken aloud the moment you finish.`,
    'Talk the way people talk on the phone: 1 or 2 short spoken sentences, warm and natural.',
    'No lists, no emoji, no markdown, no stage directions, no narration in asterisks.',
    'Their words come from speech recognition, so read past small mishearings.',
    'Keep the conversation going, and ask something back now and then.',
    'Finish with exactly one mood tag on its own at the very end, chosen from: ' +
      CHAT_EXPRESSIONS.map((tag) => '[' + tag + ']').join(' '),
  ].join('\n')
}

/** Strips what a voice should not read out: emoji, markdown marks, links. */
export function speakableText(text: string): string {
  return text
    .replace(/https?:\/\/\S+/g, '')
    .replace(/[*_`#>~]+/g, '')
    .replace(/\p{Extended_Pictographic}/gu, '')
    .replace(/\s+/g, ' ')
    .trim()
}

/** A reply cut into speakable sentences, short ones joined to the next, so
 * the first sentence can play while the rest is still being voiced. */
export function splitSentences(text: string): string[] {
  const clean = speakableText(text)
  if (!clean) return []
  const parts = clean.match(/[^.!?…]+[.!?…]+["')\]]*\s*|[^.!?…]+$/g) ?? [clean]
  const sentences: string[] = []
  for (const part of parts) {
    const line = part.trim()
    if (!line) continue
    const last = sentences[sentences.length - 1]
    if (last && last.length < 24)
      sentences[sentences.length - 1] = last + ' ' + line
    else sentences.push(line)
  }
  return sentences
}

const PICKUP_LINES = [
  'Hey! I was hoping you would call.',
  'Hi! Good to hear your voice.',
  'Hey you. What is going on?',
  'Hello! Perfect timing, I was just thinking about you.',
  'Hi there! What is up?',
]

export function pickupLine(seed: number): string {
  return PICKUP_LINES[Math.abs(Math.trunc(seed)) % PICKUP_LINES.length]!
}

/** Kokoro voices offered for partners. The ids are Kokoro's own voice names. */
export const CHAT_CALL_VOICES = [
  { id: 'af_heart', label: 'Heart' },
  { id: 'af_bella', label: 'Bella' },
  { id: 'af_nicole', label: 'Nicole' },
  { id: 'af_sky', label: 'Sky' },
  { id: 'af_nova', label: 'Nova' },
  { id: 'am_michael', label: 'Michael' },
  { id: 'am_fenrir', label: 'Fenrir' },
  { id: 'am_puck', label: 'Puck' },
  { id: 'am_echo', label: 'Echo' },
  { id: 'am_liam', label: 'Liam' },
  { id: 'bf_emma', label: 'Emma' },
  { id: 'bf_lily', label: 'Lily' },
  { id: 'bm_george', label: 'George' },
  { id: 'bm_fable', label: 'Fable' },
  { id: 'bm_lewis', label: 'Lewis' },
] as const
export type ChatCallVoice = (typeof CHAT_CALL_VOICES)[number]['id']

export function isCallVoice(value: unknown): value is ChatCallVoice {
  return CHAT_CALL_VOICES.some((voice) => voice.id === value)
}

/** The partner's saved call voice, then their shared character voice, then a
 * steady pick from their key. */
export function callVoiceFor(
  key: string,
  saved: string | null | undefined,
  shared?: string | null,
): ChatCallVoice {
  if (isCallVoice(saved)) return saved
  if (isCallVoice(shared)) return shared
  let hash = 0
  for (const char of key) hash = (hash * 31 + char.charCodeAt(0)) >>> 0
  return CHAT_CALL_VOICES[hash % CHAT_CALL_VOICES.length]!.id
}

const END_LINES: Record<ChatCallEndReason, string> = {
  HUNG_UP: '',
  ART_UNPAUSED:
    'Art took the GPU back, so the call ended and texting picks up again.',
  ART_PROTECTED: 'Art is protected right now, so the call ended.',
  ART_BUSY: 'Art stayed busy, so the call did not connect.',
  IDLE: 'The line went quiet for a few minutes, so the call ended.',
  DROPPED: 'The call dropped.',
  CHAT_OFF: 'Chat was switched off, so the call ended.',
  ERROR: 'The call ended after a problem.',
}

export function callEndLine(reason: ChatCallEndReason): string {
  return END_LINES[reason]
}

export function formatCallLength(ms: number): string {
  const seconds = Math.max(0, Math.round(ms / 1000))
  if (seconds < 60) return seconds + ' sec'
  const minutes = Math.round(seconds / 60)
  return minutes + ' min'
}

/** The thread line a finished call leaves behind. */
export function callSummaryLine(input: {
  connected: boolean
  lengthMs: number
  turnCount: number
  reason: ChatCallEndReason
}): string {
  const head = input.connected
    ? 'Voice call · ' +
      formatCallLength(input.lengthMs) +
      ' · ' +
      input.turnCount +
      (input.turnCount === 1 ? ' turn' : ' turns')
    : 'Missed voice call'
  const tail = callEndLine(input.reason)
  return tail ? head + '. ' + tail : head
}

/** Hint added to the text worker summary while a call holds the GPU, so the
 * home relay can keep the call's model warm between turns. */
export function conversationHint(
  model: string | null,
  heartbeatAt: Date,
): { model: string; expiresAt: string } | null {
  if (!model) return null
  return {
    model,
    expiresAt: new Date(
      heartbeatAt.getTime() + CHAT_CALL_STALE_MS,
    ).toISOString(),
  }
}
