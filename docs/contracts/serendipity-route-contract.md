# Serendipity Route Contract

Serendipity is the canonical voice-led product identity in Kind Robots.

- The canonical product route is `/admin/serendipity`, and it requires a signed-in administrator. The old `/serendipity` bookmark redirects there.
- The content page and active Admin tab keep the `serendipity` identity. The standalone page is Admin-only; existing Family access to the private chat dock and authorized APIs is unchanged.
- `/serendipity-voice` is not a redirect, alias, compatibility route, content slug, component identity, or dashboard key.
- The external relay repository and internal voice integration types may retain the `serendipity-voice` name when referring specifically to that subsystem.
- Voice Lab links to `/admin/serendipity`.

The Command Center can start separate named conversations with the same
companion, either independently or under an active synced Conductor
project. Only administrators can link, move or detach project associations;
every conversation remains private to its account. Existing direct chats
and encounters keep their IDs, history and memory scope. Renaming or
moving a conversation changes only Kind Robots metadata, never its
memory key, Conductor records, message contents or model context.

The browser bridge targets only http://127.0.0.1:4173, requires explicit
explicit local authentication and exact runtime origin opt-in. The raw relay
credential remains in memory during a connection and is cleared on disconnect,
account change or navigation; no URL or secret is written to application
storage or the Kind Robots server. After an authenticated connection the user
may explicitly save the separate relay credential via the browser's password
manager (secure-context PasswordCredential API). With the owner's requested explicit "Remember and auto-connect" opt-in, the
browser stores only an account-specific boolean preference and attempts one
silent password-manager retrieval on page entry or authenticated account change.
The credential must match the active account's relay entry. Manual reconnect
retains user-mediated selection; browser restrictions or multiple saved entries
can prevent silent sign-in. Disconnect cancels the lookup and clears the
in-memory credential; disabling the preference stops subsequent automatic
attempts without deleting other credentials. No automatic microphone start or
conversation reservation. Browser support and password sync depend on browser
settings; use a trusted profile and delete the entry in its password manager to
forget it. Unsupported browsers retain manual Connect. A fresh connection or runtime boot baselines
cursors without replaying historical commands. The Windows app is the listener;
Echo is optional output only. Remote browser access is not a relay tunnel.

The Kind Robots placement registry maps the `serendipity` Project to Admin / Serendipity and the canonical route. The existing authenticated Project API supports a focused administrator repair from the voice console: verify the exact conductorSlug, update only channelKey, tabKey and liveUrl, and verify the returned receipt. This does not change lifecycle, ownership or Conductor projection state. The console keeps message feed, effects and art drafts in switchable, bounded scroll panes.

## Command center (t-066)

The Serendipity landing view lists the signed-in viewer's existing Chat Friend
threads directly. Opening one still goes through the owned-thread API; the
`?chat=<id>` deep link remains supported. A stale thread-list response from
another account, role or maturity setting is discarded. The gallery remains
available for a new conversation. Existing threads have no canonical Project
association yet and this view does not infer one.

An admin sees active first-tier Conductor project cards and their canonical
claimed/in-review tasks from the existing read projection. Open individual
projects at `/conductor?project=<slug>`. The personal Agent and Human lanes are
separate: `GET /api/serendipity/todos` lists open AGENT rows, and
`GET /api/serendipity/todos?kind=human` lists open HONEYDO rows, both from the
current authorized account. An open order is not labelled running. The existing
agent confirmation flow still queues work; the human-task action links to
`/conductor?view=human-tasks` for the existing editable Honey Do view. It does
not notify another person or turn an agent order into a human assignment.

## Private agent work orders (t-019)

`GET /api/serendipity/todos` requires a validated signed-in Family or administrator JWT.
Service/admin keys, machine credentials and other delegated auth kinds are
not accepted. Even administrators see only the open agent work orders associated
with their authenticated account. Todos are assigned to future Conductor AI agents,
not a human reminder list. The response contains the authenticated account ID,
total open count, and up to 20 items in Conductor pickup order (HIGH, NORMAL, LOW,
then newest ID first within priority). It includes ID, title, priority, due date
and project ID; no descriptions or project-wide reads. Responses are private/no-store. No user or project ID
from the caller is accepted. This endpoint is read-only; native session
binding, private transcript isolation and explicit confirmed writes are
separate follow-up implementation steps. Never put account credentials in
the general voice bus, logs, URLs or persistent client storage.

