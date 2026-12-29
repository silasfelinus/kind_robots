// utils/serendipityChatTools.ts
//
// How an ordinary question in a companion chat finds the read-only tool that
// answers it (serendipity/t-051). This is decided here, in code, and not by
// the chat model: small local models pick tools unreliably and like to say
// they did things. A question that is not recognized stays ordinary chat, and
// a request to change something never runs as a lookup in disguise.

import {
  asksForFileChange,
  asksToUndo,
  FILE_CHANGE_TOOL,
} from './serendipityFileChange'
import { asksAboutFiles, pathsIn } from './serendipityFolders'
import { isLibrary, libraryTopic } from './serendipityLibraryTopic'
import { mediaAsk } from './serendipityMediaRequest'
import { SERVICE_DETAIL_MARK } from './serendipityServiceDetail'
import { lookAsked } from './serendipityUnlooked'

export { SERVICE_DETAIL_MARK }

export type ChatToolRead = {
  name: string
  arg: string | null
  text: string
  /** Asked in ordinary words, without naming the service. Such a question
   * goes back to ordinary chat when that service was never set up. */
  loose?: true
}
export type ChatToolTurn = { reads: ChatToolRead[]; changes: string[] }

export type ChatToolContext = {
  /** Names of the active projects, for "how is … going". */
  projects?: readonly string[]
  /** Questions that already got a tool answer here, newest first. */
  previous?: readonly string[]
  /** Whether she changed a file here lately, for "undo that". */
  changedFiles?: boolean
  /** Only act on a service called by its own name, for partners who are
   * characters first and helpers second. */
  namedOnly?: boolean
}

const MAX_CHARS = 400
export const CHAT_TOOL_READ_LIMIT = 6

type Topic = {
  name: string
  /** The service or list by its own name. */
  named: RegExp
  /** The same thing in ordinary words. */
  said?: RegExp
  /** Ordinary words that are not about this after all. */
  unless?: RegExp
  /** An app on the home server that may not be set up. */
  optional?: true
}

const DOWNLOAD =
  '(?:download(?:s|ed|ing)?|stuck|stalled|queued?|finish(?:ed|ing)?|grabs?|coming down|come down|coming in|come in|come through|coming along|on (?:its|their|the) way(?! (?:home|to|back|there|out)))'
const near = (left: string, right: string, gap = 40) =>
  new RegExp(
    `\\b${left}\\b.{0,${gap}}\\b${right}\\b|\\b${right}\\b.{0,${gap}}\\b${left}\\b`,
  )
const ART =
  '(?:pictures?|images?|renders?|art|artwork|videos?|clips?|portraits?)'
const COMPUTER =
  '(?:home (?:computer|pc)|my (?:computer|pc|desktop)|the pc|graphics card|gpu|chat model|text model|local model|comfy(?: ?ui)?|ollama)'

const FILMS = '(?:movies?|films?|shows?|series|seasons?)'
const HOUSEHOLD =
  '(?:who|we|i|anyone|anybody|someone|somebody|everyone|people|family|kids?|he|she|they)'
/** Pictures of her are drawn, not looked up. */
const OF_HER =
  /\ba (?:photo|pic|picture) of\b|\b(?:of|with) (?:you|u|yourself|sabrina|serendipity|us)\b|\byour (?:photos?|pics?)\b/

