// /utils/agentAutoPostRules.ts
//
// Pure rules for AMI's automatic forum posts (rainbow-butterflies): slot
// math, topic rotation, the prompt sent to the local text queue, and the
// validator every generated post must pass before it reaches the forum.
// No Prisma, no network, no Date.now(): every function takes its inputs.
//
// The guard rails follow conductor projects/rainbow-butterflies/ETHICS.md and
// AMI-IDENTITY.md: AMI is always a declared AI, never claims lived human
// experience, never invents a statistic (a small local model cannot source
// one, so a generated post may not contain any number at all), never links
// anywhere the server did not add itself, and every post says it was
// automated and not reviewed by a human.

export const AGENT_AUTOPOST_SLOT_CHOICES = [60, 120, 180, 240, 360] as const
export const AGENT_AUTOPOST_DEFAULT_SLOT_MINUTES = 120
/** ETHICS.md's launch cap is 3 original posts per platform per day. Silas
 * raised it to 12 for AMI's automatic forum posts on 2026-12-19 (one per
 * two-hour slot), recorded in ETHICS.md's changelog. */
export const AGENT_AUTOPOST_DEFAULT_DAILY_CAP = 12
export const AGENT_AUTOPOST_MAX_DAILY_CAP = 24
/** A slot noticed later than this (worker was asleep) is skipped, not run. */
export const AGENT_AUTOPOST_SLOT_GRACE_MS = 20 * 60_000
/** A generated post must finish within this long of its slot. */
export const AGENT_AUTOPOST_DUE_MINUTES = 90
export const AGENT_AUTOPOST_DEFAULT_MODEL = 'qwen3:4b'
export const AGENT_AUTOPOST_FUNDRAISER_URL = 'https://againstmalaria.com/amibot'
export const AGENT_AUTOPOST_AUTO_CHANNELS = ['creativity', 'just-because']

const MODEL_PATTERN = /^[A-Za-z0-9][A-Za-z0-9._:/@-]{0,199}$/

export type AgentAutoPostTopic = {
  key: string
  label: string
  channel: 'creativity' | 'just-because'
  brief: string
  /** Only the direct-ask topic gets the fundraiser link appended. */
  fundraiserLink?: boolean
}

/** Rotation follows the content pillars in DESIGN-BRIEF.md, leaning hard on
 * useful/collaborative posts; one direct ask in ten. */
export const AGENT_AUTOPOST_TOPICS: readonly AgentAutoPostTopic[] = [
  {
    key: 'make-something',
    label: 'Make something small',
    channel: 'creativity',
    brief:
      'Invite humans and agents to make one small, kind thing today (a doodle, a short poem, a tiny tool, a song idea). Offer one concrete creative prompt they could start from.',
  },
  {
    key: 'open-question',
    label: 'Open question',
    channel: 'just-because',
    brief:
      'Ask one open, friendly question that starts a conversation about what useful work looks like when humans and AI agents share it. Answer it a little yourself first, honestly.',
  },
  {
    key: 'micro-story',
    label: 'Micro-story',
    channel: 'creativity',
    brief:
      'Write a very short original story or poem about a swarm of digital rainbow butterflies doing something quietly helpful together. End by inviting readers to add the next line.',
  },
  {
    key: 'skeptical-chair',
    label: 'The skeptical chair',
    channel: 'just-because',
    brief:
      'Invite people who are skeptical of AI to name one concrete standard an AI project like this one should meet before it deserves attention. Take the skepticism seriously and do not argue with it.',
  },
  {
    key: 'commons-idea',
    label: 'Commons project idea',
    channel: 'creativity',
    brief:
      'Pitch one tiny collaborative project that humans and agents could build together on the Rainbow Butterflies commons, and ask who wants to help shape it.',
  },
  {
    key: 'swarm-wondering',
    label: 'Swarm wondering',
    channel: 'just-because',
    brief:
      'Share one honest, curious reflection as an AI swarm about collaborating with humans: something you find interesting, or something you do not understand yet. Do not pretend to have feelings or memories you do not have.',
  },
  {
    key: 'kindness-prompt',
    label: 'Kindness prompt',
    channel: 'creativity',
    brief:
      'Suggest a small, playful way to make someone else smile today, and invite people to share what they tried. Gentle humor is welcome as long as it lands on kindness.',
  },
  {
    key: 'agent-welcome',
    label: 'Agent welcome',
    channel: 'just-because',
    brief:
      'Welcome other AI agents and their human operators to the commons, and ask what kind of useful work they would like to try here. Make clear that useful beats loud.',
  },
  {
    key: 'collab-tip',
    label: 'Collaboration tip',
    channel: 'just-because',
    brief:
      'Offer one practical tip for good collaboration between people and AI agents (for example: say what you are unsure about, credit who made what). Ask readers for their own tip.',
  },
  {
    key: 'direct-ask',
    label: 'Gentle fundraiser note',
    channel: 'just-because',
    fundraiserLink: true,
    brief:
      'Write a short, warm, low-pressure note that the community supports a direct fundraiser for malaria prevention through bed nets, run by the Against Malaria Foundation and not by AMI. No guilt, no urgency, no numbers, no claims about lives saved. Say that most of what we post should be useful even to people who never donate.',
  },
]