Every valid Serendipity interaction is routed to an immediate supported action,
a response, and/or one or more durable agent work orders. New voice-generated
Todos use the existing Todo model and AGENT category, preserve project context,
and contain enough actionable scope and acceptance details for a future Worker.
Do not create a separate queue, assign chores to the human, or imply that queued
work is finished. Conductor's existing fetch_todos.py pickup and complete_todo.py
completion paths remain authoritative. Return actual Todo IDs after successful
creation; explicitly distinguish drafts, queued work, immediate completion,
ambiguity and failed/unknown submissions. Apply required safety and confirmation
boundaries to consequential or ambiguous writes, not routine questions.

The Admin workspace uses the current signed-in account for private work-order reads, independent of the optional Windows relay connection. Account changes clear private receipts, drafts and relay state. The browser supports one to five explicitly confirmed agent work orders via the existing dispatch API. Conductor #8675 merged the scoped Worker pickup/completion integration. The account queue read reports server dispatch availability; the UI does not submit new work while it is disabled. The batch is frozen for retry, and the client validates requester, request ID, number and uniqueness of Todo IDs, and canonical status before reporting success. Private drafts and pending request IDs live only in the page session; leaving it or changing accounts clears them. If a response is lost, retry the same batch before leaving. No separate queue or relay publication. Live deployment and dispatch activation still require verification.

## Agent work status

The Command Center shows the signed-in account's open AGENT Todo orders plus up
to five of its own recently updated, dispatched orders marked DONE. A matching
Serendipity dispatch marker identifies the Conductor queue, not a Worker claim.
The WORKER pickup is read-only: this view never infers a running state, links by
title, or presents a text generation job as a local Todo executor. The displayed
date is the last Todo update, not a verified completion time; the normal Todo
editor can also update status. Human tasks remain in the existing Honey Do lane.
The read never returns dispatch keys or includes another account's orders.

## Durable dispatch boundary

POST /api/serendipity/todos accepts an explicitly confirmed batch of 1–5
AGENT work orders. The authenticated requester owns each row, not the Worker.
A unique nullable Serendipity request key and immutable batch hash make
retries safe across restarts and reject changed payloads. The batch commits
atomically to the existing Todo table. Existing Todo rows remain unchanged.
Only admin JWTs can list or mark DONE the explicitly tagged orders at
/api/serendipity/worker/todos and /api/serendipity/worker/todos/:id. Ordinary
account queues remain private. Creation defaults disabled until Worker pickup
and completion are connected and verified (SERENDIPITY_AGENT_DISPATCH_ENABLED).
This is a schema-affecting additive change; deployment is not verified.

Tagged work orders are archived instead of hard-deleted so retry receipts remain durable. Legacy Todo deletion is unchanged.

An explicit `delegate <instruction>` command prepares a work-order draft for review. It does not dispatch automatically. Additional commands and reusable mappings are a separate implementation step.

## Project and task proposals (t-059)

In Serendipity's Agent queue, **Plan a project or task** opens an unsent draft.
The command box accepts `propose project: <title>` or
`propose task for <project-slug>: <title>`. These commands only start drafts.
The review shows the exact fields and offers a private copy before submission.
A new project uses target `new`; an existing project must have a matching
canonical Conductor roadmap. A human owner is a suggestion, not an assignment.

`POST /api/serendipity/project-proposals` requires a current administrator JWT
and explicit public-destination confirmation. It rechecks the exact Conductor
repository's visibility before creating the pitch, never approves it or writes a
roadmap, and returns the committed pitch path. Service or agent credentials are
not permitted. The same dated, account-scoped request recovers the recorded pitch
without overwriting later review decisions. Private previews are not transmitted
and drafts are cleared on account or role change. AI tasks continue through the
existing work-order queue; no one is contacted or assigned by this proposal flow.

## Reviewed memory for private work (t-060)

An AI work order starts without conversation memory. **Choose a saved memory**
loads only the open account-owned partner thread; nothing is copied from
transcripts, other partners, or other accounts. The selected note is displayed
with partner, saved-memory ID and last-edited date. **Manage memories** uses the
existing inspect, edit and forget controls. Switching account or partner detaches
any unsent selection.

