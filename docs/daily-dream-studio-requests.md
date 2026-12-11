# Daily Dream Studio request drafts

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

Still to come: queue claims/leases, ETA and provider routing (t-005), pitch
generation, regenerate and defer (t-006), materialization receipts (t-007)
and the member-facing submit/review UI (t-008/t-009). The composer does not
offer Submit yet, because nothing executes queued requests before t-005.
