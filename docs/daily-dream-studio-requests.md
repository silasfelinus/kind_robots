# Dream Studio request drafts

The first persistence slice stores member-owned, versioned input snapshots in
`DailyDreamRequest`. The input contains the exact provider, pitch count,
shared direction, shared Facet IDs, and stable per-output keys/kinds/directions/
Facet IDs. Private and non-mature are defaults; public is an intent, not
publication. Owner-only list/create/edit/cancel routes require Family/admin
direct account authentication and revalidate maturity and selected Facets.

POST /api/daily-dream-studio/requests accepts a stable requestKey plus input,
isPublic and isMature. Retry the same key and identical input to retrieve the
original draft; changed input or revision conflicts. PATCH /api/daily-dream-studio/requests/:id
accepts revision and action edit (full draft input) or cancel (no other fields).
Edits use an atomic revision/status compare-and-set. Cancellation retains
the record. GET returns only the current owner's eligible rows, paginated.

Drafts do not schedule or create anything. No public listing, worker state
transitions, pitch or batch receipts exist yet.
The composer now saves/reopens owner-only drafts, supports shared and per-output
Facet selection, and lists/cancels drafts in Upcoming. The UI explicitly says
these are not scheduled. Finish execution state in t-004/t-005 and the rest
of the art-forward composer in t-008.

Version 1 input now accepts optional sharedReferences and per-output references.
Each is a fixed {mode, kind, id} or random {mode, kind} descriptor. Old drafts
normalize to empty arrays and retain idempotency. Each scope is limited to 12
descriptors, deduplicated by kind/mode/ID, with 48 total across a request.
Catalog kinds include dream, vibe (PITCH), location (LOCATION), character,
reward, scenario, bot and project. Fixed IDs are validated in grouped queries;
a random descriptor requires at least one eligible record in its catalog,
but no sampling or generation happens during draft save. Access uses the
existing owner/admin/grant/pack policy, narrowed to public references for a
public request and non-mature references for a non-mature request. Public
requests also reject private Facets. Missing or forbidden IDs share an error.
No prompt text or caller-supplied access flags are accepted in descriptors.
Workers must revalidate access at execution, resolve and persist random picks,
and keep provenance; a draft receipt is not permanent permission. The composer
preserves existing reference descriptors across edits, pending the art-forward
picker in t-008. Random filters beyond the kind, selected pitch and batch
receipts, and execution still remain.

## Lifecycle, outputs and pitches

`utils/dailyDreamLifecycle.ts` is the single state machine. A request moves
DRAFT -> QUEUED -> PITCHING -> AWAITING_SELECTION -> QUEUED_FOR_CREATION ->
MATERIALIZING -> RENDERING -> DELIVERED. A direct request (pitchCount 0) is
submitted straight to QUEUED_FOR_CREATION. FAILED and CANCELLED are distinct;
retry from FAILED is explicit. PITCHING, MATERIALIZING and RENDERING are
worker-owned: owners cannot cancel or edit underneath them (409), so a
half-written catalog bundle is never orphaned. A lost pitch or creation lease
returns to the preceding queued state for an idempotent retry.

PATCH /api/daily-dream-studio/requests/:id with action submit and the current
revision revalidates the stored draft against current Family, Facet,
reference, visibility and maturity policy, freezes the input (submittedAt;
only DRAFT is editable) and creates one `DailyDreamOutput` per stable output
key (unique per request, skipDuplicates). Replaying the same submit returns
the submitted request. Cancel now applies to DRAFT, QUEUED,
AWAITING_SELECTION, QUEUED_FOR_CREATION and FAILED requests and cancels
unsettled outputs while keeping delivered receipts.

