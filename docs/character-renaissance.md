# Character Renaissance: writer batch

The fifteen stable writer preset keys now resolve to a coherent revised identity:
origin, continuing motivation, blind spot, creative specialty, worldview,
voice, education and distinct influences for all three crafts. The original
defaults are retained strictly as comparison baselines for safe revisions of
existing records. They are not additional characters.

New presets use the revised content through the existing seed pipeline. Existing
rows are deliberately not rewritten on application startup. The pure
`planWriterRevision` function accepts an authoritative preset-key/bot-ID
mapping and the existing row and crafts. It refuses non-owner, inactive,
linked, renamed, differently mature or independently edited identities. A
craft is proposed only if both its stored style and inspirations still match
its original preset. The planner returns before/after fields, never a
database write. A later authorized application must use transactional
compare-and-swap against all before fields and preserve all other columns,
tool choices, approval, schedules, relationships, work and art history.
Do not use name matching to apply revisions.

Portrait review in the identity data concerns existing prompt direction, not
an inspection of delivered images. Retain existing portraits; review actual
available images before any replacements. No render requests or paid credits.

The focused tests exercise identity continuity, prompt guidance against the
same brief, and safe revision planning. They do not claim to measure actual
model responses or inspect live records. Actual model comparison and
cross-surface/live rollout remain follow-up work.
