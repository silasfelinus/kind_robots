# Holodeck imported asset review and catalog

Kind Robots consumes the existing Holodeck private candidate and runtime
receipts, not arbitrary paths or web URLs. Admin > Holodeck > Imported assets
lists prepared candidates, provides a rotatable preview and approves the exact
reviewed runtime digest. Approval registers a completed CUSTOM import in the
existing ArtJob-backed mesh catalog; it never enqueues AI generation or marks
a model public. The same numeric catalog ID and runtime endpoint are used by
Holodeck. Repeated registration is idempotent.

On the Kind Robots host configure the absolute private mount and current
entitlement ledger:

- `KR_UNREAL_PRIVATE_DELIVERY_ROOT`: directory containing
  `unreal-candidates/<source SHA-256>/runtime-v1/`.
- `KR_UNREAL_ENTITLEMENT_LEDGER`: the current trusted Fab entitlement ledger
  corresponding to the source receipts, supplied via the authorized private
  delivery mount. No browser-supplied paths or local credentials.

These are host configuration requirements, not automatic deployment changes.
The original files, delivery receipts, runtime review receipts and current
ledger are verified at approval; receipt and entitlement verification is also
required when serving the pinned runtime bytes. A changed or revoked entry
fails closed. The normal unauthenticated mesh listing and runtime behavior
for public generated meshes are unchanged. The admin-scoped catalog is private
and never cached. Licensed imports are admin-only and placed in owner-only
rooms by the Holodeck room service. No public or family redistribution is
authorized by this feature.

The imported candidate list is paginated (32 per page). The existing VR gallery
still has its current 48-entry runtime catalog window; fuller pagination,
background synchronization of the current entitlement ledger and live host
verification remain. This is not automatic approval of every imported file.
