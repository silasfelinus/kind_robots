#!/usr/bin/env python3
"""Cut a MONSTRIQUE character's painted A-pose into cut-out rig parts.

Conductor monstress-convention/t-018. The leads' rig (utils/monstrique/rig.ts,
utils/monstrique/leadRigs.ts) draws each part from its own transparent webp.
This script makes those webps from the delivered rig source art of round
monstrique-leads-rig-1 (conductor art/CH1-LEADS-RIG-R1.yaml):

  iris  A-pose ArtImage 280967, head sheet ArtImage 280968 (r1), 281191 (r2)
  norb  A-pose ArtImage 280969, head sheet ArtImage 280970 (r1), 281192 (r2)

The shipped mouths come from the round monstrique-leads-rig-2 head sheets
(conductor art/CH1-LEADS-RIG-R2.yaml, --heads-round r2, the default): Iris's r2
sheet is the pale, rosy canonical face, so her talk mouths no longer carry the
r1 sheet's tan. `--heads-round r1` reproduces the round-1 cut byte for byte.

How a part is cut:
  * The background is a flat grey, so it is flood-filled from the corners and
    the figure's edge is feathered from its colour distance to that grey (with
    the grey un-mixed from the edge pixels, so no halo).
  * Each part claims the figure's pixels inside its polygon (source pixels),
    highest priority first, optionally only pixels of a colour key (Norb's
    yellow gloves). Leftovers go to the nearest claimed part.
  * Every part overlaps its neighbours by a few pixels and a child bleeds
    further into its parent, so no seam opens at a joint. A part covered by
    another (the coat under the camera, the jacket under a glove, the shoulder
    under a sleeve) is inpainted there, and thighs that start under a coat or
    a trouser seat are extended up to the hip so a swinging leg never shows
    its cut edge.
  * Mouth shapes come from the A-pose's own mouth (rest) and from the head
    sheet (open, oh), colour-matched to the A-pose skin. Eyes take the A-pose
    eyes (open) and a blink painted from the A-pose's own lid and liner colours,
    because no delivered head sheet (r1 or r2) has a closed-eye cell.
  * Norb's startled oh comes from the right-hand cell of his blink sheet
    (round monstrique-leads-blink-beach-1, conductor
    art/LEADS-BLINK-AND-BEACH-R1.yaml, ArtImage 281513) with --oh-sheet,
    scaled so its magnifying lens matches the A-pose's. Without --oh-sheet his
    oh is his open mouth narrowed, which reproduces the r2 cut byte for byte.
    That round's blink cells (Iris 281512, Norb 281513) came back open-eyed
    again, so the painted blinks stay. Norb's lids are his own skin (an eye's
    `lid_probe`), seen through the lens's tint on his magnified eye
    (`lid_tint`), and his far eye's lid is fitted to its opening
    (`lid_c`, `lid_r`), clear of his glasses' bridge (conductor t-009);
    every other blink still takes one lid colour for both eyes.

The Chapter 1 cast and Francesca (conductor t-020 and t-022) are cut the same
way from rounds monstrique-cast-rig-1 (art/CH1-CAST-RIG-R1.yaml) and
CH2-CAST-RIG-R1:

  odette     A-pose ArtImage 281226, head sheet 281227
  violet     A-pose ArtImage 281228, head sheet 281229
  marta      A-pose ArtImage 281230, head sheet 281231
  dolores    A-pose ArtImage 281232, head sheet 281233
  gavin      A-pose ArtImage 281234, head sheet 281235
  cleo       A-pose ArtImage 281236, head sheet 281237
  francesca  A-pose ArtImage 281435, head sheet 281436

They stand on marks instead of walking, so each keeps its legs in the hips and
shares one part set (`cast()`), fitted head to toe in a 220-high frame. Their
head sheets are their own single round (whatever --heads-round says). None
delivered a closed-eye cell, so blinks are painted from the A-pose lids like
the leads', and Marta's, behind her sunglasses, is a brow dip. A sheet whose
lipstick differs from the A-pose has it repainted in the A-pose's lip colour.

Chapter Three's Laguna, Delta and Cherie (conductor t-023) are cut the same
way from round CH3-BRINE-BOTTOMS-R1 (art/CH3-BRINE-BOTTOMS-R1.yaml):

  laguna     A-pose ArtImage 281544, head sheet 281545
  delta      A-pose ArtImage 281546, head sheet 281547
  cherie     A-pose ArtImage 281548, head sheet 281549

Their sheets' blink cells came back open-eyed too, so their blinks are
painted. A part's `erase` polygons are inpainted from its own pixels, so the
A-pose's wide painted smile (Laguna, Cherie) never shows round the edge of a
smaller talk mouth.

Chapter Four's Countess Draculina, Dr. Vespa Vane and Blobzo (conductor t-009)
come from round CH4-SILVER-BITE-R1 (art/CH4-SILVER-BITE-R1.yaml):

  draculina  A-pose ArtImage 281788, head sheet 281789
  vespa      A-pose ArtImage 281790, head sheet 281791
  blobzo     A-pose ArtImage 281792, head sheet 281793

That round spent no cell on a blink, so the Countess and Blobzo blink on
painted lids; Vespa's compound eyes never close (`'blink': 'none'`: her blink
cell is her open eyes). The Countess's and Blobzo's sheets have a real oh cell.
The Countess's A-pose paints her upper lip solid black, so her mouth's
`ink_lips` repaints it in her own red lipstick (the A-pose's lower lip) for
the rest mouth, keeping a 1px ink rim (Silas 2026-11-30: "Yes on retouches").
No other character sets `ink_lips`, so their cuts are unchanged.

Chapter Five's Nyx Sable (conductor t-009) comes from round
CH5-SIX-DECADES-R1 (art/CH5-SIX-DECADES-R1.yaml) and Albina from her
milk-white re-renders in round ART-FIXES-R1 (art/ART-FIXES-R1.yaml; the
CH5-SIX-DECADES-R1 pair, 282020/282022, painted her olive-green):

  nyx        A-pose ArtImage 282018, head sheet 282019
  albina     A-pose ArtImage 282535, head sheet 282536

Both blink on painted lids. Nyx's sheet came back with a closed mouth on its
ah cell, so her open mouth is painted (a mouth cell of `{'paint': (rx, ry)}`)
and her oh is the sheet's pursed cell; Albina's oh is her open jaws narrowed.
Albina's open jaws drop below her rest mouth, so that cell sets `offset`
(source pixels from the rest mouth's centre). Her A-pose paints her eye
yellow; her eyes' `iris` repaints it in her canonical pink (her expression
sheet's, 282534) for every part, keeping its shading and ink. No other
character sets `offset` or `iris`, so their cuts are unchanged.

Siobhan MacRae (conductor t-009) comes from her round CH56-RERENDER-R1 A-pose
(art/CH56-RERENDER-R1.yaml; the CH5-SIX-DECADES-R1 one, 282016, came back
human-faced) and her CH5-SIX-DECADES-R1 wolf head sheet:

  siobhan    A-pose ArtImage 282288, head sheet 282017

She blinks on painted lids. Her painted smile is erased from the head and
restored by the rest mouth, so it never shows round her open muzzle (the
sheet's middle cell); her oh is that open mouth narrowed.

Output: one <part>.webp per part (and <part>-<state>.webp for mouth and eye
states) in --out, at 0.7 of the source resolution, plus the leadRigs.ts or
castRigs.ts data block (rig-space boxes, pivots and sheet sizes; a cast
member's frame as a comment) on stdout with --emit-ts.

  python3 scripts/cut_monstrique_rig_parts.py iris --apose iris-apose.webp \
    --heads iris-heads-r2.webp --out public/monstress-convention/rig/iris \
    --emit-ts
  python3 scripts/cut_monstrique_rig_parts.py norb --apose norb-apose.webp \
    --heads norb-heads-r2.webp --oh-sheet norb-blink.webp \
    --out public/monstress-convention/rig/norb --emit-ts
"""
from __future__ import annotations

import argparse
import json
import math
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

OUT_SCALE = 0.7
OVERLAP = 3
WEBP_QUALITY = 80


def poly(*points):
    return [tuple(p) for p in points]