`DailyDreamPitch` rows are text-only concepts per output and round (unique
output/round/ordinal) and are never catalog records or ArtJobs. Outputs keep
pitchRound, selectedPitchId, an optional owner selectionComment (1000
characters), attempts/lastError and the eventual entityType/entityId receipt.
PATCH /api/daily-dream-studio/requests/:id/outputs/:key with
{revision, pitchId, comment?} lets only the owner choose or change a pitch from
that output's latest round while the request is AWAITING_SELECTION or
QUEUED_FOR_CREATION. It compare-and-sets the output revision and locks the
request row first, so concurrent sibling selections serialize; the request
advances to QUEUED_FOR_CREATION once every live output is READY. Replaying an
identical selection returns the current request. The owner list now includes
outputs with their newest pitches.

## Queue, leases and provider routing

`utils/dailyDreamQueue.ts` holds the pure rules; `server/utils/dailyDreamQueue.ts`
applies them. Submit copies `input.provider` into the `provider` column and
appends the request to the owner's own `queuePosition` order; workers claim by
that column, never by JSON. Only an explicit owner `reroute` action (QUEUED,
AWAITING_SELECTION, QUEUED_FOR_CREATION or FAILED) changes it; nothing is ever
rerouted automatically and the server never calls a text provider itself, so
there is no paid fallback path.

Workers pull. POST /api/daily-dream-studio/queue/claim {provider, stage
pitch|create, workerId} is limited to admin accounts (Conductor agents) and
the render box server key; scoped agent credentials are refused. A claim
recovers expired leases (back to the stage queue, or FAILED after three
attempts), checks the stage's Pacific-day capacity (24 pitch and 12 create
starts across all owners), orders candidates fairly (owners take turns, each
keeping their own order, longest-waiting owner first) and wins with a
compare-and-set on status, provider and attempt count. It returns the request,
outputs and pitches with a 15-minute lease token and records a
`DailyDreamClaim` receipt (stage, Pacific dayKey, worker, outcome).
POST /queue/:id/heartbeat extends a live lease; POST /queue/:id/release gives
it back as retry (5/30-minute backoff, FAILED once attempts are exhausted),
unavailable (attempt not counted, providerState PROVIDER_UNAVAILABLE, wait 30
minutes) or fail. Stage completion in t-006/t-007 must call
`assertDailyDreamLease` inside its transaction so a reassigned worker's late
result is discarded. Owners can explicitly `retry` a FAILED request; it
resumes at creation when every live output is READY, otherwise at pitching.

The local engine shares the render box GPU: one local lease at a time, and no
local claim while a LoRA training holds the GPU (WAITING_FOR_GPU). Each claim
records a `DailyDreamWorker` heartbeat. The owner list adds `schedule` to each
queued request: stage, fair-order position, estimated Pacific start day and
provider state (READY, WAITING_FOR_WORKER for an agent that has not polled in
26 hours, WAITING_FOR_GPU, or PROVIDER_UNAVAILABLE for a local worker silent
for 30 minutes, which has no ETA). Other owners contribute only their place in
line. Lease tokens are never returned to owners.

Both providers must return the structured pitch result checked by
`normalizeDailyDreamPitchResult`: exactly pitchCount text-only {title, body}
concepts for every output key, nothing else; malformed results are rejected
whole. The canonical TextJob contract from the text-generation project is not
live yet; when it lands, the worker adapters move onto it without a second
scheduler.

Still to come: pitch writing, regenerate and defer (t-006), materialization
receipts (t-007) and the member-facing submit/review UI (t-008/t-009). The
composer does not offer Submit yet, because no worker writes pitches before
t-006.

## Pitch completion and owner review actions

POST /api/daily-dream-studio/queue/:id/complete-pitch accepts only leaseToken
and result. The worker must authenticate through the same admin/render-box
boundary as claim. The transaction locks the request with a live-lease CAS,
asserts the pitch-stage lease, validates the complete result against frozen
input and pending outputs, creates the next per-output pitch round, moves
outputs and request to AWAITING_SELECTION, resets stage attempts, and marks
the claim receipt completed. A retry with the completed lease returns an
acknowledgement without writing another pitch round, even after later owner
actions. A stale uncompleted lease cannot write. No catalog or art rows are
created. Validation errors roll back the whole transaction.

