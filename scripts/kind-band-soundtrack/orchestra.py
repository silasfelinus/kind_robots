"""The players: recorded notes from VSCO 2 Community Edition (CC0) and the
Fluid choir (MIT), measured so that each one speaks on time and in tune."""
import glob, os, re
from concurrent.futures import ProcessPoolExecutor
import numpy as np, soundfile as sf
from numba import njit
import sf3
SR = 44100
STEP = dict(C=0, D=2, E=4, F=5, G=7, A=9, B=11)
# name: folder, octave the file names are written in, kind
PARTS = {
 'vln_sus': ('Strings/Violin Section/susVib', 12, 'long'), 'vln_spic': ('Strings/Violin Section/Spic', 12, 'short'), 'vln_pizz': ('Strings/Violin Section/Pizz', 12, 'short'), 'vln_trem': ('Strings/Violin Section/Trem', 12, 'long'),
 'svln_sus': ('Strings/Solo Violin/Arco Vib', 0, 'long'), 'svln_spic': ('Strings/Solo Violin/spic', 12, 'short'),
 'vla_sus': ('Strings/Viola Section/susvib', 12, 'long'), 'vla_spic': ('Strings/Viola Section/spic', 12, 'short'), 'vla_pizz': ('Strings/Viola Section/pizz', 12, 'short'), 'vla_trem': ('Strings/Viola Section/trem', 12, 'long'),
 'vc_sus': ('Strings/Cello Section/susvib', 12, 'long'), 'vc_spic': ('Strings/Cello Section/spic', 12, 'short'), 'vc_pizz': ('Strings/Cello Section/pizzT', 12, 'short'), 'vc_trem': ('Strings/Cello Section/trem', 12, 'long'),
 'cb_sus': ('Strings/Solo Contrabass/SusVib', 12, 'long'), 'cb_spic': ('Strings/Solo Contrabass/Spic', 12, 'short'), 'cb_pizz': ('Strings/Solo Contrabass/Pizz', 12, 'short'), 'cb_trem': ('Strings/Solo Contrabass/Trem', 12, 'long'),
 'harp': ('Strings/Harp', 0, 'ring'),
 'fl_sus': ('Woodwinds/Flute/susvib', 12, 'long'), 'fl_stac': ('Woodwinds/Flute/stac', 12, 'short'), 'picc_sus': ('Woodwinds/Piccolo/Sus', 12, 'long'), 'picc_stac': ('Woodwinds/Piccolo/Stac', 12, 'short'),
 'ob_sus': ('Woodwinds/Oboe/Vib', 12, 'long'), 'ob_stac': ('Woodwinds/Oboe/Stacc', 12, 'short'), 'cl_sus': ('Woodwinds/Clarinet/susLong', 12, 'long'), 'cl_stac': ('Woodwinds/Clarinet/stac', 12, 'short'),
 'bn_sus': ('Woodwinds/Bassoon/vib', 12, 'long'), 'bn_stac': ('Woodwinds/Bassoon/stac', 12, 'short'),
 'hn_sus': ('Brass/F Horn/sus', 12, 'long'), 'hn_stac': ('Brass/F Horn/stac', 12, 'short'), 'tp_sus': ('Brass/Trumpet/sus', 12, 'long'), 'tp_stac': ('Brass/Trumpet/stac', 12, 'short'),
 'tb_sus': ('Brass/Tenor Trombone/sus', 12, 'long'), 'tb_stac': ('Brass/Tenor Trombone/stac', 12, 'short'), 'tu_sus': ('Brass/Tuba/sus', 12, 'long'), 'tu_stac': ('Brass/Tuba/stac', 12, 'short'),
 'bell': ('Percussion', 12, 'ring'),
}
# The kettledrums by ear of the machine: the principal note of each drum.
KETTLES = {1: 41.5, 2: 46.8, 3: 49.5, 4: 52.5, 5: 54.6}
DRUMS = {
 'gran': [('Percussion/BDrumNewhit_v%d_rr%d_Sum.wav' % (v, r), v) for v in (2, 4, 5, 6, 7) for r in (1, 2)],
 'snare': [('Percussion/Snare2-HitSN_v%d_rr%d_Sum.wav' % (v, r), i) for i, v in enumerate((1, 3, 5, 7, 9)) for r in (1, 2)],
 'crash': [('VSCO 1 Percussion/varMetal/Cymbals/clash/crash_hit_%s.wav' % n, i) for i, n in enumerate(('mp_loose', 'ff_loose', 'fff_loose'))],
 'swell': [('VSCO 1 Percussion/varMetal/Cymbals/susp/susp_hit_softmall_roll2_cresc.wav', 0)],
 'gong': [('VSCO 1 Percussion/varMetal/Gong/gong_hit_mf.wav', 0), ('VSCO 1 Percussion/varMetal/Gong/gong_hit_f.wav', 1)],
}