# Rig space: `scale` rig units per source pixel, source `anchor` lands on rig
# `rig_anchor` (feet on the ground line, hips centred in the frame).
CHARACTERS = {
    'iris': {
        'frame': {'w': 100, 'h': 220, 'ground': 214},
        'scale': 0.172,
        'anchor': (425, 1208),
        'rig_anchor': (50, 214),
        'parts': [
            {'id': 'handBack', 'priority': 90, 'pivot': (222, 588),
             'poly': poly((130, 568), (250, 586), (246, 700), (120, 710)),
             'bleed': 10},
            {'id': 'handFront', 'priority': 90, 'pivot': (624, 562),
             'poly': poly((596, 562), (668, 548), (730, 630), (712, 690),
                          (620, 690), (600, 610)),
             'bleed': 10},
            {'id': 'camera', 'priority': 85, 'pivot': (384, 502),
             'poly': poly((262, 468), (348, 468), (412, 515), (412, 612),
                          (384, 634), (262, 610), (256, 560))},
            {'id': 'head', 'priority': 80, 'pivot': (440, 284),
             'poly': poly((240, 0), (620, 0), (620, 235), (562, 250),
                          (524, 260), (500, 278), (470, 294), (430, 294),
                          (396, 278), (372, 262), (340, 254), (300, 260),
                          (240, 255))},
            {'id': 'armBackLower', 'priority': 70, 'pivot': (276, 432),
             'poly': poly((205, 392), (348, 446), (345, 470), (302, 474),
                          (276, 556), (266, 600), (186, 588), (160, 560),
                          (176, 480)),
             'bleed': 8},
            {'id': 'armBackUpper', 'priority': 65, 'pivot': (326, 300),
             'poly': poly((262, 256), (372, 254), (354, 330), (346, 410),
                          (344, 452), (215, 400), (238, 300))},
            {'id': 'armFrontLower', 'priority': 70, 'pivot': (584, 436),
             'poly': poly((528, 440), (642, 408), (664, 468), (662, 556),
                          (652, 584), (602, 578), (588, 526), (574, 508),
                          (562, 458)),
             'bleed': 8},
            {'id': 'armFrontUpper', 'priority': 65, 'pivot': (536, 296),
             'poly': poly((500, 254), (602, 256), (642, 408), (566, 432),
                          (542, 440), (532, 400), (528, 300))},
            {'id': 'torso', 'priority': 50, 'pivot': (450, 494),
             'poly': poly((300, 262), (372, 254), (400, 266), (470, 278),
                          (520, 256), (528, 300), (532, 400), (548, 455),
                          (572, 506), (330, 506), (344, 455), (352, 330)),
             'bleed': 0, 'under': ['camera', 'head'], 'under_pad': 6,
             'under_clip': poly((292, 240), (600, 240), (600, 520),
                                (292, 520)),
             'fill': [poly((300, 262), (372, 256), (356, 320), (330, 330),
                           (312, 300)),
                      poly((518, 256), (550, 262), (558, 310), (540, 330),
                           (530, 300))]},
            {'id': 'hips', 'priority': 40, 'pivot': (450, 690),
             'poly': poly((334, 462), (566, 462), (576, 510), (590, 572),
                          (606, 600), (616, 845), (566, 862), (538, 812),
                          (530, 795), (410, 795), (402, 812), (386, 862),
                          (218, 862), (222, 790), (238, 720), (252, 640),
                          (268, 580), (300, 506)),
             'under': ['camera'], 'under_pad': 6,
             'fill': [poly((334, 462), (566, 462), (574, 516), (330, 516))]},
            {'id': 'thighBack', 'priority': 30, 'pivot': (352, 690),
             'poly': poly((278, 790), (412, 790), (398, 976), (280, 976)),
             'extend_up': 690, 'bleed': 0},
            {'id': 'shinBack', 'priority': 25, 'pivot': (328, 966),
             'poly': poly((270, 956), (404, 956), (372, 1010), (368, 1142),
                          (248, 1142), (254, 1010)),
             'bleed': 10},
            {'id': 'footBack', 'priority': 20, 'pivot': (302, 1136),
             'poly': poly((236, 1126), (372, 1126), (352, 1216), (236, 1216)),
             'bleed': 10},
            {'id': 'thighFront', 'priority': 30, 'pivot': (466, 690),
             'poly': poly((410, 790), (542, 790), (532, 962), (424, 976),
                          (414, 900)),
             'extend_up': 690, 'bleed': 0},
            {'id': 'shinFront', 'priority': 25, 'pivot': (468, 964),
             'poly': poly((418, 952), (528, 952), (512, 1010), (516, 1112),
                          (424, 1112), (420, 1010)),
             'bleed': 10},
            {'id': 'footFront', 'priority': 20, 'pivot': (470, 1110),
             'poly': poly((412, 1098), (534, 1098), (596, 1138), (596, 1206),
                          (412, 1206)),
             'bleed': 10},
        ],
        'merged': ['hairBack'],
        'parents': {
            'head': 'torso', 'torso': 'hips', 'camera': 'torso',
            'armBackUpper': 'torso', 'armBackLower': 'armBackUpper',
            'handBack': 'armBackLower', 'armFrontUpper': 'torso',
            'armFrontLower': 'armFrontUpper', 'handFront': 'armFrontLower',
            'thighBack': 'hips', 'shinBack': 'thighBack',
            'footBack': 'shinBack', 'thighFront': 'hips',
            'shinFront': 'thighFront', 'footFront': 'shinFront',
        },
        'face': {
            'eyes': {'box': (404, 118, 116, 52), 'pivot': (456, 144),
                     'eyes': [
                         {'c': (432, 143), 'r': (17, 14)},
                         {'c': (481, 144), 'r': (13, 13)},
                     ]},
            'mouth': {'box': (426, 181, 60, 30), 'pivot': (456, 196),
                      'skin_probe': [(470, 215), (420, 180), (490, 178)],
                      'rounds': {
                          'r1': {'sheet': {
                                     'open': {'c': (550, 338), 'r': (32, 26)},
                                     'oh': {'c': (1204, 340), 'r': (30, 25)},
                                 },
                                 'sheet_scale': 0.8,
                                 'sheet_skin_probe': [(510, 300), (525, 372),
                                                      (590, 300)]},
                          'r2': {'sheet': {
                                     'open': {'c': (550, 351), 'r': (30, 25)},
                                     'oh': {'c': (1213, 350), 'r': (26, 26)},
                                 },
                                 'sheet_scale': 0.8,
                                 'sheet_skin_probe': [(545, 280), (520, 330),
                                                      (525, 372)]},
                      }},
        },
    },
    'norb': {
        'frame': {'w': 124, 'h': 220, 'ground': 214},
        'scale': 0.174,
        'anchor': (420, 1185),
        'rig_anchor': (62, 214),
        'parts': [
            {'id': 'handBack', 'priority': 90, 'pivot': (176, 600),
             'poly': poly((56, 572), (296, 572), (296, 872), (56, 872)),
             'key': 'glove', 'bleed': 0},
            {'id': 'handFront', 'priority': 90, 'pivot': (662, 592),
             'poly': poly((598, 556), (792, 556), (792, 834), (598, 834)),
             'key': 'glove', 'bleed': 0},
            {'id': 'head', 'priority': 80, 'pivot': (466, 370),
             'poly': poly((230, 0), (640, 0), (640, 320), (592, 330),
                          (548, 345), (512, 362), (470, 372), (420, 368),
                          (370, 350), (330, 330), (290, 314), (230, 314))},
            {'id': 'armBackLower', 'priority': 70, 'pivot': (184, 490),
             'poly': poly((70, 492), (250, 492), (244, 612), (70, 612)),
             'bleed': 8},
            {'id': 'armBackUpper', 'priority': 65, 'pivot': (222, 410),
             'poly': poly((150, 340), (300, 314), (262, 392), (250, 450),
                          (246, 500), (80, 500), (104, 420))},
            {'id': 'armFrontLower', 'priority': 70, 'pivot': (624, 489),
             'poly': poly((598, 492), (720, 492), (716, 614), (612, 614),
                          (606, 540)),
             'bleed': 8},
            {'id': 'armFrontUpper', 'priority': 65, 'pivot': (596, 400),
             'poly': poly((560, 325), (640, 350), (692, 430), (712, 498),
                          (606, 504), (602, 430), (594, 340))},
            {'id': 'torso', 'priority': 50, 'pivot': (452, 748),
             'poly': poly((262, 300), (360, 300), (420, 350), (520, 350),
                          (580, 320), (600, 330), (604, 430), (612, 560),
                          (626, 700), (648, 840), (574, 840), (568, 752),
                          (336, 752), (332, 846), (196, 846), (204, 760),
                          (232, 660), (240, 560), (250, 450), (262, 390)),
             'under': ['handBack', 'handFront', 'head'], 'under_pad': 4,
             'fill': [poly((214, 350), (300, 314), (270, 380), (240, 400),
                           (220, 380)),
                      poly((586, 328), (616, 340), (626, 380), (606, 400),
                           (600, 340))]},
            {'id': 'hips', 'priority': 40, 'pivot': (420, 850),
             'poly': poly((190, 730), (650, 730), (612, 880), (500, 872),
                          (440, 902), (380, 884), (190, 884)),
             'fill': [poly((200, 738), (640, 738), (636, 850), (204, 850))]},
            {'id': 'thighBack', 'priority': 30, 'pivot': (300, 850),
             'poly': poly((180, 866), (410, 866), (402, 978), (184, 978)),
             'extend_up': 776, 'bleed': 0},
            {'id': 'shinBack', 'priority': 25, 'pivot': (296, 972),
             'poly': poly((176, 958), (404, 958), (402, 1068), (176, 1074)),
             'bleed': 10},
            {'id': 'footBack', 'priority': 20, 'pivot': (286, 1076),
             'poly': poly((160, 1064), (396, 1064), (396, 1200), (160, 1200)),
             'bleed': 10},
            {'id': 'thighFront', 'priority': 30, 'pivot': (500, 850),
             'poly': poly((404, 866), (616, 866), (604, 978), (404, 978)),
             'extend_up': 776, 'bleed': 0},
            {'id': 'shinFront', 'priority': 25, 'pivot': (496, 972),
             'poly': poly((400, 958), (604, 958), (600, 1040), (400, 1062)),
             'bleed': 10},
            {'id': 'footFront', 'priority': 20, 'pivot': (476, 1052),
             'poly': poly((392, 1030), (676, 1030), (676, 1156), (392, 1156)),
             'bleed': 10},
        ],
        'merged': ['glasses'],
        'parents': {
            'head': 'torso', 'torso': 'hips',
            'armBackUpper': 'torso', 'armBackLower': 'armBackUpper',
            'handBack': 'armBackLower', 'armFrontUpper': 'torso',
            'armFrontLower': 'armFrontUpper', 'handFront': 'armFrontLower',
            'thighBack': 'hips', 'shinBack': 'thighBack',
            'footBack': 'shinBack', 'thighFront': 'hips',
            'shinFront': 'thighFront', 'footFront': 'shinFront',
        },
        'face': {
            'eyes': {'box': (372, 172, 186, 96), 'pivot': (466, 222),
                     'eyes': [
                         {'c': (430, 224), 'r': (27, 30), 'lens': True,
                          'lid_probe': [(475, 200), (520, 195)],
                          'lid_tint': {'probe': [(410, 220), (445, 205)],
                                       'k': 0.3}},
                         {'c': (499, 217), 'r': (11, 15),
                          'lid_probe': [(475, 200), (520, 195)],
                          'lid_c': (502, 218), 'lid_r': (10, 16)},
                     ]},
            'mouth': {'box': (412, 284, 112, 44), 'pivot': (468, 302),
                      'skin_probe': [(455, 335), (400, 290), (520, 330)],
                      'rounds': {
                          'r1': {'sheet': {
                                     'open': {'c': (563, 370), 'r': (50, 30)},
                                 },
                                 'oh_from': 'open',
                                 'sheet_scale': 1.1,
                                 'sheet_skin_probe': [(500, 320), (560, 420),
                                                      (620, 380)]},
                          'r2': {'sheet': {
                                     'open': {'c': (550, 354), 'r': (48, 30)},
                                 },
                                 'oh_from': 'open',
                                 'sheet_scale': 1.1,
                                 'sheet_skin_probe': [(500, 320), (600, 330),
                                                      (480, 360)]},
                      },
                      'oh_sheet': {'c': (1191, 377), 'r': (54, 21),
                                   'sheet_scale': 1.05,
                                   'sheet_skin_probe': [(1150, 395),
                                                        (1235, 375),
                                                        (1160, 345)]}},
        },
    },
}


# The Chapter 1 cast and Francesca (conductor t-020, t-022) stand on marks
# rather than walk, so their legs stay with the hips and every NPC shares one
# part set: hips (root), torso, head and two-piece arms, plus a held prop.
CAST_PARENTS = {
    'head': 'torso', 'torso': 'hips',
    'armBackUpper': 'torso', 'armBackLower': 'armBackUpper',
    'armFrontUpper': 'torso', 'armFrontLower': 'armFrontUpper',
}
CAST_FRAME_H = 220
CAST_GROUND = 214
CAST_TOP = 6


def cast(fit, parts, face, merged=(), parents=None):
    """A cast spec fitted head to toe between rig y CAST_TOP and the ground.

    `fit` is the A-pose figure's (left, top, right, bottom) in source pixels;
    the frame is centred on it so a figure turned to face left mirrors in
    place.
    """
    left, top, right, bottom = fit
    scale = round((CAST_GROUND - CAST_TOP) / (bottom - top), 5)
    cx = (left + right) / 2
    w = 2 * math.ceil((cx - left) * scale + 4)
    return {
        'cast': True,
        'heads_round': 'r1',
        'frame': {'w': w, 'h': CAST_FRAME_H, 'ground': CAST_GROUND},
        'scale': scale,
        'anchor': (cx, bottom),
        'rig_anchor': (w / 2, CAST_GROUND),
        'parts': parts,
        'merged': list(merged),
        'parents': {**CAST_PARENTS, **(parents or {})},
        'face': face,
    }


def mouth_round(sheet, scale, sheet_skin_probe, lips=None, oh_from=None):
    entry = {'sheet': sheet, 'sheet_scale': scale,
             'sheet_skin_probe': sheet_skin_probe}
    if lips:
        entry['lips'] = lips
    if oh_from:
        entry['oh_from'] = oh_from
    return {'r1': entry}


