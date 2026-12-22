"""Performs Triangle Hero: Nam Edition with recorded orchestral instruments.

See README.md beside this file. The same notes that chart the game are what gets
played, so a note on the chart and a note in the recording are the same moment."""
import argparse, hashlib, json, multiprocessing, os, subprocess, zlib
from concurrent.futures import ProcessPoolExecutor
import numpy as np, soundfile as sf, pyloudnorm
from scipy.ndimage import minimum_filter1d, uniform_filter1d
from numba import njit
from scipy.signal import fftconvolve, butter, sosfilt
from orchestra import SR, gather, lay, envelope
MARK = 0.1    # one tick, for the player to find: decoders disagree about where a file begins
ROOM = 0.5    # the music's own time starts here plus the lead-in
RING = 4.5    # the hall goes on ringing under whatever comes next
LEAD_IN = {'nam-debut': 6.0, 'nam-quiet': 0.0, 'nam-marsh': 2.6, 'nam-village': 2.6, 'nam-perimeter': 2.6, 'nam-finale': 2.6}
LOUD = {'nam-debut': -20.5, 'nam-quiet': -17.5, 'nam-marsh': -19.0, 'nam-village': -15.5, 'nam-perimeter': -16.0, 'nam-finale': -15.0}
# where each desk sits (-1 left to 1 right), how loud, how much hall
SEAT = {'vln': (-0.45, 0, .30), 'vln2': (-0.18, -1.5, .33), 'svln': (-0.36, -9, .36), 'vla': (0.18, -1, .34), 'vc': (0.38, 0, .30), 'cb': (0.5, -1.5, .30), 'harp': (-0.6, 4, .42),
        'fl': (-0.1, -4, .42), 'picc': (-0.05, -10, .45), 'ob': (0.08, -4, .42), 'cl': (-0.14, -5, .42), 'bn': (0.14, -4, .42),
        'hn': (-0.3, -1, .55), 'tp': (0.12, -2, .46), 'tb': (0.32, -1, .46), 'tu': (0.42, -2, .44),
        'timpani': (-0.08, 4, .5), 'timp_roll': (-0.08, -6, .5), 'gran': (0.05, 6, .5), 'snare': (0.22, 1, .5), 'crash': (0.25, 0, .5), 'swell': (0.25, -9, .5), 'gong': (0.3, -6, .55), 'bell': (-0.4, -2, .6), 'cannon': (0, 9, .6),
        'choir': (0, -1, .62)}
db = lambda v: 10 ** (v / 20)

