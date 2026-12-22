# The Nam Edition soundtrack

Performs the six acts of Triangle Hero: Nam Edition with recorded orchestral
instruments and writes the files the game plays.

The score is the game's own (`utils/kindBand/hero/nam/music.ts`), so a note on a
chart and a note in a recording are the same moment. **Change the score, tempo or
length of an act and its recording must be performed again**: the game compares
the two, and plays an act whose recording no longer matches on the synthesizer.

## Performing it

Needs this repository installed, ffmpeg, and Python with `numpy scipy soundfile
pyloudnorm numba`. It takes under a minute.

```bash
git clone --depth 1 https://github.com/sgossner/VSCO-2-CE ../vsco
git clone --depth 1 --branch v3.6.2 https://github.com/musescore/MuseScore ../musescore
cd scripts/kind-band-soundtrack
npx tsx export.mjs work
python3 render.py --work work --samples ../../../vsco \
  --choir ../../../musescore/share/sound/FluidR3Mono_GM.sf3 \
  --out ../../public/kind-band/nam \
  --manifest ../../utils/kindBand/hero/nam/recorded.ts
```

Then copy `recorded.ts` to `packages/hero/nam/` in Holodeck, whose imports end
in `.ts`, and remove the files the new ones replace.

## Where every sound comes from

| Part                                               | Source                                                                                                                                                  | License          |
| -------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------- |
| Strings, harp, woodwinds, brass, percussion, bells | [Versilian Studios Chamber Orchestra 2, Community Edition](https://github.com/sgossner/VSCO-2-CE), Sam Gossner and Simon Dalzell (Ivy Audio)            | CC0 1.0          |
| Choir                                              | Fluid R3 by Frank Wen, mono version by Michael Cowgill, as shipped in [MuseScore 3.6.2](https://github.com/musescore/MuseScore/tree/v3.6.2/share/sound) | MIT              |
| Cannon                                             | `utils/kindBand/hero/samples.ts`                                                                                                                        | Kind Robots' own |
| The hall                                           | Worked out in `render.py`                                                                                                                               | Kind Robots' own |

| Act           | Composition                                                |
| ------------- | ---------------------------------------------------------- |
| The debut     | Tchaikovsky, 1812 Overture (1880), with Lvov's hymn (1833) |
| Not a sound   | Grieg, In the Hall of the Mountain King (1875)             |
| The marsh     | Tchaikovsky, Swan Lake (1876)                              |
| The village   | Verdi, Requiem: Dies irae (1874)                           |
| Into the dark | Wagner, Ride of the Valkyries (1870)                       |
| Every cannon  | Tchaikovsky, 1812 Overture (1880)                          |

The arrangements are original to Kind Robots. The MIT notice for the choir is in
`FLUID-LICENSE.txt` beside the recordings.

## Where the files live

They are delivered in `public/kind-band/nam/`. When the server starts it copies
any it does not have yet to `audio/kind-band/nam/` on the media share
(`server/utils/kindBandSoundtrack.ts`), and the game asks for that copy first.
Each file is named for its own contents, so an old one is never mistaken for a new.