CHARACTERS.update({
    'odette': cast(
        (190, 29, 665, 1192),
        [
            {'id': 'head', 'priority': 80, 'pivot': (410, 232),
             'poly': poly((320, 0), (530, 0), (530, 205), (490, 224),
                          (450, 236), (410, 240), (380, 232), (345, 218),
                          (320, 210))},
            {'id': 'armBackLower', 'priority': 70, 'pivot': (290, 455),
             'poly': poly((250, 450), (335, 452), (320, 520), (300, 580),
                          (285, 700), (180, 700), (180, 600), (232, 575),
                          (240, 520)),
             'bleed': 8},
            {'id': 'armBackUpper', 'priority': 65, 'pivot': (305, 275),
             'poly': poly((255, 248), (335, 240), (352, 280), (350, 445),
                          (330, 462), (265, 462), (250, 400))},
            {'id': 'armFrontLower', 'priority': 70, 'pivot': (526, 456),
             'poly': poly((500, 452), (556, 452), (580, 520), (615, 555),
                          (675, 610), (675, 665), (560, 665), (555, 600),
                          (520, 545), (508, 500)),
             'bleed': 8},
            {'id': 'armFrontUpper', 'priority': 65, 'pivot': (520, 275),
             'poly': poly((488, 245), (548, 250), (556, 350), (556, 455),
                          (505, 462), (498, 350))},
            {'id': 'torso', 'priority': 50, 'pivot': (428, 540),
             'poly': poly((300, 236), (560, 236), (548, 300), (530, 440),
                          (535, 560), (320, 565), (345, 440), (352, 300)),
             'bleed': 10, 'under': ['head'], 'under_pad': 4,
             'under_clip': poly((340, 200), (520, 200), (520, 280),
                                (340, 280)),
             'fill': [poly((300, 250), (352, 255), (352, 450), (330, 452),
                           (322, 300)),
                      poly((495, 245), (545, 255), (548, 300), (520, 450),
                           (500, 450))]},
            {'id': 'hips', 'priority': 40, 'pivot': (428, 560),
             'poly': poly((305, 520), (545, 520), (540, 700), (530, 850),
                          (530, 1216), (260, 1216), (270, 1000),
                          (300, 800))},
        ],
        {
            'eyes': {'box': (425, 134, 70, 24), 'pivot': (461, 145),
                     'lid_probe': [(425, 180)],
                     'eyes': [
                         {'c': (441, 144), 'r': (11, 6)},
                         {'c': (481, 145), 'r': (9, 6)},
                     ]},
            'mouth': {'box': (440, 183, 42, 20), 'pivot': (461, 193),
                      'skin_probe': [(455, 215), (425, 180)],
                      'rounds': mouth_round(
                          {'open': {'c': (566, 407), 'r': (36, 31)},
                           'oh': {'c': (1230, 406), 'r': (29, 28)}},
                          0.5, [(545, 350), (560, 450), (210, 400)],
                          lips={'apose': [(460, 194)],
                                'sheet': [(240, 402)]})},
        }),
    'violet': cast(
        (137, 30, 701, 1203),
        [
            {'id': 'head', 'priority': 80, 'pivot': (440, 265),
             'poly': poly((280, 20), (540, 20), (530, 180), (500, 240),
                          (470, 262), (430, 272), (395, 262), (370, 235),
                          (330, 220), (280, 210))},
            {'id': 'armBackLower', 'priority': 70, 'pivot': (255, 480),
             'poly': poly((215, 470), (300, 470), (272, 560), (258, 640),
                          (265, 735), (130, 740), (125, 650), (190, 600),
                          (200, 520)),
             'bleed': 8},
            {'id': 'armBackUpper', 'priority': 65, 'pivot': (300, 330),
             'poly': poly((255, 300), (340, 300), (345, 340), (322, 420),
                          (298, 480), (215, 480), (238, 400))},
            {'id': 'armFrontLower', 'priority': 70, 'pivot': (560, 505),
             'poly': poly((532, 500), (595, 500), (640, 575), (710, 635),
                          (710, 705), (610, 705), (598, 640), (560, 585),
                          (535, 540)),
             'bleed': 8},
            {'id': 'armFrontUpper', 'priority': 65, 'pivot': (520, 330),
             'poly': poly((490, 295), (545, 300), (566, 400), (595, 505),
                          (535, 512), (515, 420), (498, 350))},
            {'id': 'torso', 'priority': 50, 'pivot': (430, 470),
             'poly': poly((240, 170), (585, 170), (580, 300), (600, 480),
                          (230, 480), (230, 300)),
             'bleed': 10,
             'under': ['head', 'armBackUpper', 'armFrontUpper'],
             'under_pad': 4,
             'under_clips': [
                 poly((370, 200), (520, 200), (520, 300), (370, 300)),
                 poly((240, 290), (330, 290), (320, 480), (205, 480),
                      (220, 400)),
                 poly((500, 290), (560, 300), (580, 480), (530, 480))]},
            {'id': 'hips', 'priority': 40, 'pivot': (430, 470),
             'poly': poly((150, 460), (720, 460), (720, 1216), (150, 1216)),
             'under': ['armBackLower', 'armFrontLower'], 'under_pad': 4,
             'under_clips': [
                 poly((200, 460), (320, 460), (300, 720), (185, 720),
                      (195, 560)),
                 poly((520, 460), (590, 460), (585, 720), (540, 720))]},
        ],
        {
            'eyes': {'box': (415, 136, 80, 30), 'pivot': (456, 151),
                     'lid_probe': [(430, 135)],
                     'eyes': [
                         {'c': (430, 151), 'r': (9, 10)},
                         {'c': (481, 151), 'r': (8, 10)},
                     ]},
            'mouth': {'box': (425, 198, 58, 24), 'pivot': (454, 210),
                      'skin_probe': [(455, 235), (420, 185)],
                      'rounds': mouth_round(
                          {'open': {'c': (562, 404), 'r': (22, 28)},
                           'oh': {'c': (1233, 406), 'r': (18, 27)}},
                          0.8, [(520, 390), (530, 440), (600, 380)],
                          lips={'apose': [(450, 212)],
                                'sheet': [(245, 400)]})},
        }),
    'marta': cast(
        (136, 44, 731, 1179),
        [
            {'id': 'head', 'priority': 80, 'pivot': (445, 262),
             'poly': poly((255, 30), (535, 30), (535, 260), (525, 335),
                          (375, 335), (365, 262), (258, 252))},
            {'id': 'armBackLower', 'priority': 70, 'pivot': (225, 455),
             'poly': poly((165, 445), (300, 445), (268, 500), (262, 640),
                          (240, 700), (232, 745), (125, 745), (125, 620),
                          (150, 520)),
             'bleed': 8},
            {'id': 'armBackUpper', 'priority': 65, 'pivot': (250, 300),
             'poly': poly((175, 270), (290, 265), (305, 330), (300, 455),
                          (165, 455), (178, 350))},
            {'id': 'armFrontLower', 'priority': 70, 'pivot': (592, 450),
             'poly': poly((565, 440), (618, 440), (645, 480), (705, 560),
                          (740, 650), (740, 705), (655, 705), (618, 640),
                          (585, 560), (570, 500)),
             'bleed': 8},
            {'id': 'armFrontUpper', 'priority': 65, 'pivot': (585, 300),
             'poly': poly((540, 270), (600, 280), (618, 400), (615, 450),
                          (565, 455), (552, 380))},
            {'id': 'torso', 'priority': 50, 'pivot': (440, 620),
             'poly': poly((180, 240), (610, 240), (620, 460), (598, 615),
                          (410, 640), (238, 628), (250, 460)),
             'bleed': 10, 'under': ['head'], 'under_pad': 4,
             'under_clip': poly((360, 240), (540, 240), (540, 345),
                                (360, 345)),
             'fill': [poly((240, 280), (300, 270), (305, 455), (275, 455)),
                      poly((548, 280), (590, 285), (575, 455), (552, 455))]},
            {'id': 'hips', 'priority': 40, 'pivot': (440, 620),
             'poly': poly((220, 590), (600, 590), (590, 900), (570, 1216),
                          (270, 1216), (230, 900))},
        ],
        {
            'eyes': {'box': (400, 112, 110, 30), 'pivot': (455, 128),
                     'blink': 'brow', 'lid_probe': [(447, 230)],
                     'erase': [{'c': (481, 125), 'r': (9, 4)}],
                     'brows': [
                         {'line': [(404, 131), (420, 127), (440, 131)],
                          'width': 5},
                         {'line': [(470, 132), (482, 128), (496, 132)],
                          'width': 5},
                     ],
                     'eyes': [
                         {'c': (424, 126), 'r': (20, 6)},
                         {'c': (483, 126), 'r': (15, 6)},
                     ]},
            'mouth': {'box': (430, 203, 58, 22), 'pivot': (459, 213),
                      'skin_probe': [(447, 230), (492, 215)],
                      'rounds': mouth_round(
                          {'open': {'c': (580, 378), 'r': (21, 17)}},
                          0.72, [(540, 370), (620, 380), (585, 420)],
                          oh_from='open')},
        }),
    'dolores': cast(
        (116, 27, 738, 1198),
        [
            {'id': 'head', 'priority': 80, 'pivot': (440, 320),
             'poly': poly((260, 10), (580, 10), (580, 250), (520, 300),
                          (470, 322), (420, 324), (370, 302), (320, 282),
                          (260, 262))},
            {'id': 'armBackLower', 'priority': 70, 'pivot': (225, 475),
             'poly': poly((160, 470), (298, 470), (292, 600), (255, 660),
                          (240, 795), (105, 795), (110, 620), (135, 560)),
             'bleed': 8},
            {'id': 'armBackUpper', 'priority': 65, 'pivot': (255, 340),
             'poly': poly((180, 320), (290, 310), (300, 400), (298, 475),
                          (165, 475), (175, 400))},
            {'id': 'armFrontLower', 'priority': 70, 'pivot': (615, 490),
             'poly': poly((585, 485), (655, 480), (690, 560), (700, 600),
                          (750, 650), (750, 745), (630, 745), (600, 650),
                          (590, 560)),
             'bleed': 8},
            {'id': 'armFrontUpper', 'priority': 65, 'pivot': (560, 350),
             'poly': poly((515, 310), (600, 330), (640, 440), (655, 485),
                          (588, 492), (560, 420))},
            {'id': 'torso', 'priority': 50, 'pivot': (430, 565),
             'poly': poly((170, 270), (690, 270), (640, 480), (600, 575),
                          (300, 580), (270, 480)),
             'bleed': 10, 'under': ['head'], 'under_pad': 4,
             'under_clip': poly((340, 260), (540, 260), (540, 345),
                                (340, 345)),
             'fill': [poly((255, 330), (300, 320), (300, 475), (270, 475)),
                      poly((540, 330), (580, 340), (590, 490), (560, 490))]},
            {'id': 'hips', 'priority': 40, 'pivot': (430, 570),
             'poly': poly((240, 540), (620, 540), (625, 1216), (215, 1216),
                          (230, 800))},
        ],
        {
            'eyes': {'box': (415, 185, 110, 28), 'pivot': (471, 199),
                     'lid_probe': [(470, 285)],
                     'eyes': [
                         {'c': (437, 198), 'r': (17, 10), 'lens': True},
                         {'c': (505, 200), 'r': (14, 10), 'lens': True},
                     ]},
            'mouth': {'box': (425, 243, 90, 28), 'pivot': (470, 257),
                      'skin_probe': [(470, 285), (520, 245)],
                      'rounds': mouth_round(
                          {'open': {'c': (568, 396), 'r': (37, 27)}},
                          1.0, [(520, 400), (610, 430)], oh_from='open')},
        }),
    'gavin': cast(
        (148, 40, 644, 1193),
        [
            {'id': 'camera', 'priority': 85, 'pivot': (262, 660),
             'poly': poly((135, 640), (312, 640), (362, 688), (362, 772),
                          (305, 802), (240, 905), (135, 905), (135, 700))},
            {'id': 'head', 'priority': 80, 'pivot': (465, 215),
             'poly': poly((370, 30), (548, 30), (548, 180), (515, 215),
                          (470, 226), (430, 216), (400, 192), (370, 182))},
            {'id': 'armBackLower', 'priority': 70, 'pivot': (275, 455),
             'poly': poly((220, 450), (325, 450), (320, 560), (308, 645),
                          (225, 645), (215, 560)),
             'bleed': 8},
            {'id': 'armBackUpper', 'priority': 65, 'pivot': (300, 290),
             'poly': poly((220, 270), (320, 260), (330, 350), (325, 455),
                          (220, 455), (228, 350))},
            {'id': 'armFrontLower', 'priority': 70, 'pivot': (565, 465),
             'poly': poly((540, 460), (598, 460), (618, 580), (652, 640),
                          (652, 728), (568, 728), (563, 620), (545, 560)),
             'bleed': 8},
            {'id': 'armFrontUpper', 'priority': 65, 'pivot': (525, 300),
             'poly': poly((495, 270), (555, 280), (582, 400), (592, 465),
                          (545, 470), (535, 380))},
            {'id': 'torso', 'priority': 50, 'pivot': (420, 610),
             'poly': poly((230, 195), (565, 195), (585, 400), (565, 600),
                          (532, 645), (300, 645), (250, 460)),
             'bleed': 10, 'under': ['head'], 'under_pad': 4,
             'under_clip': poly((380, 180), (540, 180), (540, 260),
                                (380, 260)),
             'fill': [poly((300, 280), (330, 270), (330, 455), (305, 455)),
                      poly((520, 290), (545, 295), (550, 470), (530, 470))]},
            {'id': 'hips', 'priority': 40, 'pivot': (420, 620),
             'poly': poly((290, 600), (560, 600), (575, 1216), (275, 1216)),
             'under': ['camera'], 'under_pad': 4,
             'under_clip': poly((303, 640), (370, 640), (370, 820),
                                (303, 820))},
        ],
        {
            'eyes': {'box': (468, 118, 66, 20), 'pivot': (502, 128),
                     'lid_probe': [(470, 170)],
                     'eyes': [
                         {'c': (483, 127), 'r': (11, 5)},
                         {'c': (521, 129), 'r': (7, 6)},
                     ]},
            'mouth': {'box': (478, 172, 44, 18), 'pivot': (500, 181),
                      'skin_probe': [(500, 195), (470, 170)],
                      'rounds': mouth_round(
                          {'open': {'c': (555, 366), 'r': (40, 34)}},
                          0.5, [(500, 330), (600, 330)], oh_from='open')},
        },
        parents={'camera': 'armBackLower'}),
    'cleo': cast(
        (241, 44, 635, 1183),
        [
            {'id': 'head', 'priority': 80, 'pivot': (440, 250),
             'poly': poly((285, 30), (512, 30), (512, 215), (470, 240),
                          (440, 248), (410, 245), (380, 225), (285, 215))},
            {'id': 'armBackLower', 'priority': 70, 'pivot': (290, 480),
             'poly': poly((245, 475), (338, 475), (311, 560), (311, 752),
                          (228, 752), (238, 620), (243, 560)),
             'bleed': 8},
            {'id': 'armBackUpper', 'priority': 65, 'pivot': (305, 310),
             'poly': poly((260, 280), (345, 280), (350, 350), (337, 480),
                          (252, 485), (264, 400))},
            {'id': 'armFrontLower', 'priority': 70, 'pivot': (537, 480),
             'poly': poly((505, 475), (570, 475), (597, 560), (642, 638),
                          (648, 722), (568, 722), (563, 640), (525, 560)),
             'bleed': 8},
            {'id': 'armFrontUpper', 'priority': 65, 'pivot': (515, 310),
             'poly': poly((485, 285), (537, 290), (552, 400), (568, 480),
                          (513, 486), (503, 400))},
            {'id': 'torso', 'priority': 50, 'pivot': (420, 520),
             'poly': poly((250, 240), (560, 240), (540, 400), (532, 525),
                          (318, 525), (330, 400)),
             'bleed': 10, 'under': ['head'], 'under_pad': 4,
             'under_clip': poly((360, 200), (500, 200), (500, 275),
                                (360, 275)),
             'fill': [poly((300, 290), (345, 285), (345, 420), (320, 420)),
                      poly((495, 290), (530, 295), (520, 420), (500, 420))]},
            {'id': 'hips', 'priority': 40, 'pivot': (420, 525),
             'poly': poly((300, 500), (540, 500), (530, 1216), (290, 1216))},
        ],
        {
            'eyes': {'box': (418, 154, 68, 16), 'pivot': (453, 162),
                     'lid_probe': [(455, 228), (425, 195)],
                     'eyes': [
                         {'c': (433, 162), 'r': (13, 5)},
                         {'c': (473, 162), 'r': (9, 5)},
                     ]},
            'mouth': {'box': (432, 199, 44, 22), 'pivot': (454, 210),
                      'skin_probe': [(455, 228), (425, 195)],
                      'rounds': mouth_round(
                          {'open': {'c': (580, 386), 'r': (30, 27)},
                           'oh': {'c': (1238, 380), 'r': (27, 19)}},
                          0.52, [(535, 350), (560, 425), (230, 380)],
                          lips={'apose': [(454, 212)],
                                'sheet': [(250, 375)]})},
        }),
    'francesca': cast(
        (213, 12, 655, 1209),
        [
            {'id': 'head', 'priority': 80, 'pivot': (425, 292),
             'poly': poly((290, 0), (540, 0), (530, 250), (490, 285),
                          (450, 298), (420, 300), (390, 285), (350, 270),
                          (290, 265))},
            {'id': 'armBackLower', 'priority': 70, 'pivot': (282, 543),
             'poly': poly((240, 535), (322, 535), (300, 600), (290, 660),
                          (287, 762), (203, 762), (208, 660), (243, 600)),
             'bleed': 8},
            {'id': 'armBackUpper', 'priority': 65, 'pivot': (295, 345),
             'poly': poly((240, 330), (330, 320), (340, 400), (335, 545),
                          (238, 550), (245, 450))},
            {'id': 'armFrontLower', 'priority': 70, 'pivot': (556, 543),
             'poly': poly((522, 535), (592, 535), (617, 600), (662, 658),
                          (667, 732), (588, 732), (583, 660), (543, 600)),
             'bleed': 8},
            {'id': 'armFrontUpper', 'priority': 65, 'pivot': (520, 350),
             'poly': poly((490, 330), (550, 335), (575, 450), (590, 540),
                          (525, 548), (510, 450))},
            {'id': 'torso', 'priority': 50, 'pivot': (420, 520),
             'poly': poly((230, 300), (600, 300), (562, 450), (562, 522),
                          (280, 522), (300, 450)),
             'bleed': 10, 'under': ['head'], 'under_pad': 4,
             'under_clip': poly((360, 250), (500, 250), (500, 330),
                                (360, 330)),
             'fill': [poly((300, 330), (335, 325), (340, 500), (318, 500)),
                      poly((505, 335), (535, 340), (540, 500), (515, 500))]},
            {'id': 'hips', 'priority': 40, 'pivot': (420, 522),
             'poly': poly((250, 500), (585, 500), (565, 1216), (225, 1216))},
        ],
        {
            'eyes': {'box': (418, 202, 76, 18), 'pivot': (456, 211),
                     'lid_probe': [(465, 280), (480, 240)],
                     'eyes': [
                         {'c': (435, 211), 'r': (13, 5)},
                         {'c': (478, 212), 'r': (9, 5)},
                     ]},
            'mouth': {'box': (437, 246, 40, 24), 'pivot': (457, 258),
                      'skin_probe': [(465, 280), (480, 240)],
                      'rounds': mouth_round(
                          {'open': {'c': (582, 490), 'r': (25, 33)},
                           'oh': {'c': (1243, 487), 'r': (22, 26)}},
                          0.5, [(545, 470), (620, 460)],
                          lips={'apose': [(457, 262)],
                                'sheet': [(240, 485)]})},
        }),
    'laguna': cast(
        (134, 33, 717, 1199),
        [
            {'id': 'head', 'priority': 80, 'pivot': (430, 228),
             'poly': poly((240, 10), (560, 10), (560, 218), (520, 222),
                          (480, 232), (440, 238), (410, 236), (380, 226),
                          (345, 212), (240, 205)),
             'erase': [poly((396, 156), (503, 160), (501, 178), (456, 184),
                            (398, 172))]},
            {'id': 'armBackLower', 'priority': 70, 'pivot': (232, 425),
             'poly': poly((178, 420), (306, 420), (292, 470), (282, 520),
                          (262, 548), (247, 580), (243, 700), (228, 760),
                          (120, 760), (128, 600), (150, 540), (168, 470)),
             'bleed': 8},
            {'id': 'armBackUpper', 'priority': 65, 'pivot': (292, 288),
             'poly': poly((250, 245), (332, 245), (338, 300), (310, 432),
                          (182, 432), (205, 340))},
            {'id': 'armFrontLower', 'priority': 70, 'pivot': (585, 445),
             'poly': poly((560, 435), (614, 435), (642, 482), (667, 540),
                          (692, 575), (722, 640), (722, 705), (622, 705),
                          (590, 622), (568, 560), (563, 500)),
             'bleed': 8},
            {'id': 'armFrontUpper', 'priority': 65, 'pivot': (518, 300),
             'poly': poly((490, 255), (552, 265), (578, 330), (608, 440),
                          (562, 448), (540, 382), (505, 332))},
            {'id': 'torso', 'priority': 50, 'pivot': (410, 560),
             'poly': poly((225, 200), (590, 200), (575, 330), (568, 580),
                          (250, 580), (285, 450), (230, 320)),
             'bleed': 10, 'under': ['head'], 'under_pad': 4,
             'under_clip': poly((340, 190), (540, 190), (540, 270),
                                (340, 270)),
             'fill': [poly((292, 255), (338, 255), (332, 445), (300, 445),
                           (298, 300)),
                      poly((498, 262), (550, 268), (562, 448), (538, 448))]},
            {'id': 'hips', 'priority': 40, 'pivot': (410, 580),
             'poly': poly((230, 540), (600, 540), (600, 1216), (150, 1216),
                          (200, 900))},
        ],
        {
            'eyes': {'box': (398, 96, 120, 44), 'pivot': (462, 118),
                     'lid_probe': [(455, 145), (430, 150)],
                     'eyes': [
                         {'c': (423, 118), 'r': (20, 15)},
                         {'c': (505, 121), 'r': (6, 12)},
                     ]},
            'mouth': {'box': (386, 152, 132, 34), 'pivot': (452, 169),
                      'skin_probe': [(450, 190), (430, 150)],
                      'rounds': mouth_round(
                          {'open': {'c': (728, 310), 'r': (72, 38)}},
                          0.57, [(700, 370), (690, 265)], oh_from='open')},
        }),
    'delta': cast(
        (174, 13, 677, 1207),
        [
            {'id': 'head', 'priority': 80, 'pivot': (418, 250),
             'poly': poly((255, 0), (565, 0), (565, 205), (480, 238),
                          (456, 256), (400, 256), (370, 238), (255, 212))},
            {'id': 'armBackLower', 'priority': 70, 'pivot': (272, 468),
             'poly': poly((230, 460), (314, 460), (300, 520), (285, 560),
                          (272, 640), (270, 725), (162, 725), (185, 620),
                          (210, 540)),
             'bleed': 8},
            {'id': 'armBackUpper', 'priority': 65, 'pivot': (318, 300),
             'poly': poly((284, 266), (346, 266), (342, 340), (333, 400),
                          (312, 472), (230, 472), (256, 390), (276, 320))},
            {'id': 'armFrontLower', 'priority': 70, 'pivot': (576, 512),
             'poly': poly((550, 502), (608, 502), (636, 560), (662, 610),
                          (682, 692), (612, 702), (598, 622), (568, 562),
                          (546, 530)),
             'bleed': 8},
            {'id': 'armFrontUpper', 'priority': 65, 'pivot': (510, 300),
             'poly': poly((484, 268), (536, 278), (552, 380), (580, 468),
                          (608, 508), (556, 522), (538, 470), (515, 390),
                          (494, 330))},
            {'id': 'torso', 'priority': 50, 'pivot': (432, 520),
             'poly': poly((262, 250), (565, 250), (548, 380), (550, 525),
                          (330, 525), (342, 380)),
             'bleed': 10, 'under': ['head'], 'under_pad': 4,
             'under_clip': poly((360, 220), (480, 220), (480, 290),
                                (360, 290)),
             'fill': [poly((318, 282), (346, 282), (346, 462), (330, 462)),
                      poly((500, 290), (532, 295), (546, 500), (526, 500))]},
            {'id': 'hips', 'priority': 40, 'pivot': (432, 525),
             'poly': poly((300, 480), (600, 480), (600, 1216), (230, 1216),
                          (262, 800))},
        ],
        {
            'eyes': {'box': (414, 134, 84, 26), 'pivot': (458, 148),
                     'lid_probe': [(410, 190), (445, 215)],
                     'eyes': [
                         {'c': (433, 147), 'r': (14, 9)},
                         {'c': (483, 149), 'r': (9, 9)},
                     ]},
            'mouth': {'box': (442, 186, 40, 22), 'pivot': (462, 197),
                      'skin_probe': [(455, 215), (410, 190)],
                      'rounds': mouth_round(
                          {'open': {'c': (762, 435), 'r': (34, 38)}},
                          0.47, [(700, 380), (680, 440)], oh_from='open')},
        }),
    'cherie': cast(
        (144, 28, 704, 1187),
        [
            {'id': 'head', 'priority': 80, 'pivot': (425, 314),
             'poly': poly((210, 20), (570, 20), (570, 282), (480, 300),
                          (462, 318), (420, 320), (380, 306), (330, 300),
                          (210, 292)),
             'erase': [poly((404, 214), (482, 212), (480, 248), (462, 253),
                            (425, 253), (406, 240))]},
            {'id': 'armBackLower', 'priority': 70, 'pivot': (266, 524),
             'poly': poly((220, 515), (314, 515), (292, 560), (266, 620),
                          (263, 700), (252, 735), (138, 735), (158, 620),
                          (198, 560)),
             'bleed': 8},
            {'id': 'armBackUpper', 'priority': 65, 'pivot': (305, 340),
             'poly': poly((268, 312), (336, 312), (340, 380), (332, 440),
                          (312, 528), (220, 528), (238, 440), (260, 370))},
            {'id': 'armFrontLower', 'priority': 70, 'pivot': (566, 530),
             'poly': poly((540, 520), (608, 520), (642, 580), (672, 620),
                          (708, 660), (708, 705), (638, 705), (598, 622),
                          (558, 580), (538, 545)),
             'bleed': 8},
            {'id': 'armFrontUpper', 'priority': 65, 'pivot': (505, 340),
             'poly': poly((478, 312), (532, 316), (552, 400), (577, 470),
                          (604, 530), (545, 547), (534, 480), (514, 420),
                          (494, 360))},
            {'id': 'torso', 'priority': 50, 'pivot': (420, 552),
             'poly': poly((250, 298), (565, 298), (546, 420), (542, 562),
                          (300, 562), (322, 420)),
             'bleed': 10, 'under': ['head'], 'under_pad': 4,
             'under_clip': poly((370, 280), (480, 280), (480, 340),
                                (370, 340)),
             'fill': [poly((302, 330), (338, 330), (338, 520), (314, 520)),
                      poly((496, 340), (530, 340), (546, 520), (526, 520))]},
            {'id': 'hips', 'priority': 40, 'pivot': (420, 562),
             'poly': poly((290, 520), (560, 520), (600, 1216), (230, 1216),
                          (270, 800))},
        ],
        {
            'eyes': {'box': (390, 160, 104, 36), 'pivot': (444, 178),
                     'lid_probe': [(440, 160), (395, 215)],
                     'eyes': [
                         {'c': (413, 178), 'r': (18, 13)},
                         {'c': (474, 178), 'r': (14, 13)},
                     ]},
            'mouth': {'box': (406, 212, 74, 42), 'pivot': (443, 233),
                      'skin_probe': [(445, 205), (395, 215)],
                      'rounds': mouth_round(
                          {'open': {'c': (738, 453), 'r': (56, 42)}},
                          0.66, [(700, 410), (680, 470)],
                          lips={'apose': [(445, 242)], 'sheet': [(735, 476)]},
                          oh_from='open')},
        }),
    'draculina': cast(
        (166, 22, 673, 1205),
        [
            {'id': 'head', 'priority': 80, 'pivot': (440, 212),
             'poly': poly((295, 5), (525, 5), (525, 185), (480, 196),
                          (455, 210), (425, 214), (400, 204), (385, 180),
                          (295, 175)),
             'erase': [poly((427, 167), (473, 167), (473, 187),
                            (427, 187))]},
            {'id': 'armBackLower', 'priority': 70, 'pivot': (262, 395),
             'poly': poly((225, 385), (300, 385), (285, 470), (270, 545),
                          (268, 560), (275, 705), (160, 705), (165, 620),
                          (205, 540), (215, 470)),
             'bleed': 8},
            {'id': 'armBackUpper', 'priority': 65, 'pivot': (290, 265),
             'poly': poly((255, 245), (330, 245), (330, 300), (300, 400),
                          (235, 400), (250, 300))},
            {'id': 'armFrontLower', 'priority': 70, 'pivot': (548, 400),
             'poly': poly((520, 390), (578, 390), (600, 480), (605, 520),
                          (680, 600), (680, 675), (600, 675), (575, 575),
                          (552, 560), (535, 500), (525, 440)),
             'bleed': 8},
            {'id': 'armFrontUpper', 'priority': 65, 'pivot': (512, 262),
             'poly': poly((480, 235), (545, 245), (565, 330), (575, 400),
                          (520, 405), (500, 320))},
            {'id': 'torso', 'priority': 50, 'pivot': (420, 570),
             'poly': poly((240, 190), (555, 190), (565, 330), (595, 500),
                          (560, 580), (275, 580), (220, 500), (240, 330)),
             'bleed': 10, 'under': ['head'], 'under_pad': 4,
             'under_clip': poly((380, 170), (500, 170), (500, 240),
                                (380, 240)),
             'fill': [poly((255, 250), (330, 250), (300, 400), (290, 580),
                           (250, 580), (240, 400)),
                      poly((485, 240), (545, 250), (575, 400), (585, 500),
                           (575, 580), (540, 580), (520, 405))]},
            {'id': 'hips', 'priority': 40, 'pivot': (420, 560),
             'poly': poly((230, 540), (600, 540), (600, 1216), (240, 1216)),
             'fill': [poly((248, 585), (295, 585), (290, 720), (240, 720)),
                      poly((545, 585), (580, 585), (575, 700),
                           (548, 700))]},
        ],
        {
            'eyes': {'box': (405, 112, 82, 26), 'pivot': (448, 126),
                     'lid_probe': [(445, 152), (415, 160)],
                     'eyes': [
                         {'c': (424, 126), 'r': (15, 8)},
                         {'c': (471, 127), 'r': (10, 8)},
                     ]},
            'mouth': {'box': (426, 166, 46, 22), 'pivot': (449, 177),
                      'skin_probe': [(445, 152), (415, 160)],
                      'ink_lips': {'poly': poly((426, 165), (472, 165),
                                                (472, 175), (426, 175)),
                                   'tone': 0.95, 'top_dark': 0.2},
                      'rounds': mouth_round(
                          {'open': {'c': (771, 405), 'r': (38, 38)},
                           'oh': {'c': (1225, 396), 'r': (18, 26)}},
                          0.43, [(690, 380), (760, 335)],
                          lips={'apose': [(445, 180)],
                                'sheet': [(765, 428)]})},
        }),
    'vespa': cast(
        (144, 45, 664, 1184),
        [
            {'id': 'head', 'priority': 80, 'pivot': (420, 238),
             'poly': poly((300, 30), (540, 30), (540, 215), (500, 226),
                          (470, 236), (440, 240), (400, 232), (370, 215),
                          (300, 215)),
             'erase': [poly((452, 192), (506, 192), (506, 213),
                            (452, 213))]},
            {'id': 'armBackLower', 'priority': 70, 'pivot': (275, 455),
             'poly': poly((240, 445), (312, 445), (302, 520), (288, 580),
                          (282, 640), (268, 716), (198, 716), (204, 600),
                          (222, 560)),
             'bleed': 8},
            {'id': 'armBackUpper', 'priority': 65, 'pivot': (295, 300),
             'poly': poly((228, 245), (362, 245), (348, 330), (318, 460),
                          (238, 460), (236, 330))},
            {'id': 'armFrontLower', 'priority': 70, 'pivot': (535, 450),
             'poly': poly((505, 440), (566, 440), (600, 520), (626, 556),
                          (668, 616), (668, 682), (598, 682), (578, 600),
                          (544, 562), (514, 500)),
             'bleed': 8},
            {'id': 'armFrontUpper', 'priority': 65, 'pivot': (515, 300),
             'poly': poly((468, 245), (565, 245), (562, 330), (562, 452),
                          (505, 452), (494, 330))},
            {'id': 'torso', 'priority': 50, 'pivot': (425, 505),
             'poly': poly((140, 330), (240, 290), (330, 215), (520, 215),
                          (545, 330), (562, 460), (562, 755), (520, 755),
                          (515, 520), (330, 520), (305, 600), (300, 765),
                          (140, 765)),
             'bleed': 10, 'under': ['head'], 'under_pad': 4,
             'under_clip': poly((360, 200), (480, 200), (480, 270),
                                (360, 270)),
             'fill': [poly((300, 250), (362, 250), (350, 330), (332, 460),
                           (305, 460)),
                      poly((468, 250), (532, 250), (536, 452), (496, 452),
                           (492, 330))]},
            {'id': 'hips', 'priority': 40, 'pivot': (425, 500),
             'poly': poly((290, 480), (545, 480), (565, 1190),
                          (265, 1190))},
        ],
        {
            'eyes': {'box': (370, 85, 160, 110), 'pivot': (450, 140),
                     'blink': 'none',
                     'eyes': [
                         {'c': (413, 140), 'r': (38, 50)},
                         {'c': (503, 135), 'r': (21, 45)},
                     ]},
            'mouth': {'box': (452, 190, 52, 24), 'pivot': (478, 202),
                      'skin_probe': [(465, 186), (458, 176)],
                      'rounds': mouth_round(
                          {'open': {'c': (735, 430), 'r': (42, 42)}},
                          0.35, [(690, 400), (650, 440)], oh_from='open')},
        }),
    'blobzo': cast(
        (74, 36, 756, 1187),
        [
            {'id': 'head', 'priority': 80, 'pivot': (420, 352),
             'poly': poly((285, 25), (575, 25), (575, 320), (490, 342),
                          (360, 342), (285, 320)),
             'erase': [poly((396, 252), (506, 252), (506, 288),
                            (396, 288))]},
            {'id': 'armBackLower', 'priority': 70, 'pivot': (262, 598),
             'poly': poly((205, 585), (320, 585), (300, 680), (284, 760),
                          (270, 825), (65, 825), (70, 700), (150, 650)),
             'bleed': 8},
            {'id': 'armBackUpper', 'priority': 65, 'pivot': (305, 420),
             'poly': poly((250, 385), (348, 385), (348, 500), (322, 598),
                          (205, 598), (228, 480))},
            {'id': 'armFrontLower', 'priority': 70, 'pivot': (592, 604),
             'poly': poly((562, 592), (622, 592), (660, 645), (765, 680),
                          (765, 785), (640, 785), (600, 725), (568, 680)),
             'bleed': 8},
            {'id': 'armFrontUpper', 'priority': 65, 'pivot': (530, 430),
             'poly': poly((505, 392), (572, 405), (608, 505), (622, 604),
                          (562, 604), (552, 520), (528, 460))},
            {'id': 'torso', 'priority': 50, 'pivot': (440, 715),
             'poly': poly((240, 340), (600, 340), (566, 480), (560, 720),
                          (320, 720), (346, 480)),
             'bleed': 10, 'under': ['head'], 'under_pad': 4,
             'under_clip': poly((340, 310), (500, 310), (500, 390),
                                (340, 390)),
             'fill': [poly((300, 390), (350, 390), (350, 500), (330, 600),
                           (318, 600), (320, 480)),
                      poly((505, 395), (545, 405), (560, 520), (560, 604),
                           (548, 604), (528, 470))]},
            {'id': 'hips', 'priority': 40, 'pivot': (440, 700),
             'poly': poly((290, 680), (600, 680), (625, 1195),
                          (205, 1195))},
        ],
        {
            'eyes': {'box': (390, 138, 145, 95), 'pivot': (462, 186),
                     'lid_probe': [(450, 245), (370, 215)],
                     'eyes': [
                         {'c': (424, 188), 'r': (30, 42)},
                         {'c': (500, 183), 'r': (28, 42)},
                     ]},
            'mouth': {'box': (396, 252, 110, 34), 'pivot': (451, 269),
                      'skin_probe': [(450, 245), (370, 215)],
                      'rounds': mouth_round(
                          {'open': {'c': (725, 437), 'r': (70, 48)},
                           'oh': {'c': (1208, 425), 'r': (30, 50)}},
                          0.76, [(640, 380), (800, 500)])},
        }),
    'nyx': cast(
        (128, 37, 686, 1200),
        [
            {'id': 'head', 'priority': 80, 'pivot': (440, 196),
             'poly': poly((345, 25), (535, 25), (535, 170), (505, 192),
                          (470, 202), (440, 198), (410, 186), (375, 178),
                          (345, 170))},
            {'id': 'armBackLower', 'priority': 70, 'pivot': (282, 405),
             'poly': poly((250, 395), (325, 395), (300, 470), (286, 560),
                          (284, 640), (268, 676), (196, 676), (200, 560),
                          (225, 470)),
             'bleed': 8},
            {'id': 'armBackUpper', 'priority': 65, 'pivot': (310, 240),
             'poly': poly((282, 200), (352, 212), (345, 300), (322, 410),
                          (252, 410), (268, 300))},
            {'id': 'armFrontLower', 'priority': 70, 'pivot': (545, 405),
             'poly': poly((512, 395), (578, 395), (606, 480), (642, 535),
                          (698, 595), (698, 655), (606, 655), (594, 565),
                          (550, 505), (528, 450)),
             'bleed': 8},
            {'id': 'armFrontUpper', 'priority': 65, 'pivot': (522, 258),
             'poly': poly((508, 232), (545, 245), (562, 330), (574, 405),
                          (520, 410), (512, 330))},
            {'id': 'torso', 'priority': 50, 'pivot': (420, 520),
             'poly': poly((262, 182), (548, 182), (566, 330), (545, 530),
                          (295, 530), (284, 330)),
             'bleed': 10, 'under': ['head'], 'under_pad': 4,
             'under_clip': poly((375, 165), (505, 165), (505, 235),
                                (375, 235)),
             'fill': [poly((300, 300), (320, 300), (318, 400), (306, 400)),
                      poly((512, 250), (540, 254), (548, 400), (538, 520),
                           (522, 520), (514, 400))]},
            {'id': 'hips', 'priority': 40, 'pivot': (420, 515),
             'poly': poly((285, 495), (560, 495), (600, 1216), (100, 1216),
                          (100, 700))},
        ],
        {
            'eyes': {'box': (414, 102, 98, 30), 'pivot': (462, 118),
                     'lid_probe': [(438, 140), (452, 96)],
                     'eyes': [
                         {'c': (440, 116), 'r': (14, 9)},
                         {'c': (501, 120), 'r': (7, 9)},
                     ]},
            'mouth': {'box': (448, 166, 56, 20), 'pivot': (476, 176),
                      'skin_probe': [(440, 160), (425, 150)],
                      'rounds': mouth_round(
                          {'open': {'paint': (11, 8)},
                           'oh': {'c': (1212, 382), 'r': (34, 28)}},
                          0.46, [(1150, 400), (1120, 345)])},
        }),
    'albina': cast(
        (45, 42, 775, 1182),
        [
            {'id': 'head', 'priority': 80, 'pivot': (450, 285),
             'poly': poly((352, 38), (668, 38), (668, 262), (565, 268),
                          (520, 280), (470, 290), (420, 284), (372, 250),
                          (352, 200))},
            {'id': 'armBackLower', 'priority': 70, 'pivot': (255, 575),
             'poly': poly((205, 560), (308, 560), (302, 640), (286, 700),
                          (252, 775), (178, 775), (188, 650)),
             'bleed': 8},
            {'id': 'armBackUpper', 'priority': 65, 'pivot': (268, 412),
             'poly': poly((218, 398), (300, 408), (306, 500), (302, 578),
                          (210, 578), (214, 480))},
            {'id': 'armFrontLower', 'priority': 70, 'pivot': (640, 560),
             'poly': poly((598, 545), (690, 538), (722, 578), (782, 638),
                          (782, 735), (648, 735), (638, 640), (608, 600)),
             'bleed': 8},
            {'id': 'armFrontUpper', 'priority': 65, 'pivot': (612, 448),
             'poly': poly((600, 430), (648, 440), (668, 500), (684, 556),
                          (608, 574), (600, 500))},
            {'id': 'torso', 'priority': 50, 'pivot': (460, 580),
             'poly': poly((282, 258), (626, 258), (646, 450), (624, 600),
                          (326, 600), (298, 450)),
             'bleed': 10, 'under': ['head'], 'under_pad': 4,
             'under_clip': poly((372, 238), (566, 238), (566, 320),
                                (372, 320)),
             'fill': [poly((292, 420), (312, 420), (312, 578), (296, 578)),
                      poly((598, 450), (612, 450), (612, 578), (600, 578))]},
            {'id': 'hips', 'priority': 40, 'pivot': (460, 580),
             'poly': poly((262, 560), (640, 560), (705, 1192), (36, 1192),
                          (36, 950), (232, 900))},
        ],
        {
            'eyes': {'box': (450, 141, 50, 33), 'pivot': (474, 157),
                     'lid_probe': [(466, 141), (475, 140)],
                     'iris': {'from': (234, 213, 117), 'to': (228, 150, 176)},
                     'eyes': [
                         {'c': (474, 157), 'r': (21, 12)},
                     ]},
            'mouth': {'box': (440, 198, 235, 46), 'pivot': (557, 221),
                      'skin_probe': [(560, 192), (600, 200)],
                      'rounds': mouth_round(
                          {'open': {'c': (755, 365), 'r': (155, 62),
                                    'offset': (-39, 55)}},
                          0.9, [(790, 262), (700, 262)], oh_from='open')},
        }),
    'siobhan': cast(
        (184, 14, 675, 1211),
        [
            {'id': 'head', 'priority': 80, 'pivot': (455, 255),
             'poly': poly((250, 0), (600, 0), (600, 190), (545, 240),
                          (535, 290), (500, 292), (490, 258), (455, 252),
                          (420, 258), (385, 262), (360, 275), (345, 300),
                          (320, 335), (250, 340)),
             'erase': [poly((443, 210), (470, 221), (500, 229), (519, 225),
                            (520, 238), (495, 241), (465, 233),
                            (443, 223))]},
            {'id': 'armBackLower', 'priority': 70, 'pivot': (283, 500),
             'poly': poly((245, 490), (325, 490), (300, 560), (285, 620),
                          (282, 715), (178, 715), (185, 620), (228, 560)),
             'bleed': 8},
            {'id': 'armBackUpper', 'priority': 65, 'pivot': (315, 330),
             'poly': poly((290, 295), (345, 300), (345, 400), (318, 505),
                          (250, 505), (272, 400), (268, 330))},
            {'id': 'armFrontLower', 'priority': 70, 'pivot': (560, 500),
             'poly': poly((530, 495), (592, 490), (612, 540), (662, 580),
                          (695, 625), (695, 685), (586, 685), (586, 600),
                          (560, 550), (548, 525)),
             'bleed': 8},
            {'id': 'armFrontUpper', 'priority': 65, 'pivot': (525, 335),
             'poly': poly((500, 300), (552, 320), (560, 410), (590, 500),
                          (535, 505), (520, 410), (505, 360))},
            {'id': 'torso', 'priority': 50, 'pivot': (440, 500),
             'poly': poly((250, 250), (600, 250), (560, 400), (545, 505),
                          (320, 505), (335, 400), (290, 300)),
             'bleed': 10, 'under': ['head'], 'under_pad': 4,
             'under_clips': [poly((370, 230), (545, 230), (545, 300),
                                  (370, 300)),
                             poly((250, 260), (375, 260), (375, 345),
                                  (250, 345))],
             'fill': [poly((330, 300), (348, 300), (348, 420), (336, 420)),
                      poly((498, 320), (515, 320), (520, 420), (508, 420))]},
            {'id': 'hips', 'priority': 40, 'pivot': (440, 500),
             'poly': poly((300, 490), (560, 490), (600, 600), (600, 1216),
                          (230, 1216), (285, 720), (305, 600))},
        ],
        {
            'eyes': {'box': (415, 155, 95, 35), 'pivot': (465, 172),
                     'lid_probe': [(462, 176), (472, 160)],
                     'eyes': [
                         {'c': (437, 172), 'r': (17, 12)},
                         {'c': (494, 171), 'r': (7, 11)},
                     ]},
            'mouth': {'box': (443, 208, 80, 34), 'pivot': (483, 225),
                      'skin_probe': [(470, 242), (440, 210)],
                      'rounds': mouth_round(
                          {'open': {'c': (761, 453), 'r': (36, 32)}},
                          0.52, [(715, 420), (745, 500)], oh_from='open')},
        }),
})


