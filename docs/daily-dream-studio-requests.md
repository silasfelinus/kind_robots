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
transitions, fixed/random references, pitch or batch receipts exist yet.
The composer is not wired to the API in this slice. Finish these in t-004/
t-008 and use the later scheduler and canonical writer tasks for execution.
