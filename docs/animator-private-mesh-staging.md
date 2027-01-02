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

Do not point the receiver at a general file drop, user-writable share, or
web-served directory. Existing Studio or Fab workflows do not require it.

The optional web producer additionally requires
`KR_STUDIO_PRIVATE_MESH_UPLOAD=1`. In My models, open the import shelf, choose
**Add a private GLB**, and attest private-use rights and general-audience
content. **Review GLB** validates and stages one self-contained file up to
16 MiB privately; **Add privately** is a separate, explicit approval. The
owner comes from the current admin session, not a submitted owner or path.
Staged inputs use immutable owner-and-digest directories, with up to 24 slots
per owner. Same-digest retries reuse the active grant when its license
matches. An upload never replaces a revoked or changed grant. It does not
publish, activate a Familiar, or open a shared scene.

Private saved scenes recheck current dependency grants on every access.
Imported content remains ineligible for public/shared scenes. No host
needs this flag enabled for existing workflows; host rollout is separate.