def tuned(x, sr, near):
    """How far the note is from its name, in semitones; 0 when unsure."""
    a = int(sr * 0.1); s = x[a:a + int(sr * 0.8)]
    if len(s) < sr * 0.15: return 0.0
    n = 1 << 18; mag = np.abs(np.fft.rfft(s * np.hanning(len(s)), n)); found = []
    for h in range(1, 7):
        hz = 440 * 2 ** ((near - 69) / 12) * h
        if hz > 6000: break
        lo, hi = int(hz * 2 ** (-0.6 / 12) / sr * n), int(hz * 2 ** (0.6 / 12) / sr * n) + 2
        i = lo + int(mag[lo:hi].argmax())
        if 0 < i - lo < hi - lo - 1: found.append((mag[i], 12 * np.log2(i * sr / n / hz)))
    if not found: return 0.0
    top = max(m for m, _ in found); found = [(m, d) for m, d in found if m > top * 0.12]
    ds = np.array([d for _, d in found]); ms = np.array([m for m, _ in found])
    mid = ds[np.argsort(ds)][np.searchsorted(np.cumsum(ms[np.argsort(ds)]), ms.sum() / 2)]
    return float(mid) if abs(mid) < 0.55 else 0.0

def envelope(m, sr, ms=8):
    w = max(1, int(sr * ms / 1000)); c = np.cumsum(np.concatenate([[0], m.astype(np.float64) ** 2]))
    return np.sqrt(np.maximum(0, c[w:] - c[:-w]) / w)

def prepare(job):
    part, path, name, kind, layer = job
    x, sr = sf.read(path, always_2d=True, dtype='float32')
    if x.shape[1] == 1: x = np.repeat(x, 2, 1)
    x = x[:, :2]; m = x.mean(1); env = envelope(m, sr)
    top = env[: int(sr * (0.5 if kind != 'long' else 1.0))].max()
    first = int(np.argmax(env > top * 0.03)); speak = int(np.argmax(env > top * 0.5))
    # A bowed swell is joined part-way so that it speaks when it is asked to.
    room = {'long': 0.075, 'short': 0.03}.get(kind, 0.012)
    start = max(0, first, speak - int(room * sr))
    x = x[start:]; m = m[start:]; speak -= start
    if kind == 'long': level = np.sqrt(np.mean(m[int(.1 * sr): int(1.4 * sr)] ** 2))
    else: level = envelope(m, sr, 60)[: int(.35 * sr)].max() * 0.8
    env = envelope(m, sr, 60); late = np.nonzero(env > env.max() * 0.12)[0]
    good = int(late[-1]) if len(late) else len(m)
    note = None if name is None else (name + tuned(m, sr, name) if not isinstance(name, float) else name)
    return part, dict(x=x, sr=sr, midi=note, layer=layer, speak=speak / sr, level=max(level, 1e-5), good=good, path=path)