def load(path: str) -> np.ndarray:
    return np.asarray(Image.open(path).convert('RGB')).astype(np.float32)


def background(rgb: np.ndarray) -> np.ndarray:
    edge = np.concatenate([rgb[0], rgb[-1], rgb[:, 0], rgb[:, -1]])
    return np.median(edge, axis=0)


def figure_alpha(rgb: np.ndarray, bg: np.ndarray):
    """Flood the grey background from the corners; feather the figure's edge."""
    dist = np.abs(rgb - bg).sum(axis=2)
    seed = Image.fromarray(np.where(dist > 30, 255, 0).astype(np.uint8)).copy()
    h, w = dist.shape
    for corner in [(0, 0), (w - 1, 0), (0, h - 1), (w - 1, h - 1)]:
        if seed.getpixel(corner) == 0:
            ImageDraw.floodfill(seed, corner, 128)
    outside = np.asarray(seed) == 128
    inside = ~outside
    near_edge = np.asarray(
        Image.fromarray((outside * 255).astype(np.uint8)).filter(
            ImageFilter.MaxFilter(5))) > 0
    alpha = np.where(inside, 1.0, 0.0)
    soft = np.clip((dist - 10) / 50, 0, 1)
    alpha = np.where(near_edge & inside, np.maximum(soft, 0.35), alpha)
    alpha = np.asarray(
        Image.fromarray((alpha * 255).astype(np.uint8)).filter(
            ImageFilter.GaussianBlur(0.6))).astype(np.float32) / 255
    alpha = np.where(inside, alpha, 0)
    a = np.maximum(alpha, 1e-3)[..., None]
    unmixed = np.clip((rgb - (1 - a) * bg) / a, 0, 255)
    rgb = np.where((alpha < 0.98)[..., None] & inside[..., None], unmixed, rgb)
    return rgb, alpha, inside


