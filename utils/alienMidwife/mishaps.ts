// What goes wrong elsewhere. Steps are sixteenths, so that even a shelf comes down in time.
import type { Gag } from '../organicOrchestra/gags'

const gag = (
  id: string,
  tags: string,
  size: number,
  beats: Gag['beats'],
  hush?: Gag['hush'],
): Gag => ({
  id,
  tags: tags.split(' '),
  size,
  beats,
  ...(hush ? { hush } : {}),
})
export const MISHAPS: readonly Gag[] = [
  // Behind the furniture. Whoever went in there sounds pleased at the end (foley.ts sees to it).
  gag('china-cupboard', 'hide', 0.6, [
    ['plate', 0, 0.5],
    ['plate', 3, 0.65],
    ['plate', 5, 0.8],
    ['crockery', 6, 1],
    ['last-tinkle', 24, 0.9],
  ]),
  gag('saucepans', 'hide', 0.5, [
    ['clank', 0, 0.5],
    ['pans', 2, 0.9],
    ['lid-spin', 8, 0.8],
  ]),
  gag('one-glass-at-a-time', 'hide', 0.4, [
    ['glass', 0, 0.4],
    ['glass', 6, 0.6],
    ['glass', 10, 0.8],
    ['glass', 12, 1],
    ['last-tinkle', 22, 1],
  ]),
  gag('everything-on-the-shelf', 'hide', 0.8, [
    ['creak', 0, 0.8],
    ['timber', 6, 1],
    ['crockery', 9, 1],
    ['toolbox', 12, 0.8],
    ['last-tinkle', 30, 1],
  ]),
  gag('somebody-lives-there', 'hide', 0.3, [
    ['tile', 0, 0.8],
    ['tile', 2, 0.8],
    ['dad-hm', 6, 0.7],
    ['plate', 10, 1],
    ['mum-gasp', 12, 0.4],
  ]),
  gag('clock-repair', 'hide', 0.5, [
    ['boing', 0, 0.8],
    ['spill', 3, 0.9],
    ['cuckoo', 14, 0.8],
  ]),
  gag('wrong-cupboard', 'hide', 0.4, [
    ['scamper', 0, 0.8],
    ['skid', 6, 0.9],
    ['thud', 9, 0.7],
    ['scamper', 16, 0.8],
    ['plate', 22, 0.9],
  ]),
  gag('stacked-too-high', 'hide', 0.7, [
    ['tile', 0, 0.4],
    ['tile', 2, 0.5],
    ['tile', 4, 0.6],
    ['tile', 5, 0.7],
    ['tile', 6, 0.8],
    ['crockery', 8, 1.1],
    ['lid-spin', 14, 0.7],
  ]),
  // While they are at large, from anywhere but here.
  gag('one-plate', 'riot', 0.1, [['plate', 0, 0.8]]),
  gag('one-window', 'riot', 0.15, [['glass', 0, 0.8]]),
  gag('a-tray', 'riot', 0.15, [['clatter', 0, 0.9]]),
  gag('marbles', 'riot', 0.2, [['spill', 0, 0.9]]),
  gag('run-up-and-crash', 'riot', 0.4, [
    ['scamper', 0, 0.6],
    ['scamper', 4, 0.8],
    ['skid', 8, 0.9],
    ['pans', 11, 1],
  ]),
  gag(
    'piano',
    'riot',
    0.95,
    [
      ['creak', 0, 0.7],
      ['whistle-down', 4, 0.9],
      ['piano', 14, 1.1],
      ['chime', 30, 0.8, { note: 12 }],
    ],
    [13, 0.5],
  ),
  gag('bowling', 'riot', 0.7, [
    ['bowling', 0, 1],
    ['squeaker-laugh', 18, 0.7],
  ]),
  gag('till', 'riot', 0.5, [
    ['toolbox', 0, 0.8],
    ['register', 6, 1],
  ]),
  gag('goose', 'riot', 0.35, [
    ['pans', 0, 0.8],
    ['goose', 7, 1],
    ['goose', 10, 0.8],
  ]),
  gag('bicycle', 'riot', 0.4, [
    ['bicycle', 0, 0.9],
    ['skid', 6, 0.8],
    ['far-crash', 9, 1],
  ]),
  gag('dominoes', 'riot', 0.75, [
    ['timber', 0, 0.6],
    ['timber', 6, 0.75],
    ['timber', 11, 0.9],
    ['timber', 15, 1],
    ['far-crash', 18, 1.1],
    ['last-tinkle', 34, 1],
  ]),
  gag('fell-down-the-stairs', 'riot', 0.6, [
    ['thud', 0, 0.5],
    ['clatter', 2, 0.6],
    ['thud', 4, 0.6],
    ['clatter', 6, 0.7],
    ['thud', 8, 0.7],
    ['pans', 9, 1],
    ['honker-ouch', 14, 0.8],
  ]),
  gag('glass-door', 'riot', 0.55, [
    ['scamper', 0, 0.8],
    ['glass', 7, 1.2],
    ['whistler-whee', 9, 0.7],
  ]),
  gag('trolley', 'riot', 0.5, [
    ['bellows', 0, 0.4],
    ['spill', 2, 0.5],
    ['far-crash', 10, 1.1],
  ]),
  gag('lid', 'riot', 0.3, [['lid-spin', 0, 1]]),
  gag('all-the-spoons', 'riot', 0.45, [
    ['toolbox', 0, 1],
    ['last-tinkle', 9, 1],
    ['last-tinkle', 11, 0.9],
    ['last-tinkle', 16, 0.9],
  ]),
  // Any other day on this corridor.
  gag('trolley-far', 'corridor', 0.2, [
    ['spill', 0, 0.35],
    ['far-crash', 12, 0.5],
  ]),
  gag('goose-far', 'corridor', 0.1, [['goose', 0, 0.45]]),
  gag('page-dr', 'corridor', 0.1, [['skronk', 0, 0.35]]),
  gag('one-dish', 'corridor', 0.1, [
    ['plate', 0, 0.8],
    ['dad-hm', 6, 0.7],
  ]),
  gag('footsteps', 'corridor', 0.1, [
    ['tiptoe', 0, 0.4, { note: -5 }],
    ['tiptoe', 4, 0.4, { note: -7 }],
    ['tiptoe', 8, 0.4, { note: -5 }],
    ['tiptoe', 12, 0.4, { note: -7 }],
    ['whistle-down', 14, 0.35],
  ]),
  gag('somebody-else', 'corridor', 0.2, [
    ['mum-groan', 0, 0.35],
    ['mum-ahh', 10, 0.35],
    ['babies-all', 18, 0.3, { note: 0 }],
  ]),
  gag('lift', 'corridor', 0.1, [
    ['whirr', 0, 0.35],
    ['ding', 18, 0.4, { note: 7 }],
  ]),
  gag('cuckoo-far', 'corridor', 0.1, [['cuckoo', 0, 0.4]]),
  // Something in there, and it is not small.
  gag(
    'leviathan',
    'deep',
    1,
    [
      ['leviathan', 2, 1.1],
      ['footfall', 26, 0.8],
      ['footfall', 34, 1],
      ['drop-far', 44, 0.9, { note: 0 }],
    ],
    [0, 44],
  ),
  gag(
    'lodger',
    'deep',
    0.4,
    [
      ['footfall', 0, 0.5],
      ['tile', 6, 0.7],
      ['tile', 8, 0.7],
      ['tile', 10, 0.7],
      ['mum-hmph', 14, 0.5],
    ],
    [0, 16],
  ),
  gag(
    'furniture',
    'deep',
    0.5,
    [
      ['creak', 0, 0.8],
      ['timber', 6, 0.6],
      ['far-crash', 9, 0.8],
      ['tummy', 24, 0.9],
    ],
    [0, 14],
  ),
  gag(
    'cave',
    'deep',
    0.3,
    [
      ['drop-far', 0, 1, { note: 12 }],
      ['drop-far', 7, 0.7, { note: 7 }],
      ['drop-far', 16, 0.5, { note: 0 }],
      ['leviathan', 20, 0.45],
    ],
    [0, 20],
  ),
  gag(
    'telephone',
    'deep',
    0.3,
    [
      ['bicycle', 2, 0.6],
      ['bicycle', 12, 0.6],
      ['mum-chat', 24, 0.6],
    ],
    [0, 24],
  ),
]