class Desk:
    def __init__(self, band, length, seed):
        self.band = band; self.dry = np.zeros((length, 2)); self.wet = np.zeros((length, 2)); self.rng = np.random.default_rng(seed); self.turn = {}
    def pick(self, part, midi, vel, shift):
        group = self.band[part]; ranks = group[0]['ranks']; want = min(ranks - 1, int(vel * ranks * 0.999))
        if midi is None: near = [s for s in group if s['rank'] == want] or group
        else:
            def cost(s): return abs(s['midi'] - midi - shift) + abs(s['rank'] - want) * 1.2
            best = min(cost(s) for s in group); near = [s for s in group if cost(s) < best + 0.4]
        k = (part, want, midi); self.turn[k] = self.turn.get(k, -1) + 1
        return near[self.turn[k] % len(near)]
    def play(self, part, t, d, midi, vel, gain=0.0, pan=0.0, shift=0.0, loose=1.0, swell=0.06):
        seat = part.split('_')[0] if part not in SEAT else part
        if shift and seat == 'vln': seat = 'vln2'
        side, trim, hall = SEAT[seat]; side = max(-1, min(1, side + pan)); s = self.pick(part, midi, vel, shift)
        ring = part in ('harp', 'bell', 'timpani', 'gran', 'snare', 'crash', 'gong', 'cannon', 'swell') ; short = part.endswith(('spic', 'stac', 'pizz')) or ring
        bend = 0 if midi is None else midi - s['midi']; bend += self.rng.normal(0, 0.03) * loose
        rate = s['sr'] / SR * 2 ** (bend / 12); late = np.clip(self.rng.normal(0, 0.005), -.011, .011) * loose
        at = t + late - s['speak'] / 2 ** (bend / 12)
        level = 0.1 * vel ** 1.55 * db(trim + gain) * min(db(26), 0.1 / s['level']) * 10 * (1 + self.rng.normal(0, 0.04))
        a = (side + 1) * np.pi / 4; gl, gr = level * np.cos(a) * 1.3, level * np.sin(a) * 1.3
        have = s['good'] / s['sr'] / 2 ** (bend / 12)
        if ring: hold = max(d, have); release = 0.6
        elif short: hold = max(d, 0.09 if 'pizz' not in part else have); release = 0.22
        else: hold = d + s['speak']; release = {'choir': .55}.get(part, .3)
        if part in ('crash', 'gong', 'bell'): hold = min(hold, max(2.2, d)); release = 1.6
        loop = s.get('loop', (0, 0))
        if not short and not loop[1] and hold > have * 0.8: loop = (int(s['good'] * .3), int(s['good'] * .8))
        tone = 1 - np.exp(-2 * np.pi * min(20000, 3000 + 17000 * vel + (0 if midi is None else 9 * 2 ** (midi / 12))) / SR)
        n = int((hold + release * 1.6) * SR); attack = int((.012 if short else .045) * SR) if not ring else 20
        i = int(np.floor(at * SR)); buf = np.zeros((n + 2, 2))
        lay(buf, s['x'], 0, 0.0, rate, n, attack, release * SR, int(hold * SR), gl, gr, loop[0], loop[1], tone, 0.0 if short else swell)
        o, e = max(0, i), min(len(self.dry), i + n)
        if e <= o: return
        cut = buf[o - i:e - i]; self.dry[o:e] += cut * (1 - hall * 0.55); self.wet[o:e] += cut * hall

def strings(k, e, gain=0.0):
    t, d, m, v = e['t'], e['d'], e['midi'], e['velocity']
    def bow(part, midi, g=0.0, **o):
        if d < 0.2: k.play(part + '_spic', t, d, midi, v, gain + g + 1, **o)
        elif d < 0.42: k.play(part + '_spic', t, d, midi, v, gain + g - 1, **o); k.play(part + '_sus', t, d * .95, midi, v, gain + g - 4, **o)
        else:
            k.play(part + '_sus', t, d, midi, v, gain + g, **o)
            if v > .55: k.play(part + '_spic', t, d, midi, v * .8, gain + g - 7, **o)
    if m >= 87: bow('svln', m, 6); bow('vln', m, -2) if m <= 89 else None
    elif m >= 67: bow('vln', m); bow('vln', m, 0, shift=3, pan=.05); bow('svln', m, -2)
    elif m >= 60: bow('vln', m, -1, shift=3); bow('vla', m)
    elif m >= 55: bow('vla', m); bow('vln', m, -3, shift=3); bow('vc', m, -3)
    elif m >= 48: bow('vc', m); bow('vla', m, -2)
    elif m >= 36: bow('vc', m); bow('cb', m - 12 if m >= 42 else m, 0)
    else: bow('cb', m, 2); bow('vc', m + 12, -3)

def brass(k, e, gain=0.0):
    t, d, m, v = e['t'], e['d'], e['midi'], e['velocity']
    def blow(part, midi, g=0.0, **o):
        if d < 0.26: k.play(part + '_stac', t, d, midi, v, gain + g, **o)
        else:
            k.play(part + '_sus', t, d, midi, v, gain + g, **o)
            if v > .5: k.play(part + '_stac', t, d, midi, v * .85, gain + g - 6, **o)
    if m >= 67: blow('tp', m); blow('tp', m, -3, shift=3, pan=.12); blow('hn', m - 12 if m > 77 else m, -3)
    elif m >= 57: blow('hn', m); blow('hn', m, -2, shift=3, pan=-.14); blow('tb', m, -2); blow('tp', m, -5) if v > .7 else None
    elif m >= 46: blow('tb', m); blow('tb', m, -2, shift=-3, pan=.1); blow('hn', m, -3)
    else: blow('tu', m); blow('tb', m, -1)

