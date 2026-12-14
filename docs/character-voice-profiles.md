# Shared character voice profile contract

Serendipity and Kind Radio need a stable voice identity distinct from image
LoRA and narrative prose. The versioned TypeScript contract in
`utils/characterVoiceProfile.ts` is the first shared application layer.
Radio cards retain their existing ID, provider voice and acting direction;
their adapter produces a profile without changing existing published audio
or the current renderer.

- Subject keys namespace bot, character and radio IDs; do not equate names
  or infer that two similar slugs identify the same character.
- Engine selection is explicit. Device, paid OpenAI, Qwen stock voice and
  Qwen reference voice are distinct. The new resolver rejects paid use
  unless the caller explicitly opts in; it never substitutes an engine.
- Reference audio uses a Resource ID and recorded rights/provenance, not
  client file paths or arbitrary URLs. The resolver requires a trusted
  caller to verify reference access, rights and actual availability.
- A trained audio adapter is optional metadata, never a speaker embedding
  or an image LoRA. The exact base revision and SHA256 are required, and
  the resolver refuses it without an explicit trusted capability receipt.
  No Qwen audio LoRA trainer or loader is claimed to work yet.
- Per-line direction does not change the underlying voice identity.
  Rate and pitch are profile/preset preferences, not a promise that
  each backend supports those controls.

This is not yet a persisted Resource schema or an API. The next storage
increment must be additive, private by default and owner/grant checked.
Use distinct audio resource types or a dedicated relation instead of
misclassifying them as image embeddings/LoRAs. Verify actual model and
adapter compatibility against the isolated speech benchmark before enabling
rendering. Existing radio rendering and publication are unchanged.

## Private saved settings

The additive CharacterVoiceSetting table stores one account-local override per
namespaced subject. The Family/Admin JWT endpoints
GET and POST /api/serendipity/voice-profiles derive ownership from the session.
POST accepts expectedRevision and a validated profile whose revision is exactly
expectedRevision + 1. Creation uses revision zero as its precondition.
Concurrent changes return conflict instead of overwriting another device.
Only active, non-mature accessible catalog subjects or existing radio IDs may
be assigned. Saved overrides are private, not global canon or render authority.

Reference audio and audio LoRA assignments are deliberately rejected until
typed Resources, access checks and trusted capability verification land.
Saving a device, stock or paid-provider preference does not invoke an engine.
No existing radio recording, character voice text or image LoRA row is migrated.

The private Serendipity Voices panel searches the authorized catalog, loads account overrides and edits local device or pinned Qwen stock preferences. Existing radio defaults remain available as starting values. Saving advances the revision and confirms the account-bound receipt. The UI deliberately does not play audio or alter runtime voice selection until playback and renderer integration are connected.