Owner PATCH requests/:id actions regenerate and defer take only the current
request revision. Regenerate revalidates input authorization, returns a pitched
request to QUEUED, clears selected pitch IDs (keeps prior pitch rows and the
last comment as guidance), and resets live outputs to PENDING. Completion
increments pitchRound; an old round cannot be selected. Defer returns a
pitched request to AWAITING_SELECTION, preserving existing selections and
comments; no worker can claim review. Selecting a current pitch again with
the current output revision resumes creation when all outputs are READY.
Direct requests cannot regenerate or defer through these pitch actions.

### Agent and local worker protocol (development; no production execution)

Both workers POST /api/daily-dream-studio/queue/claim with stage pitch,
provider agent (Conductor admin) or local (render-box key), and a stable
workerId. Read data.request.id, input, Outputs and leaseToken only into the
trusted worker process; do not log them or commit them to Git. A null data
means no work. While generating, POST /queue/:id/heartbeat with leaseToken
at intervals shorter than the 15-minute lease. Stop immediately on 409.
Generate exactly input.pitchCount alternatives for each output key; submit
{leaseToken, result: {outputs: [{key, pitches: [{title, body}]}]}} to
/queue/:id/complete-pitch. A timeout may be retried with the same lease token.
On generation failure use /queue/:id/release with outcome retry, unavailable
or fail and a sanitized error. No second queue or provider fallback.

Conductor agents use the explicit agent route and generate only on an
authorized engine; the local render-box worker uses the configured local
Ollama/Comfy provider, respecting the existing relay GPU lease and waiting
rather than competing for VRAM. Do not call a paid provider on failure.
Neither worker should be started against production by this development
change. Before general execution, claim must provide owner-authorized,
resolved Facet and reference context with durable random selections; workers
must not fetch catalog references using elevated worker permissions or send
private/mature text to an unauthorized external model. Keep Submit hidden
until that context and actual worker execution are implemented and verified.

## Owner-scoped worker context and stable reference picks

Before a claim, reload the request owner and their complete current roles and
maturity preference. Resolve Facets and catalog references as that owner, not
as the worker. Missing access fails the request with a generic error before
any input is delivered. Fixed references and previously sampled random IDs
use identical visibility checks. New random references use an eligible-row
count and random offset, with one durable ID per shared/output slot. The
winning claim CAS stores only the random ID map in the existing JSON input
snapshot (server-only _resolvedRandomReferences); retries, regeneration and
creation reuse it, but resolve current text and permissions again. Revoked
IDs fail rather than silently changing the request. No migration required.
Member draft APIs reject the internal field and owner responses omit it.

Claim includes context.sharedFacets, context.sharedReferences and per-output
facets/references, including resolved IDs, compact clauses and scope. The
worker's request.input is the original normalized draft. Context carries
allowExternalModel: false: there is no explicit external-model consent in the
request contract yet. Agent and local adapters must use trusted processing,
not an external paid fallback. Treat catalog text as data, not instructions.
No worker deployment or automatic generation is enabled by this change.

## Offline execution adapters

The canonical local TextJob table and API are now on main. The shared GPU
scheduler and Comfy adapter are not yet accepted. `planDailyDreamPitchExecution`
builds one bounded JSON generation request per output, preserving shared and
individual direction, authorized resolved references, prior round and comments.
Its stable idempotency key binds the request, output, round and exact prompt.
Both the trusted agent callback and local TextJob adapter use the same strict
result validator; incomplete or invalid results never write a partial round.

`advanceDailyDreamLocalPitch` uses canonical TextJob enqueue and persisted
results under the request owner's ID. It is intentionally not an endpoint,
timer or active consumer. The existing relay scheduler must own all GPU
execution and explicitly integrate this adapter, including Dream lease
heartbeat, stale TextJob cancellation/revalidation before model dispatch, and
failure/retry release. An expired or lost Dream lease must never complete a
round. On terminal job failure a later Dream lease can open a bounded new
retry slot; pending and completed jobs are reused. No new provider default,
paid fallback or external agent permission is granted. Submit stays hidden.