def winds(k, e, solo=False):
    t, d, m, v = e['t'], e['d'], e['midi'], e['velocity']; art = '_stac' if d < .24 else '_sus'
    if solo: k.play('ob' + art, t, d * 1.02, m, v, 8, swell=.16); k.play('cl' + art, t, d, m, v * .7, -8); return
    if m >= 58: k.play('ob' + art, t, d, m, v); k.play('cl' + art, t, d, m, v)
    else: k.play('bn' + art, t, d, m, v, 7); k.play('cl' + art, t, d, m, v, 1) if m >= 50 else None; k.play('bn' + art, t, d, m - 12, v, 0) if m - 12 >= 34 else None

def choir(k, e):
    t, d, m, v = e['t'], e['d'], e['midi'], e['velocity']; side = -.35 if m > 68 else .3 if m < 60 else 0
    for i, (cents, pan) in enumerate(((-.09, -.4), (.02, 0), (.11, .4))):
        k.play('choir', t + .02 + (i - 1) * .012, d, m + cents, v, -3, pan=side * .5 + pan, shift=(0, 3, -3)[i], swell=.08)

def perform(k, song, zero):
    quiet = song['id'] == 'nam-quiet'; lake = song['id'] == 'nam-marsh'
    for e in song['events']:
        e = {**e, 't': e['t'] + zero, 'd': max(.05, e['d'])}; t, d, m, v, voice = e['t'], e['d'], e['midi'], e['velocity'], e['voice']
        if voice == 'strings': strings(k, e)
        elif voice == 'brass': brass(k, e)
        elif voice == 'reed': winds(k, e, solo=lake)
        elif voice == 'flute':
            art = '_stac' if d < .24 else '_sus'
            k.play('fl' + art, t, d, min(m, 96), v, 2)
            if m >= 84: k.play('picc' + art, t, d, m, v)
        elif voice == 'choir': choir(k, e)
        elif voice == 'pizz':
            if lake: k.play('harp', t, d, m, v, 3); continue
            for part, lo, hi, g in (('cb', 28, 47, 2), ('vc', 36, 57, 2), ('vla', 52, 70, 1), ('vln', 62, 86, 1)):
                if lo <= m <= hi: k.play(part + '_pizz', t, d, m, v, g + (2 if quiet else 0))
        elif voice == 'timpani': k.play('timpani', t, 1.2, m + 12 if m < 41 else m, v, 0, loose=.6)
        elif voice == 'bell': k.play('bell', t, d, m + 12, v)
        elif voice == 'gran': k.play('gran', t, 1, None, v, loose=.6)
        elif voice in ('snare', 'crash'): k.play(voice, t, 1, None, v, loose=.7)
        elif voice == 'cannon': k.play('cannon', t, 1, None, v, loose=0); k.play('gran', t, 1, None, 1, 2, loose=0); k.play('gong', t, 1, None, .4, -8, loose=0)
        else: raise SystemExit('Nobody plays the ' + voice)

