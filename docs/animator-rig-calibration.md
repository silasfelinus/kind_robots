# Animator Studio: humanoid bind calibration

The current browser picker does not admit more models based on bone names.
It still uses the existing owner-scoped delivery and approval rules. The
calibration helper is intended for an explicitly chosen compatible rig profile,
not for inferring a family, licensing state, or permission.

A semantic role such as right elbow maps to a single skin-bound bone. Capture
rest transforms before playing a clip or changing the pose. Match explicit role
names and chains, reject ambiguous or missing bones, and account for the model
root orientation. The rotation helper transfers one bone's motion relative to
its source rest axes into the target's independently captured rest axes; it
doesn't transfer root movement, solve contacts, or make an arbitrary animation
compatible. Animals need separate role definitions and calibration.

The bundled-fixture test also checks a synthetic differently oriented elbow.
For an approved model already supplied by its owner, keep it local and run the
same proof against its existing GLB without copying it into the repo:

```sh
ANIMATOR_OWNER_RIG_GLB=/path/to/authorized-owner-model.glb npx tsx --test tests/animatorHumanoidCalibration.test.ts
```

The optional test expects a compatible Mixamo-named humanoid skeleton, drives a
simple reversible elbow gesture, and checks movement of actual wrist-weighted
vertices plus the restored rest endpoint. This is a local compatibility proof,
not production picker admission or a completed multi-joint retarget.