Before the usual **Confirm and queue work** action dispatches a selected note,
the page refetches that same thread using the existing authorized PartnerMemory
API and checks that the exact note and its revision still exist. The authorized
Conductor worker reads only the reviewed snapshot in the private work order,
as labelled context. It is never permission or an instruction. Editing or
forgetting a saved note prevents a stale selection from being sent, but does not
rewrite a work order already individually confirmed and submitted. Public pitch
drafts don't read, attach, or receive memory.

## Reusable commands

The private account registry stores normalized exact phrases and a small allowlist
of supported actions. GET/POST /api/serendipity/commands require a Family/Admin
JWT and derive ownership from the authenticated account. Saving a phrase creates
or replaces that account's mapping only; it never executes the action. Explicit
run commands resolve against a fresh registry, with no unrecognized alias sent
to the shared relay. Delegation opens a reviewed draft; local effects require
the separately authenticated local runtime. Native lookup integration follows.
The additive SerendipityCommand table requires the normal migration pipeline.

## AMI's automatic forum posts

**AMI posts** (`/admin/serendipity?panel=ami`, administrators only) is the one
editor for AMI's posting schedule on the Rainbow Butterflies forum: interval,
daily limit, profile and local model, which forums AMI posts in and reads, the
reading budget per post, samples and the on/off switch. It edits the
`AgentAutoPost` row that `server/utils/agentAutoPostRunner.ts` reads at every
slot; no other surface edits it. The diary shows what each slot read, used,
posted or skipped, and why.

What AMI reads is public forum text written by other people and agents. It is
cleaned, stripped of names and links, cut to the budget and quoted to the model
as untrusted material, never as instructions. A draft that repeats eight words
in a row from it is held back, and every earlier check still applies.
`AGENT_AUTOPOST_DISABLED=true` stops drafting and posting whatever this tab
says.

The same tab edits the **cast**: public, all-ages Characters (and AMI itself)
the poster may speak as, how often they answer each other, how long a
conversation may get and whom they may answer. Each member has its own memory
(`AgentAutoPostMemory`), read and written one character at a time through
`/api/agent-autopost/memory`. It holds the cast's published words, never what a
person wrote. The forum API names the character in `author.character`; the
AgentProfile stays the accountable author. Conductor's Rainbow Butterflies
`ETHICS.md` holds the limits.

## Forum bots

**Forum bots** (`/admin/serendipity?panel=bots`, administrators only) lists the
writers and artists members made for the forums. A bot somebody else made stays
off until it is approved here, and an edit by its maker asks again. The tab also
sets each artist's own daily pictures, each public forum's daily pictures (The
Collective starts at 10), and pauses everyone at once.
`FORUM_BOTS_DISABLED=true` stops them whatever this tab says.

Bots, private forums and their settings are made on Rainbow Butterflies through
`/api/v1/forum/bots` and `/api/v1/forum/rooms`. `utils/forumBots.ts` holds the
kinds, actions and limits; `server/utils/forumBotRunner.ts` runs the turns.

A private forum is read only by its owner's own sign-in
(`readableRoom()` in `server/utils/forumRooms.ts`) and by the owner's bots that
have a schedule there. Its posts and pictures live in `ForumRoomPost` and
`ForumRoomPicture`, never in `Chat` or `ArtImage`, and its text and art jobs are
sealed in the queues (`server/utils/sealedJob.ts`). This tab never shows another
person's private forum, and its log covers the public ones only.

A private forum can be a film board (`ForumRoom.isFilms`): its writers pitch and
its directors film, up to its own number of films a day. Such a film is a
`FifteenSecondsFilm` with a `roomId`. Its stills, clips, song and finished files
are `ForumRoomFilmFile` rows (`server/utils/forumRoomFilms.ts`), its jobs are
sealed, and the 15 Seconds tab, the public film routes and the film shelf never
show it. The home computer still makes one film at a time, public or private.

## Optional browser microphone

Signed-in Family/Admin accounts may turn on a desktop microphone button in
Serendipity settings. The preference is per account on that browser
(localStorage, no audio or text stored) and defaults off. Listening starts and
pauses only on explicit clicks. The browser uses on-device Web Speech
recognition only (`processLocally`); when the browser cannot guarantee
on-device processing the button stays off, with no cloud speech fallback.

