// Twelve authored late-season plots. Activation waits for the complete boss/bonus slice.
import type { PlotData } from './plots'

export const AUTUMN_PLOTS: readonly PlotData[] = [
  {
    "id": "orchard-walk",
    "name": "ORCHARD WALK",
    "intro": "WIND SOCKS SHOW THE NEXT GUST",
    "terrain": "autumn",
    "mask": [
      "###############",
      "#...???.???...#",
      "#.#?#?#?#?#?#.#",
      "#L?L?.?A?.?L?.#",
      "#?#?#?#?#?#?#?#",
      "#??.?L?.???.??#",
      "#?#?#?#C#?#?#?#",
      "#.???.???A???.#",
      "#?#?#?#?#?#?#?#",
      "#??L???.???L??#",
      "#.#?#?#?#?#?#.#",
      "#..??.???.??..#",
      "###############"
    ],
    "density": 0.4,
    "speed": 0.63,
    "grumps": {
      "gnat": 2,
      "thief": 1,
      "hopper": 1
    },
    "bell": [
      "gnat",
      "slug",
      "gnat"
    ],
    "offers": [
      "dandelion"
    ],
    "upgrades": [
      "gloves",
      "bee"
    ],
    "powers": 0.25,
    "time": 150
  },
  {
    "id": "pumpkin-lanes",
    "name": "PUMPKIN LANES",
    "intro": "ROLL WITH THE GUST",
    "terrain": "autumn",
    "mask": [
      "###############",
      "#..???.???.?..#",
      "#.#?#.#?#.#?#.#",
      "#A??.???.???.A#",
      "#?#.#?#.#?#.#?#",
      "#?.L?L.??L.L??#",
      "#.#?#.#C#.#?#.#",
      "#???.???.???.?#",
      "#?#.#?#.#?#.#?#",
      "#A.???.???.??A#",
      "#.#?#.#?#.#?#.#",
      "#..?.???.???..#",
      "###############"
    ],
    "density": 0.42500000000000004,
    "speed": 0.65,
    "grumps": {
      "bully": 2,
      "gnat": 2
    },
    "bell": [
      "gnat",
      "slug",
      "gnat"
    ],
    "offers": [
      "pumpkin"
    ],
    "upgrades": [
      "trellis"
    ],
    "powers": 0.25,
    "time": 150
  },
  {
    "id": "apple-avenue",
    "name": "APPLE AVENUE",
    "intro": "BLOOM A TRUNK TO ROLL APPLES",
    "terrain": "autumn",
    "mask": [
      "###############",
      "#..??.???.??..#",
      "#.#?#?#?#?#?#.#",
      "#??A???.???A??#",
      "#?#?#?#?#?#?#?#",
      "#.???.???.???.#",
      "#?#?#?#C#?#?#?#",
      "#??A???.???A??#",
      "#?#?#?#?#?#?#?#",
      "#.???L???L???.#",
      "#.#?#?#?#?#?#.#",
      "#...???.???...#",
      "###############"
    ],
    "density": 0.45,
    "speed": 0.67,
    "grumps": {
      "slug": 2,
      "mole": 2,
      "gnat": 1
    },
    "bell": [
      "gnat",
      "slug",
      "gnat"
    ],
    "offers": [
      "dandelion"
    ],
    "upgrades": [
      "wellies"
    ],
    "powers": 0.25,
    "time": 150
  },
  {
    "id": "leaf-maze",
    "name": "LEAF MAZE",
    "intro": "BLOOM THE DRIFTS TO REVEAL PODS",
    "terrain": "autumn",
    "mask": [
      "###############",
      "#..L.???.??L..#",
      "#.#.#?#.#?#.#.#",
      "#?.???.???.???#",
      "#.#?#.#?#.#?#.#",
      "#L?L.L??.???.?#",
      "#?#.#?#C#?#.#?#",
      "#?.???.??L.L?L#",
      "#.#?#.#?#.#?#.#",
      "#??A.???.???.?#",
      "#.#.#?#.#?#.#.#",
      "#..???.???.?..#",
      "###############"
    ],
    "density": 0.47500000000000003,
    "speed": 0.69,
    "grumps": {
      "drifter": 2,
      "thief": 2,
      "gnat": 1
    },
    "bell": [
      "gnat",
      "slug",
      "gnat"
    ],
    "offers": [
      "pumpkin"
    ],
    "upgrades": [
      "bee"
    ],
    "powers": 0.25,
    "time": 150
  },
  {
    "id": "cider-yard",
    "name": "CIDER YARD",
    "intro": "WATCH THE TURNING WIND",
    "terrain": "autumn",
    "mask": [
      "###############",
      "#...???.???...#",
      "#.#?#?#?#?#?#.#",
      "#.???A???A???.#",
      "#?#?#?#?#?#?#?#",
      "#??L???.???L??#",
      "#?#?#?#C#?#?#?#",
      "#.???A???A???.#",
      "#?#?#?#?#?#?#?#",
      "#??L???.???L??#",
      "#.#?#?#?#?#?#.#",
      "#..??.???.??..#",
      "###############"
    ],
    "density": 0.5,
    "speed": 0.71,
    "grumps": {
      "bully": 1,
      "hopper": 2,
      "puffball": 2
    },
    "bell": [
      "gnat",
      "slug",
      "gnat"
    ],
    "offers": [
      "dandelion"
    ],
    "upgrades": [
      "gloves"
    ],
    "powers": 0.25,
    "time": 150
  },
  {
    "id": "harvest-crossing",
    "name": "HARVEST CROSSING",
    "intro": "WIND AND APPLES SHARE THE LANES",
    "terrain": "autumn",
    "mask": [
      "###############",
      "#..???.???.?..#",
      "#.#?#.#?#.#?#.#",
      "#A?L.???.??L.A#",
      "#?#.#?#.#?#.#?#",
      "#?.???.???.???#",
      "#.#?#.#C#.#?#.#",
      "#??L.???.??L.?#",
      "#?#.#?#.#?#.#?#",
      "#A.???.???.??A#",
      "#.#?#.#?#.#?#.#",
      "#..?.???.???..#",
      "###############"
    ],
    "density": 0.525,
    "speed": 0.73,
    "grumps": {
      "mole": 1,
      "thief": 1,
      "bully": 1,
      "slug": 2,
      "gnat": 1
    },
    "bell": [
      "gnat",
      "slug",
      "gnat"
    ],
    "offers": [
      "pumpkin"
    ],
    "upgrades": [
      "trellis",
      "wellies"
    ],
    "powers": 0.25,
    "time": 150
  }
]