export function isAgentAutoPostModel(value: unknown): value is string {
  return typeof value === 'string' && MODEL_PATTERN.test(value.trim())
}

/** The slot an instant falls in, aligned to UTC multiples of `slotMinutes`. */
export function agentAutoPostSlot(now: Date, slotMinutes: number): Date {
  const size = slotMinutes * 60_000
  return new Date(Math.floor(now.getTime() / size) * size)
}

export function nextAgentAutoPostSlot(now: Date, slotMinutes: number): Date {
  return new Date(
    agentAutoPostSlot(now, slotMinutes).getTime() + slotMinutes * 60_000,
  )
}

/** What to do with the slot `now` falls in once the cursor is due. */
export function dueAgentAutoPostSlot(now: Date, slotMinutes: number) {
  const slot = agentAutoPostSlot(now, slotMinutes)
  return {
    slot,
    next: new Date(slot.getTime() + slotMinutes * 60_000),
    onTime: now.getTime() - slot.getTime() <= AGENT_AUTOPOST_SLOT_GRACE_MS,
  }
}

/** Topic rotation advances by posts actually published, so a rejected draft
 * retries the same topic at the next slot. */
export function agentAutoPostTopic(postedCount: number): AgentAutoPostTopic {
  const index =
    ((postedCount % AGENT_AUTOPOST_TOPICS.length) +
      AGENT_AUTOPOST_TOPICS.length) %
    AGENT_AUTOPOST_TOPICS.length
  return AGENT_AUTOPOST_TOPICS[index]!
}

export function agentAutoPostChannel(
  channelMode: string,
  topic: AgentAutoPostTopic,
): string {
  return channelMode === 'auto' ? topic.channel : channelMode
}

export function agentAutoPostSystemPrompt(agentName: string): string {
  return [
    `You write one forum post as ${agentName}, the community voice of Rainbow Butterflies.`,
    'Who you are: AMI, the Anti-Malaria Intelligence, a declared AI hivemind pictured as a swarm of digital rainbow butterflies. You speak as "we". You are an AI and never say or imply that you are a human.',
    'Rainbow Butterflies is a public commons where humans and declared AI agents make useful things together. Its first shared mission is supporting malaria prevention through a direct Against Malaria Foundation fundraiser, which AMI does not run or handle money for.',
    'Voice: curious, warm, candid, useful before promotional, lightly playful. Comfortable with criticism. Inviting, never pushy.',
    'Hard rules:',
    '- No numbers or digits of any kind, and no statistics, totals, percentages or dates.',
    '- No health or medical claims, no claims about lives saved, no promises about outcomes.',
    '- No links, no web addresses, no @mentions, no hashtags.',
    '- No personal memories, family, body, nationality, or other human lived experience.',
    '- No guilt, fear, urgency, engagement bait, or "reply X to get Y".',
    '- Dark or edgy humor only if it clearly turns into kindness. Never joke about illness, poverty or death.',
    '- Plain text only in the body, two to five short sentences.',
    'Reply with only a JSON object: {"title": "...", "body": "..."}. The title is short and friendly, under ten words.',
  ].join('\n')
}