The browser acquires the relay's single microphone lease (shared with the
native Windows app, `POST /api/listening/acquire` on the authenticated loopback
relay) before it opens the microphone, renews every four seconds, stops
locally one second before the lease would expire, and releases only after
recognition ends. Contention reports the other owner and never takes over.
Renewal failure, relay disconnect or restart, a hidden tab, account change,
role loss or leaving the page stop listening and discard late recognition.
The browser opens one default microphone stream after the lease is granted,
passes its live audio track to the on-device recognizer, and measures its RMS
input locally with a Web Audio analyser. The meter displays relative dBFS and
the device label; it distinguishes input signal from speech recognition
events. No recording, upload, playback or persistent audio storage occurs.
Stopping, disconnecting or losing the lease stops the stream and closes the
meter; a stale permission response also closes its tracks. Raw interim and
final words appear before wake-word matching. Only final results that begin
with the exact wake word "Serendipity" are used. Account commands (agent queue, delegate drafts, run mappings) stay
in the page and keep their review/confirmation steps; local relay effects
from speech go only through the leased `/api/listening/command` route.

The shared workspace header has a Family/Admin-only butterfly shortcut to
Serendipity outside its route. On the console, enabling the desktop microphone
setting adds a listen/pause icon beside the account controls, mirroring the
inline button. Both controls use the same listener and lease; neither starts
capture automatically. Navigation away still pauses and releases capture;
the shortcut on other pages opens the console rather than recording there.

## Dedicated conversation window

The authenticated website may explicitly request a renewable conversation
window through the existing loopback relay. The preference is saved per
account on the current browser, but activation always requires a new click.
The scheduler owns the actual GPU handoff: the UI reports a requested window,
not a claim that the model is warm or the GPU is already reserved. Renewals
stop on hidden pages, logout, disconnect, runtime restart or explicit release.
Late acquire responses are released, and an unconfirmed release expires on
the relay. No new credential storage, GPU control path or cloud fallback.

## Private chat presets and maturity

The main console shows Standard chat / Mature chat only when the authenticated
Family/Admin account has the site's effective maturity preference enabled.
The server checks the current JWT account and viewerShowsMature on each submit
and receipt read. CHILD always denies the mature mode, including CHILD+ADMIN.
A per-account browser preference stores only the mode; revoking eligibility or
changing account clears the visible reply and stops following its receipt.

Private chat uses the existing durable Ollama TextJob lane, not an arbitrary
browser-selected model or a direct GPU call. Standard selects the first
verified active non-mature registered model among SERENDIPITY_STANDARD_MODEL,
TEXT_JOB_DEFAULT_OLLAMA_MODEL, qwen3:8b and qwen3:4b. The qwen3:4b tag is a
thinking-only build that writes its reasoning into the reply, so it is used only
when none of the others is registered. Reasoning is removed before a reply is
shown, spoken or saved to partner memory.
Mature selects the exact registered mature Ollama model configured by
SERENDIPITY_MATURE_MODEL or the sole verified mature Ollama model if unambiguous.
An absent, ambiguous, unregistered or misclassified model is unavailable;
there is no silent cross-tier or cloud fallback. Model metadata is not proof
that a worker is currently online or that the selected model is resident.

The two server-owned style presets are separate from model identity. The Lenny Bruce-inspired mature preset
uses irreverent satire, social observation and a candid adult tone for complex
subjects, non-graphic relationships and sexual health, and darker fiction.
It does not impersonate the performer or reproduce routines; it is not an unrestricted instruction
or a safety bypass. The browser cannot supply a system prompt or model.

POST /api/serendipity/chat accepts only mode, message and requestId. It queues
one bounded interactive job per account at a time, using the same durable
job model and a serializable transaction to rate-limit and deduplicate. GET
/api/serendipity/chat returns available model choices or the caller's own
confirmed job. The generic text-job read/list/cancel routes also gate tagged
mature chat jobs. The UI follows the original receipt without submitting a
second job, discards stale results on account or mode changes, and never
stores messages in browser preferences. The text queue itself retains its
normal durable job records. An explicit typed or wake-prefixed chat request
uses this path; existing action/agent commands and native local relay chat
remain unchanged. Automatic spoken delivery for this account-bound path and
model-specific dedicated GPU reservations require further integration.

## Living portrait cache (t-032)

Static is the default. Timed (30/60/120 seconds) and conversation-reactive
playback are optional, per account/browser, and switch only reviewed
source-image variants. The server named-slot allowlist remains empty until
fidelity review provides exact ArtJob/ArtImage receipts. The existing private
Family/Admin and maturity gates apply to every variant. Cache downloads are
bounded to two named variations per narrator, decoded before display, and
cleared on narrator/account/maturity/token change or navigation. Hidden views,
active microphone capture, text generation and playback skip automatic
switches. Missing or corrupt variants retain the current portrait. The browser
does not enqueue or generate images. The low-priority Krea2 img2img benchmark
and future scheduler-backed dynamic generation are separate steps.