def polygon_mask(shape, points) -> np.ndarray:
    img = Image.new('L', (shape[1], shape[0]), 0)
    ImageDraw.Draw(img).polygon(points, fill=255)
    return np.asarray(img) > 0


def dilate(mask: np.ndarray, px: int) -> np.ndarray:
    if px <= 0:
        return mask
    img = Image.fromarray((mask * 255).astype(np.uint8))
    size = 2 * px + 1
    return np.asarray(img.filter(ImageFilter.MaxFilter(size))) > 0


def glove_key(rgb: np.ndarray) -> np.ndarray:
    r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
    yellow = (r > 150) & (g > 110) & (b < 110) & (r - b > 90)
    core = dilate(yellow, 2)
    return dilate(core, 9)


def inpaint(rgb: np.ndarray, known: np.ndarray, hole: np.ndarray) -> np.ndarray:
    """Fill `hole` by repeatedly averaging the known neighbours."""
    out = rgb.copy()
    todo_all = hole & ~known
    if not todo_all.any():
        return out
    ys, xs = np.where(todo_all)
    pad = 40
    y0, y1 = max(0, ys.min() - pad), min(hole.shape[0], ys.max() + pad + 1)
    x0, x1 = max(0, xs.min() - pad), min(hole.shape[1], xs.max() + pad + 1)
    sub = out[y0:y1, x0:x1].copy()
    have = known[y0:y1, x0:x1].copy()
    todo = todo_all[y0:y1, x0:x1].copy()
    for _ in range(400):
        if not todo.any():
            break
        acc = np.zeros_like(sub)
        cnt = np.zeros(have.shape, np.float32)
        for dy, dx in [(-1, 0), (1, 0), (0, -1), (0, 1),
                       (-1, -1), (1, 1), (-1, 1), (1, -1)]:
            k = np.roll(np.roll(have, dy, 0), dx, 1)
            v = np.roll(np.roll(sub, dy, 0), dx, 1)
            acc += v * k[..., None]
            cnt += k
        grow = todo & (cnt > 0)
        sub[grow] = acc[grow] / cnt[grow][..., None]
        have |= grow
        todo &= ~grow
    out[y0:y1, x0:x1] = sub
    return out


