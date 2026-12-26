# Video Gen: private 2D to 3D

Open **Admin → Video Gen** on desktop Chrome or Edge. Choose files, or choose a
folder to include supported files in its subfolders. To browse a local drive or mounted media share directly, use **Browse media collection** and connect the source with read-only access. Open folders, check files and folders, then choose **Use selected**. Already converted Full-SBS items won’t be reselected by the media browser. Review the local list,
choose a depth strength, then convert. Connect the existing private 3D collection once to automatically file photos in **Converted Images** and clips in **Converted Videos**. The browser may ask to reconnect later. Otherwise save each finished result before leaving. The converter never changes collection sharing or writes outside the explicitly selected folder.
Cancel stops pending work without removing finished results. Nothing is queued
on the server, and leaving the tab clears its in-memory batch.

This tool creates a stereo pair, not a 3D model. PNG photos and H.264 MP4
clips put the left eye first and right eye second, at full per-eye width. In a
compatible player, choose **3D side-by-side / left-right**. The preview shows
both eyes flat. Keep depth low if the picture is uncomfortable. Video keeps
the primary soundtrack; supported codecs depend on the browser. It does not
silently discard an unsupported primary soundtrack.

This version accepts 12 files per batch, 100 MB per source file, 10 minutes per clip,
and caps the long edge per eye at 720 pixels. Narrow clips are pillarboxed per eye so Holodeck recognizes full-width stereo without stretching the picture. Clips export at 24 frames per
second. Conversion estimates depth per frame rather than recovering hidden
geometry; edges and scene cuts can show artifacts. Folder selection processes
one item at a time and does not modify the source folder. Long clips can
take a while; keep the tab open. MP4 is written in fragments with a
192 MiB output limit to avoid runaway allocations.

The initial run fetches the pinned Apache-2.0 [Depth Anything V2 Small ONNX
checkpoint](https://huggingface.co/onnx-community/depth-anything-v2-small-ONNX)
and inference runtime assets. Source pixels go only to an in-page worker on the
same device, never to the model host. There is no remote inference fallback,
GPU relay job, media inventory, upload, or automatic publication.