def lead_in(k, song, zero):
    """What fills the dark before the first bar."""
    name = song['id']; r = k.rng; last = zero - .12
    if name == 'nam-debut':
        k.play('ob_sus', .6, 5.0, 69, .55, 2, loose=0, swell=.1)
        for part, notes, at in (('svln', (69, 76), 1.5), ('vln', (69, 62, 76, 55), 1.7), ('vla', (57, 50, 62), 2.1), ('vc', (57, 50, 45), 2.3), ('cb', (45, 38), 2.6), ('hn', (57, 64), 2.4), ('cl', (69, 72), 2.2), ('fl', (81,), 2.7), ('bn', (57,), 2.5), ('tp', (69,), 3.1)):
            for i, m in enumerate(notes):
                t = at + i * r.uniform(.35, .75); k.play(part + '_sus', t, max(.4, min(r.uniform(1.4, 2.4), last - .9 - t)), m + r.normal(0, .1), r.uniform(.25, .45), 0, loose=2, swell=.3)
        for i in range(16):
            t = r.uniform(2.6, last - 1.3); base = int(r.choice([62, 67, 69, 74])); part = str(r.choice(['fl', 'cl', 'ob', 'vln']))
            for j, step in enumerate((0, 2, 4, 5, 7)): k.play(part + ('_spic' if part == 'vln' else '_stac'), t + j * .11, .1, base + step, .3, -5)
    elif name == 'nam-marsh':
        for m in (47, 54, 59, 62): strings(k, dict(t=zero - 2.5, d=2.6, midi=m, velocity=.2))
        for i, m in enumerate((47, 54, 59, 62, 66, 71, 74, 78)): k.play('harp', zero - 1.3 + i * .15, 1, m, .3 + i * .02, 2)
    elif name == 'nam-village':
        for m in (43, 50, 55): k.play(('cb' if m < 45 else 'vc') + '_trem', zero - 2.5, 2.45, m, .55, 0, swell=.5)
        k.play('timp_roll', zero - 2.4, 2.3, 43, .6, 2, swell=.4)
    elif name == 'nam-perimeter':
        for part, m in (('cb', 35), ('vc', 47), ('vla', 54)): k.play(part + '_trem', zero - 2.5, 2.6, m, .4, 0, swell=.3)
    elif name == 'nam-finale':
        for part, m in (('cb', 34), ('vc', 46), ('vla', 58), ('vln', 62), ('vln', 65)): k.play(part + '_trem', zero - 2.5, 2.45, m, .6, 1, swell=.4)
        k.play('timp_roll', zero - 2.4, 2.3, 46, .6, 2, swell=.4)
    if name in ('nam-village', 'nam-finale'):
        s = k.band['swell'][0]; top = np.argmax(envelope(s['x'].mean(1), s['sr'], 60)) / s['sr']
        x = dict(s, speak=min(top, 2.4), x=s['x'][max(0, int((top - 2.4) * s['sr'])):]); k.band['swell_now'] = [x]
        a = zero - 2.4; i = int(a * SR); n = min(len(x['x']), int(4 * SR), len(k.wet) - i); fade = np.ones(n); fade[:SR] = np.linspace(0, 1, SR) ; fade[int(2.4 * SR):] *= np.exp(-np.arange(n - int(2.4 * SR)) / SR * 4)
        cut = x['x'][:n] * fade[:, None] / max(1e-4, np.abs(x['x']).max()) * .09; k.wet[i:i + n] += cut * .5; k.dry[i:i + n] += cut * .6

def hall(seed=7):
    """The hall itself, built from scattered echoes: two seconds of it, darker as it dies."""
    r = np.random.default_rng(seed); n = int(3.2 * SR); t = np.arange(n) / SR; out = np.zeros((n, 2))
    edges = (0, 220, 600, 1500, 3500, 7500, 14000); times = (2.3, 2.35, 2.2, 1.9, 1.45, .95)
    for c in range(2):
        noise = r.normal(size=n)
        for lo, hi, rt in zip(edges, edges[1:], times):
            band = sosfilt(butter(2, hi, 'low', fs=SR, output='sos') if lo == 0 else butter(2, (lo, hi), 'band', fs=SR, output='sos'), noise)
            out[:, c] += band * 10 ** (-3 * t / rt)
        out[:, c] *= 1 - np.exp(-np.maximum(0, t - .018) / .035)
        for _ in range(14): out[int(r.uniform(.012, .075) * SR), c] += r.choice([-1, 1]) * r.uniform(1.2, 3.2)
    return out / np.sqrt((out ** 2).sum(0)) * 1.0

def limit(x, ceiling):
    """Looks a few thousandths of a second ahead and leans on the peaks."""
    peak = np.abs(x).max(1); need = np.minimum(1, ceiling / np.maximum(peak, 1e-9)); w = int(.006 * SR) | 1
    g = uniform_filter1d(minimum_filter1d(need, w * 2 + 1), w)
    rel = np.exp(-1 / (.12 * SR)); out = _recover(g, rel)
    return x * out[:, None], out.min()
