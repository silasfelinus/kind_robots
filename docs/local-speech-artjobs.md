# Local speech ArtJob contract (Serendipity t-027)

The existing relay already recognizes audio outputs and stores private audio as
ArtImages. Speech should reuse that durable path, not a new worker or a direct
browser request to ComfyUI.

The pure builder `buildQwenSpeechPayload` creates the two-node graph matching
Conductor's isolated QwenTTS benchmark, with the selected pinned stock checkpoint,
speech text, deterministic seed, private save and revision metadata. It rejects
unverified engines, references, adapters and unsupported transforms rather than
silently substituting another speaker. 0.6B does not accept acting instructions
in this initial contract. The existing audio prompt/normalization exemptions
cover this payload; the text remains the provenance prompt.

Claim eligibility requires both supportsAudio and the specific model revision in
the relay's qwenSpeechRevisions declaration. An existing ACE-Step worker does
not qualify. A Qwen graph with missing or mismatched metadata stays unclaimable.
No worker advertises these revisions yet. Before enabling a producer, the
relay must verify complete local snapshots, isolated node schema, offline
execution, GPU lease ownership and safe release on success and failure.
A declaration is not proof of successful inference.

This increment does not enqueue any jobs, expose a new producer endpoint or
change the live relay. The future private producer should load authorized
saved profiles server-side, use the existing durable queue request keys,
and preserve the profile revision for retries. Test actual private output
delivery and provenance before registering live support.
