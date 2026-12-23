# The Nam Edition voices

Records every spoken line of Triangle Hero: Nam Edition for Sully, Herman and
the announcer, and writes the files the game plays.

The words, the speaker and how quietly each line is said come from the script in
Conductor (`projects/kind-band/NAM-EDITION-SCRIPT.md`). How it is read (pace,
rests, the word to lean on, how hard he is projecting) is in `direction.mjs`.
**Change a line in the script and its recording must be made again.**

## Recording

Needs this repository installed and ffmpeg. The voice model and the listener are
not dependencies of the app: install the first without saving it, and download
both from Hugging Face into a folder laid out as `<owner>/<model>/...`.

```bash
npm install --no-save kokoro-js@1.2.1
# models/onnx-community/Kokoro-82M-v1.0-ONNX: config.json tokenizer.json
#   tokenizer_config.json onnx/model.onnx
# models/onnx-community/whisper-small.en: config.json tokenizer.json
#   tokenizer_config.json generation_config.json preprocessor_config.json
#   onnx/encoder_model_quantized.onnx onnx/decoder_model_merged_quantized.onnx
cd scripts/kind-band-voices
npx tsx render.mjs ../../../conductor/projects/kind-band/NAM-EDITION-SCRIPT.md work ../../../models
npx tsx pack.mjs work
```

To retake a few lines, name them at the end of the first command
(`warn-1,ting-3`) and run the second again. Then copy `voice-pack.ts` to
`packages/hero/nam/` in Holodeck, whose imports end in `.ts`.

Every take is checked by a listener: it is spoken again, a little faster, slower
or in pieces, until Whisper hears the words of the script. `record.json` has the
length, loudness, checksum and what was heard for each. Whether it is well acted
is for a person to say.

## Starting from a person

Silas records the lines himself on `/admin/nam-edition` (2026-12-23). His takes
stay on the media share, for admins only, and are never committed. **Send to
Claude** on that page makes a link that reads them for three days: on its own it
lists every take, newest first, and with `&line=<id>&file=<file>` it gives one.

Save the newest take of each line as `recordings/<id>-a.<ext>`, and the one before it as
`<id>-b` where the line has two readings. Then:

```bash
# Python: torch torchaudio librosa soundfile pyworld resemble-perth, and
# chatterbox-tts (MIT) without its pinned dependencies.
# chatterbox/: s3gen.safetensors and conds.pt from ResembleAI/chatterbox
# references/: sully.wav herman.wav announcer.wav, ten seconds of each
#   character's own dry takes from render.mjs, joined
python human.py recordings references chatterbox human
HUMAN=human npx tsx render.mjs <script> work <models> <ids>
npx tsx pack.mjs work
```

`human.py` cleans the recording, gives it the character's voice, and puts his
notes and dynamics back on top, so the timing and the feeling are his.
`render.mjs` then adds the whisper, the room and the level as it does for any
other take. The converter marks its output with an inaudible watermark.

## The voices

| Who       | Kokoro voices                                    | Treatment                                                                |
| --------- | ------------------------------------------------ | ------------------------------------------------------------------------ |
| Sully     | `am_fenrir`, with some `am_puck` on second takes | `whisper()` from `sounds.ts` by the script's hush; pushed when he shouts |
| Herman    | `am_michael`, `am_onyx`, blended                 | Slower and a little lower; close and dry until he speaks aloud           |
| Announcer | `am_onyx`, `bm_george`, `bm_lewis`, blended      | Slow and low, in a hall; `pre-1` through a backstage speaker             |

[Kokoro-82M](https://huggingface.co/hexgrad/Kokoro-82M) by hexgrad is Apache 2.0,
weights and voices. Nobody is imitated. A line made from a recording says so in
`record.json` (`way: human`).

## Where the files live

They are delivered in `public/kind-band/nam/voices/` and moved to the media
share with the orchestra (see `../kind-band-soundtrack/README.md`).