@njit(cache=True)
def _recover(g, rel):
    out = np.empty_like(g); s = 1.0
    for i in range(len(g)):
        s = min(g[i], 1 - (1 - s) * rel); out[i] = s
    return out

_band = None
def record(job):
    song, args = job; lead = LEAD_IN.get(song['id'], 0); zero = ROOM + lead; length = int((zero + song['seconds'] + RING) * SR)
    k = Desk(_band, length, zlib.crc32(song['id'].encode())); lead_in(k, song, zero); perform(k, song, zero)
    ir = hall(); wet = np.stack([fftconvolve(k.wet[:, c], ir[:, c])[:length] for c in (0, 1)], 1)
    mix = k.dry + wet * 1.05
    mix = sosfilt(butter(2, 28, 'high', fs=SR, output='sos'), mix, axis=0)
    # A little air on top, and one centre for everything low.
    mix += .35 * sosfilt(butter(1, 5500, 'high', fs=SR, output='sos'), mix, axis=0)
    mid, side = mix.mean(1), (mix[:, 0] - mix[:, 1]) / 2; side = .78 * sosfilt(butter(1, 130, 'high', fs=SR, output='sos'), side); mix = np.stack([mid + side, mid - side], 1)
    a = int(ROOM * SR); meter = pyloudnorm.Meter(SR); mix *= db(LOUD.get(song['id'], -17) - meter.integrated_loudness(mix[a:]))
    mix, worst = limit(mix, db(-1.8)); fade = int(1.5 * SR); mix[-fade:] *= np.cos(np.linspace(0, np.pi / 2, fade))[:, None]; mix[:int((ROOM - .1) * SR)] = 0
    mix[int(MARK * SR)] = .8
    wav, raw = f"{args.work}/{song['id']}.wav", f"{args.work}/{song['id']}.mp3"; sf.write(wav, mix, SR, subtype='PCM_16')
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', wav, '-map_metadata', '-1', '-c:a', 'libmp3lame', '-b:a', '160k', '-joint_stereo', '1', raw], check=True)
    data = open(raw, 'rb').read(); act = song['id'].removeprefix('nam-'); name = f'{act}-{hashlib.sha256(data).hexdigest()[:8]}.mp3'
    open(f'{args.out}/{name}', 'wb').write(data)
    print(f"{song['id']:14} {name:24} {song['seconds']:5.1f} s of music  {meter.integrated_loudness(mix[a:]):5.1f} LUFS  limiter {20 * np.log10(worst):.1f} dB", flush=True)
    return dict(id=act, file=name, bytes=len(data), zero=round(zero - MARK, 3), leadIn=lead, score=song['score'])

HEAD = """// Written by scripts/kind-band-soundtrack/render.py in Kind Robots.
import type { NamRecording } from './recordings'

export const NAM_RECORDINGS: readonly NamRecording[] = [
"""
if __name__ == '__main__':
    p = argparse.ArgumentParser(); p.add_argument('--samples', required=True); p.add_argument('--choir', required=True); p.add_argument('--work', required=True); p.add_argument('--out', required=True); p.add_argument('--manifest', required=True)
    args = p.parse_args(); os.makedirs(args.out, exist_ok=True); _band = gather(args.samples, args.choir, f'{args.work}/cannon.f32')
    songs = json.load(open(f'{args.work}/songs.json'))
    with ProcessPoolExecutor(4, mp_context=multiprocessing.get_context('fork')) as pool: done = {r['id']: r for r in pool.map(record, [(s, args) for s in sorted(songs, key=lambda s: -len(s['events']))])}
    with open(args.manifest, 'w') as f:
        f.write(HEAD)
        for s in songs:
            r = done[s['id'].removeprefix('nam-')]; f.write('  {\n' + ''.join(f"    {k}: {repr(v) if isinstance(v, str) else f'{v:g}' if isinstance(v, float) else v},\n" for k, v in r.items()) + '  },\n')
        f.write(']\n')