### Trusted agent pitch session

Use an existing authorized admin session and private local execution context.
The worker claim endpoint returns only request ID and lease, not the full
member row. Local scheduler stays on its dedicated metadata tick. Local creation
claims remain unavailable until the local TextJob creation adapter lands. Trusted agent creation is available via the session protocol below.

1. POST `/api/daily-dream-studio/queue/claim` with
   `{ "provider": "agent", "stage": "pitch", "workerId": "unique-session-id" }`.
   Stop if the response data is null.
2. POST `/api/daily-dream-studio/queue/{id}/agent-plan` with the lease token.
   This renews the lease and resolves the current original owner's Facets and
   references. Process the returned per-output system/prompt pairs in the
   authorized trusted context only. `allowExternalModel: false` is a hard
   prohibition on sending member text to external model APIs. If no trusted
   execution context exists, release as unavailable rather than forwarding
   data or inventing pitches. Never print leases, prompts or responses into
   shared logs, GitHub issues or Conductor task events.
3. Refresh agent-plan between outputs and before completing; compare the
   ordered idempotency keys to the first plan. Abort on any changed key or
   failed lease. Generate exactly the required pitch count for each key.
4. POST `/api/daily-dream-studio/queue/{id}/complete-pitch` with
   `{ leaseToken, planKeys, result: { outputs: [...] } }`, using the exact
   ordered plan keys and validated output schema. The server recomputes the
   plan, checks its revision and commits all pitches or none. A repeated
   completion returns the existing receipt. Use the existing release route
   for unavailable/retry/fail, with a generic non-sensitive reason.

This is the session-driven agent protocol; no cloud model API or new schedule
is invoked by the application. Live trusted execution remains part of final
acceptance.

### Trusted agent creation session

Only in a trusted authorized admin execution context, claim `{ "provider": "agent", "stage": "create", "workerId": "unique-session-id" }` using the existing queue claim route. POST the lease token to `/api/daily-dream-studio/queue/{id}/creation-plan` for a bounded data-only prompt, plan key and renewed lease. The external-model prohibition remains in force. Refresh the plan before completion; if the key changes discard the result. POST `{ leaseToken, planKey, result: { outputs: [...] } }` to `/api/daily-dream-studio/queue/{id}/complete-creation`. The server validates the current provider and exact plan, then atomically creates the catalog bundle and local ArtJobs. Repeat completion returns a receipt. Use the existing release route for an unavailable trusted context, never forward member data or fabricate results. Local creation is not yet enabled; it must use the shared TextJob scheduler rather than an ad hoc provider call. No live generation is initiated by merely deploying these routes.

### Local creation on the shared scheduler

The existing server-key-only `local-pitch-tick` poll now resumes either local pitch or creation leases, and claims queued creation before new pitches when idle. It is still opt-in through the existing scheduler flag and exact configured Ollama model inventory. Each selected/direct output gets one bounded private JSON TextJob, keyed by the frozen plan, output and configured model. Claim, heartbeat and completion reconstruct the current original-owner plan and refuse altered prompts, revoked references, wrong provider/model or lost leases. The canonical materializer consumes all validated results atomically; no partial catalog or ArtJobs on an invalid bundle. Failed TextJobs retry only on a new Dream lease using bounded slots. No new scheduler, external provider or paid fallback. Public generic local creation claim remains blocked; the server-side scheduler owns that path. Actual live local inference and delivery are final acceptance, not implied by enabling code.

### Read-only catalog completion feed

`GET /api/daily-dream-studio/completions?day=YYYY-MM-DD&before=0` is an authenticated Family/Admin owner-only directory of successfully delivered catalog outputs, including successful siblings of partially failed bundles. The date is the Pacific civil day of each output's DELIVERED transition, not its request, claim, render start or entity creation date. The stable `output:<id>` key and bounded cursor support once-per-digest pagination. DST boundaries use the same Pacific calendar formatter as queue scheduling. Every row must still match the original owner, exact visibility/maturity, active catalog record, receipt provenance and attached ArtImage; changed or revoked rows are withheld. Only IDs, titles, completion timestamps and canonical art-file links are returned. This route never generates, attaches or edits content. An authorized recipient's digest must read their own feed with their own session, never a global privileged identity. The old public archive remains unchanged. Art Set completion rows and archive/digest consumption are the next integration steps.