const TOPICS: readonly Topic[] = [
  {
    name: 'art_queue',
    named: /\bart ?(?:queue|jobs?)\b/,
    said: new RegExp(
      [
        `\\b${ART}\\b.{0,40}\\b(?:queue|stuck|waiting|wait|pending|backed up|backlog|generating|rendering|finish(?:ed|ing)?|fail(?:ed|ing)?|jobs?|holdup|taking so long|go through|went through)\\b`,
        `\\b(?:queue|stuck|waiting|pending|backlog|generating|rendering|holdup|how many|failed)\\b.{0,30}\\b${ART}\\b`,
        '\\b(?:any(?:thing|one)?|it|still|much) (?:is )?(?:still )?(?:rendering|generating|drawing)\\b',
        '\\bdrawing (?:anything|something|right now|now)\\b',
        '\\bbeing (?:drawn|rendered|generated)\\b',
        '\\b(?:picture|image|art) (?:maker|generator|machine|worker)\\b',
        '\\brender (?:queue|jobs?)\\b',
      ].join('|'),
    ),
  },
  {
    name: 'home_computer',
    named: /\bfern ?grotto\b/,
    said: new RegExp(
      `\\b${COMPUTER}\\b|\\b(?:which|what) (?:chat |text |local )?models? (?:are|is|do|have|did)\\b`,
    ),
  },
  {
    name: 'sonarr_queue',
    named: /\bsonarr?\b/,
    said: near('(?:tv|shows?|series|episodes?|seasons?)', DOWNLOAD),
  },
  {
    name: 'radarr_queue',
    named: /\bradarr?\b/,
    said: near('(?:movies?|films?)', DOWNLOAD),
  },
  {
    name: 'kapowarr_queue',
    named: /\b(?:ka-?pow-?arr?|kapow|capo ?war)\b/,
    said: near(
      '(?:comics?|comic books?|manga|graphic novels?|issues)',
      DOWNLOAD,
    ),
  },
  {
    name: 'plex_sessions',
    named: /\bplex\b/,
    said: /\b(?:who|whos|anyone|anybody|someone|somebody|people|nobody|family|kids|everyone)\b.{0,20}\b(?:(?:watching|streaming) (?:anything|something|stuff|tv|a (?:movie|show|film)|movies|off (?:my|the))\b|(?:watching|streaming)(?: (?:right now|now|tonight|at the moment))?$)|\b(?:active|any|how many|live) (?:active |live |plex )?(?:streams?|viewers?)\b/,
  },
  {
    name: 'github_pull_requests',
    named: /\bpull requests?\b|\bprs?\b/,
    said: /\bunmerged\b|\b(?:open|left) to merge\b|\b(?:waiting|ready|needs?) (?:to be merged|to merge|(?:a |my |for )*review)\b|\bready for me to merge\b/,
  },
  {
    name: 'github_issues',
    named:
      /\bgit ?hub issues?\b|\bopen issues?\b|\bissues? (?:list|tracker)\b|\bissues? (?:are |is )?(?:still )?open\b|\b(?:open|newest|latest) (?:tickets?|issues?)\b/,
    said: /\b(?:prs?|pull requests?) (?:and|or) (?:issues?|bugs?)\b|\b(?:open|opened|filed|new|any|many) (?:an |new |open )?(?:issues?|bugs?)\b.{0,30}\b(?:in|on|for|about)\b/,
  },
  {
    name: 'inbox',
    named: /\bkind robots inbox\b/,
    said: /\b(?:my|the|site|your)? ?inbox\b|\banything (?:new|unread)\b.{0,20}\b(?:site|kind robots)\b|\banything unread\b|\b(?:kind robots|site|unread) messages?\b|\bnotifications?\b|\b(?:unread |any |new |my )(?:unread |new )?(?:notices?|alerts?)\b/,
  },
  {
    name: 'agent_work_orders',
    named: /\bwork orders?\b|\bagent (?:tasks?|queue|work|jobs?)\b/,
    said: /\b(?:agents?|robots|ai (?:guys|workers?|workforce))\b.{0,40}\b(?:working|busy|doing|finish(?:ed)?|done|up to|handle|handling|get to|got to|gave|handed|assigned)\b|\b(?:gave|handed|assigned|handed off|gave off)\b.{0,30}\b(?:agents?|ai (?:guys|workers?))\b/,
  },
  {
    name: 'my_tasks',
    named: /\bmy (?:own )?(?:to[- ]?dos?|tasks?)(?: list)?\b/,
    said: /\bmy (?:list|plate)\b|\bon (?:my|the) to[- ]?do list\b|\b(?:do i|i) (?:still )?(?:have|need|got) (?:left )?to (?:do|get done)\b|\bwhat(?:s| is| am| do| are)? .{0,20}\bi(?:m| am)? (?:supposed|meant) to (?:do|be doing)\b|\bstill on me\b|\btasks? (?:do |have )?i (?:still )?(?:have|got)\b|\bof my tasks\b/,
  },
  {
    name: 'alexandria_health',
    named: /\balexandria\b|\bunraid\b/,
    said: /\b(?:the|my|home|media|our) (?:servers?|media box)\b|\b(?:which|what|any|my|how full are (?:the|my)) (?:hard )?(?:drives?|disks?)\b.{0,20}\bfull(?:est)?\b|\b(?:disk|drive|storage|hard drive) (?:space|room|usage|full)\b|\bout of (?:disk|space|room|storage)\b|\b(?:space|room|storage)(?: is| do (?:i|we) have)? (?:left|free|remaining)\b/,
  },
  {
    name: 'sabnzbd_queue',
    named: /\bsab(?:nzbd)?\b|\busenet\b/,
    optional: true,
  },
  {
    name: 'qbittorrent_queue',
    named: /\bq ?bit(?:torrent)?\b|\btorrents?\b/,
    optional: true,
  },
  {
    name: 'lidarr_queue',
    named:
      /\blidarr\b|(?<!what is |whats |what does |about |how does )\blidar\b/,
    said: near('(?:albums?|music|songs?|artists?|discography)', DOWNLOAD),
    optional: true,
  },
  {
    name: 'prowlarr_health',
    named: /\bprowl(?:arr?|er)\b/,
    said: /\bindexers?\b/,
    optional: true,
  },
  {
    name: 'media_requests',
    named: /\b(?:overseerr?|over ?seer|jellyseerr?|seerr)\b/,
    said: new RegExp(
      [
        `\\b(?:media|${FILMS}|tv|plex|pending|open) requests?\\b`,
        '\\b(?:any|new) requests?\\b(?= (?:waiting|pending|open|today|lately|on|to|from|come|in)\\b|$)',
        `\\brequests? (?:for (?!what|me|you)|(?:waiting|pending|to approve)\\b)`,
        `\\b(?:requested|asked for)\\b.{0,40}\\b${FILMS}\\b|\\b${FILMS}\\b.{0,40}\\brequested\\b`,
        `\\b(?:do|does) (?:we|i|plex) (?:\\w+ )?have\\b.{0,60}\\b(?:${FILMS}|on plex)\\b`,
        `\\bhave (?:we|i) got\\b.{0,60}\\b(?:${FILMS}|on plex)\\b`,
        '\\bis (?!any|some|every|no ?body|it |the family|who).{2,60}\\bon plex\\b',
      ].join('|'),
    ),
    unless:
      /\baudio ?books?\b|\bcomics?\b|\b(?:pull|merge|feature|friend|song) requests?\b|\btime\b/,
    optional: true,
  },
  {
    name: 'plex_history',
    named: /\btautull?i\b/,
    said: new RegExp(
      [
        '\\bwatch(?:ing)? history\\b|\\b(?:recently|last|just) watched\\b',
        `\\b${HOUSEHOLD}\\b.{0,30}\\b(?:watched|been watching|last watch)\\b`,
        `\\bdid ${HOUSEHOLD}\\b.{0,20}\\bwatch\\b|\\bwhat did\\b.{0,30}\\bwatch\\b`,
        '\\bwho(?:s| is| was)? watching (?!anything|something|me|us|you)',
        `\\bwhat(?:s| is| are| did| was| were)?\\b.{0,30}\\b(?:watching|watched|watch (?:last|yesterday|on plex))\\b`,
      ].join('|'),
    ),
    unless:
      /\b(?:are|have|were|did|do|can|should) (?:you|u)\b(?! see)|\byou(?:re|ve)?(?: been)? watch|\bwatch\w* (?:you|u|me|us)\b/,
    optional: true,
  },
  {
    name: 'missing_subtitles',
    named: /\bbazarr?\b/,
    said: /\b(?:subtitles|subs|captions)\b/,
    optional: true,
  },
  {
    name: 'audiobook_requests',
    named: /\baudio ?book ?requests?\b|\baudio ?ask\b/,
    said: /\baudio ?books?\b.{0,30}\b(?:requested|requests?|waiting|asked for)\b|\b(?:requested|asked for)\b.{0,30}\baudio ?books?\b/,
    optional: true,
  },
  {
    name: 'audiobooks',
    named: /\baudio ?book ?shelf\b/,
    said: /\baudio ?books?\b|\b(?:on audio|(?:audio|listening) version)\b|\b(?:am i|was i|i am|im) listening to\b/,
    optional: true,
  },
  {
    name: 'ebooks',
    named: /\bcalibre\b/,
    said: /\be-?books?\b|\bepub\b|\bbooks by\b|\b(?:on|for) (?:the|my) kindle\b|\b(?:do|does) (?:we|i) (?:\w+ )?have\b.{0,60}\bbooks?\b|\b(?:have (?:we|i) got|is there|are there|find|search|look (?:up|for)|any)\b.{0,60}\bbooks?\b/,
    unless:
      /\b(?:audio|comic|picture|note|coloring|colouring|phone|spell|face) ?books?\b|\bbook (?:club|a|an|me|the)\b|\b(?:you|u) (?:love|like|enjoy|read|recommend)\b/,
    optional: true,
  },
  {
    name: 'recipes',
    named: /\btandoor\b/,
    said: /\brecipes?\b|\bmeal ?plan\b|\bshopping list\b|\bgrocery list\b|\bwhat(?:s| is| are we having)? (?:planned )?for (?:dinner|lunch|breakfast|supper)\b/,
    unless: /\brecipes? for (?:a )?(?:happy|disaster|success|love|trouble)\b/,
    optional: true,
  },
  {
    name: 'photos',
    named: /\bphoto ?prism\b/,
    said: /\b(?:any|find|show me|how many|have|got|search|look(?:ing)? for|see|pull up|latest|newest|recent)\b.{0,30}\bphotos?\b|\b(?:our|family) (?:pics|pictures|photos)\b|\bdo we have\b.{0,20}\b(?:pics|pictures)\b.{0,3}\b(?:of|from)\b/,
    unless: OF_HER,
    optional: true,
  },
  {
    name: 'podcasts',
    named: /\bpod ?grab\b/,
    said: /\bpodcasts?\b.{0,30}\b(?:new|episodes?|latest|out|about|downloaded)\b|\b(?:any|new|latest|unplayed|recent)\b.{0,20}\bpodcasts?\b/,
    optional: true,
  },
  {
    name: 'jellyfin_library',
    named: /\bjelly ?fin\b/,
    optional: true,
  },
  {
    name: 'server_drives',
    named: /\bnet ?data\b/,
    said: /\b(?:server|alexandria|machine) (?:alarms?|warnings?|alerts?)\b|\b(?:alarms?|warnings?|alerts?) (?:on|from|about) (?:the server|alexandria)\b|\b(?:drives?|disks?)\b.{0,12}\b(?:dying|failing|healthy|going bad)\b/,
    optional: true,
  },
  {
    name: 'server_containers',
    named: /\bdozzle\b|\bdockers?\b/,
    said: /\bcontainers?\b/,
    unless: /\b(?:shipping|food|storage|plastic|glass|lunch|leftovers?)\b/,
    optional: true,
  },
]

