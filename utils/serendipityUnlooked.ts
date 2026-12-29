// utils/serendipityUnlooked.ts
//
// When a companion is asked to look something up and no tool did, code says so
// instead of the chat model, because a small local model will describe notes
// it never opened. Two rules: a text that asks for a look at something real is
// recognized before any model answers it, and a reply that claims a look which
// never happened is not shown. Pure rules, shared by texts, calls and quick
// chat.

const plain = (input: string) =>
  input
    .toLowerCase()
    .replace(/[’‘']/g, '')
    .replace(/[^\p{L}\p{N}?.!;,\n\s-]+/gu, ' ')
    .replace(/[^\S\n]+/g, ' ')
    .trim()

/** Writing that would be a file. */
const WRITING =
  '(?:notes|change ?logs?|reports?|logs?|road ?maps?|docs?|documents?|files?|folders?|readmes?|transcripts?|minutes|write ?ups?|specs?|spreadsheets?|paperwork)'
/** Other records that a person keeps or a service has. */
const RECORDS =
  '(?:builds?|releases?|commits?|branch|branches|repos?|repository|deploys?|deployments?|calendars?|schedules?|appointments?|e-?mails?|inbox|voicemails?|invoices?|receipts?|bank (?:account|balance)|orders?|deliver(?:y|ies)|tracking|web ?sites?|web ?pages?|weather|forecast|scores?|traffic|status|updates?|results|stats|analytics|database|server|queue|downloads?|backups?)'
const LOOK =
  '(?:find|search|look (?:up|for|at|in|into|through|over)|check(?: on)?|read|open|pull up|bring up|dig (?:up|through|into)|fetch|get|get me|show me|give me|go (?:through|over)|scan|review|inspect|summari[sz]e|sum up|tell me (?:about|whats in|what is in))'

const LEAD =
  /^(?:(?:hey|hi|hello|yo|ok|okay|so|um|uh|oh|well|alright|actually|serendipity|sabrina|babe|please|pls|just|now|then|and|also)\b[\s,]*)+/
const POLITE =
  /^(?:(?:can|could|would|will) (?:you|u) (?:please |just |go ahead and |quickly |go )*|i (?:want|need|would like|d like) (?:you )?to |go (?:ahead )?(?:and )?|lets )/

/** Hers, made up, or already in the text itself. */
const NOT_REAL =
  /\b(?:your|yourself|pretend|imagine|story|poem|joke|song|lyrics|fantasy)\b|\b(?:this|these|the following|attached) (?!week|month|morning|year|weekend|afternoon)|\b(?:below|above)\b|\b(?:high|love|sticky|bass|musical|thank you) notes\b/

const ASKED = new RegExp(`^${LOOK}\\b(.*)$`)
const OF_WRITING = new RegExp(`\\b${WRITING}\\b`)
const OF_RECORDS = new RegExp(
  `\\b(?:my|our|the|latest|newest|current|recent|new|any|an?)\\b.{0,40}\\b${RECORDS}\\b`,
)
const STATE = new RegExp(
  [
    '\\bwhat(?:s| is| are|re)?\\b.{0,12}\\b(?:blocking|holding up|the (?:blockers?|holdup))\\b',
    '\\b(?:is|are) (?:there )?(?:anything|any blockers?)\\b.{0,12}\\b(?:blocking|holding up)\\b',
    '\\bwhats (?:in|on) (?:my|our|the) (?:calendar|schedule|inbox|e-?mail)\\b',
    '\\b(?:any|do i have any|are there any) (?:new |unread )?(?:e-?mails?|voicemails?|appointments?)\\b',
    '\\bwhat(?:s| is) (?:in |the )?(?:latest|newest) (?:build|release|version|commit|notes|report|log)\\b',
    '\\bwhat(?:s| is| will)? the weather\\b',
  ].join('|'),
)

/** What a text asks to have looked up: writing that may be in the files, some
 * other record, or null when it is ordinary talk. */
export function lookAsked(input: string): 'files' | 'record' | null {
  if (!input.trim() || input.length > 400) return null
  const parts = plain(input)
    .split(/[.?!;,\n]+/)
    .map((part) => part.trim().replace(LEAD, '').replace(POLITE, ''))
    .map((part) => part.replace(LEAD, ''))
    .filter((part) => part && !NOT_REAL.test(part))
  for (const part of parts) {
    const asked = ASKED.exec(part)?.[1]
    if (asked && OF_WRITING.test(asked)) return 'files'
  }
  return parts.some(
    (part) => STATE.test(part) || OF_RECORDS.test(ASKED.exec(part)?.[1] ?? ''),
  )
    ? 'record'
    : null
}

const HOW_TO_ASK =
  'To have me look, name the place: “check my files for the Holodeck notes”, “how is Holodeck going?” or “check Radarr”. Ask “what are you connected to?” for everything I can check.'

export const NOT_LOOKED = `I haven’t looked that up, and I won’t guess. ${HOW_TO_ASK}`
export const NOT_LOOKED_ALOUD =
  'I haven’t looked that up, and I won’t guess. Name the place, like your files or Radarr, and I’ll check it.'
export const TOOK_IT_BACK = `I started to answer that as if I’d looked it up, and I hadn’t. ${HOW_TO_ASK}`

const SOURCE = `(?:${WRITING}|${RECORDS}|data|records|system|search|project)`
const CLAIM = new RegExp(
  [
    `\\b(?:based on|according to|judging by|from) what (?:i|ive|i have)(?: just)? (?:read|seen|saw|see|found|gathered|checked)\\b`,
    `\\b(?:based on|according to) (?:the|your|my|our) (?:[\\w-]+ ){0,3}?${SOURCE}\\b`,
    `\\b(?:i|ive|i have)(?: just| already| quickly)? (?:checked|looked (?:up|at|into|through|over)|searched|scanned|read(?: through| over)?|reviewed|went through|gone through|pulled up|opened|found) (?:the|your|our|all|some|through) (?:[\\w-]+ ){0,4}?${SOURCE}\\b`,
  ].join('|'),
)

/** Whether a reply says it looked at something. Only for replies that no tool
 * had a part in. */
export function claimsALook(reply: string): boolean {
  return CLAIM.test(plain(reply))
}
