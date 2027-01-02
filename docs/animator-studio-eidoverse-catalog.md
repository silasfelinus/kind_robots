# Animator Studio Eidoverse sources

The Catalog offers two independent public source collections. Source IDs are
part of item identity and do not imply an import or placement permission.

- **Eidoverse Worlds** (`eidoverse`): all 59 bundled prop GLBs and 58 matching
  preview images in the [Worlds production fork][prod]. Verified against
  prod-serving commit `9b41eae3f411198d2c47e909fa311c77592c6f0a`: all bytes,
  paths, and Git blob IDs match the earlier pinned inventory.
- **Eidoverse Toolkit** (`eidoverse-toolkit`): all 139 GLBs under
  `eidoverse/assets/models/` in the [original publisher's toolkit][toolkit].
  This is a separate, pinned collection, not Worlds production. It includes the
  same 59 byte-identical models as Worlds and 80 additional models. 98 source
  JPEGs have exact one-to-one model names; the other 41 remain searchable with
  no image. A nested path has an ID of the form `subdirectory--stem`.
  The [asset credits][credits] designate the models folder as CC0 and identify
  additional attribution and provenance. Asset-file rights do not grant
  unrelated rights to branding.

The Worlds server can add operator-supplied runtime packs and authored
uploads. These are not covered by the starter model-directory terms. Neither
gallery includes private worlds, runtime extras of unverified provenance,
robotics/work directories, sky attachments, VRM personas, or standalone VRMA
motions. Bundled animation credits do not by themselves settle reuse rights
for every separate clip. Catalog list and model metadata expose public source
links and previews only; they do not load, install, copy, or publish models.

To update the Toolkit pin, review the repository credits and folder-specific
source records, get the full public recursive tree for the chosen commit,
retain all eligible GLBs inside the model directory, and pair only adjacent
`_preview.jpg` records with the exact same stem. Record the path, Git blob
hash, and byte length of both. Do not treat a provider preview or a valid GLB
as proof of Holodeck performance, rig compatibility, or placement approval.

[prod]: https://github.com/anima-research/eidoverse-video/tree/9b41eae3f411198d2c47e909fa311c77592c6f0a/eidoverse/assets/models
[toolkit]: https://github.com/SkyeShark/eidoverse-video/tree/9247e87a04d47089f12c31a7a995ba2f6d08065b/eidoverse/assets/models
[credits]: https://github.com/SkyeShark/eidoverse-video/blob/9247e87a04d47089f12c31a7a995ba2f6d08065b/CREDITS.md#assets