const SERVICE =
  '(?:sonarr?|radarr?|kapowarr?|plex|git ?hub|art ?queue|alexandria|fern ?grotto|sab(?:nzbd)?|q ?bit(?:torrent)?|lidarr?|prowlarr?|overseerr?|tautull?i|bazarr?|audio ?book ?(?:shelf|requests?)|calibre|tandoor|photo ?prism|pod ?grab|jelly ?fin|net ?data|dozzle)'
const FILES =
  /\b(?:files?|folders?|documents?|docs?|readme)\b|\b[\w-]+\.(?:md|txt|csv|json|ya?ml|docx?|pdf|py|ts)\b/

const CONNECTIONS = new RegExp(
  [
    '\\b(?:what|which)(?: \\w+){0,2} (?:services?|apps?|tools|systems?|things|connections?)\\b.{0,30}\\b(?:you|your|work|works|working|connected|down|up|broken)\\b',
    '\\b(?:you|youre|you are)\\b.{0,15}\\b(?:connected|hooked up|plugged in|linked|wired)(?: up)? to\\b',
    '\\b(?:all |are |is |of )your (?:connections?|links?)\\b',
    `\\b(?:connection|link|access) to ${SERVICE}\\b`,
    `\\b(?:can|do|are) you (?:actually |really |still |even )*(?:reach|see|access|get to|get into|talk to|have access to|connect to|able to (?:see|reach)) (?:my |the )?${SERVICE}\\b(?! (?:queue|downloads?|prs?|issues?))`,
    '\\b(?:linked|hooked|connected|wired)(?: up)? to you\\b',
    '\\bwhat can you (?:see|check|look up|access|reach)\\b',
  ].join('|'),
)

