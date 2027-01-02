# Character parts

Builds the parts that the Animator Studio's **Build** tab wears, and the
catalog the app reads.

```bash
git clone https://github.com/makehumancommunity/mpfb2   # 3527e72f
pip install bpy numpy scipy scikit-image
MPFB_DATA=mpfb2/src/mpfb/data python scripts/animator/character-parts/export.py
npx prettier --write utils/characterParts.json
node scripts/animator/character-parts/thumbs.mjs
```

Only MPFB's CC0 data files are read, never its code. Everything is linear: a
mesh is a resting shape plus one offset per slider and expression, so clothes
cut from the body follow every body shape.

- `mh.py` reads the data. `core.py` picks the sliders and expressions from
  adult targets only.
- `look.py` sets the studio's proportions, joints and skin weights.
- `geo.py` cuts, offsets and folds cloth.
- `parts.py` makes the body, face and undersuit. Bare torso skin is never
  written to a file.
- `wardrobe.py`, `heads.py` and `extras.py` are the catalog. Add a part with
  `add()` or `hadd()`.
