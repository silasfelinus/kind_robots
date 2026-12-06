# Constructed deck builder

The private launcher offers Decks: authenticated owned-card gallery, search,
15-card and 30-point budget, two-copy cap, named presets (URL-safe names),
edit and remove with confirmation. Account save commands reuse the same
revisioned, idempotent collection endpoint and persistent recovery record.
The server remains authoritative; an invalid or stale ownership/revision
is rejected, and no guest can save an account deck. A saved owned preset
can be selected for White in local/CPU Constructed setup, while Black
uses a starter deck. Match creation copies the selected validated list.
No currency changes, rewards, schema migration or public release.

Draft (limited pool) play, expanded seat setup, full device/visual QA and
online authoritative deck selection remain future implementation work.