const ASKS =
  /^(?:am i|everything|remind me|what|whats|which|who|whos|how|hows|is|are|any|anything|anyone|anybody|did|do|does|has|have|had|was|were|will|where|wheres|when|whens|why|whys|check|show|list|find|search|look|see|tell me|give me|gimme|read me|let me know|got|get me|pull up|inspect|read|status|can you (?:tell|see|check|look|find|show|list|read|actually|even|still|reach|give me|pull up)|could you (?:tell|see|check|look|find|show|list|read|give me|pull up))\b/

const CHAT =
  /\b(?:should (?:i|we)|why do i|is it (?:normal|weird|bad|wrong)|does it feel|better than|bucket list|names for|figure out what|what year|how old|when did .{1,30} (?:start|come out|begin)|recommend|suggest(?:ions?)?|you think$|why do (?:songs?|people|they|we|you)|how do (?:they|people)|do you (?:like|love|think|want|remember|ever|watch|dream|believe|prefer|enjoy|feel|know (?:how|why))|would you (?:rather|like|ever|want)|what do you|if you|how do (?:i|you|we)|how does|how to|how did you|whats an? |what is an? |whats the difference|what does|difference between|who (?:directed|wrote|made|played|sang|invented|won)|favou?rite|explain|remember when|remember that|tell me (?:a |an |something|about)|imagine|poem|joke|story about|ever (?:seen|watched|read|heard)|have you (?:seen|watched|read|heard|ever)|did you (?:see|watch|like|sleep|miss|hear)|are you (?:watching|jealous|okay|ok)|feel like|good (?:movie|show|film|comic|book))\b/

const CHANGE_VERBS =
  'add|approve|archive|assign|cancel|clear|close|connect|delete|disable|disconnect|dismiss|download|empty|enable|fix|grab|hand|have an? agent|install|kill|launch|load|mark|merge|move|open (?:a|an|up)|pause|play|publish|purge|put|reboot|reconnect|remove|rename|repair|replace|requeue|rerun|reset|restart|resume|retry|run|send|set|shut|skip|start|stop|switch|take|turn|unpause|update|upgrade|wipe|get rid of'
const CHANGE = new RegExp(`^(?:${CHANGE_VERBS})\\b(?! (?:me|by)\\b)`)

const LEAD =
  /^(?:(?:hey|hi|hello|yo|ok|okay|so|um|uh|oh|well|alright|btw|actually|quick question|question|serendipity|sabrina|babe|please|pls|just|and|also|then|now|real quick|can you please|could you please)\b[\s,:-]*)+/
const POLITE =
  /^(?:(?:can|could|would|will) (?:you|u) (?:please |just |go ahead and |quickly |go )*|i (?:want|need|would like|d like) (?:you )?to |go (?:ahead )?(?:and )?|lets |let us |you can |you should |if so )/

