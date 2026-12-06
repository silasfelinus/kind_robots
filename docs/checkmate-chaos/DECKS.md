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

## Optional sealed-style draft

Both seats receive the same separately seeded 30-card pool and select 15
cards independently. No account inventory is consumed or awarded. The
cheapest feasible completion check rejects picks that could strand the
remaining deck under the 30-point/two-copy limits. Stable instance IDs
and expected pick count reject replay and stale picks. The CPU chooses
from the same private projection, with deterministic scoring and no
knowledge of the other seat's picks. Local handoff conceals White's picks;
match seed is independent from draft seed. Both decks validate before
starting the ordinary Constructed engine. Draft UI pages through four
illustrated cards at a time. Local play also supports saved Black presets.
Online seat authorization/validation of draft commands remains part of
network integration; no online draft API or persistence is introduced.