def claim(rgb, inside, spec):
    parts = sorted(spec['parts'], key=lambda p: -p['priority'])
    owner = np.full(inside.shape, -1, np.int32)
    gloves = glove_key(rgb) if any(p.get('key') for p in parts) else None
    for index, part in enumerate(parts):
        region = polygon_mask(inside.shape, part['poly']) & inside
        if part.get('key') == 'glove':
            region &= gloves
        owner[region & (owner < 0)] = index
    loose = inside & (owner < 0)
    for _ in range(200):
        if not loose.any():
            break
        for dy, dx in [(-1, 0), (1, 0), (0, -1), (0, 1)]:
            moved = np.roll(np.roll(owner, dy, 0), dx, 1)
            take = loose & (moved >= 0)
            owner[take] = moved[take]
            loose = inside & (owner < 0)
    return parts, owner


def extend_up(rgb, alpha, mask, top_y):
    """Grow a thigh up to the hip by repeating its top band of rows."""
    rows = np.where(mask.any(axis=1))[0]
    if len(rows) == 0:
        return rgb, alpha, mask
    first = rows[0]
    band = 24
    rgb, alpha, mask = rgb.copy(), alpha.copy(), mask.copy()
    src_rows = range(first + 6, first + 6 + band)
    for y in range(first + 5, top_y - 1, -1):
        sy = src_rows[(first + 5 - y) % band]
        cols = mask[sy]
        rgb[y, cols] = rgb[sy, cols]
        alpha[y, cols] = np.maximum(alpha[y, cols], alpha[sy, cols])
        mask[y] |= cols
    return rgb, alpha, mask


