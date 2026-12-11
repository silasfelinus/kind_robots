# Compact catalog artwork identity

A separate nullable `compactArtPrompt` (280 Unicode characters) is added to Bot,
Character, Dream (including LOCATION), Facet, Project, Reward and Scenario.
The full `artPrompt` remains unchanged. Model/checkpoint Resource metadata is
not a creative object and is not migrated. No automatic backfill runs with the
migration.

The existing owner/admin entity artwork API returns the entity record.
PATCH /api/art/entities/{entityType}/{id}/compact-prompt accepts exactly
`{"compactArtPrompt":"silver fox, ronin, violet scarf"}` or null to clear it.
It requires direct human auth and respects maturity. An unrelated user cannot
edit public records. Only the compact field is updated.

The initial optional backfill is deliberately conservative: active public
non-mature Characters with a null compact prompt, using short structured
species/class/presentation traits only. It skips label-only candidates and
never reads or clips the long artPrompt. Other models remain null until a
curated compact identity is supplied. The script is dry-run by default and
limits each scan to 200 rows; apply rechecks the original fields and null
target so edits and changed visibility are not overwritten. Counts and the
cursor are logged, never prompts. It is not scheduled or run automatically.

From a configured checkout, `npx tsx utils/scripts/backfillCompactArtPrompts.ts
--limit=100` previews a bounded page. The same command with `--apply` writes
that page if authorized. `--after-id=N` continues after the reported cursor.
Do not run an unapproved production backfill.

The shared entity artwork manager exposes a collapsible reusable visual identity
editor for supported records owned by the current user or an administrator,
using the existing maturity preference and the dedicated store action. The
server remains authoritative.

The generator's fixed Facet picker and random Facet/object pools now use the
same compact reference clause resolver. Explicit compact identity wins; an
eligible Facet's canonical value or object's label is the fallback. Long
artPrompt fields are never used to expand a reference. Fixed Facet clauses
share a conservative 480-character addon budget (including separators);
random references share 240 for SD 1.5, 360 for other Comfy/SDXL lanes, or
480 characters for other engines. These are conservative character budgets,
not exact token counts. The user's base text and LoRA triggers remain intact.
Existing ACL, maturity, ID and random pick provenance are retained.
The fixed picker currently covers Facets; a fixed non-Facet object selector
and its server-authorized provenance are still required by t-003.

The batch planner accepts explicit fixed object tokens such as
`{object:character:123}` alongside `{object:scenario}`. An exact catalog
ID is queried rather than sampled from the first 1,000 rows. The fixed object
is repeated across variants; the random object still varies. A missing,
inactive, malformed or unavailable fixed reference fails the entire plan.
This initial fixed-reference path deliberately accepts only public,
non-mature records, even for an admin, because enqueue-time provenance and
privacy enforcement are not yet implemented. The existing occurrence budget
also covers fixed tokens. The server plan returns the selected source ID,
not just the expanded text. The art generator now offers an Add Resource
picker with paginated public-safe catalog search, reusable visual identity
preview and guarded public primary art. Choosing a card inserts a fixed token,
including for a one-image batch. Durable enqueue provenance, private/mature
reference support and a combined fixed-Facet budget remain.
