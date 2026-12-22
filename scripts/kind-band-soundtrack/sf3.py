"""Reads one preset out of a SoundFont 3 file (samples are Ogg Vorbis)."""
import io, struct
import numpy as np, soundfile as sf
def chunks(b, o, end):
    while o + 8 <= end:
        tag = b[o:o+4]; n = struct.unpack('<I', b[o+4:o+8])[0]
        yield tag, o + 8, n
        o += 8 + n + (n & 1)
def load(path, bank, prog):
    b = open(path, 'rb').read(); P = {}; smpl = None
    for tag, o, n in chunks(b, 12, len(b)):
        if tag == b'LIST':
            for t2, o2, n2 in chunks(b, o + 4, o + n):
                if t2 == b'smpl': smpl = (o2, n2)
                P[t2] = b[o2:o2+n2] if t2 != b'smpl' else None
    rec = lambda t, f: [struct.unpack_from(f, P[t], i) for i in range(0, len(P[t]), struct.calcsize(f))]
    phdr = rec(b'phdr', '<20sHHHIII'); pbag = rec(b'pbag', '<HH'); pgen = rec(b'pgen', '<HH')
    inst = rec(b'inst', '<20sH'); ibag = rec(b'ibag', '<HH'); igen = rec(b'igen', '<HH'); shdr = rec(b'shdr', '<20sIIIIIBbHH')
    zones = []
    i = next(i for i, p in enumerate(phdr) if p[1] == prog and p[2] == bank)
    for z in range(phdr[i][3], phdr[i+1][3]):
        g = dict(pgen[pbag[z][0]:pbag[z+1][0]])
        if 41 not in g: continue
        k = g[41]; glob = {}
        for y in range(inst[k][1], inst[k+1][1]):
            h = dict(igen[ibag[y][0]:ibag[y+1][0]])
            if 53 not in h: glob = h; continue
            zones.append({**glob, **h})
    out = []
    for z in zones:
        s = shdr[z[53]]; name = s[0].split(b'\0')[0].decode('latin1')
        raw = b[smpl[0]+s[1]:smpl[0]+s[2]]
        x, sr = sf.read(io.BytesIO(raw)); 
        if x.ndim > 1: x = x.mean(1)
        kr = z.get(43, 127 << 8); sgn = lambda v: v - 65536 if v > 32767 else v
        root = z.get(58, s[6]); root = s[6] if root > 127 else root
        out.append(dict(name=name, x=x.astype(np.float32), sr=s[5] or sr, lo=kr & 255, hi=kr >> 8, root=root - sgn(z.get(51, 0)) - (sgn(z.get(52, 0)) + s[7]) / 100, ls=s[3], le=s[4]))
    return out
if __name__ == '__main__':
    import sys
    for prog in (52, 53):
        for z in load('/home/claude/musescore/ms/share/sound/FluidR3Mono_GM.sf3', 0, prog):
            print(prog, z['name'], z['lo'], z['hi'], round(z['root'], 2), z['sr'], len(z['x']) / z['sr'], z['ls'], z['le'])