def save_part(rgb, alpha, mask, out: Path, name: str):
    ys, xs = np.where(mask & (alpha > 0.01))
    x0, y0 = max(0, xs.min() - 2), max(0, ys.min() - 2)
    x1, y1 = min(mask.shape[1], xs.max() + 3), min(mask.shape[0], ys.max() + 3)
    a = np.where(mask, alpha, 0)[y0:y1, x0:x1]
    c = rgb[y0:y1, x0:x1]
    rgba = np.dstack([c, a * 255]).clip(0, 255).astype(np.uint8)
    img = Image.fromarray(rgba, 'RGBA')
    w = max(1, round(img.width * OUT_SCALE))
    h = max(1, round(img.height * OUT_SCALE))
    img = img.resize((w, h), Image.LANCZOS)
    img.save(out / (name + '.webp'), 'WEBP', quality=WEBP_QUALITY,
             alpha_quality=90, method=6)
    return {'file': name + '.webp', 'sheet': [w, h],
            'src_box': [int(x0), int(y0), int(x1 - x0), int(y1 - y0)]}


def ellipse_mask(shape, c, r, feather=3.0):
    yy, xx = np.mgrid[0:shape[0], 0:shape[1]]
    d = np.sqrt(((xx - c[0]) / r[0]) ** 2 + ((yy - c[1]) / r[1]) ** 2)
    edge = feather / max(r)
    return np.clip((1 - d) / edge, 0, 1)


def mean_at(rgb, points, radius=4):
    vals = [rgb[y - radius:y + radius, x - radius:x + radius].reshape(-1, 3)
            for x, y in points]
    return np.median(np.concatenate(vals), axis=0)


def recolor_lips(raw, crop, sheet_lip, apose_lip):
    """Repaint the sheet's lipstick in the A-pose's lip colour, keeping its shading."""
    dist = np.abs(raw - sheet_lip).sum(axis=2, keepdims=True)
    weight = np.clip((120 - dist) / 50, 0, 1)
    target = apose_lip + (raw - sheet_lip) * 0.35
    return np.clip(crop * (1 - weight) + target * weight, 0, 255)


def repaint_ink_lips(rgb, spec, lipstick):
    """Repaint a lip the A-pose painted solid black in the character's own
    lipstick (the A-pose's other lip), keeping a 1px ink rim round it."""
    region = polygon_mask(rgb.shape[:2], spec['poly'])
    dark = rgb.sum(axis=2) < spec.get('dark_max', 240)
    fill = region & ~dilate(~dark, 1)
    ys = np.where(fill)[0]
    if not len(ys):
        return rgb
    t = (ys - ys.min()) / max(1, ys.max() - ys.min())
    shade = spec.get('tone', 0.8) * (1 - spec.get('top_dark', 0.3) * (1 - t))
    paint = np.zeros_like(rgb)
    paint[fill] = lipstick[None] * shade[:, None]
    paint = np.asarray(Image.fromarray(paint.clip(0, 255).astype(np.uint8))
                       .filter(ImageFilter.MaxFilter(3))).astype(np.float32)
    paint[fill] = lipstick[None] * shade[:, None]
    soft = np.asarray(Image.fromarray((fill * 255).astype(np.uint8)).filter(
        ImageFilter.GaussianBlur(0.6))).astype(np.float32) / 255
    soft = np.maximum(soft, fill * 0.85)[..., None]
    return rgb * (1 - soft) + paint * soft


def recolor_iris(rgb, e):
    """Repaint an A-pose iris painted off-model in the character's own eye
    colour, keeping its shading and ink (Albina's yellow eye is pink)."""
    spec = e['iris']
    near = np.zeros(rgb.shape[:2], np.float32)
    for eye in e['eyes']:
        near = np.maximum(near, ellipse_mask(rgb.shape[:2], eye['c'],
                                             eye['r'], 2.0))
    src = np.array(spec['from'], np.float32)
    dst = np.array(spec['to'], np.float32)
    r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
    hue = np.clip((np.minimum(r - b, g - b) - 25) / 30, 0, 1)
    lum = rgb @ np.array([0.299, 0.587, 0.114], np.float32)
    ref = float(src @ np.array([0.299, 0.587, 0.114], np.float32))
    paint = dst[None, None] * (lum / ref)[..., None]
    weight = (hue * near)[..., None]
    return np.clip(rgb * (1 - weight) + paint * weight, 0, 255)


def brow_dip(rgb, e, ink):
    """A blink for eyes hidden behind sunglasses: the brows dip to the rims."""
    skin = mean_at(rgb, e['lid_probe'], 3)
    canvas = rgb.copy()
    for spot in e.get('erase', []):
        region = ellipse_mask(rgb.shape[:2], spot['c'], spot['r'], 2.0)
        canvas = canvas * (1 - region[..., None]) + skin * region[..., None]
    img = Image.fromarray(canvas.clip(0, 255).astype(np.uint8))
    draw = ImageDraw.Draw(img)
    for brow in e['brows']:
        draw.line(brow['line'], fill=tuple(int(v) for v in ink),
                  width=brow['width'], joint='curve')
    return np.asarray(img).astype(np.float32)


def sheet_mouth(rgb, alpha, m, sheet, sheet_skin_probe, cell, k, centre, out,
                name):
    """A sheet's mouth cell, skin-matched to the A-pose, over its mouth."""
    shape = alpha.shape
    cx, cy = centre
    shift = mean_at(rgb, m['skin_probe']) - mean_at(sheet, sheet_skin_probe)
    sx, sy = cell['c']
    rx, ry = cell['r']
    crop = sheet[sy - ry:sy + ry, sx - rx:sx + rx]
    lum = crop.mean(axis=2, keepdims=True)
    skinlike = np.clip((lum - 90) / 60, 0, 1)
    raw = crop
    crop = np.clip(crop + shift * skinlike, 0, 255)
    if m.get('lips'):
        crop = recolor_lips(raw, crop, mean_at(sheet, m['lips']['sheet']),
                            mean_at(rgb, m['lips']['apose']))
    img = Image.fromarray(crop.astype(np.uint8))
    img = img.resize((max(1, round(img.width * k)),
                      max(1, round(img.height * k))), Image.LANCZOS)
    patch = np.asarray(img).astype(np.float32)
    canvas = rgb.copy()
    ph, pw = patch.shape[:2]
    ox, oy = int(round(cx - pw / 2)), int(round(cy - ph / 2))
    canvas[oy:oy + ph, ox:ox + pw] = patch
    a = ellipse_mask(shape, (cx, cy), (pw / 2 - 1, ph / 2 - 1), 7)
    return save_part(canvas, a * alpha, a > 0, out, name)


