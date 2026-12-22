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

## When things happen

Seconds from the first beat of each act, in this performance. The names and
their bars are in `utils/kindBand/hero/nam/landmarks.ts`; hang scenes, lines and
effects on a name with `mark()`, never on a time or a bar number.

| Act           | Length | Moments                                                                                                                                                                                                                                                                                                                                                                    |
| ------------- | ------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| The debut     | 1:33.3 | `hymn-1` 0:03.5 · `hymn-1b` 0:17.5 · `hymn-2` 0:31.1 · `hymn-3` 0:44.6 · `hymn-4` 0:57.9 · `hymn-4b` 1:11.3 · `wrong-drum` 1:18.2 · `last-chord` 1:25.6                                                                                                                                                                                                                    |
| Not a sound   | 2:31.0 | `creep-1` 0:02.8 · `creep-2` 0:14.0 · `creep-3` 0:24.8 · `creep-3b` 0:35.3 · `creep-4` 0:45.6 · `creep-4b` 0:55.5 · `found` 1:04.5 · `run-2` 1:12.6 · `run-3` 1:20.4 · `run-3b` 1:27.8 · `run-4` 1:35.0 · `run-4b` 1:42.0 · `run-5` 1:48.7 · `run-5b` 1:55.1 · `run-6` 2:01.3 · `run-6b` 2:07.3 · `run-7` 2:13.1 · `run-7b` 2:18.7 · `chords` 2:24.1 · `last-chord` 2:29.0 |
| The marsh     | 2:01.5 | `theme-1` 0:03.1 · `theme-2` 0:15.6 · `climb-1` 0:27.7 · `climb-2` 0:39.3 · `turn` 0:50.1 · `flood-1` 0:52.8 · `flood-2` 1:04.1 · `climb-2b` 1:15.1 · `turn-b` 1:25.8 · `flood-2b` 1:28.5 · `still` 1:40.7                                                                                                                                                                 |
| The village   | 1:34.4 | `hammer-1` 0:00.0 · `wrath-1` 0:06.6 · `wrath-1b` 0:19.6 · `verdict-1` 0:32.4 · `hammer-2` 0:45.1 · `wrath-2` 0:48.3 · `verdict-2` 1:01.0 · `tremor` 1:13.9 · `hammer-3` 1:26.3 · `last-chord` 1:32.7                                                                                                                                                                      |
| Into the dark | 1:25.4 | `gallop` 0:00.0 · `ride-1` 0:12.7 · `gallop-b` 0:29.2 · `ride-2` 0:37.3 · `ride-2b` 0:52.9 · `press` 1:08.0 · `stop` 1:18.9                                                                                                                                                                                                                                                |
| Every cannon  | 2:02.9 | `stair` 0:00.0 · `stair-b` 0:10.0 · `bells-1` 0:21.1 · `bells-1b` 0:33.3 · `bells-2` 0:45.5 · `bells-2b` 0:57.6 · `charge-1` 1:09.4 · `charge-2` 1:19.7 · `charge-3` 1:29.5 · `cannons` 1:38.5 · `final-1` 1:47.4 · `final-2` 1:49.9 · `silence` 1:52.9 · `ting` 1:59.6                                                                                                    |

Eleven minutes and eight seconds of music in all. The triangle is never in a
recording: it is the player's.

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