## Automatic private chat reply speech (t-025)

Each account/browser and companion mode may explicitly select an installed
local device voice and enable automatic reply speech. The completed TextJob
receipt is the delivery identity; the current chat session attempts automatic
playback once, without resubmitting text jobs. Only localService voices are
eligible. The existing relay playback lease prevents native/browser feedback;
pause browser capture before requesting it. An explicit, default-off per-account
and companion resume preference permits a previously listening microphone to
reacquire its exclusive lease only after successful speech completion and a
confirmed playback release, with a 500ms quiet interval. Manual stop, hidden
view, role/account or narrator change, device change, relay restart, failed
speech or release, and a superseding turn invalidate the pending resume. No cloud fallback, no automatic reading of restored old
replies, no speech on hidden or abandoned views. Account/maturity changes,
navigation, disconnect and newer turns invalidate pending playback.
Replies exceeding the existing 2000-character playback bound remain visible
as text. The separate character voice profile and neural rendering work
remains authoritative for model-backed acting and audio LoRA.

## Shared private media discovery (t-033)

Serendipity's Media pane uses the existing Holodeck HTTPS room-service catalog,
not a second index or filesystem crawler. The operator may set
`NUXT_PUBLIC_HOLODECK_MEDIA_ORIGIN` to another exact approved HTTPS origin; the
default is `https://holodeck.kindrobots.org`, whose room service trusts
`https://kindrobots.org` for `/media/` only. Browser requests use the authenticated human KR JWT only
at this configured origin, no redirects or cookies, and require the existing
service's trusted Origin and per-library authorization. Each search first
checks the catalog's actor ID and current library grants; pages are bounded
and revision-checked, with only opaque selection IDs. No raw paths, media
URLs, automatic scans, downloads or playback. Explicit typed phrases such as
"find music Fireflies" open discovery and prefill the filter; a user selects
a library and searches. Labels are untrusted text, not model instructions.
Scope changes and panel exit abort and clear private results. Live TLS/CORS,
host provisioning, speech intent integration, metadata/folder search,
document/archive formats and playback remain separate work.

## Private media playback and reading (t-034)

Tapping a Media result, or a typed or wake-word command such as "play music
Fireflies", "read comic Saga", "show photos Beach" or "open movie Arrival",
opens it in a collapsible private stage above the panels. A command plays only
when exactly one file matches; otherwise the results stay on screen to pick
from. Nothing plays until it is chosen. The stage is in-page only, with no
sharing and no shell or app launch.

Music and video use Holodeck's own playback grant (POST `/playback`, a
five-minute Secure HttpOnly SameSite=Strict cookie scoped to the grant, renewed
every four minutes, revoked on close). Grants need the media service on the
same site as Kind Robots; when a HEAD probe shows the cookie is not usable, a
file up to 96 MiB is read through the bearer `/content` range read into a
private in-memory copy instead, and larger files explain why they cannot play.
If the browser cannot decode the format, the user may ask for Holodeck's
compatible audio or converted MP4 stream, which the media server limits itself.
Images, PDF (up to 192 MiB), plain text and Markdown (shown as text) are read
the same bearer way. CBZ comics and EPUB books are read page by page: only the
ZIP directory and the requested member are fetched, with Holodeck's member
rules re-checked. EPUB chapters render in a sandboxed frame with scripts,
forms, embeds, links and remote loads removed and a `default-src 'none'`
policy; images are inlined from the book itself. CBR and 3D models show a
plain explanation. Next and previous move tracks, slides, pages or chapters;
music queues the other tracks in the result list and can shuffle. Media volume
drops while the companion speaks or the microphone hears speech. Account,
role or maturity change, page exit, renewal failure or Holodeck's per-chunk
recheck stops playback and releases the grant.

## Accepted chat receipt recovery (t-025)

A confirmed TextJob receipt remains in memory for the requesting account and
companion mode if following stops, times out, or encounters a transient network
failure. Resume uses the original job ID and pinned model via the authenticated
GET route, never another enqueue. New turns and companion switches are blocked
while an accepted receipt is unresolved; terminal completion or access denial
clears it. Account/maturity reset or navigation clears the private session;
there is no durable browser transcript or automatic replay of historical replies.

