import { createError } from 'h3'
import { isCheckmateOnlineGame } from '../../utils/checkmateChaos/onlineDraft'

export type ChaosArtReceipt = {
  path: string
  imageId: number
  jobId: number
}

export const CHAOS_ART_RECEIPTS: readonly ChaosArtReceipt[] = [
  {
    path: '/images/checkmate-chaos/cards/switcheroo.webp',
    imageId: 286905,
    jobId: 81371,
  },
  {
    path: '/images/checkmate-chaos/cards/pawn-parade.webp',
    imageId: 286906,
    jobId: 81372,
  },
  {
    path: '/images/checkmate-chaos/cards/horse-trade.webp',
    imageId: 286907,
    jobId: 81373,
  },
  {
    path: '/images/checkmate-chaos/cards/bishop-bargain.webp',
    imageId: 286908,
    jobId: 81374,
  },
  {
    path: '/images/checkmate-chaos/cards/rook-relay.webp',
    imageId: 286909,
    jobId: 81375,
  },
  {
    path: '/images/checkmate-chaos/cards/court-dance.webp',
    imageId: 286910,
    jobId: 81376,
  },
  {
    path: '/images/checkmate-chaos/cards/change-of-plans.webp',
    imageId: 286911,
    jobId: 81377,
  },
  {
    path: '/images/checkmate-chaos/cards/new-vocation.webp',
    imageId: 286912,
    jobId: 81378,
  },
  {
    path: '/images/checkmate-chaos/cards/tower-to-trot.webp',
    imageId: 286913,
    jobId: 81379,
  },
  {
    path: '/images/checkmate-chaos/cards/tower-to-temple.webp',
    imageId: 286914,
    jobId: 81380,
  },
  {
    path: '/images/checkmate-chaos/cards/royal-disguise.webp',
    imageId: 286915,
    jobId: 81381,
  },
  {
    path: '/images/checkmate-chaos/cards/reinforcement.webp',
    imageId: 286916,
    jobId: 81382,
  },
  {
    path: '/images/checkmate-chaos/cards/advance-party.webp',
    imageId: 286917,
    jobId: 81383,
  },
  {
    path: '/images/checkmate-chaos/cards/forward-outpost.webp',
    imageId: 286918,
    jobId: 81384,
  },
  {
    path: '/images/checkmate-chaos/cards/side-step.webp',
    imageId: 286919,
    jobId: 81385,
  },
  {
    path: '/images/checkmate-chaos/cards/backstep.webp',
    imageId: 286920,
    jobId: 81386,
  },
  {
    path: '/images/checkmate-chaos/cards/little-detour.webp',
    imageId: 286921,
    jobId: 81387,
  },
  {
    path: '/images/checkmate-chaos/cards/clear-the-air.webp',
    imageId: 286922,
    jobId: 81388,
  },
  {
    path: '/images/checkmate-chaos/cards/pawn-garden.webp',
    imageId: 286923,
    jobId: 81389,
  },
  {
    path: '/images/checkmate-chaos/cards/light-dark-repeat.webp',
    imageId: 286924,
    jobId: 81390,
  },
  {
    path: '/images/checkmate-chaos/cards/rook-guard.webp',
    imageId: 286925,
    jobId: 81391,
  },
  {
    path: '/images/checkmate-chaos/cards/bishop-guard.webp',
    imageId: 286926,
    jobId: 81392,
  },
  {
    path: '/images/checkmate-chaos/cards/knight-guard.webp',
    imageId: 286927,
    jobId: 81393,
  },
  {
    path: '/images/checkmate-chaos/cards/pawn-guard.webp',
    imageId: 286928,
    jobId: 81394,
  },
  {
    path: '/images/checkmate-chaos/cards/crown-exchange.webp',
    imageId: 286929,
    jobId: 81395,
  },
  {
    path: '/images/checkmate-chaos/cards/royal-riding-lesson.webp',
    imageId: 286930,
    jobId: 81396,
  },
  {
    path: '/images/checkmate-chaos/cards/palace-pulpit.webp',
    imageId: 286931,
    jobId: 81397,
  },
  {
    path: '/images/checkmate-chaos/cards/throne-on-wheels.webp',
    imageId: 286932,
    jobId: 81398,
  },
  {
    path: '/images/checkmate-chaos/cards/pawn-sidecar.webp',
    imageId: 286933,
    jobId: 81399,
  },
  {
    path: '/images/checkmate-chaos/cards/pawn-retreat.webp',
    imageId: 286934,
    jobId: 81400,
  },
  {
    path: '/images/checkmate-chaos/cards/pawn-slant.webp',
    imageId: 286935,
    jobId: 81401,
  },
  {
    path: '/images/checkmate-chaos/cards/pawn-back-alley.webp',
    imageId: 286936,
    jobId: 81402,
  },
  {
    path: '/images/checkmate-chaos/cards/pawn-skyhook.webp',
    imageId: 286937,
    jobId: 81403,
  },
  {
    path: '/images/checkmate-chaos/cards/knight-sidecar.webp',
    imageId: 286938,
    jobId: 81404,
  },
  {
    path: '/images/checkmate-chaos/cards/knight-retreat.webp',
    imageId: 286939,
    jobId: 81405,
  },
  {
    path: '/images/checkmate-chaos/cards/knight-slant.webp',
    imageId: 286940,
    jobId: 81406,
  },
  {
    path: '/images/checkmate-chaos/cards/knight-back-alley.webp',
    imageId: 286941,
    jobId: 81407,
  },
  {
    path: '/images/checkmate-chaos/cards/knight-skyhook.webp',
    imageId: 286942,
    jobId: 81408,
  },
  {
    path: '/images/checkmate-chaos/cards/bishop-sidecar.webp',
    imageId: 286943,
    jobId: 81409,
  },
  {
    path: '/images/checkmate-chaos/cards/bishop-retreat.webp',
    imageId: 286944,
    jobId: 81410,
  },
  {
    path: '/images/checkmate-chaos/cards/bishop-slant.webp',
    imageId: 286945,
    jobId: 81411,
  },
  {
    path: '/images/checkmate-chaos/cards/bishop-back-alley.webp',
    imageId: 286946,
    jobId: 81412,
  },
  {
    path: '/images/checkmate-chaos/cards/bishop-skyhook.webp',
    imageId: 286947,
    jobId: 81413,
  },
  {
    path: '/images/checkmate-chaos/cards/rook-sidecar.webp',
    imageId: 286948,
    jobId: 81414,
  },
  {
    path: '/images/checkmate-chaos/cards/rook-retreat.webp',
    imageId: 286949,
    jobId: 81415,
  },
  {
    path: '/images/checkmate-chaos/cards/rook-slant.webp',
    imageId: 286950,
    jobId: 81416,
  },
  {
    path: '/images/checkmate-chaos/cards/rook-back-alley.webp',
    imageId: 286951,
    jobId: 81417,
  },
  {
    path: '/images/checkmate-chaos/cards/rook-skyhook.webp',
    imageId: 286952,
    jobId: 81418,
  },
  {
    path: '/images/checkmate-chaos/cards/queen-sidecar.webp',
    imageId: 286953,
    jobId: 81419,
  },
  {
    path: '/images/checkmate-chaos/cards/queen-retreat.webp',
    imageId: 286954,
    jobId: 81420,
  },
  {
    path: '/images/checkmate-chaos/cards/queen-slant.webp',
    imageId: 286955,
    jobId: 81421,
  },
  {
    path: '/images/checkmate-chaos/cards/queen-back-alley.webp',
    imageId: 286956,
    jobId: 81422,
  },
  {
    path: '/images/checkmate-chaos/cards/queen-skyhook.webp',
    imageId: 286957,
    jobId: 81423,
  },
  {
    path: '/images/checkmate-chaos/cards/pawn-home-call.webp',
    imageId: 286958,
    jobId: 81424,
  },
  {
    path: '/images/checkmate-chaos/cards/pawn-rally-point.webp',
    imageId: 286959,
    jobId: 81425,
  },
  {
    path: '/images/checkmate-chaos/cards/pawn-looking-glass.webp',
    imageId: 286960,
    jobId: 81426,
  },
  {
    path: '/images/checkmate-chaos/cards/pawn-center-stage.webp',
    imageId: 286961,
    jobId: 81427,
  },
  {
    path: '/images/checkmate-chaos/cards/knight-home-call.webp',
    imageId: 286962,
    jobId: 81428,
  },
  {
    path: '/images/checkmate-chaos/cards/knight-rally-point.webp',
    imageId: 286973,
    jobId: 81429,
  },
  {
    path: '/images/checkmate-chaos/cards/knight-looking-glass.webp',
    imageId: 286974,
    jobId: 81430,
  },
  {
    path: '/images/checkmate-chaos/cards/knight-center-stage.webp',
    imageId: 286975,
    jobId: 81431,
  },
  {
    path: '/images/checkmate-chaos/cards/bishop-home-call.webp',
    imageId: 286976,
    jobId: 81432,
  },
  {
    path: '/images/checkmate-chaos/cards/bishop-rally-point.webp',
    imageId: 286977,
    jobId: 81433,
  },
  {
    path: '/images/checkmate-chaos/cards/bishop-looking-glass.webp',
    imageId: 286978,
    jobId: 81434,
  },
  {
    path: '/images/checkmate-chaos/cards/bishop-center-stage.webp',
    imageId: 286979,
    jobId: 81435,
  },
  {
    path: '/images/checkmate-chaos/cards/rook-home-call.webp',
    imageId: 286980,
    jobId: 81436,
  },
  {
    path: '/images/checkmate-chaos/cards/rook-rally-point.webp',
    imageId: 286981,
    jobId: 81437,
  },
  {
    path: '/images/checkmate-chaos/cards/rook-looking-glass.webp',
    imageId: 286982,
    jobId: 81438,
  },
  {
    path: '/images/checkmate-chaos/cards/rook-center-stage.webp',
    imageId: 286983,
    jobId: 81439,
  },
  {
    path: '/images/checkmate-chaos/cards/queen-home-call.webp',
    imageId: 286984,
    jobId: 81440,
  },
  {
    path: '/images/checkmate-chaos/cards/queen-rally-point.webp',
    imageId: 286985,
    jobId: 81441,
  },
  {
    path: '/images/checkmate-chaos/cards/queen-looking-glass.webp',
    imageId: 286986,
    jobId: 81442,
  },
  {
    path: '/images/checkmate-chaos/cards/queen-center-stage.webp',
    imageId: 286987,
    jobId: 81443,
  },
  {
    path: '/images/checkmate-chaos/cards/pawn-escort.webp',
    imageId: 286988,
    jobId: 81444,
  },
  {
    path: '/images/checkmate-chaos/cards/pawn-apprentice.webp',
    imageId: 286989,
    jobId: 81445,
  },
  {
    path: '/images/checkmate-chaos/cards/pawn-messenger.webp',
    imageId: 286990,
    jobId: 81446,
  },
  {
    path: '/images/checkmate-chaos/cards/knight-escort.webp',
    imageId: 286991,
    jobId: 81447,
  },
  {
    path: '/images/checkmate-chaos/cards/knight-apprentice.webp',
    imageId: 286992,
    jobId: 81448,
  },
  {
    path: '/images/checkmate-chaos/cards/knight-messenger.webp',
    imageId: 286993,
    jobId: 81449,
  },
  {
    path: '/images/checkmate-chaos/cards/bishop-escort.webp',
    imageId: 286994,
    jobId: 81450,
  },
  {
    path: '/images/checkmate-chaos/cards/bishop-apprentice.webp',
    imageId: 286995,
    jobId: 81451,
  },
  {
    path: '/images/checkmate-chaos/cards/bishop-messenger.webp',
    imageId: 286996,
    jobId: 81452,
  },
  {
    path: '/images/checkmate-chaos/cards/rook-escort.webp',
    imageId: 286997,
    jobId: 81453,
  },
  {
    path: '/images/checkmate-chaos/cards/rook-apprentice.webp',
    imageId: 286998,
    jobId: 81454,
  },
  {
    path: '/images/checkmate-chaos/cards/rook-messenger.webp',
    imageId: 286999,
    jobId: 81455,
  },
  {
    path: '/images/checkmate-chaos/cards/queen-escort.webp',
    imageId: 287000,
    jobId: 81456,
  },
  {
    path: '/images/checkmate-chaos/cards/queen-apprentice.webp',
    imageId: 287001,
    jobId: 81457,
  },
  {
    path: '/images/checkmate-chaos/cards/queen-messenger.webp',
    imageId: 287002,
    jobId: 81458,
  },
  {
    path: '/images/checkmate-chaos/cards/pawn-farewell-knight.webp',
    imageId: 287003,
    jobId: 81459,
  },
  {
    path: '/images/checkmate-chaos/cards/pawn-farewell-bishop.webp',
    imageId: 287004,
    jobId: 81460,
  },
  {
    path: '/images/checkmate-chaos/cards/pawn-farewell-rook.webp',
    imageId: 287005,
    jobId: 81461,
  },
  {
    path: '/images/checkmate-chaos/cards/pawn-farewell-queen.webp',
    imageId: 287006,
    jobId: 81462,
  },
  {
    path: '/images/checkmate-chaos/cards/knight-farewell-bishop.webp',
    imageId: 287007,
    jobId: 81463,
  },
  {
    path: '/images/checkmate-chaos/cards/knight-farewell-rook.webp',
    imageId: 287008,
    jobId: 81464,
  },
  {
    path: '/images/checkmate-chaos/cards/knight-farewell-queen.webp',
    imageId: 287009,
    jobId: 81465,
  },
  {
    path: '/images/checkmate-chaos/cards/bishop-farewell-knight.webp',
    imageId: 287010,
    jobId: 81466,
  },
  {
    path: '/images/checkmate-chaos/cards/bishop-farewell-rook.webp',
    imageId: 287011,
    jobId: 81467,
  },
  {
    path: '/images/checkmate-chaos/cards/bishop-farewell-queen.webp',
    imageId: 287012,
    jobId: 81468,
  },
  {
    path: '/images/checkmate-chaos/cards/rook-farewell-knight.webp',
    imageId: 287013,
    jobId: 81469,
  },
  {
    path: '/images/checkmate-chaos/cards/rook-farewell-bishop.webp',
    imageId: 287014,
    jobId: 81470,
  },
  {
    path: '/images/checkmate-chaos/cards/rook-farewell-queen.webp',
    imageId: 287015,
    jobId: 81471,
  },
  {
    path: '/images/checkmate-chaos/cards/emergency-muster.webp',
    imageId: 287016,
    jobId: 81472,
  },
  {
    path: '/images/checkmate-chaos/cards/tower-division.webp',
    imageId: 287017,
    jobId: 81473,
  },
  {
    path: '/images/checkmate-chaos/cards/crown-abdication.webp',
    imageId: 287018,
    jobId: 81474,
  },
  {
    path: '/images/checkmate-chaos/cards/knight-twins.webp',
    imageId: 287019,
    jobId: 81475,
  },
  {
    path: '/images/checkmate-chaos/cards/bishop-twins.webp',
    imageId: 287020,
    jobId: 81476,
  },
  {
    path: '/images/checkmate-chaos/cards/tower-twins.webp',
    imageId: 287021,
    jobId: 81477,
  },
  {
    path: '/images/checkmate-chaos/cards/crown-twins.webp',
    imageId: 287022,
    jobId: 81478,
  },
  {
    path: '/images/checkmate-chaos/cards/knight-foundry.webp',
    imageId: 287023,
    jobId: 81479,
  },
  {
    path: '/images/checkmate-chaos/cards/bishop-foundry.webp',
    imageId: 287024,
    jobId: 81480,
  },
  {
    path: '/images/checkmate-chaos/cards/knight-coronation.webp',
    imageId: 287025,
    jobId: 81481,
  },
  {
    path: '/images/checkmate-chaos/cards/bishop-coronation.webp',
    imageId: 287026,
    jobId: 81482,
  },
  {
    path: '/images/checkmate-chaos/cards/tower-coronation.webp',
    imageId: 287027,
    jobId: 81483,
  },
  {
    path: '/images/checkmate-chaos/cards/royal-workshop.webp',
    imageId: 287029,
    jobId: 81484,
  },
  {
    path: '/images/checkmate-chaos/cards/pawn-bodyguard.webp',
    imageId: 287030,
    jobId: 81485,
  },
  {
    path: '/images/checkmate-chaos/cards/pawn-court-visit.webp',
    imageId: 287031,
    jobId: 81486,
  },
  {
    path: '/images/checkmate-chaos/cards/knight-bodyguard.webp',
    imageId: 287032,
    jobId: 81487,
  },
  {
    path: '/images/checkmate-chaos/cards/knight-court-visit.webp',
    imageId: 287033,
    jobId: 81488,
  },
  {
    path: '/images/checkmate-chaos/cards/bishop-bodyguard.webp',
    imageId: 287034,
    jobId: 81489,
  },
  {
    path: '/images/checkmate-chaos/cards/bishop-court-visit.webp',
    imageId: 287035,
    jobId: 81490,
  },
  {
    path: '/images/checkmate-chaos/cards/rook-bodyguard.webp',
    imageId: 287036,
    jobId: 81491,
  },
  {
    path: '/images/checkmate-chaos/cards/rook-court-visit.webp',
    imageId: 287037,
    jobId: 81492,
  },
  {
    path: '/images/checkmate-chaos/cards/queen-bodyguard.webp',
    imageId: 287038,
    jobId: 81493,
  },
  {
    path: '/images/checkmate-chaos/cards/queen-court-visit.webp',
    imageId: 287039,
    jobId: 81494,
  },
  {
    path: '/images/checkmate-chaos/cards/quick-unravel.webp',
    imageId: 287040,
    jobId: 81495,
  },
  {
    path: '/images/checkmate-chaos/cards/break-the-spell.webp',
    imageId: 287041,
    jobId: 81496,
  },
  {
    path: '/images/checkmate-chaos/cards/pawn-holiday.webp',
    imageId: 287042,
    jobId: 81497,
  },
  {
    path: '/images/checkmate-chaos/cards/pawn-truce.webp',
    imageId: 287043,
    jobId: 81498,
  },
  {
    path: '/images/checkmate-chaos/cards/pawn-daylight.webp',
    imageId: 287044,
    jobId: 81499,
  },
  {
    path: '/images/checkmate-chaos/cards/pawn-midnight.webp',
    imageId: 287045,
    jobId: 81500,
  },
  {
    path: '/images/checkmate-chaos/cards/pawn-no-entry.webp',
    imageId: 287046,
    jobId: 81501,
  },
  {
    path: '/images/checkmate-chaos/cards/knight-holiday.webp',
    imageId: 287047,
    jobId: 81502,
  },
  {
    path: '/images/checkmate-chaos/cards/knight-truce.webp',
    imageId: 287048,
    jobId: 81503,
  },
  {
    path: '/images/checkmate-chaos/cards/knight-daylight.webp',
    imageId: 287049,
    jobId: 81504,
  },
  {
    path: '/images/checkmate-chaos/cards/knight-midnight.webp',
    imageId: 287050,
    jobId: 81505,
  },
  {
    path: '/images/checkmate-chaos/cards/knight-no-entry.webp',
    imageId: 287051,
    jobId: 81506,
  },
  {
    path: '/images/checkmate-chaos/cards/bishop-holiday.webp',
    imageId: 287052,
    jobId: 81507,
  },
  {
    path: '/images/checkmate-chaos/cards/bishop-truce.webp',
    imageId: 287054,
    jobId: 81508,
  },
  {
    path: '/images/checkmate-chaos/cards/bishop-daylight.webp',
    imageId: 287053,
    jobId: 81509,
  },
  {
    path: '/images/checkmate-chaos/cards/bishop-midnight.webp',
    imageId: 287055,
    jobId: 81510,
  },
  {
    path: '/images/checkmate-chaos/cards/bishop-no-entry.webp',
    imageId: 287056,
    jobId: 81511,
  },
  {
    path: '/images/checkmate-chaos/cards/rook-holiday.webp',
    imageId: 287061,
    jobId: 81516,
  },
  {
    path: '/images/checkmate-chaos/cards/rook-truce.webp',
    imageId: 287062,
    jobId: 81517,
  },
  {
    path: '/images/checkmate-chaos/cards/rook-daylight.webp',
    imageId: 287063,
    jobId: 81518,
  },
  {
    path: '/images/checkmate-chaos/cards/rook-midnight.webp',
    imageId: 287064,
    jobId: 81519,
  },
  {
    path: '/images/checkmate-chaos/cards/rook-no-entry.webp',
    imageId: 287065,
    jobId: 81520,
  },
  {
    path: '/images/checkmate-chaos/cards/queen-holiday.webp',
    imageId: 287066,
    jobId: 81521,
  },
  {
    path: '/images/checkmate-chaos/cards/queen-truce.webp',
    imageId: 287067,
    jobId: 81522,
  },
  {
    path: '/images/checkmate-chaos/cards/queen-daylight.webp',
    imageId: 287068,
    jobId: 81523,
  },
  {
    path: '/images/checkmate-chaos/cards/queen-midnight.webp',
    imageId: 287069,
    jobId: 81524,
  },
  {
    path: '/images/checkmate-chaos/cards/queen-no-entry.webp',
    imageId: 287070,
    jobId: 81525,
  },
  {
    path: '/images/checkmate-chaos/cards/pawn-skates.webp',
    imageId: 287071,
    jobId: 81526,
  },
  {
    path: '/images/checkmate-chaos/cards/knight-s-boots.webp',
    imageId: 287072,
    jobId: 81527,
  },
  {
    path: '/images/checkmate-chaos/cards/bishop-s-compass.webp',
    imageId: 287073,
    jobId: 81528,
  },
  {
    path: '/images/checkmate-chaos/cards/rook-s-ballet.webp',
    imageId: 287074,
    jobId: 81529,
  },
  {
    path: '/images/checkmate-chaos/cards/queen-s-wings.webp',
    imageId: 287075,
    jobId: 81530,
  },
  {
    path: '/images/checkmate-chaos/cards/queen-guard.webp',
    imageId: 287076,
    jobId: 81531,
  },
  {
    path: '/images/checkmate-chaos/cards/drawbridge-jam.webp',
    imageId: 287077,
    jobId: 81532,
  },
  {
    path: '/images/checkmate-chaos/cards/short-march.webp',
    imageId: 287078,
    jobId: 81533,
  },
  {
    path: '/images/checkmate-chaos/cards/central-curtain.webp',
    imageId: 287079,
    jobId: 81534,
  },
  {
    path: '/images/checkmate-chaos/endings/sugarbomb-kingdom-victory.webp',
    imageId: 287080,
    jobId: 81535,
  },
  {
    path: '/images/checkmate-chaos/endings/sugarbomb-kingdom-objective.webp',
    imageId: 287081,
    jobId: 81536,
  },
  {
    path: '/images/checkmate-chaos/endings/sugarbomb-kingdom-retry.webp',
    imageId: 287082,
    jobId: 81537,
  },
  {
    path: '/images/checkmate-chaos/endings/sugarbomb-kingdom-defeat.webp',
    imageId: 287083,
    jobId: 81538,
  },
  {
    path: '/images/checkmate-chaos/endings/ashen-checkmate-victory.webp',
    imageId: 287084,
    jobId: 81539,
  },
  {
    path: '/images/checkmate-chaos/endings/ashen-checkmate-objective.webp',
    imageId: 287085,
    jobId: 81540,
  },
  {
    path: '/images/checkmate-chaos/endings/ashen-checkmate-retry.webp',
    imageId: 287086,
    jobId: 81541,
  },
  {
    path: '/images/checkmate-chaos/endings/ashen-checkmate-defeat.webp',
    imageId: 287087,
    jobId: 81542,
  },
  {
    path: '/images/checkmate-chaos/endings/jackpot-apocalypse-victory.webp',
    imageId: 287088,
    jobId: 81543,
  },
  {
    path: '/images/checkmate-chaos/endings/jackpot-apocalypse-objective.webp',
    imageId: 287089,
    jobId: 81544,
  },
  {
    path: '/images/checkmate-chaos/endings/jackpot-apocalypse-retry.webp',
    imageId: 287090,
    jobId: 81545,
  },
  {
    path: '/images/checkmate-chaos/endings/jackpot-apocalypse-defeat.webp',
    imageId: 287091,
    jobId: 81546,
  },
  {
    path: '/images/checkmate-chaos/shared-mode.webp',
    imageId: 287092,
    jobId: 81547,
  },
  {
    path: '/images/checkmate-chaos/splash.webp',
    imageId: 287093,
    jobId: 81548,
  },
  { path: '/images/checkmate-chaos/icon.webp', imageId: 287094, jobId: 81549 },
  {
    path: '/images/checkmate-chaos/card-back.webp',
    imageId: 287095,
    jobId: 81550,
  },
  {
    path: '/images/checkmate-chaos/booster-pack.webp',
    imageId: 287096,
    jobId: 81551,
  },
  {
    path: '/images/checkmate-chaos/pack-opening.webp',
    imageId: 287057,
    jobId: 81512,
  },
  {
    path: '/images/checkmate-chaos/mode-constructed.webp',
    imageId: 287058,
    jobId: 81513,
  },
  {
    path: '/images/checkmate-chaos/mode-classic.webp',
    imageId: 287059,
    jobId: 81514,
  },
  {
    path: '/images/checkmate-chaos/mode-960.webp',
    imageId: 287060,
    jobId: 81515,
  },
  {
    path: '/images/checkmate-chaos/encounters/first-sprinkle.webp',
    imageId: 287097,
    jobId: 81560,
  },
  {
    path: '/images/checkmate-chaos/encounters/taffy-trap.webp',
    imageId: 287098,
    jobId: 81561,
  },
  {
    path: '/images/checkmate-chaos/encounters/royal-shelter.webp',
    imageId: 287099,
    jobId: 81562,
  },
  {
    path: '/images/checkmate-chaos/encounters/glitter-dare.webp',
    imageId: 287100,
    jobId: 81563,
  },
  {
    path: '/images/checkmate-chaos/encounters/sugar-crown.webp',
    imageId: 287101,
    jobId: 81564,
  },
  {
    path: '/images/checkmate-chaos/encounters/ash-gate.webp',
    imageId: 287102,
    jobId: 81565,
  },
  {
    path: '/images/checkmate-chaos/encounters/bell-toll.webp',
    imageId: 287103,
    jobId: 81566,
  },
  {
    path: '/images/checkmate-chaos/encounters/ember-vigil.webp',
    imageId: 287104,
    jobId: 81567,
  },
  {
    path: '/images/checkmate-chaos/encounters/iron-oath.webp',
    imageId: 287105,
    jobId: 81568,
  },
  {
    path: '/images/checkmate-chaos/encounters/iron-judgment.webp',
    imageId: 287106,
    jobId: 81569,
  },
  {
    path: '/images/checkmate-chaos/encounters/opening-odds.webp',
    imageId: 287107,
    jobId: 81570,
  },
  {
    path: '/images/checkmate-chaos/encounters/tilt-pit.webp',
    imageId: 287108,
    jobId: 81571,
  },
  {
    path: '/images/checkmate-chaos/encounters/house-insurance.webp',
    imageId: 287109,
    jobId: 81572,
  },
  {
    path: '/images/checkmate-chaos/encounters/high-roller.webp',
    imageId: 287110,
    jobId: 81573,
  },
  {
    path: '/images/checkmate-chaos/encounters/final-spin.webp',
    imageId: 287111,
    jobId: 81574,
  },
  {
    path: '/images/checkmate-chaos/portraits/licorice-king.webp',
    imageId: 287112,
    jobId: 81575,
  },
  {
    path: '/images/checkmate-chaos/portraits/glitter-rebel.webp',
    imageId: 287113,
    jobId: 81576,
  },
  {
    path: '/images/checkmate-chaos/portraits/iron-sentinel.webp',
    imageId: 287114,
    jobId: 81577,
  },
  {
    path: '/images/checkmate-chaos/portraits/ember-keeper.webp',
    imageId: 287115,
    jobId: 81578,
  },
  {
    path: '/images/checkmate-chaos/portraits/neon-overseer.webp',
    imageId: 287116,
    jobId: 81579,
  },
  {
    path: '/images/checkmate-chaos/portraits/house-mechanic.webp',
    imageId: 287117,
    jobId: 81580,
  },
  {
    path: '/images/checkmate-chaos/achievements/first-move.webp',
    imageId: 287118,
    jobId: 81581,
  },
  {
    path: '/images/checkmate-chaos/achievements/first-mate.webp',
    imageId: 287119,
    jobId: 81582,
  },
  {
    path: '/images/checkmate-chaos/achievements/wild-opening.webp',
    imageId: 287120,
    jobId: 81583,
  },
  {
    path: '/images/checkmate-chaos/achievements/card-trick.webp',
    imageId: 287121,
    jobId: 81584,
  },
  {
    path: '/images/checkmate-chaos/achievements/shared-table.webp',
    imageId: 287122,
    jobId: 81585,
  },
  {
    path: '/images/checkmate-chaos/achievements/deck-architect.webp',
    imageId: 287123,
    jobId: 81586,
  },
  {
    path: '/images/checkmate-chaos/achievements/booster-beginner.webp',
    imageId: 287124,
    jobId: 81587,
  },
  {
    path: '/images/checkmate-chaos/achievements/collector.webp',
    imageId: 287125,
    jobId: 81588,
  },
  {
    path: '/images/checkmate-chaos/achievements/sugar-champion.webp',
    imageId: 287126,
    jobId: 81589,
  },
  {
    path: '/images/checkmate-chaos/achievements/ashen-champion.webp',
    imageId: 287127,
    jobId: 81590,
  },
  {
    path: '/images/checkmate-chaos/achievements/jackpot-champion.webp',
    imageId: 287128,
    jobId: 81591,
  },
  {
    path: '/images/checkmate-chaos/achievements/puzzle-solver.webp',
    imageId: 287129,
    jobId: 81592,
  },
  {
    path: '/images/checkmate-chaos/project-card.webp',
    imageId: 287130,
    jobId: 81593,
  },
  {
    path: '/images/checkmate-chaos/powers/moonwalk.webp',
    imageId: 291016,
    jobId: 84876,
  },
  {
    path: '/images/checkmate-chaos/powers/full-gallop.webp',
    imageId: 291017,
    jobId: 84877,
  },
  {
    path: '/images/checkmate-chaos/powers/secret-passage.webp',
    imageId: 291018,
    jobId: 84878,
  },
  {
    path: '/images/checkmate-chaos/powers/haunted-bishops.webp',
    imageId: 291019,
    jobId: 84879,
  },
  {
    path: '/images/checkmate-chaos/powers/revolving-door.webp',
    imageId: 291020,
    jobId: 84880,
  },
  {
    path: '/images/checkmate-chaos/powers/battering-rams.webp',
    imageId: 291021,
    jobId: 84881,
  },
  {
    path: '/images/checkmate-chaos/powers/running-shoes.webp',
    imageId: 291022,
    jobId: 84882,
  },
  {
    path: '/images/checkmate-chaos/powers/battlefield-promotion.webp',
    imageId: 291023,
    jobId: 84883,
  },
  {
    path: '/images/checkmate-chaos/powers/powder-keg.webp',
    imageId: 291024,
    jobId: 84884,
  },
  {
    path: '/images/checkmate-chaos/powers/dress-up-box.webp',
    imageId: 291025,
    jobId: 84885,
  },
  {
    path: '/images/checkmate-chaos/powers/breadcrumbs.webp',
    imageId: 291026,
    jobId: 84886,
  },
  {
    path: '/images/checkmate-chaos/powers/booby-traps.webp',
    imageId: 291027,
    jobId: 84887,
  },
  {
    path: '/images/checkmate-chaos/powers/nine-lives.webp',
    imageId: 291028,
    jobId: 84888,
  },
  {
    path: '/images/checkmate-chaos/powers/marching-orders.webp',
    imageId: 291029,
    jobId: 84889,
  },
  {
    path: '/images/checkmate-chaos/powers/magnetic-rooks.webp',
    imageId: 291030,
    jobId: 84890,
  },
  {
    path: '/images/checkmate-chaos/powers/heavy-landing.webp',
    imageId: 291031,
    jobId: 84891,
  },
  {
    path: '/images/checkmate-chaos/powers/stage-fright.webp',
    imageId: 291032,
    jobId: 84892,
  },
  {
    path: '/images/checkmate-chaos/powers/royal-umbrella.webp',
    imageId: 291033,
    jobId: 84893,
  },
  {
    path: '/images/checkmate-chaos/powers/short-leash.webp',
    imageId: 291034,
    jobId: 84894,
  },
  {
    path: '/images/checkmate-chaos/powers/party-crashers.webp',
    imageId: 291035,
    jobId: 84895,
  },
]

export function previewArtSources(
  availableIds: readonly number[],
  thumbnailUrl: (id: number) => string,
): Record<string, string> {
  const available = new Set(availableIds)
  return Object.fromEntries(
    CHAOS_ART_RECEIPTS.filter((receipt) => available.has(receipt.imageId)).map(
      (receipt) => [receipt.path, thumbnailUrl(receipt.imageId)],
    ),
  )
}

export async function authorizedMatchCardReceipts(
  userId: number,
  matchId: string,
  readMemberMatch: (
    id: string,
    userId: number,
  ) => Promise<{ id: string; game: string }>,
): Promise<readonly ChaosArtReceipt[]> {
  if (!Number.isSafeInteger(userId) || userId <= 0 || userId === 10)
    throw createError({ statusCode: 401, message: 'Sign in first' })
  const match = await readMemberMatch(matchId, userId)
  if (match.id !== matchId || !isCheckmateOnlineGame(match.game))
    throw createError({ statusCode: 404, message: 'Match unavailable' })
  return CHAOS_ART_RECEIPTS.filter(
    (receipt) =>
      receipt.path.startsWith('/images/checkmate-chaos/cards/') ||
      receipt.path.startsWith('/images/checkmate-chaos/powers/'),
  )
}
