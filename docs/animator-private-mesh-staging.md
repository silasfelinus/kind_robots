# Owner-staged Studio mesh materials

Private staging is off when `KR_STUDIO_PRIVATE_MESH_STAGE_ROOT` is unset.
The runtime only reads from a dedicated, non-public directory that a trusted
producer controls. The browser cannot submit a storage path, owner ID, rights
ID, or maturity assertion to the existing approval endpoint.

A staged entry has this shape (all names below are synthetic):

```text
<private root>/<numeric owner ID>/<lowercase SHA-256 of model.glb>/
    grant.json
    model.glb
```

A trusted producer supplies `grant.json` with
`producer: "owner-staged-glb"`, the matching numeric `ownerId`, the matching
`sourceDigest`, an opaque `rightsId`, a license of `owner-original` or
`owner-authorized-private`, `status: "active"`, and explicitly
`isMature: false`. Missing, revoked, mismatched, redirected or changed files
are unavailable. Entries are rechecked during approval and delivery. The
approval uses the admin JWT's owner ID, and the Studio list and model routes
recheck the still-active grant; neither requires Fab storage for this
producer. Fab's original review and delivery remain separate.

This is a receiver contract, not owner upload or an intake watcher. Do not
point it at a general file drop, user-writable share, or web-served directory.
The approved owner-selected upload and grant issuer is a separate step.
No development or live host needs to set the variable for existing
Studio or Fab workflows.