export const WINTER_PLOTS: readonly PlotData[] = [
  {
    "id": "frost-path",
    "name": "FROST PATH",
    "intro": "ICE SLIDES UNTIL OPEN GROUND",
    "terrain": "winter",
    "mask": [
      "###############",
      "#..IIIII?.??..#",
      "#.#?#?#?#?#?#.#",
      "#??.???.???.??#",
      "#?#?#?#?#?#?#?#",
      "#.?S?.???.???.#",
      "#?#?#?#C#?#?#?#",
      "#??.???.???S??#",
      "#?#?#?#?#?#?#?#",
      "#.???.?P?.???.#",
      "#.#?#?#?#?#?#.#",
      "#...???.???...#",
      "###############"
    ],
    "density": 0.4,
    "speed": 0.63,
    "grumps": {
      "gnat": 2,
      "slug": 2
    },
    "bell": [
      "gnat",
      "slug",
      "gnat"
    ],
    "offers": [
      "dandelion"
    ],
    "upgrades": [
      "gloves",
      "bee"
    ],
    "powers": 0.25,
    "time": 150
  },
  {
    "id": "snowbound-beds",
    "name": "SNOWBOUND BEDS",
    "intro": "SNOWDRIFTS NEED TWO BLOOMS",
    "terrain": "winter",
    "mask": [
      "###############",
      "#..?.???.???..#",
      "#.#.#?#.#?#.#.#",
      "#?.S?S.??S.S??#",
      "#.#?#.#?#.#?#.#",
      "#???.???.???.?#",
      "#?#.#?#C#?#.#?#",
      "#?.S??.???.S??#",
      "#.#?#.#?#.#?#.#",
      "#???.IIIII??.?#",
      "#.#.#?#.#?#.#.#",
      "#..???.???.?..#",
      "###############"
    ],
    "density": 0.42500000000000004,
    "speed": 0.65,
    "grumps": {
      "mole": 2,
      "hopper": 2,
      "gnat": 1
    },
    "bell": [
      "gnat",
      "slug",
      "gnat"
    ],
    "offers": [
      "pumpkin"
    ],
    "upgrades": [
      "trellis"
    ],
    "powers": 0.25,
    "time": 150
  },
  {
    "id": "pond-crossing",
    "name": "POND CROSSING",
    "intro": "TWO CROSSINGS CRACK THE POND",
    "terrain": "winter",
    "mask": [
      "###############",
      "#...???.???...#",
      "#.#?#?#?#?#?#.#",
      "#.???.???.???.#",
      "#?#?#?#?#?#?#?#",
      "#??PPP?.?PPP??#",
      "#?#?#?#C#?#?#?#",
      "#.???.???.???.#",
      "#?#?#?#?#?#?#?#",
      "#??III?.?III??#",
      "#.#?#?#?#?#?#.#",
      "#..??.???.??..#",
      "###############"
    ],
    "density": 0.45,
    "speed": 0.67,
    "grumps": {
      "drifter": 2,
      "sniffer": 2,
      "gnat": 1
    },
    "bell": [
      "gnat",
      "slug",
      "gnat"
    ],
    "offers": [
      "dandelion"
    ],
    "upgrades": [
      "wellies"
    ],
    "powers": 0.25,
    "time": 150
  },
  {
    "id": "icicle-alley",
    "name": "ICICLE ALLEY",
    "intro": "SLIDE PAST THE SNOW BANKS",
    "terrain": "winter",
    "mask": [
      "###############",
      "#..???.???.?..#",
      "#.#?#.#?#.#?#.#",
      "#??IIIIIIIII.?#",
      "#?#.#?#.#?#.#?#",
      "#?.???.???.???#",
      "#.#?#.#C#.#?#.#",
      "#??S.???.??S.?#",
      "#?#.#?#.#?#.#?#",
      "#?.???.P??.???#",
      "#.#?#.#?#.#?#.#",
      "#..?.???.???..#",
      "###############"
    ],
    "density": 0.47500000000000003,
    "speed": 0.69,
    "grumps": {
      "bully": 2,
      "thief": 1,
      "hopper": 2
    },
    "bell": [
      "gnat",
      "slug",
      "gnat"
    ],
    "offers": [
      "pumpkin"
    ],
    "upgrades": [
      "bee"
    ],
    "powers": 0.25,
    "time": 150
  },
  {
    "id": "crystal-court",
    "name": "CRYSTAL COURT",
    "intro": "WATCH THE CRACKED ICE",
    "terrain": "winter",
    "mask": [
      "###############",
      "#..??.???.??..#",
      "#.#?#?#?#?#?#.#",
      "#??P???.???P??#",
      "#?#?#?#?#?#?#?#",
      "#.?S?.???.?S?.#",
      "#?#?#?#C#?#?#?#",
      "#??.?IIIII?.??#",
      "#?#?#?#?#?#?#?#",
      "#.?P?.???.?P?.#",
      "#.#?#?#?#?#?#.#",
      "#...???.???...#",
      "###############"
    ],
    "density": 0.5,
    "speed": 0.71,
    "grumps": {
      "puffball": 2,
      "slug": 2,
      "sniffer": 1
    },
    "bell": [
      "gnat",
      "slug",
      "gnat"
    ],
    "offers": [
      "dandelion"
    ],
    "upgrades": [
      "gloves"
    ],
    "powers": 0.25,
    "time": 150
  },
  {
    "id": "frozen-parterre",
    "name": "FROZEN PARTERRE",
    "intro": "SNOW AND ICE IN EVERY LANE",
    "terrain": "winter",
    "mask": [
      "###############",
      "#..?.???.???..#",
      "#.#.#?#.#?#.#.#",
      "#?.S??.???.S??#",
      "#.#?#.#?#.#?#.#",
      "#??IIIIIIIII.?#",
      "#?#.#?#C#?#.#?#",
      "#?.???.???.???#",
      "#.#?#.#?#.#?#.#",
      "#??P.??P.??P.?#",
      "#.#.#?#.#?#.#.#",
      "#..???.???.?..#",
      "###############"
    ],
    "density": 0.525,
    "speed": 0.73,
    "grumps": {
      "hopper": 1,
      "mole": 1,
      "bully": 1,
      "thief": 1,
      "puffball": 2
    },
    "bell": [
      "gnat",
      "slug",
      "gnat"
    ],
    "offers": [
      "pumpkin"
    ],
    "upgrades": [
      "trellis",
      "wellies"
    ],
    "powers": 0.25,
    "time": 150
  }
]