def gather(root, soundfont, cannon):
    jobs = []
    for part, (folder, up, kind) in PARTS.items():
        for p in sorted(glob.glob(f'{root}/{folder}/{"TB_hit_*" if part == "bell" else "*"}.wav')):
            r = re.search(r'_([A-G])(#?)(-?\d)(?:_|\.)', os.path.basename(p)); v = re.search(r'_v(\d)', p); d = re.search(r'_(p|mf|f)\.wav', p)
            layer = int(v[1]) if v else dict(p=1, mf=2, f=3).get(d and d[1], 1)
            jobs.append((part, p, 12 * (int(r[3]) + 1) + STEP[r[1]] + bool(r[2]) + up, kind, layer))
    for drum, hz in KETTLES.items():
        for p in sorted(glob.glob(f'{root}/Percussion/Timpani/Timpani{drum}_Hit_v*.wav')):
            v = int(re.search(r'_v(\d)', p)[1])
            if v > 1: jobs.append(('timpani', p, float(hz), 'ring', v))
        jobs.append(('timp_roll', glob.glob(f'{root}/Percussion/Timpani/Rolls/Timpani{drum}_Roll_v3*.wav')[0], float(hz), 'long', 1))
    for part, files in DRUMS.items():
        for p, layer in files: jobs.append((part, f'{root}/{p}', None, 'ring', layer))
    with ProcessPoolExecutor(4) as pool: found = list(pool.map(prepare, jobs, chunksize=6))
    band = {}
    for part, s in found: band.setdefault(part, []).append(s)
    for z in sf3.load(soundfont, 0, 52):
        x = np.repeat(z['x'][:, None], 2, 1); m = z['x']; sr = z['sr']
        top = envelope(m, sr).max(); speak = int(np.argmax(envelope(m, sr) > top * 0.5)); s0 = max(0, speak - int(.09 * sr))
        band.setdefault('choir', []).append(dict(x=x[s0:], sr=sr, midi=float(z['root']), layer=1, speak=(speak - s0) / sr, level=float(np.sqrt(np.mean(m[z['ls']:z['le']] ** 2))), good=z['le'] - s0, loop=(z['ls'] - s0, z['le'] - s0), path=z['name']))
    c = np.fromfile(cannon, np.float32); band['cannon'] = [dict(x=np.repeat(c[:, None], 2, 1), sr=SR, midi=None, layer=1, speak=0.004, level=float(envelope(c, SR, 60).max()), good=len(c), path='cannon')]
    for part, group in band.items():
        ranks = sorted({s['layer'] for s in group})
        for s in group: s['rank'] = ranks.index(s['layer']); s['ranks'] = len(ranks)
    return band

@njit(cache=True, fastmath=True)
def lay(out, x, start, frac0, rate, n, attack, release, hold, gl, gr, loop_a, loop_b, tone, swell):
    """Mixes one note in: cubic resampling, an envelope, a one-pole tone."""
    size = x.shape[0]; pos = frac0; zl = 0.0; zr = 0.0; total = out.shape[0]; fade = (loop_b - loop_a) * 0.3
    for i in range(n):
        if loop_b > 0 and pos >= loop_b: pos -= loop_b - loop_a
        k = int(pos)
        if k + 2 >= size: break
        f = pos - k; a = max(k - 1, 0)
        w0 = f * (-0.5 + f * (1 - 0.5 * f)); w1 = 1 + f * f * (1.5 * f - 2.5); w2 = f * (0.5 + f * (2 - 1.5 * f)); w3 = f * f * (0.5 * f - 0.5)
        l = w0 * x[a, 0] + w1 * x[k, 0] + w2 * x[k + 1, 0] + w3 * x[k + 2, 0]
        r = w0 * x[a, 1] + w1 * x[k, 1] + w2 * x[k + 1, 1] + w3 * x[k + 2, 1]
        if loop_b > 0 and pos > loop_b - fade and pos - (loop_b - loop_a) >= 0:
            q = pos - (loop_b - loop_a); j = int(q); g = q - j; m = (pos - (loop_b - fade)) / fade
            c1 = np.cos(m * np.pi / 2); c2 = np.sin(m * np.pi / 2)
            l = l * c1 + c2 * (x[j, 0] * (1 - g) + x[j + 1, 0] * g); r = r * c1 + c2 * (x[j, 1] * (1 - g) + x[j + 1, 1] * g)
        zl += tone * (l - zl); zr += tone * (r - zr)
        e = 1.0
        if i < attack: e = 0.5 - 0.5 * np.cos(np.pi * i / attack)
        if i > hold: e *= np.exp(-5.0 * (i - hold) / release)
        if swell != 0 and hold > 0: e *= 1 + swell * np.sin(np.pi * min(1.0, i / hold))
        o = start + i
        if 0 <= o < total: out[o, 0] += zl * e * gl; out[o, 1] += zr * e * gr
        pos += rate
