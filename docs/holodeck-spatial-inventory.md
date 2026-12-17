# Spatial inventory audit (Holodeck t-044)

The source-side registry is derived from Kind Robots' resolved channel graph,
current project list, content paths, router records and existing redirect rules.
It is not a second sitemap or a room access control list.

The private administrator store `useHolodeckInventoryStore().capture()` returns
a read-only snapshot stamped with the existing version endpoint's build commit.
It refuses missing build identity, a changed account/maturity state or a changed
build. It does not persist or broadcast the audit, open URLs, mutate project
state, or add new endpoints. The returned navigation visibility describes the
current source viewer, not permission to access a route or share a screen.

Explicitly retired groups, project archive status, and redirect-only routes do
not create destinations. Unmapped content, route families, missing paths,
hidden navigation and inconsistent project placements become review rows.
This is deliberate fail-closed coverage reporting, not a claim that the entire
site is mapped. Every active page needs a mapping or a documented exclusion
before t-044 can close; the live private inventory still needs to be captured
and reviewed. Source page authorization and maturity rules remain authoritative.

Cthulhuquarium uses /play/aquarium; Memory Dungeon uses /play/memory. Both are
derived from the current source tab/placement identity. Tests exercise the
actual first-wave tab definitions and synthetic project and role fixtures.

Run `npx tsx utils/scripts/verifyHolodeckSpatialInventory.test.ts`. The same
test is included in the navigation route access contract.

The existing /admin/holodeck console now has an Inventory view. Capture is
explicit, never persisted, and cleared on identity/role/maturity changes or
leaving the panel. It shows the commit, row count and review count; filtering
is local. A captured row is never a launch link or a permission grant.

Named game subroutes (Slime City duels/feedback, aquarium browsing and
leaderboard, Checkmate Chaos invitations) are private substations only when
their source parent is classified. The generic content dispatcher is excluded
because concrete content pages are already audited; unknown dynamic families
remain review rows. Actual authenticated capture and all remaining review
rows must still be verified before closing t-044.

Account and payment callbacks are explicitly excluded; sign-in, recovery,
sharing, project detail and profile views are private source-browser utilities.
Mandarin drill and lesson routes are classified only with their source parent.
The Art Sorter exception is narrow: the owner expressly requested reuse of
Butterfly Gallery despite its retired-navigation grouping. It requires the
exact existing ADMIN tab and path and does not promote any other retired tool.
Unknown routes are still review rows, not implied launch permissions.

The source contract now enumerates the checked-out content and Vue page trees,
including dynamic route patterns, and checks that every source path is accounted
for. This is a static route approximation, not a live Nuxt/Project snapshot.
An excluded Project cannot hide an independently reachable page from review.
Explicit callback dispositions override active navigation tabs; family, member
and child permission fixtures exercise visibility without implying authorization.

Redirect-only Vue pages now have exact source-verified dispositions, separate
from the front-door redirect configuration. Removed Admin wiki and hidden
Monstrique are not revived as rooms. The retired Challenges and Daily Dream
pitch child routes inherit an exclusion only while their exact source parent
is retired; a missing or changed parent fails back to review. The private
Deepheart authoring utilities do not create a second game room. The static
contract prints remaining source review keys (never live Project/user data)
so subsequent classification work can be driven by actual CI evidence.

The next pass uses the 50 exact review keys reported by contract run 49966483659. The source-inspected direct-only game tabs are private source
fallbacks, not newly public or retired games; existing cabinet routes group
under Kind Arcade. Account/payment/messaging and authoring utilities remain
private source-browser destinations. Legacy content stubs and the source
sitemap do not create rooms. Explicit tab decisions require matching source
identity and path, and unknown routes still fail to review. Live authenticated
Project coverage and actual route resolution are separately required.

Authenticated capture uses the existing Project list endpoint's explicit
`spatialAudit=true` mode. Unlike the ordinary optionally authenticated public
list, this mode refuses anonymous/non-admin/non-JWT requests, returns a
private no-store actor/maturity/page receipt, and orders by stable ID. The
client pins the current credential in memory, validates every receipt and
ordered page, rejects identity changes, and avoids modifying the shared
Project store. This does not establish a transaction-consistent database
snapshot: concurrent insert/delete remains a limitation. Live capture is
still required; static zero-review evidence is not live acceptance.

The console now requests a single bounded Project snapshot instead of stitching
offset pages across database changes. The audit-only projection selects only
placement fields, limits the query to 10,001 rows and rejects a result above
10,000 rather than returning a truncated inventory. The client verifies the
actor, maturity, count, ordering and placement field types. The ordinary
Project list and legacy audit page contract are unchanged. This removes
cross-page drift; it does not make navigation, content and database reads one
transaction or establish live acceptance.