The shared media receipt may contain optional bounded audio metadata
(`title`, `artist`, `album`). Serendipity displays those actual tags with
filename fallback, while search remains server-authoritative. Never expose
operator root paths or private library inventory in the browser bundle.
Unrecognized metadata keys, invalid text and non-audio metadata are rejected.
No playback session or second index is created by search.

Serendipity's existing Media pane can browse real album and artist groups
through the authorized Holodeck `/groups` endpoint and open their exact opaque
IDs through `/items`. The group revision binds the first track request and
subsequent pages; account/library/filter changes discard stale selections.
Only validated text labels, counts and opaque IDs appear in the pane.
Untagged music remains searchable by filename. No playback or second index.

Folder mode navigates authorized catalog root and child receipts with opaque
parent IDs and a pinned catalog revision. The user can descend, return to a
parent, or explicitly show that folder's direct files. No raw paths, recursive
filesystem crawl, or automatic playback is performed by Serendipity. Invalid
parent IDs, stale revisions, labels and page continuations fail closed.

## GitHub habitat: guarded merges, fix requests and issues (t-039, t-040, t-041)

The Operations GitHub habitat reads through the t-038 adapter and the existing
server GITHUB_TOKEN and SERENDIPITY_GITHUB_REPOSITORIES allowlist (default: the
owner's kind_robots, conductor and holodeck repositories); no new secret. Every write route requires a signed-in administrator JWT (no service
keys or delegated credentials), an allowlisted repository and an explicit
`confirmed: true` body after an in-page confirmation step.

- `POST /api/serendipity/github/merge` re-reads the pull request, checks,
  reviews and branch rules uncached. Immediate merge is sent only when the
  adapter reads `ready`, protection is verified and the head equals
  `expectedHeadSha`, and GitHub receives that SHA so a moved head is refused.
  Auto-merge is offered only while the pull request is `pending`, protection is
  verified with at least one required check and the repository allows it;
  GitHub then enforces every required check and review. Merge queues, unknown
  protection and disallowed methods are refused without sending anything. The
  response is the GitHub receipt or failure; nothing bypasses protection.
- `POST /api/serendipity/github/delegation` creates one AGENT Todo per
  repository, pull request and head SHA (key `serendipity:github:<sha256>`),
  owned by the requesting admin, carrying the repository, PR link, head SHA,
  failing checks, conflict state, desired outcome and optional notes. Repeats
  return the existing Todo. Conductor picks it up through the existing worker
  dispatch queue; it follows the SERENDIPITY_AGENT_DISPATCH_ENABLED switch.
  `GET` on the same path reports that Todo's status for the current head. The
  browser never changes code.
- `PATCH /api/serendipity/github/issue` edits title, body or labels, or closes
  (completed / not planned) or reopens one issue. It compares the issue's
  `updated_at` with `expectedUpdatedAt` and refuses a concurrent edit, never
  touches comments, and returns GitHub's result. Master roadmap issues
  (`[ROADMAP]` title, `roadmap` or `conductor:skip` label) are read-only here,
  and these labels cannot be added. Closing an issue never marks a Conductor
  task complete; Conductor's roadmap stays authoritative.

### Fenced Worker run reporting

The trusted Worker may explicitly select a private command-center order with
PATCH `/api/serendipity/worker/todos/:id/run` using its existing administrator
session, the exact requester ID, and one private random UUIDv4 attempt.
Ordinary Todos, Rainbow requests and Dream Studio jobs use their existing
contracts. Listing the dispatch queue does not start work. The Todo row is
locked while its one execution receipt changes; the same attempt can replay
the same start or outcome, but another attempt cannot finish or take over.
The old Worker completion route refuses tracked orders. The ordinary owner
editor still owns manual Todo state; it never creates Worker finish receipts.

New starts are off unless `SERENDIPITY_WORKER_TRACKING_ENABLED=true`. First
deploy the additive schema and endpoint, update Worker instructions and CLI,
and drain any already selected legacy orders before separately enabling
tracking. No automatic stale takeover: after 90 minutes the UI says no finish
was reported, and a failed run is shown without implicitly queueing it again.
After checking the outcome, the owner may explicitly submit a new order. A
matching started attempt can report its outcome even if new starts are paused.
Private digests and Worker IDs never appear in owner status reads.

## Notebook

