# Private art receipt binding

All 215 finished render receipts from the three canonical Conductor art
ledgers are recorded in `server/utils/checkmateChaosArtReceipts.ts` with
their exact intended path, ArtImage ID and ArtJob ID. This is a delivery
mapping, not a claim of committed WebP files. The server verifies active,
non-mature rows before issuing the existing signed gallery thumbnail URL
for each approved ID. Only the admin preview can request these URLs; no
ArtImage visibility changes, public asset copies, additional render jobs
or arbitrary-ID signing route. The response is private/no-store.

The Collection and Packs panes now use the actual private render thumbnails
when available, with static delivery paths as fallback. The in-memory
art store clears signed URLs on account/role changes, refreshes on demand
or when stale, and does not persist capabilities. Card galleries remain
lazy-loaded. Signed URLs follow the existing gallery capability lifetime.
This is an interim admin preview, not full-resolution final delivery.
The same mapping can be used by the launcher, story and board console
after their independent PRs land. Verify actual authenticated media bytes
and device rendering before declaring delivery complete in t-020.

CI verifies unique receipts and exact catalog, ending and encounter path
coverage. No production requests, media downloads or deployment performed.

## Public Play (2026-12-12)

The owner has authorized public gameplay. The fixed game receipt manifest is
now the published gameplay art allowlist, limited to active, non-mature rows.
Other achievement artwork still requires public visibility for non-admins.
No gallery visibility flags are changed, and no arbitrary image ID can be
signed through this endpoint. Card review remains administrator-only.

## Sculpted world pieces and board surfaces (2026-12-21)

`public/checkmate-chaos/pieces/<world>/<side>-<piece>.webp` and
`public/checkmate-chaos/boards/<world>/<light-tile|dark-tile|frame>.webp`
come from the Conductor ledgers `projects/checkmate-chaos/art/BOARD-PIECES-ROUND-1.yaml`
(Krea 2 lane kept for all 36 pieces) and `BOARD-SURFACES-ROUND-1.yaml`. The pieces
were cut out of their grey ground with rembg `isnet-general-use`, trimmed and placed
bottom-centred on a 288x384 canvas, scaled by piece type (king tallest, pawn
shortest). Surfaces are resized to 768 px. The board shows them under the default
piece setting ("Sculpted world pieces") and falls back to solid silhouettes while
they load or if one fails. High contrast keeps flat colours and silhouettes.

Second takes (2026-12-21): the Sugarbomb black king (ArtImage 290833) and the Jackpot
white pawn (ArtImage 290835) come from `BOARD-PIECES-ROUND-2.yaml`, replacing round-1
pieces that read as the wrong side (a striped light-looking king, an all-gold pawn).
Cut out the same way.
