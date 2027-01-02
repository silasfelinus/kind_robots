"""Body space: neutral adult + linear shape controls, all as stacks over MakeHuman vertices."""

from mh import *
import os

m = MH(os.environ["MPFB_DATA"])
T = m.target
RACE = ("caucasian", "asian", "african")


def macro(s, mu="average", w="average"):
    mu += "muscle"
    w += "weight"
    return (
        T(f"macrodetails/universal-{s}-young-{mu}-{w}")
        + T(f"macrodetails/proportions/{s}-young-{mu}-{w}-idealproportions") * 0.6
    )


def race(s):
    return sum(T(f"macrodetails/{r}-{s}-young") for r in RACE) / 3


def cup(c, f="average"):
    return T(f"breast/female-young-averagemuscle-averageweight-{c}cup-{f}firmness")


def both(n):
    return T(n.replace("*", "l")) + T(n.replace("*", "r"))


def way(n, a="incr", b="decr"):
    f = both if "*" in n else T
    return (f(f"{n}-{a}") - f(f"{n}-{b}")) / 2


fem = macro("female") + race("female") + cup("max") * 0.25
mas = macro("male") + race("male")


def halves(f):
    return (f("female") + f("male")) / 2


muscle = halves(lambda s: (macro(s, "max") - macro(s, "min")) / 2)
weight = halves(lambda s: (macro(s, "average", "max") - macro(s, "average", "min")) / 2)
height = halves(
    lambda s: (
        T(f"macrodetails/height/{s}-young-averagemuscle-averageweight-maxheight")
        - T(f"macrodetails/height/{s}-young-averagemuscle-averageweight-minheight")
    )
    / 2
)
# Look: a drawn face, not a scan
style = (
    both("eyes/*-eye-scale-incr") * 1.0
    + both("eyes/*-eye-height2-incr") * 0.25
    + both("eyes/*-eye-height3-incr") * 0.35
    + both("eyes/*-eye-bag-decr") * 0.8
    + both("eyes/*-eye-bag-in") * 0.6
    + both("eyes/*-eye-corner2-up") * 0.45
    + both("eyes/*-eye-trans-out") * 1.1
    + T("nose/nose-scale-vert-decr") * 0.3
    + T("nose/nose-scale-horiz-decr") * 0.45
    + T("nose/nose-hump-decr") * 0.5
    + T("nose/nose-point-up") * 0.35
    + T("nose/nose-volume-decr") * 0.5
    + T("mouth/mouth-scale-horiz-incr") * 0.45
    + T("mouth/mouth-lowerlip-volume-incr") * 0.5
    + T("mouth/mouth-upperlip-volume-incr") * 0.4
    + T("mouth/mouth-angles-up") * 0.9
    + T("head/head-oval") * 0.35
    + T("head/head-age-decr") * 0.5
    + both("cheek/*-cheek-bones-incr") * 0.3
)
NEUTRAL = m.v + (fem + mas) / 2 + style
SHAPES = {
    "figure": (fem - mas) / 2,
    "muscle": muscle,
    "weight": weight,
    "height": height,
    "bust": (cup("max") - cup("min")) / 2,
    "shoulders": way("torso/measure-shoulder-dist") * 1
    + way("torso/torso-vshape") * 0.6,
    "waist": way("torso/measure-waist-circ"),
    "hips": way("torso/measure-hips-circ") + way("buttocks/buttocks-volume") * 0.5,
    "belly": way("stomach/stomach-pregnant") * 0.0
    + way("stomach/stomach-tone", "decr", "incr"),
    "legs": way("legs/upperlegs-height") + way("legs/lowerlegs-height"),
    "faceRound": (T("head/head-round") - T("head/head-rectangular")) / 2
    + way("head/head-fat") * 0.5,
    "jaw": way("chin/chin-width") + way("chin/chin-bones") * 0.7,
    "chin": way("chin/chin-prominent") + way("chin/chin-height") * 0.5,
    "cheeks": way("cheek/*-cheek-volume") + way("cheek/*-cheek-bones") * 0.6,
    "eyeSize": way("eyes/*-eye-scale"),
    "eyeOpen": way("eyes/*-eye-height2"),
    "eyeTilt": (both("eyes/*-eye-corner2-up") - both("eyes/*-eye-corner2-down")) / 2,
    "eyeSpacing": (both("eyes/*-eye-trans-out") - both("eyes/*-eye-trans-in")) / 2,
    "browHeight": (T("eyebrows/eyebrows-trans-up") - T("eyebrows/eyebrows-trans-down"))
    / 2,
    "browAngle": (T("eyebrows/eyebrows-angle-up") - T("eyebrows/eyebrows-angle-down"))
    / 2,
    "noseSize": way("nose/nose-scale-horiz")
    + way("nose/nose-scale-vert") * 0.5
    + way("nose/nose-scale-depth"),
    "noseWidth": way("nose/nose-width3") + way("nose/nose-nostrils-width"),
    "noseTip": (T("nose/nose-point-up") - T("nose/nose-point-down")) / 2,
    "mouthWidth": way("mouth/mouth-scale-horiz"),
    "lips": way("mouth/mouth-lowerlip-volume")
    + way("mouth/mouth-upperlip-volume")
    + way("mouth/mouth-lowerlip-height") * 0.5
    + way("mouth/mouth-upperlip-height") * 0.5,
    "ears": way("ears/*-ear-scale"),
    "earPoint": both("ears/*-ear-shape-pointed")
    + both("ears/*-ear-scale-vert-incr") * 0.8,
    "age": T("head/head-age-incr"),
}


def units(n):
    return sum(T(f"expression/units/{r}/{n}") for r in RACE) / 3


OPEN = units("mouth-open")
PULL = units("mouth-corner-puller")
FACE = {
    "sil": np.zeros_like(m.v),
    "aa": OPEN * 0.55,
    "ee": OPEN * 0.15 + units("mouth-retraction") * 0.6,
    "ih": OPEN * 0.25 + units("mouth-retraction") * 0.3,
    "oh": OPEN * 0.4 + units("mouth-pursing") * 0.5,
    "ou": OPEN * 0.18 + units("mouth-pursing") * 0.8,
    "mbp": units("mouth-compression") * 0.6,
    "fv": units("mouth-compression") * 0.25 + units("mouth-upward-retraction") * 0.25,
    "smile": PULL * 0.9,
    "grin": PULL * 0.9 + OPEN * 0.12 + units("mouth-upward-retraction") * 0.5,
    "blinkLeft": units("eye-left-closure"),
    "blinkRight": units("eye-right-closure"),
    "browUp": units("eyebrows-left-up") + units("eyebrows-right-up"),
    "browDown": units("eyebrows-left-down") + units("eyebrows-right-down"),
}
if __name__ == "__main__":
    for k, d in {**SHAPES, **FACE}.items():
        b = np.abs(d[:13380]).max(1)
        print(f"{k:12s} max {b.max():.2f} moved {(b>.005).sum()}")