def painted_mouth(rgb, alpha, r, centre, out, name):
    """An open mouth painted in ink, throat and tongue, for a sheet whose talk
    cell came back closed (Nyx's ah)."""
    cx, cy = centre
    rx, ry = r
    img = Image.fromarray(rgb.clip(0, 255).astype(np.uint8))
    draw = ImageDraw.Draw(img)
    box = [cx - rx, cy - ry, cx + rx, cy + ry]
    draw.ellipse(box, fill=(70, 22, 34), outline=(18, 12, 16), width=3)
    draw.chord([cx - rx * 0.7, cy, cx + rx * 0.7, cy + ry * 0.95], 0, 180,
               fill=(196, 92, 112))
    for side in (-1, 1):
        fx = cx + side * rx * 0.45
        draw.polygon([(fx - 3, cy - ry + 3), (fx + 3, cy - ry + 3),
                      (fx, cy - ry * 0.25)], fill=(246, 240, 232))
    canvas = np.asarray(img).astype(np.float32)
    a = ellipse_mask(alpha.shape, (cx, cy), (rx + 3, ry + 3), 3)
    return save_part(canvas, a * alpha, a > 0, out, name)


def face_parts(rgb, alpha, spec, heads_path, heads_round, out,
               oh_sheet_path=None):
    face = spec['face']
    made = {}
    shape = alpha.shape

    m = dict(face['mouth'])
    rounds = m['rounds']
    m.update(rounds.get(heads_round) or rounds[spec['heads_round']])
    bx, by, bw, bh = m['box']
    cx, cy = bx + bw / 2, by + bh / 2
    rest_alpha = ellipse_mask(shape, (cx, cy), (bw / 2, bh / 2), 6)
    rest_rgb = rgb
    if m.get('ink_lips'):
        rest_rgb = repaint_ink_lips(rgb, m['ink_lips'],
                                    mean_at(rgb, m['lips']['apose']))
    made['mouth-rest'] = save_part(
        rest_rgb, rest_alpha * alpha, rest_alpha > 0, out, 'mouth-rest')
    if heads_path:
        sheet = load(heads_path)
        for state, cell in m['sheet'].items():
            if 'paint' in cell:
                made['mouth-' + state] = painted_mouth(
                    rgb, alpha, cell['paint'], (cx, cy), out,
                    'mouth-' + state)
                continue
            dx, dy = cell.get('offset', (0, 0))
            made['mouth-' + state] = sheet_mouth(
                rgb, alpha, m, sheet, m['sheet_skin_probe'], cell,
                m['sheet_scale'], (cx + dx, cy + dy), out, 'mouth-' + state)
        oh_cell = m.get('oh_sheet')
        if oh_sheet_path and oh_cell:
            made['mouth-oh'] = sheet_mouth(
                rgb, alpha, m, load(oh_sheet_path), oh_cell['sheet_skin_probe'],
                oh_cell, oh_cell['sheet_scale'], (cx, cy), out, 'mouth-oh')
        elif m.get('oh_from'):
            src = made['mouth-' + m['oh_from']]
            img = Image.open(out / src['file'])
            w, h = img.size
            narrow = img.resize((max(1, round(w * 0.62)), h), Image.LANCZOS)
            narrow.save(out / 'mouth-oh.webp', 'WEBP', quality=WEBP_QUALITY,
                        alpha_quality=90, method=6)
            sb = src['src_box']
            nw = sb[2] * 0.62
            made['mouth-oh'] = {
                'file': 'mouth-oh.webp', 'sheet': list(narrow.size),
                'src_box': [sb[0] + (sb[2] - nw) / 2, sb[1], nw, sb[3]]}

    e = face['eyes']
    ex, ey, ew, eh = e['box']
    box_mask = np.zeros(shape, bool)
    box_mask[ey:ey + eh, ex:ex + ew] = True
    open_alpha = np.zeros(shape, np.float32)
    for eye in e['eyes']:
        r = (eye['r'][0] + 4, eye['r'][1] + 4)
        open_alpha = np.maximum(open_alpha, ellipse_mask(shape, eye['c'], r, 4))
    made['eyes-open'] = save_part(
        rgb, open_alpha * alpha, open_alpha > 0, out, 'eyes-open')

    ink = np.array([24, 16, 22], np.float32)
    if e.get('blink') == 'none':
        made['eyes-blink'] = save_part(
            rgb, open_alpha * alpha, open_alpha > 0, out, 'eyes-blink')
        return made
    if e.get('blink') == 'brow':
        made['eyes-blink'] = save_part(
            brow_dip(rgb, e, ink), open_alpha * alpha, open_alpha > 0, out,
            'eyes-blink')
        return made
    blink = rgb.copy()
    lid = mean_at(rgb, e.get('lid_probe') or
                  [(eye['c'][0], eye['c'][1] - eye['r'][1] - 6)
                   for eye in e['eyes']], 3)
    canvas = Image.fromarray(blink.astype(np.uint8))
    draw = ImageDraw.Draw(canvas)
    for eye in e['eyes']:
        x, y = eye.get('lid_c', eye['c'])
        rx, ry = eye.get('lid_r', eye['r'])
        region = ellipse_mask(shape, (x, y), (rx, ry), 1.5)
        eye_lid = lid
        if eye.get('lid_probe'):
            eye_lid = mean_at(rgb, eye['lid_probe'], 3)
        if eye.get('lid_tint'):
            tint = eye['lid_tint']
            eye_lid = (eye_lid * (1 - tint['k'])
                       + mean_at(rgb, tint['probe'], 3) * tint['k'])
        b = np.asarray(canvas).astype(np.float32)
        b = b * (1 - region[..., None]) + eye_lid * region[..., None]
        canvas = Image.fromarray(b.clip(0, 255).astype(np.uint8))
        draw = ImageDraw.Draw(canvas)
        width = max(3, round(ry / 4))
        draw.arc([x - rx, y - ry * 0.9, x + rx, y + ry * 0.55], 15, 165,
                 fill=tuple(int(v) for v in ink), width=width)
        if not eye.get('lens'):
            draw.line([(x + rx * 0.85, y + ry * 0.05),
                       (x + rx * 1.25, y - ry * 0.35)],
                      fill=tuple(int(v) for v in ink), width=width)
    blink = np.asarray(canvas).astype(np.float32)
    made['eyes-blink'] = save_part(
        blink, open_alpha * alpha, open_alpha > 0, out, 'eyes-blink')
    return made


def cut(character: str, apose: str, heads: str | None, out: Path,
        heads_round: str = 'r2', oh_sheet: str | None = None):
    spec = CHARACTERS[character]
    rgb = load(apose)
    if spec['face']['eyes'].get('iris'):
        rgb = recolor_iris(rgb, spec['face']['eyes'])
    bg = background(rgb)
    rgb, alpha, inside = figure_alpha(rgb, bg)
    parts, owner = claim(rgb, inside, spec)
    index = {p['id']: i for i, p in enumerate(parts)}
    out.mkdir(parents=True, exist_ok=True)
    made = {}
    for i, part in enumerate(parts):
        own = owner == i
        mask = own | (dilate(own, OVERLAP) & inside)
        prgb, palpha = rgb, alpha
        parent = spec['parents'].get(part['id'])
        if part.get('bleed') and parent in index:
            grow = dilate(own, part['bleed']) & (owner == index[parent])
            mask = mask | grow
        hole = np.zeros_like(mask)
        if part.get('under'):
            region = polygon_mask(inside.shape, part['poly']) & inside
            clips = part.get('under_clips') or (
                [part['under_clip']] if part.get('under_clip') else [])
            if clips:
                clip = np.zeros_like(region)
                for shape in clips:
                    clip |= polygon_mask(inside.shape, shape)
                region &= clip
            covered = np.zeros_like(mask)
            for other in part['under']:
                covered |= owner == index[other]
            hole |= dilate(covered, part.get('under_pad', 0)) & region
        for shape in part.get('fill', []):
            hole |= polygon_mask(inside.shape, shape) & inside & ~own
        for shape in part.get('erase', []):
            hole |= polygon_mask(inside.shape, shape) & own
        if hole.any():
            keep = own & ~hole
            prgb = inpaint(rgb, keep, hole)
            mask = mask | hole
            palpha = np.where(hole, np.maximum(alpha, 1.0 * inside), alpha)
        if part.get('extend_up'):
            prgb, palpha, mask = extend_up(prgb, palpha, mask,
                                           part['extend_up'])
        made[part['id']] = save_part(prgb, palpha, mask, out, part['id'])
        made[part['id']]['pivot_px'] = part['pivot']
    made.update(face_parts(rgb, alpha, spec, heads, heads_round, out,
                           oh_sheet))
    made['eyes-open']['pivot_px'] = spec['face']['eyes']['pivot']
    made['mouth-rest']['pivot_px'] = spec['face']['mouth']['pivot']
    return spec, made


def to_rig(spec, x, y):
    s = spec['scale']
    ax, ay = spec['anchor']
    rx, ry = spec['rig_anchor']
    return (rx + (x - ax) * s, ry + (y - ay) * s)


def r2(v: float) -> float:
    return round(v * 100) / 100


def emit_ts(character: str, spec, made) -> str:
    def box(entry):
        x, y, w, h = entry['src_box']
        x0, y0 = to_rig(spec, x, y)
        return [r2(x0), r2(y0), r2(w * spec['scale']), r2(h * spec['scale'])]

    lines = []
    for part in spec['parts']:
        entry = made[part['id']]
        px, py = to_rig(spec, *part['pivot'])
        lines.append(
            f"  {part['id']}: cut({json.dumps(entry['sheet'])}, "
            f"{json.dumps(box(entry))}, [{r2(px)}, {r2(py)}]),")
    for channel, states, pivot in [
            ('eyes', ['open', 'blink'], spec['face']['eyes']['pivot']),
            ('mouth', ['rest', 'open', 'oh'], spec['face']['mouth']['pivot'])]:
        px, py = to_rig(spec, *pivot)
        inner = ', '.join(
            f"{s}: state({json.dumps(made[channel + '-' + s]['sheet'])}, "
            f"{json.dumps(box(made[channel + '-' + s]))})"
            for s in states if channel + '-' + s in made)
        lines.append(f"  {channel}: swap([{r2(px)}, {r2(py)}], {{ {inner} }}),")
    for merged in spec['merged']:
        lines.append(f'  {merged}: MERGED,')
    if spec.get('cast'):
        f = spec['frame']
        lines.insert(0, f"// frame: {{ w: {f['w']}, h: {f['h']}, "
                        f"ground: {f['ground']} }}")
    return '\n'.join(lines)


def main(argv=None) -> int:
    parser = argparse.ArgumentParser(description=__doc__.split('\n\n')[0])
    parser.add_argument('character', choices=sorted(CHARACTERS))
    parser.add_argument('--apose', required=True, help='A-pose source image')
    parser.add_argument('--heads', help='talk/blink head sheet image')
    parser.add_argument('--heads-round', choices=['r1', 'r2'], default='r2',
                        help='which head sheet round --heads is (cell layout);'
                        ' the cast have only their own r1 sheets')
    parser.add_argument('--oh-sheet',
                        help="Norb's blink sheet: its startled oh cell"
                        ' replaces the narrowed open mouth')
    parser.add_argument('--out', required=True, help='output directory')
    parser.add_argument('--emit-ts', action='store_true',
                        help='print the leadRigs.ts painted-part block')
    args = parser.parse_args(argv)
    out = Path(args.out)
    if args.oh_sheet and not CHARACTERS[args.character]['face']['mouth'].get(
            'oh_sheet'):
        parser.error(args.character + ' has no oh_sheet cell')
    spec, made = cut(args.character, args.apose, args.heads, out,
                     args.heads_round, args.oh_sheet)
    total = sum((out / m['file']).stat().st_size for m in made.values())
    print(f'{args.character}: {len(made)} files, {total / 1024:.0f} KB',
          file=sys.stderr)
    if args.emit_ts:
        print(emit_ts(args.character, spec, made))
    return 0


if __name__ == '__main__':
    sys.exit(main())
