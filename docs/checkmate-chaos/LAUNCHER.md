# Private launcher preview

The admin-only Checkmate Chaos surface at /admin/checkmate-chaos presents the
four planned modes as image-led choices. Classic and Chess960 are functional
local previews using the existing pure engine, with legal move selection,
promotion/castling choice, handoff, rotation, resignation and in-memory
continue. The card gallery exposes all 160 definitions and rarity/search
filters, with explicit missing-art fallbacks. No account ownership claims.

This is not public launch or completion of t-014/t-025. Final original
launcher artwork, Play registration, Project presentation fields, dashboard
pin, remaining modes, persistent saves, card console and device verification
are still required. Chessweeper scenes are reused read-only; chess glyphs
are temporary functional pieces, not the final art pack. No new art jobs
are claimed here. Do not publish or expose unfinished modes as playable.

## Starter Constructed preview

The private launcher now opens local Constructed starter-deck matches.
Both seats select one of the two validated starter lists. A private hand
is hidden during handoff; cards may be selected, discarded, or skipped.
The selected instance's complete legal turns are grouped by explicit card
target, and only moves in the chosen group are exposed. A prepared board
previews the card without committing; required post-move pawn placement,
castling or promotion is selected before the atomic match transition.
In-memory continuation, active effect labels, result and rotation are
available. This uses the existing authoritative constructed engine and
no account inventory or reward writes. The preview's target dropdown and
chess glyphs are interim UI, not final board/art acceptance. Full owned
decks, Shared, CPU, network play, durable saves, undo/resign policy and
responsive device QA remain downstream. No public release.

## Original launcher art and settings

The private launcher now binds the original splash, three mode plates and
Shared plate using the existing admin-only art receipt lookup, with verified
catalog paths and Chessweeper fallbacks. Campaign and puzzle choices use their
own encounter plates. Battles and Adventures switch between four and two
choices rather than compressing all six into one small hand. The landscape
layout gives the hero and controls separate columns; portrait retains a
bounded control region. Settings exposes both existing local board rotation
preferences and manual art refresh. Update the admin tab guide to reflect
merged modes. No new art requests, public launch or project-row mutations.
Full visual device QA and live/async launch routes remain outstanding.

## Private project placement and dashboard shortcut

The canonical project placement points to the existing role-protected Admin
preview. Settings uses the shared dashboard pin preference; the header only
renders pins from the role-filtered visible navigation tabs. Online Draft
is now an illustrated Battles choice. No Play promotion, production Project
row write or public release; those remain separate from private preview work.

## Invited-player card illustrations

The online console loads card thumbnails through a separate authenticated
match-art endpoint. Membership and the draft game identity are checked before
any capabilities are minted. Only the 160 catalog card receipts are eligible;
admin gallery access is unchanged. Inactive or mature rows are excluded.
The match-specific client cache is invalidated on account or match changes,
and refreshes on polling before capabilities expire. No public art release.

### Online Constructed lobby

Online Battles offers a saved-deck mode alongside both draft formats. Each
accepted participant confirms a starter or owned preset independently. Only
that participant sees their selection; the lobby exposes shared readiness.
The server resolves ownership again at start and retains a private deck
snapshot for deterministic replay. The CPU uses Pawn Patrol. Existing match
membership, revision checks, invitations, hand projections and art access
apply. Rematches return to a fresh deck selection lobby.

### Online public battle formats

Classic and Chess960 use the orthodox engine and server-generated setup;
Shared uses the public three-card pool with canonical revisioned turns.
All three reuse private friend invitations, CPU continuation and replay.
Orthodox draw claims are offered only when the engine validates them.
The public row is identical for both players and never contains future draws.

### Draw agreement and in-app notices

Two human participants can offer, accept or decline a draw during battle.
Offers are revision-bound and expire on any accepted move. Agreement is an
authoritative terminal envelope with both seat IDs and the final engine
revision; replay retains the actual board history. CPU matches use ordinary
engine draw rules. The existing notification inbox receives private invite,
acceptance, turn, draw-offer and finish notices after committed transitions.
No notification is sent on duplicate command retries. Delivery is best effort;
reconnect and the match inbox remain authoritative.

### Solo roguelite engine

A versioned seeded run begins with eight cards and a training endgame, then
branches into one of the world's existing authored battles and escalates to
its boss. Win a battle to add, remove, upgrade (higher point cost) or skip a
run-only card reward. Deck limits are 6–15 cards, 30 points and two copies.
Loss or abandoning ends the run; retry recreates the same seed and original
inventory. The ordinary constructed validator remains unchanged. Replay
uses the run configuration and commands; no permanent collection awards.
Launcher, durable account save and full boss acceptance are separate work.

The Adventures launcher now exposes Solo roguelite. It reuses the constructed
board, private hand, card targeting, discard, pawn placement and CPU worker.
The run controls show the current encounter, reward choices and route, with
retry and new-run actions on the ending screen. In-session continuation is
retained across other modes, cleared on account switch; durable account save
and complete boss/device acceptance remain.

Solo runs now checkpoint each accepted command to an account-scoped device key.
The shared account-save endpoint provides explicit cross-device save/restore
with revision CAS, preserving other envelope keys. Check the account before
replacing its copy; a concurrent write requires a fresh read. Only versioned
seed/config and legal command history are persisted. Restoring never trusts a
supplied board or economy; no permanent rewards are granted.

### Direct friend-lobby entry

Classic and Chess960 setup now opens the same online lobby with the selected
format preselected. Constructed and Shared setup offers the equivalent action;
optional Standard and Compact draft choices are preserved. This does not start
or replace a local match, send an invitation, or change public visibility.

The private launcher foundation is now implemented and has four-viewport
Chromium evidence from #6859. Remaining cross-cutting acceptance belongs to
the corresponding feature tasks: t-026 (live head-to-head), t-018 (scrapbook
and achievements), t-017 (global saves/settings), t-020/t-021 (delivered art,
full device QA), and t-022 (approved Project row and Play/public promotion).
These obligations remain open; no release or human approval is implied.

Solo journal V2 separates the card-aware asymmetric encounter positions and
opponent decks from the cardless campaign. Defensive opponent decks escalate
from six to eight/ten cards without repeated reinforcement swarms; real CPU
policy, checkmate, scenario and reward rules remain unchanged. V1 checkpoints
still replay with their original positions and deck setup. The six-route matrix
uses the player's actual card hand as well as ordinary tactical advice. Results
remain diagnostic until full victories are verified.

The solo victory regression now requires every route to reach and defeat its
boss. Its offline player witness avoids known terminal draws and probes a
bounded two-turn tactical continuation in Iron Oath against the unchanged
CPU policy. No production rules or existing journals are modified by this test.
