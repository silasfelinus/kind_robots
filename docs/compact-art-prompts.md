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
server remains authoritative. Follow-up t-003: shared fixed/random reference
resolution and total engine-aware budget; this change does not alter existing
randomizer behavior.