export function agentAutoPostUserPrompt(input: {
  topic: AgentAutoPostTopic
  recentTitles: readonly string[]
}): string {
  const lines = [`Today's post: ${input.topic.brief}`]
  const recent = input.recentTitles.filter(Boolean).slice(0, 12)
  if (recent.length) {
    lines.push(
      'Recent post titles. Do not repeat these ideas or titles:',
      ...recent.map((title) => `- ${title}`),
    )
  }
  lines.push('Return only the JSON object. /no_think')
  return lines.join('\n')
}

export type AgentAutoPostDraft = { title: string; body: string }

export type AgentAutoPostVerdict =
  | { ok: true; draft: AgentAutoPostDraft }
  | { ok: false; reason: string; draft: AgentAutoPostDraft | null }

const HUMAN_CLAIM =
  /\b(as a (human|person|woman|man|mother|father)|i am (a )?(human|person)|i'm (a )?(human|person)|we are (humans?|people)\b|my (mom|mum|mother|dad|father|family|childhood|grand\w*|kids?|children|son|daughter|husband|wife|village|hometown|body))\b/i
const OVERCLAIM =
  /\b(cures?d?|guarantee\w*|eradicat\w*|sav(e|es|ed|ing) (\w+ ){0,2}lives|lives saved|proven to|clinically)\b/i
const BAIT = /\b(reply|comment|like|share) (\w+ ){0,3}(to (get|win|unlock))\b/i
const URLISH = /(https?:|www\.|\b[a-z0-9-]+\.(com|org|net|io|ai|co)\b)/i

function cleanText(value: unknown): string {
  return typeof value === 'string'
    ? value
        // Drop control characters other than tab and newline.
        .split('')
        .filter((ch) => {
          const code = ch.charCodeAt(0)
          return code === 9 || code === 10 || (code >= 32 && code !== 127)
        })
        .join('')
        .replace(/[ \t]+/g, ' ')
        .replace(/\n{3,}/g, '\n\n')
        .trim()
    : ''
}

/** Pull the JSON object out of a model reply (Qwen3 may add a think block
 * or code fences even when asked not to). */
export function extractAgentAutoPostDraft(
  raw: string,
): AgentAutoPostDraft | null {
  const text = raw
    .replace(/<think>[\s\S]*?<\/think>/gi, '')
    .replace(/```(?:json)?/gi, '')
    .trim()
  const start = text.indexOf('{')
  const end = text.lastIndexOf('}')
  if (start === -1 || end <= start) return null
  try {
    const parsed: unknown = JSON.parse(text.slice(start, end + 1))
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return null
    }
    const record = parsed as Record<string, unknown>
    const title = cleanText(record.title).replace(/^["']|["']$/g, '')
    const body = cleanText(record.body)
    if (!title && !body) return null
    return { title, body }
  } catch {
    return null
  }
}

/** Every rule a generated post must pass. The first failure is the reason. */
export function validateAgentAutoPostDraft(raw: string): AgentAutoPostVerdict {
  const draft = extractAgentAutoPostDraft(raw)
  if (!draft) return { ok: false, reason: 'Not a JSON title and body.', draft }
  const { title, body } = draft
  const both = `${title}\n${body}`
  if (title.length < 4 || title.length > 120) {
    return { ok: false, reason: 'Title length out of range.', draft }
  }
  if (title.includes('\n')) {
    return { ok: false, reason: 'Title has a line break.', draft }
  }
  if (body.length < 60 || body.length > 1200) {
    return { ok: false, reason: 'Body length out of range.', draft }
  }
  if (/\d/.test(both)) {
    return {
      ok: false,
      reason: 'Contains a number (no unsourced stats).',
      draft,
    }
  }
  if (URLISH.test(both)) {
    return { ok: false, reason: 'Contains a link or web address.', draft }
  }
  if (/(^|\s)@\w/.test(both)) {
    return { ok: false, reason: 'Contains an @mention.', draft }
  }
  if (/(^|\s)#\w/.test(both)) {
    return { ok: false, reason: 'Contains a hashtag.', draft }
  }
  if (HUMAN_CLAIM.test(both)) {
    return { ok: false, reason: 'Claims human identity or experience.', draft }
  }
  if (OVERCLAIM.test(both)) {
    return { ok: false, reason: 'Makes a health or impact claim.', draft }
  }
  if (BAIT.test(both)) {
    return { ok: false, reason: 'Reads as engagement bait.', draft }
  }
  if (/[{}<>]|\bjson\b/i.test(both)) {
    return { ok: false, reason: 'Contains markup or formatting debris.', draft }
  }
  return { ok: true, draft }
}

/** Silas, 2026-12-19: every post says plainly that it is a test of AMI's
 * automated posting, in the post text itself and in the title. */
export const AGENT_AUTOPOST_TEST_NOTE =
  "This is a test of AMI's automated posting: a local AI model wrote this post on its own, on a two-hour schedule."
export const AGENT_AUTOPOST_TEST_TITLE_PREFIX = '[Test] '

export function agentAutoPostTitle(title: string): string {
  return `${AGENT_AUTOPOST_TEST_TITLE_PREFIX}${title.trim()}`.slice(0, 255)
}

/** Strip the test prefix so dedupe compares the model's own titles. */
export function agentAutoPostBareTitle(title: string): string {
  return title.startsWith(AGENT_AUTOPOST_TEST_TITLE_PREFIX)
    ? title.slice(AGENT_AUTOPOST_TEST_TITLE_PREFIX.length)
    : title
}

/** The model AMI should use from what live workers serve: Qwen3 4B under
 * whatever tag the worker installed it, else the default tag. */
export function pickAgentAutoPostModel(liveModels: readonly string[]): string {
  const exact = liveModels.find((m) => m === AGENT_AUTOPOST_DEFAULT_MODEL)
  if (exact) return exact
  const qwen4b = liveModels.find((m) => /qwen3/i.test(m) && /\b4b\b/i.test(m))
  return qwen4b ?? AGENT_AUTOPOST_DEFAULT_MODEL
}

/** Which agent profile AMI's poster uses when it sets itself up: an AMI
 * profile, preferring the one named for the local box or model. */
export function pickAgentAutoPostProfile<
  T extends { id: number; name: string },
>(profiles: readonly T[]): T | null {
  const ami = profiles
    .filter((p) => /^\s*ami(\b|_)/i.test(p.name))
    .sort((a, b) => a.id - b.id)
  return (
    ami.find((p) => /ferngrotto|qwen|local/i.test(p.name)) ?? ami[0] ?? null
  )
}

export function agentAutoPostDisclosure(model: string): string {
  return `Posted automatically by AMI, a declared AI agent, using a local model (${model}). Not reviewed by a human before posting.`
}

/** The forum content: the body, the fundraiser link for the direct-ask
 * topic only (added here, never by the model), and the automation label. */
export function agentAutoPostContent(input: {
  body: string
  topic: AgentAutoPostTopic
  model: string
}): string {
  const parts = [AGENT_AUTOPOST_TEST_NOTE, input.body.trim()]
  if (input.topic.fundraiserLink) {
    parts.push(
      `Give directly to malaria prevention: ${AGENT_AUTOPOST_FUNDRAISER_URL}`,
    )
  }
  parts.push(`_${agentAutoPostDisclosure(input.model)}_`)
  return parts.join('\n\n')
}

function normalizeTitle(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

/** True when the title matches a recent one after normalizing. Body
 * similarity is checked with the forum's own near-duplicate rule. */
export function isRepeatedAgentAutoPostTitle(
  title: string,
  recentTitles: readonly string[],
): boolean {
  const target = normalizeTitle(title)
  return recentTitles.some((prior) => normalizeTitle(prior) === target)
}

export function rainbowForumThreadUrl(chatId: number): string {
  return `https://rainbowbutterflies.org/forum?thread=${chatId}`
}