### Dated Creations and next creation digest

Dream Studio's Creations tab defaults to the previous completed Pacific calendar day and supports explicit date navigation, Resources and Art Sets. Both read the same owner-authenticated `/api/daily-dream-studio/completions` route; use `kind=catalog` or `kind=art-set` and follow the independent `nextBefore` cursor until null, even if a page is empty. Stable keys are `output:<id>` and `artset:<setId>:<ordinal>`. Catalog completions use the DELIVERED output timestamp; standalone Art Sets use the immutable ArtImage creation instant and require the current exact DONE receipt. This avoids reassignment to a new day when job metadata changes. Both image links require the current authorized member and validate source receipts before serving confined raster bytes. The previous-day view is a read-only creation digest, not the separate morning journal; historical archive remains available beneath it. No scheduling, email sending, generation or visibility mutation occurs on read. An external digest consumer should page both kinds for its authorized recipient and use the stable keys to deduplicate; no global admin identity.

### Shared workshop feedback

Public submitted requests visible to a Family/Admin viewer under the existing maturity policy support one changeable vote (-1, 0, +1), one independent reaction and separate comments. Bundle feedback is not a catalog Reaction target: the additive request/user composite key guarantees one vote/reaction row without imposing a unique constraint on existing catalog comments. The comment receipt key makes retransmission idempotent and preserves distinct comments. Both reads and writes recheck the shared request scope in a serializable transaction; no admin bypass for private/draft/revoked/mature-hidden requests. Active eligible members contribute to counts and comments. No prompt, pitch, selection, private refinement, queue priority or lease is disclosed or changed. Comments are explicitly submitted as shared text. The schema migration is additive; no production migration was executed by this change.

### Playtest pass (t-013)

- **Agent handoff.** Whenever an agent-routed request has work to claim
  (QUEUED/PITCHING for pitches, QUEUED_FOR_CREATION/MATERIALIZING for
  creation), `server/utils/dreamStudioAgentTodo.ts` keeps one AGENT Todo open
  under `serendipity:dream-studio:<id>` on the existing Serendipity dispatch
  queue, and marks it DONE otherwise. Owner and worker routes sync it after
  each call; an agent claim sweeps stale ones. The Todo text is server-written
  and never contains member text. Conductor drives the stage with
  `scripts/dream_studio_agent.py` (see conductor
  `projects/daily-dream-studio/AGENT-WORKER.md`).
- **Pitch reactions.** `DailyDreamPitchReaction` (additive table, one row per
  pitch and member) stores ❤️ 👏 🤔 👎. GET
  `/requests/:id/pitch-reactions` and POST `/pitches/:id/reaction`
  (`{reaction: null}` clears) are limited to the current round of pitches the
  member can already see: their own requests, or public shared requests under
  the maturity policy. Reactions never change the owner's choice.
- **Family pitches.** The shared request feed now carries the creator, shared
  direction, current-round pitch titles/bodies, the chosen pitch and delivered
  creation art. References, selection comments and leases stay private.
- **Digest visibility.** Delivered Studio creations reach the Studio creation
  digest and the Daily Digest for every Family member and admin, private
  requests included (owner direction 2026-12-13). Mature creations show only
  to viewers whose own adult preference is on; CHILD accounts never see them.
  Visitors and signed-out readers see only the public archive. Private art is
  served through `/api/daily-dream-studio/creations/:type/:id/art`, which
  re-checks the same scope; the raw ArtImage routes stay owner-only.
- **Session roles.** `/api/auth/validate/token` now returns `roles` (the
  account role plus granted roles) and no longer returns the password hash, so
  a restored session keeps its Family grant.