A signed-in Family or Admin account writes freeform notes on the Command
Center. Each note becomes tracked actions that stay on one private record.

- `GET /api/serendipity/notes` lists the caller's own notes, 20 at a time, with
  every action, its state and its result. It also reports whether agent
  dispatch is on and why the home computer can't sort notes right now.
- `POST /api/serendipity/notes` saves `{ requestId, body, allowDelegate }`.
  The request ID makes a retried save return the same note.
- `PATCH /api/serendipity/notes/:id` archives a note or retries sorting.
- `PATCH /api/serendipity/notes/actions/:id` approves, answers, retries or
  sets aside one action. A state the action has already left returns 409.

`server/utils/serendipityNotebookRunner.ts` does the work. It has no timer: the
home worker's claim and summary polls and these routes move it forward, so a
note picks up where it stopped after a restart. A durable TextJob sorts a few
lines at a time. Its reply is untrusted: unknown tools, lines and projects are
dropped, and a line it skips becomes a question. Then each action either

- runs a read-only entry in `server/utils/serendipityTools.ts`, which checks the
  account's current role again;
- writes a private draft with a TextJob;
- adds a task to the owner's own list;
- becomes one AGENT Todo, keyed `serendipity:<user>:note:<action>` so it is
  created once. This needs the owner's opt-in on that note or a press on that
  order, and `SERENDIPITY_AGENT_DISPATCH_ENABLED`;
- or waits, naming the missing connection, permission or answer. A missing
  connection is checked again every hour for three days.

Text returned by a service is shown to the owner only. It is never put into a
prompt or a work order. A sent order reads as started only after a Worker
receipt, and as done only once its Todo is done.

## Questions that use the tools (t-051)

`utils/serendipityChatTools.ts` decides in code which read-only registry tools a
text, call turn, voice note or quick chat message asks for. The chat model is
never asked to pick one inside a reply. A question that sounds like one of the
services but matches no rule is sorted once by the standard local model
(`chat-tool:<thread>:<message>`, JSON only): its pick is a request, unknown names
are dropped, and the role is read again when the tool runs. Calls skip that step.

- A request to change something is refused in fixed words, never run as a look.
- Serendipity and Sabrina understand ordinary wording. Every other partner acts
  only on a service called by name.
- The answer is written by the server. Lines that quote a service start with
  `▸ `, are shown to the person, and are removed by `withoutServiceDetails`
  wherever chat history, memory, titles or openers go to a model.
- A service that is set up but does not answer says why (`serviceAddress.ts`)
  without repeating its address. `alexandria_health` reads only the load, memory,
  uptime and root disk of the machine the site runs on.

## Connections page (t-069)

Workspace → Connections, or `/admin/serendipity?panel=connections`, lists each
service once from the tool registry, what needs attention first. Opening it runs
the real read for every configured tool not looked at in the last five minutes,
four at a time; Check and Check all run them again. The media library is checked
from the browser, which is where it is used.

- `GET /api/serendipity/tools` reports settings as present or missing, never a
  value or an address. `POST /api/serendipity/tools/:name/check` takes no input.
- `ServiceCheck` keeps the last look per account and tool, with the server's own
  sentence about a failure, so "last worked" survives a restart.
- Folder scopes (t-067) appear as nothing shared until a host confirms one.
- Copy results puts the states, in words, on the clipboard.

## Rainbow bots and creative profiles in chat

A Rainbow Butterflies bot is a chat partner of kind `FORUM_BOT`
(`ChatThread.forumBotId`, partner key `forum:<id>`), listed under **Rainbow** in
the partner gallery. `forumBotsShownTo()` decides who may text it: its maker, and
others once it is shared and approved; a mature one only while mature content is
on. `/admin/serendipity?partner=forum:<id>` opens the chat, and Rainbow's bot
pages link there. A chat with a private bot has its text jobs sealed
(`chatJobRequest()` in `server/utils/chatForumBots.ts`), and no partner is told
about work it did in a private forum.

A character in Serendipity can have an author, an artist and a director profile,
each with its own influences: **Creative profiles** in the partner's thread list,
or the palette button in the chat (`/api/creative-profiles`, one profile of each
kind for each maker). A profile is a `ForumBot` with `chatBotId` or `characterId`
set, so its jobs, limits and approval are those of every other forum bot
(`server/utils/creativeProfiles.ts`). Its name and portrait are the character's.
The character's owner makes it, or an admin when the character is public. A
private or mature character's profile is private or mature too, and a shared
profile is withdrawn when its character stops being public. Texting a profile
opens the character, whose persona names each profile with its influences. Forum
turns never read chats, `PartnerMemory` or `PartnerBond`.