/** The words as typed or dictated, evened out for matching. */
function plain(input: string) {
  return input
    .toLowerCase()
    .replace(/[’‘']/g, '')
    .replace(/\bart ?(?:q|cue)\b/g, 'art queue')
    .replace(/[^\p{L}\p{N}?.!;,\n\s-]+/gu, ' ')
    .replace(/,(?!\s)/g, ' ')
    .replace(/[^\S\n]+/g, ' ')
    .trim()
}

const opening = (clause: string) => clause.trim().replace(LEAD, '')
const spoken = (clause: string) => clause.replace(/,/g, '')

/** Dictated questions often follow a remark: "i left it on, is it stuck". */
function asks(clause: string) {
  return clause
    .split(',')
    .map(opening)
    .some(
      (part) => ASKS.test(part) || ASKS.test(opening(part.replace(POLITE, ''))),
    )
}

function changeIn(clause: string) {
  const said = opening(spoken(clause))
  const bare = opening(said.replace(POLITE, ''))
  return CHANGE.test(said) || CHANGE.test(bare)
}

function clausesOf(text: string) {
  return text
    .split(/[.?!;\n]+|\b(?:and|then|but|also|so)\b/)
    .map((clause) => clause.trim())
    .filter(Boolean)
}

const escaped = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

const PROGRESS_BEFORE =
  '(?:how(?:s| is| are| goes)|status (?:of|on|for)|state of|progress (?:of|on|with|in)|latest (?:with|on|in)|(?:rundown|summary|update) (?:on|of)|updates? (?:on|for)|(?:far along|close|done|far) (?:is|are)|(?:left|next|remaining)(?: to do| to finish)? (?:on|in|for|with|before)|doing (?:with|on)|we (?:at )?(?:on|with|at)|up with|news on|happening (?:with|on|in)|going on (?:with|in))'
const PROGRESS_AFTER =
  '(?:going|coming (?:along|on)|doing|status|progress|looking|done|finished|moving|along|(?:release |build )?blockers?)'
const BLOCKING_BEFORE =
  '(?:what(?:s| is| are)? (?:blocking|holding up)|(?:blockers?|holdup) (?:for|on|in))'

function projectsIn(text: string, projects: readonly string[]) {
  return projects.filter((name) => {
    const words = escaped(plain(name).replace(/[-_]+/g, ' ')).replace(
      / /g,
      '[ -]',
    )
    if (!words) return false
    return new RegExp(
      `\\b(?:${PROGRESS_BEFORE}|${BLOCKING_BEFORE}) (?:the |my |our )*${words}\\b|\\b${words}(?: project)? ${PROGRESS_AFTER}\\b`,
    ).test(text)
  })
}

const NEWS =
  /\b(?:news|stories|articles?|headlines)\b.{0,30}?\b(?:about|on|with|regarding|around|for|from)\b (.+)$|\b(?:in the news|saying) (?:about|with|on) (.+)$/

function newsTopic(text: string): string | null {
  const found = NEWS.exec(text)
  const words = (found?.[1] ?? found?.[2] ?? '')
    .split(/[.?!;\n]| and (?:whats|what|is|are|how|any)\b/)[0]!
    .replace(/\bany (?:articles?|news|stories)\b.*$/, '')
    .replace(
      /\b(?:lately|today|tonight|recently|right now|now|this (?:week|month|morning)|these days|at all|please|for me|out there|yet)\b/g,
      ' ',
    )
    .replace(/\b(?:the|a|an|new|latest|my|our)\b/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean)
  return words.length ? words.slice(0, 4).join(' ') : null
}

const AGAIN =
  /^(?:(?:can you )?(?:check|try|look|ask)(?: (?:it|that|them|those))? (?:again|now|once more)|again|refresh|(?:and |how about |what about )?now|any (?:change|better|update|progress)s?(?: yet| now)?|(?:is it|are they) (?:still )?(?:stuck|better|done|working|moving)(?: now| yet)?|still stuck|which ones?|what are they|(?:show me )?(?:the )?(?:details|list)|who is it|whos that)$/
const ANOTHER = /^(?:and |what about |how about |hows about |also )+/

/** Words about the shopping list or the meal plan, which a request could
 * want changed. Other library words are too ordinary for that. */
const PLANS = /\b(?:shopping|grocery) list\b|\bmeal ?plan\b|\brequests?\b/

function topicsIn(text: string, namedOnly: boolean, changing = false) {
  const names = TOPICS.filter(
    ({ name, named, said, unless }) =>
      named.test(text) ||
      (!namedOnly &&
        !!said &&
        said.test(text) &&
        !unless?.test(text) &&
        (!changing || !isLibrary(name) || PLANS.test(text))),
  ).map(({ name }) => name)
  const has = (name: string) => names.includes(name)
  return names.filter(
    (name) =>
      // "Is Elf on Plex" asks for a title, not for who is watching.
      !(
        name === 'plex_sessions' &&
        (has('media_requests') || has('plex_history'))
      ) &&
      !(name === 'audiobooks' && has('audiobook_requests')) &&
      !(name === 'ebooks' && has('kapowarr_queue')),
  )
}

const isNamed = (name: string, text: string) =>
  !!TOPICS.find((topic) => topic.name === name)?.named.test(text)
const isOptional = (name: string) =>
  !!TOPICS.find((topic) => topic.name === name)?.optional

const FRAGMENT =
  /\b(?:status|queue|downloads?|streams?|prs?|pull requests?|issues|inbox|notifications?|work orders?|to[- ]?do list|connections?)\b/

const read = (
  name: string,
  arg: string | null,
  text: string,
  loose = false,
): ChatToolRead => ({ name, arg, text, ...(loose ? { loose } : {}) })

/** The order they are said in: what is moving first, then who asked for it. */
const DOWNLOADERS = [
  'sabnzbd_queue',
  'qbittorrent_queue',
  'sonarr_queue',
  'radarr_queue',
  'kapowarr_queue',
  'lidarr_queue',
]
const FETCHERS = [...DOWNLOADERS, 'audiobook_requests', 'podcasts']

/** What one text asks of the tools, or null when it is ordinary chat. */
export function chatToolTurn(
  input: string,
  context: ChatToolContext = {},
): ChatToolTurn | null {
  const namedOnly = context.namedOnly ?? false
  if (!namedOnly && context.changedFiles && asksToUndo(input))
    return { reads: [read(FILE_CHANGE_TOOL, null, input)], changes: [] }
  if (!input.trim()) return null
  if (input.length > MAX_CHARS)
    return !namedOnly && asksForFileChange(input)
      ? { reads: [read(FILE_CHANGE_TOOL, null, input)], changes: [] }
      : null
  const heard = plain(input)
  const full = spoken(heard)
  const text = opening(full).replace(/[?.!\s]+$/, '')
  if (!text) return null

  const previous = context.previous ?? []
  if (AGAIN.test(text)) {
    for (const earlier of previous) {
      const turn = chatToolTurn(earlier, { ...context, previous: [] })
      if (turn?.reads.length) return { reads: turn.reads, changes: [] }
    }
    return null
  }
  const follows = previous.length > 0 && ANOTHER.test(full)

  const clauses = clausesOf(heard)
  const changing = clauses.filter(changeIn)
  const changes = [
    ...new Set(changing.flatMap((clause) => topicsIn(clause, namedOnly, true))),
  ]
  // A full path is about files, even when it runs through a service's name.
  if (
    (changes.every((name) => isLibrary(name) && !isNamed(name, text)) ||
      pathsIn(input).length > 0) &&
    !namedOnly &&
    asksForFileChange(input)
  )
    return { reads: [read(FILE_CHANGE_TOOL, null, input)], changes: [] }
  // "Add milk and eggs to the shopping list" is one request in two clauses.
  if (changing.length && !changes.length && !namedOnly && PLANS.test(text))
    changes.push(...topicsIn(text, false, true).filter(isLibrary))
  if (!changes.length && !namedOnly && changing.some((one) => FILES.test(one)))
    changes.push('folder_files')
  if (!changing.length && asksAboutFiles(input, namedOnly))
    return { reads: [read('folder_files', null, input)], changes: [] }
  const asking = changing.length
    ? clauses.filter((clause) => !changing.includes(clause)).join(' ')
    : text
  const words = opening(spoken(asking)).trim()
  const lone =
    TOPICS.some(({ named }) => named.exec(words)?.index === 0) ||
    (words.split(/\s+/).length <= 4 &&
      (follows || FRAGMENT.test(words) || /\?\s*$/.test(input)))
  const lookup =
    !!words &&
    !CHAT.test(words) &&
    (asks(changing.length ? asking : heard) ||
      (changing.length === 0 && input.includes('?')) ||
      lone)

  const reads: ChatToolRead[] = []
  if (lookup) {
    let names = topicsIn(words, namedOnly)
    if (!namedOnly && !names.some((name) => FETCHERS.includes(name)))
      if (
        /\bdownload(?:s|ed|ing)?\b/.test(words) &&
        !/\b(?:to|can i|could|how) download\b/.test(words)
      )
        names.push(...DOWNLOADERS)
    if (!namedOnly && CONNECTIONS.test(words)) names = ['connections']
    const topic = namedOnly ? null : newsTopic(words)
    if (topic && !names.length) reads.push(read('news_search', topic, input))
    const projects =
      lookAsked(input) === 'files' || namedOnly
        ? []
        : projectsIn(words, context.projects ?? [])
    for (const name of projects) reads.push(read('project_status', name, input))
    if (
      !projects.length &&
      !namedOnly &&
      /\b(?:my|our|all|active|which|the)(?: of my| the| my| active| other)* projects\b/.test(
        words,
      )
    )
      reads.push(read('project_status', null, input))
    for (const name of names)
      reads.push(
        read(
          name,
          libraryTopic(name, input),
          input,
          isOptional(name) && !isNamed(name, words),
        ),
      )
  }
  if (!reads.length && !changes.length)
    return !namedOnly && !changing.length && lookAsked(input) === 'files'
      ? { reads: [read('folder_files', null, input)], changes: [] }
      : null
  return { reads: reads.slice(0, CHAT_TOOL_READ_LIMIT), changes }
}

/** Words that sound like one of the services. When no tool answered, the chat
 * model is told plainly that it has not looked anything up. */
export function soundsOperational(input: string) {
  const text = spoken(plain(input))
  return (
    !!lookAsked(input) ||
    !!mediaAsk(input)?.kind ||
    // Talking about a recipe or a book is not asking for a live look.
    topicsIn(text, false).some(
      (name) => !isLibrary(name) || isNamed(name, text),
    ) ||
    /\b(?:download(?:s|ed|ing)?|queue|server|git ?hub|projects?|agents?|to[- ]?do|files?|folders?|documents?)\b/.test(
      text,
    )
  )
}

export const CHAT_TOOL_HONESTY =
  'You have not checked any live service for this text: not files, downloads, requests, Plex, pictures, GitHub, projects, tasks or computers. Do not make up a status, and never say you did, requested or changed something. If they want to know, tell them to ask you to check it by name, such as "check Radarr".'

const CHANGE_LINES: Record<string, string> = {
  art_queue:
    'I can look at ArtQueue from here, but I can’t change it. Pause and resume are in my Settings on the Serendipity page.',
  home_computer:
    'I can see whether your home computer is working, but I can’t run or change anything on it.',
  sonarr_queue:
    'I can look at Sonarr’s downloads, but I can’t add, remove or restart anything there yet.',
  radarr_queue:
    'I can look at Radarr’s downloads, but I can’t add, remove or restart anything there yet.',
  kapowarr_queue:
    'I can look at Kapowarr’s downloads, but I can’t add, remove or restart anything there yet.',
  plex_sessions:
    'I can see how busy Plex is, but I can’t play or stop anything there yet.',
  github_pull_requests:
    'I can list pull requests, but merging or closing one is yours to confirm in Operations on the Serendipity page.',
  github_issues:
    'I can list issues, but opening, editing or closing one is yours to confirm in Operations on the Serendipity page.',
  inbox: 'I can read your notices to you, but I can’t change them from chat.',
  agent_work_orders:
    'I can list work orders, but I can’t change them from chat. Write new work in the notebook on the Serendipity page and I’ll draft the order for your OK.',
  my_tasks:
    'I can read your list to you, but I can’t change it from chat. Write it in the notebook on the Serendipity page and I’ll add it.',
  folder_files:
    'I can change files and run programs in the folders you gave me full access to. Text me what to change, with the file’s name, and I’ll do it there.',
  alexandria_health:
    'I can see how Alexandria is doing, but I can’t change anything on it.',
  sabnzbd_queue:
    'I can look at SABnzbd’s downloads, but I can’t add, pause or remove anything there.',
  qbittorrent_queue:
    'I can look at qBittorrent’s downloads, but I can’t add, pause or remove anything there.',
  lidarr_queue:
    'I can look at Lidarr’s downloads, but I can’t add, remove or restart anything there.',
  prowlarr_health:
    'I can see whether your indexers work, but I can’t change them.',
  media_requests:
    'I can’t approve or decline a request. To put one in, text me “request” and the title, and I’ll show you the exact one to confirm.',
  plex_history: 'I can see what was watched, but I can’t change that history.',
  missing_subtitles:
    'I can see which subtitles are missing, but I can’t fetch or change any.',
  audiobooks:
    'I can find audiobooks on your shelf, but I can’t play or change anything there.',
  audiobook_requests:
    'I can’t change those requests. To put one in, text me “request the audiobook” and its title, and I’ll show you the exact one to confirm.',
  ebooks: 'I can find your ebooks, but I can’t add or change any.',
  recipes:
    'I can read your recipes, meal plan and shopping list, but I can’t change them yet.',
  photos: 'I can find your photos, but I can’t change or share any.',
  podcasts: 'I can list podcast episodes, but I can’t add or download any.',
  jellyfin_library:
    'I can find things in Jellyfin, but I can’t play or change anything there.',
  server_drives:
    'I can see how full the drives are, but I can’t change anything on them.',
  server_containers:
    'I can see whether the apps on Alexandria are running, but I can’t start, stop or update one.',
}

export function chatToolChangeText(
  changes: readonly string[],
  looked: boolean,
) {
  const lines = changes.flatMap((name) => CHANGE_LINES[name] ?? [])
  return lines.length
    ? [looked ? 'I only looked. Nothing was changed.' : '', ...lines]
        .filter(Boolean)
        .join('\n')
    : ''
}

export function withoutServiceDetails(content: string): string {
  return content.includes(SERVICE_DETAIL_MARK)
    ? content
        .split('\n')
        .filter((line) => !line.startsWith(SERVICE_DETAIL_MARK))
        .join('\n')
        .replace(/\n{3,}/g, '\n\n')
        .trim()
    : content
}

type ChatToolReceipt =
  | { state: 'ok'; result: { summary: string; lines?: string[] } }
  | { state: string; detail: string }

/** One tool's answer in plain sentences. A failure is said as a failure. */
export function chatToolReceiptText(
  outcome: ChatToolReceipt,
  details = true,
): string {
  if ('detail' in outcome)
    return outcome.detail.replace(
      'It will be tried again.',
      'Ask me to check again.',
    )
  const { summary, lines = [] } = outcome.result
  return [
    summary,
    ...(details
      ? lines.map(
          (line) =>
            SERVICE_DETAIL_MARK +
            line.replace(/\s+/g, ' ').trim().slice(0, 200),
        )
      : []),
  ].join('\n')
}

const WONDERS =
  /\b(?:movies?|films?|shows?|series|season|episodes?|comics?|issues?|download\w*|stream\w*|watching|pictures?|images?|videos?|renders?|art|queue|computer|pc|gpu|model|server|box|drive|disk|site|tickets?|robots?|git ?hub|repos?|merge\w*|bugs?|projects?|games?|agents?|orders?|tasks?|list|to[- ]?do|notices?|notif\w*|messages?|inbox|news|headlines?|articles?|latest|happen(?:ed|ing)? (?:with|in|to)|connected|connections?|services?|files?|folders?|documents?|wrote|albums?|music|torrents?|indexers?|requests?|requested|subtitles?|audio ?books?|e?books?|recipes?|meals?|dinner|shopping|groceries|photos?|podcasts?|containers?|drives?|watched|listening|captions?|subs|epub|records?|seen|disks?|pics?|seeding|running|streaming|have (?:we|i) got|do (?:we|i) have)\b/

/** A question that may want a tool although no pattern settled it. Only these
 * are worth asking the local model about, because that costs a wait. */
export function maybeToolQuestion(input: string): boolean {
  if (!input.trim() || input.length > MAX_CHARS || lookAsked(input))
    return false
  const full = plain(input)
  const text = opening(spoken(full))
  return (
    (asks(full) || input.includes('?')) &&
    !CHAT.test(text) &&
    !OF_HER.test(text) &&
    !clausesOf(full).some(changeIn) &&
    WONDERS.test(text)
  )
}

export const CHAT_TOOL_CHOICE_TOKENS = 120
/** A text waiting on this kind of job is being sorted, not answered. */
export const CHAT_TOOL_JOB_PREFIX = 'chat-tool:'

export function chatToolChoicePrompt(
  offers: readonly { name: string; use: string; arg?: string }[],
  projects: readonly string[],
) {
  return [
    'You route one text message that someone sent to a friend who can also look things up. You never answer the message. Decide whether it asks for something that one of these lookups shows right now.',
    ...offers.map(({ name, use }) => `- ${name}: ${use}`),
    projects.length ? `His software projects: ${projects.join(', ')}.` : '',
    'Reply with JSON only: {"tools":[],"about":""}',
    '"tools" holds the names of the lookups that answer it, usually one. It is [] for chat, feelings, opinions, stories, advice, general knowledge, anything about the friend, and any request to make, change or do something. When in doubt it is [].',
    '"about" is the topic in one to four words for news_search or folder_files, the project name for project_status, or the title, dish or place to find in a library. Otherwise it is "".',
    'Examples:',
    'any films stuck -> {"tools":["radarr_queue"],"about":""}',
    'whats new with the mars rover -> {"tools":["news_search"],"about":"mars rover"}',
    'did you like that movie -> {"tools":[],"about":""}',
    'is it going to be a long day -> {"tools":[],"about":""}',
  ]
    .filter(Boolean)
    .join('\n')
}

/** The model's pick as reads the server may run, or none. A name it invents
 * is dropped, and the role is still checked when the tool runs. */
export function parseChatToolChoice(
  value: unknown,
  offers: readonly { name: string }[],
  input: string,
): ChatToolRead[] {
  const row =
    value && typeof value === 'object' && !Array.isArray(value)
      ? (value as Record<string, unknown>)
      : null
  if (!row || !Array.isArray(row.tools)) return []
  const known = new Set(offers.map(({ name }) => name))
  const about =
    typeof row.about === 'string'
      ? row.about.replace(/\s+/g, ' ').trim().slice(0, 80)
      : ''
  const names = [...new Set(row.tools)].filter(
    (name): name is string => typeof name === 'string' && known.has(name),
  )
  // A pick of nearly everything is a model that did not decide.
  if (names.length > 3) return []
  return names.flatMap((name) =>
    name === 'news_search'
      ? about
        ? [read(name, about, input)]
        : []
      : name === 'folder_files'
        ? [read(name, null, input)]
        : [
            read(
              name,
              name === 'project_status'
                ? about || null
                : isLibrary(name)
                  ? (libraryTopic(name, about) ?? libraryTopic(name, input))
                  : null,
              input,
            ),
          ],
  )
}

