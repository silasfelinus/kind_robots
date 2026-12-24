# Abyssal Symphony props

Six objects for the Holodeck's underwater music world, made for this project with Meshy (smart topology) on 2026-12-24. Each was then split into named parts, given real sizes, smoothed and reduced.

Units are metres, the base sits on the ground at the origin, and the front faces +Z in the file. Each file has one material: 1024 px color and normal pictures and a 512 px roughness picture, all WebP. A part turns around its own origin.

| File                   | Size (W x H x D)   | Triangles | Parts                                                             |
| ---------------------- | ------------------ | --------- | ----------------------------------------------------------------- |
| `seashell-console.glb` | 0.70 x 1.50 x 1.05 | 14,771    | `console`, `knob-left`, `knob-middle`, `knob-right`; point `art`  |
| `giant-clam.glb`       | 1.00 x 1.00 x 0.96 | 11,817    | `shell-lower`, `mantle`, `pearl`, `shell-upper`                   |
| `conch-horn.glb`       | 0.11 x 0.11 x 0.30 | 4,924     | `horn`; points `mouthpiece`, `bell-mouth`                         |
| `singing-coral.glb`    | 1.28 x 0.75 x 0.86 | 7,874     | `base`, `tube-1` (longest) to `tube-5` (shortest)                 |
| `sunken-bell.glb`      | 2.66 x 2.40 x 0.99 | 9,846     | `arch`, `bell`, `clapper` (the last two hang from the same point) |
| `pearl-lantern.glb`    | 0.29 x 0.40 x 0.27 | 4,922     | `lantern`, `pearl`; point `grip`                                  |

- **Clam:** the file shows it open. Turn `shell-upper` about X from 0 (open) to 0.6 radians (closed).
- **Console:** `art` is the middle of the round hollow, with +Z pointing out of the face. The hollow is about 0.24 m across.
- **Glow:** there are no emission pictures. Set the glow on the `pearl`, `mantle` and `tube` parts in code. Parts share a material, so clone it first.

Meshy tasks: console `01a2a6e1-42fc-77df-b8f2-db23a1529302`, clam `01a2a6e1-42d6-7308-bfb0-76e30e7af8b0`, horn `01a2a6e1-436f-76c1-97e4-3549002a1b86`, coral `01a2a6e2-1a09-75c8-8cb5-232961d3d2b8`, bell `01a2a6e1-4370-70eb-b37c-f6ad810b6b67`, lantern `01a2a6e1-427d-768b-a7d3-a505c3718323`.