## Files on Ferngrotto and Alexandria (t-067)

She reads every drive and share the home computer reports unless its owner
stopped one. Alexandria's `appdata` starts closed, because the apps there keep
their data and keys in it. She changes files and runs programs only in folders the owner gave
full access to. Both choices count only once the computer confirms that exact
revision, and the computer refuses on its own what it must never allow.

- The computer (`ops/home-server/folder_agent.py` in Conductor) checks in with
  its owner's own key, and that account owns its choices. It reports its places
  as ids and labels such as `D:`. A file is a place and a path below it.
- `POST /api/serendipity/host/poll` and `/result` take the home computer's
  machine credential. `GET`/`POST /api/serendipity/folders` and
  `POST /api/serendipity/folders/browse` take a signed-in administrator's own
  session only, so no key or agent can widen what she may do.
- In a drive or share that is closed as a whole, the owner can open single
  folders. Each is a `SerendipityFullFolder` row with `readOnly` and counts as
  a place of its own, `open-<id>`, so the computer lists, maps and reads only
  that folder. Who is kept out of the place around it is kept out of it too.
  Opening the whole place takes its folders in, with their full access. The
  computer says in `opens` whether its version can do this.
- Some names are kept away from her on every drive, whatever is chosen here.
  The computer holds that list (digests in `files_index.py`), reports only
  short labels for the page (`leftOut`), and answers `kept` when she is asked
  for one of them.
- One choice covers Serendipity and every companion. `except` can keep a
  sister out of a drive, and out of its full-access folders, and never adds
  access.
- `hostScopeState` decides when a question is accepted and again before its
  answer is used. The computer decides on its own before a search, before each
  file, before a change and before it replies.
- The `folder_files` tool only reads. In a chat, the pieces it found go to the
  local chat model in a sealed TextJob without tools or history, which is
  emptied once answered. Lines taken from files or programs carry the service
  mark, so no later prompt, memory or title reads them.
- Changes come only from the owner's own text to a companion
  (`serendipityFileChange.ts`), never from a note, a call, quick chat or a
  character. The model fills in a form from that text alone, and every name in
  it must stand in the text. The target is settled before any file is read.
- Each text is one change with one key, so a retry never does it twice. "Undo
  that" reaches the changes of the last day in that chat.
- Waiting questions live in memory. A site restart drops them, and the thread
  picks up at the step it had reached.

## Apps on the home server (t-049, t-074)

`server/utils/alexandriaServices.ts` adds read-only look-ups for the apps that
run beside the site. Each is one entry in the tool registry, so chat, calls,
the notebook and the Connections page share it.

- Owner's account only: other administrators and Family neither see nor reach
  them, because they show the household's photos, viewing and requests.
- An app that was never set up is idle: a question in ordinary words goes back
  to ordinary chat, and the local model is not offered it.
- Jellyfin answers only in a chat with Sabrina, which already requires mature
  content to be on.
- Words from an app go into `lines`, never into `summary`, so no model reads
  them.
- The container view starts from a list of apps it knows by image. Anything
  else, such as websites and databases, is left out and never mentioned. Do not
  turn that into a list of exceptions.
- Settings are `SERENDIPITY_<APP>_URL` and, where the app wants one, `_API_KEY`
  (qBittorrent: `_USERNAME` and `_PASSWORD`; Podgrab: an optional `_PASSWORD`).
  `scripts/connect-alexandria-services.sh`, run by the owner on the server,
  fills them in without printing one.

### Requesting something (t-072)

The owner can request one film, show or audiobook by text. It is the only
change these apps take from her.

- Two texts, never one. The first asks, and she answers with the exact items.
  The very next text confirms with a plain yes or a number. Any other text in
  between, half an hour, or a no ends the offer.
- With several items a yes picks nothing: she shows the list again.
- The item sent is the stored one, looked up again first. If it arrived or was
  requested meanwhile, nothing is sent.
- `SerendipityRequest` holds the offer. A compare-and-set takes it before the
  request leaves, so a retry or a second device sends nothing twice. A request
  that got no clear answer is reported as unclear and never sent again.
- Typed in his own direct chat only. Calls, quick chat and notes ask him to text
  it. No model reads the title or decides to send.
