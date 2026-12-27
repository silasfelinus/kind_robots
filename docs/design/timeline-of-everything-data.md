# Atlas event schema and versioned pilot

Conductor timeline-of-everything/t-003. Source: conductor research/trial-events.json
and FEASIBILITY.md (33 source-checked records). This is private research, not a
historian-approved or production-published atlas. The 17 illustrated admin preview
events stay intact until t-004 can render the canonical dataset, including missing
pictures, uncertain ranges, the Moon, nonlocal events and unrotated fossil coordinates.

- `schema.ts` validates untrusted JSON, rejects duplicate IDs and exact duplicate
  title/time/place fingerprints, sorts by start/end/ID, and exports stable JSON.
- `fixtures/pilot-v1.json` preserves the pilot's original dates, coordinates, source
  evidence, image credit/license/subject, confidence, and editorial flags. Each
  event has an explicit onward-reading link. No source images are downloaded.
- A source-checked record may enter an internal editorial preview only if its
  picture was viewed and no editorial decision is pending. Rejected, missing,
  or unresolved rights are never silently promoted. Tupaia's chart credit is
  flagged for clarification, as the pilot memo requests.
- Existing prototype IDs are not canonical pilot IDs; t-004 must migrate bookmarks
  explicitly rather than reusing an ID for a different event.
- A geographic point here can be evidence at its modern findspot, NOT its
  prehistoric position. Do not display it on a paleogeographic reconstruction
  until rotated with a versioned model. Routes marked direction-only have no
  fabricated vertices. Geometry is optional, and explicit points, lines and
  closed polygons require frame, source, version, attribution and license.
- Date display, source calendar and signed year range are separate. Gregorian
  year fractions use UTC-style day fractions, no JS Date or timezone; year zero
  is internal only. Historical calendar conversions are recorded from research,
  not recalculated by guessing. Precision and bounds are retained.
- Run `npx tsx --test tests/timelineOfEverythingSchema.test.ts` to exercise
  the schema and pilot data. Expansion and public approval are separate tasks.
