"""Turns a person's recordings of the script into the three characters.

    python human.py <recordings> <references> <model folder> <out folder> [ids]

Reads <recordings>/<line id>-<a|b>.<anything ffmpeg reads>, cleans each one and
gives it the character's voice while keeping the person's timing, melody and
loudness. Writes <out>/<line id>-<a|b>.wav, dry, for render.mjs to finish.
See README.md.
"""

import re
import subprocess
import sys
from pathlib import Path

import librosa
import numpy as np
import pyworld
import soundfile
import torch
from chatterbox.vc import ChatterboxVC

RATE = 24000
FRAME = 5.0
# How far each character's middle note sits from the converter's own, in
# semitones, and how much of the person's rise and fall is kept.
MELODY = {"sully": 1.0, "herman": 0.8, "announcer": 0.9}


def clean(path):
    raw = subprocess.run(
        ["ffmpeg", "-v", "error", "-i", str(path), "-af",
         "highpass=f=60,afftdn=nr=10:nf=-45:tn=1",
         "-ac", "1", "-ar", str(RATE), "-f", "f32le", "pipe:1"],
        check=True, capture_output=True,
    ).stdout
    x = np.frombuffer(raw, np.float32).astype(np.float64)
    _, (start, end) = librosa.effects.trim(x, top_db=38)
    pad = int(0.08 * RATE)
    x = x[max(0, start - pad): end + pad]
    return x * (0.7 / max(1e-6, np.abs(x).max()))


def notes(x):
    f0, at = pyworld.harvest(x, RATE, f0_floor=55, f0_ceil=500, frame_period=FRAME)
    return pyworld.stonemask(x, f0, at, RATE), at


def loudness(x, size=480):
    x = np.pad(x, (0, -len(x) % size))
    level = np.sqrt((x.reshape(-1, size) ** 2).mean(1)) + 1e-5
    return np.convolve(np.pad(level, 3, mode="edge"), np.hanning(9)[1:-1] / 4, "valid")


def perform(person, voice, melody):
    """The converted voice, on the person's own notes and dynamics."""
    said, _ = notes(person)
    f0, at = notes(voice)
    said = np.interp(np.linspace(0, len(said) - 1, len(f0)), np.arange(len(said)), said)
    both = (said > 0) & (f0 > 0)
    if both.sum() > 20:
        middle = np.median(np.log(f0[f0 > 0]))
        theirs = np.log(np.maximum(said, 1)) - np.median(np.log(said[said > 0]))
        sung = f0.copy()
        sung[both] = np.exp(middle + melody * np.clip(theirs[both], -0.8, 0.8))
        gate = np.convolve(both.astype(float), np.ones(5) / 5, "same") > 0.5
        sung = np.where(gate & (f0 > 0), sung, f0)
        spectrum = pyworld.cheaptrick(voice, sung, at, RATE)
        breath = pyworld.d4c(voice, sung, at, RATE)
        voice = pyworld.synthesize(sung, spectrum, breath, RATE, FRAME)[: len(voice)]
    want, have = loudness(person), loudness(voice)
    want = np.interp(np.linspace(0, len(want) - 1, len(have)), np.arange(len(want)), want)
    gain = np.clip((want / want.max()) / (have / have.max()), 0.4, 1.8) ** 0.6
    gain = np.interp(np.arange(len(voice)) / 480, np.arange(len(gain)), gain)
    voice = voice * gain
    return voice * (0.7 / max(1e-6, np.abs(voice).max()))


def main():
    recordings, references, model, out = map(Path, sys.argv[1:5])
    only = set(sys.argv[5].split(",")) if len(sys.argv) > 5 else None
    who_says = dict(
        re.findall(r"id: '([\w-]+)',\s+who: '(\w+)'",
                   (Path(__file__).parents[2] / "utils/kindBand/hero/nam/voice-pack.ts").read_text())
    )
    out.mkdir(parents=True, exist_ok=True)
    converter = ChatterboxVC.from_local(model, "cpu")
    todo = {}
    for path in sorted(recordings.iterdir()):
        name = re.fullmatch(r"([\w-]+)-([ab])", path.stem)
        if name and name[1] in who_says and (not only or name[1] in only):
            todo.setdefault(who_says[name[1]], []).append(path)
    for who, paths in todo.items():
        converter.set_target_voice(str(references / f"{who}.wav"))
        for path in paths:
            person = clean(path)
            work = out / "person.wav"
            soundfile.write(work, person, RATE)
            torch.manual_seed(1968)
            voice = converter.generate(str(work)).squeeze().numpy().astype(np.float64)
            work.unlink()
            dry = perform(person, voice, MELODY[who])
            soundfile.write(out / f"{path.stem}.wav", dry, RATE)
            print(path.stem, who, f"{len(person) / RATE:.2f}s", f"{len(dry) / RATE:.2f}s", flush=True)


if __name__ == "__main__":
    main()
