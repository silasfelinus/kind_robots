// Pure delivery contract for curated Save the Plumber Gen-2 keepers.
// Shared by the game (runtime paths), the admin delivery route and its tests.
// Kept free of canvas/game imports so the server route can load it cheaply.

const ROOT = '/images/arcade/save-the-plumber'

export type PlumberKeeper = {
  /** Runtime URL the game loads; always under /images/arcade/save-the-plumber. */
  path: string
  /** DONE ArtJob that rendered the keeper (Conductor GEN2-ROUND-1 ledger). */
  job: number
  /** Its ArtImage; delivery refuses any other source for this path. */
  image: number
}

// Approved GEN2-ROUND-1 keepers (Conductor save-the-plumber t-024, curated
// 2026-11-02 PT). These destinations are the delivery contract, not proof of
// media shipment. Each retains a loaded-image fallback in the game.
export const BLUEBELL_GEN2_ART = {
  sky: { path: `${ROOT}/skies/world-1.webp`, job: 43389, image: 251324 },
  vista: { path: `${ROOT}/vistas/world-1.webp`, job: 43391, image: 251325 },
  fortress: {
    path: `${ROOT}/level-types/fortress.webp`,
    job: 43435,
    image: 251347,
  },
  hush: {
    path: `${ROOT}/level-types/hush-house.webp`,
    job: 43438,
    image: 251373,
  },
  chapel: {
    path: `${ROOT}/level-types/valve-chapel.webp`,
    job: 43440,
    image: 251374,
  },
  // Later worlds' curated Krea 2 keepers. Skies 2 and 4 come from the
  // GEN2-ROUND-1-FIXES re-render (kept 2026-12-05 PT).
  sky2: { path: `${ROOT}/skies/world-2.webp`, job: 53866, image: 260697 },
  sky3: { path: `${ROOT}/skies/world-3.webp`, job: 43401, image: 251330 },
  sky4: { path: `${ROOT}/skies/world-4.webp`, job: 53863, image: 260694 },
  sky5: { path: `${ROOT}/skies/world-5.webp`, job: 43413, image: 251336 },
  sky6: { path: `${ROOT}/skies/world-6.webp`, job: 43419, image: 251339 },
  sky7: { path: `${ROOT}/skies/world-7.webp`, job: 43425, image: 251342 },
  sky8: { path: `${ROOT}/skies/world-8.webp`, job: 43431, image: 251345 },
  vista2: { path: `${ROOT}/vistas/world-2.webp`, job: 43397, image: 251328 },
  vista3: { path: `${ROOT}/vistas/world-3.webp`, job: 43403, image: 251331 },
  vista4: { path: `${ROOT}/vistas/world-4.webp`, job: 43409, image: 251334 },
  vista5: { path: `${ROOT}/vistas/world-5.webp`, job: 43415, image: 251337 },
  vista6: { path: `${ROOT}/vistas/world-6.webp`, job: 43421, image: 251340 },
  vista7: { path: `${ROOT}/vistas/world-7.webp`, job: 43427, image: 251343 },
  vista8: { path: `${ROOT}/vistas/world-8.webp`, job: 43433, image: 251346 },
} as const satisfies Record<string, PlumberKeeper>

// Rustbolt Keep's mid-boss (Conductor FOREMAN-FLANGE ledger, both poses kept
// 2026-12-03 PT). Opt-in keys; savePlumberArt.ts keys out his wheel spokes.
export const FOREMAN_DELIVERY_CANDIDATES = {
  foremanIdle: {
    path: `${ROOT}/bosses/foreman-flange-idle.webp`,
    job: 77542,
    image: 280876,
  },
  foremanTell: {
    path: `${ROOT}/bosses/foreman-flange-tell.webp`,
    job: 77543,
    image: 280877,
  },
} as const satisfies Record<string, PlumberKeeper>

// Floating Wharves 2-1 market keepers (Conductor FLOATING-WHARVES-MARKET
// ledger, reviewed 2026-12-03 PT). Opt-in like the Foreman candidates so the
// default background delivery set is unchanged.
export const WHARVES_MARKET_ART = {
  marketStall: {
    path: `${ROOT}/props/wharves-market-stall.webp`,
    job: 80365,
    image: 284029,
  },
  rainBarrelFull: {
    path: `${ROOT}/props/wharves-rain-barrel-full.webp`,
    job: 80366,
    image: 284030,
  },
  rainBarrelEmpty: {
    path: `${ROOT}/props/wharves-rain-barrel-empty.webp`,
    job: 80367,
    image: 284031,
  },
} as const satisfies Record<string, PlumberKeeper>

// Glassboat Boneyard 2-3 materials (Conductor GLASSBOAT-BONEYARD ledger). The
// hull planks were kept 2026-12-05 PT; the first nest wicker and ghost hull
// renders were rejected, and their redos (81362/81363) were kept 2026-12-07 PT
// for the same runtime slots. Opt-in.
export const BONEYARD_DELIVERY_ART = {
  boneyardHull: {
    path: `${ROOT}/tiles/boneyard-hull-planks.webp`,
    job: 80990,
    image: 285736,
  },
  boneyardNest: {
    path: `${ROOT}/tiles/boneyard-nest-wicker.webp`,
    job: 81362,
    image: 286618,
  },
  boneyardGhostHull: {
    path: `${ROOT}/tiles/boneyard-ghost-hull.webp`,
    job: 81363,
    image: 286619,
  },
} as const satisfies Record<string, PlumberKeeper>

// Kelpglass Shallows 2-2 painted cues (Conductor KELPGLASS-SHALLOWS ledger,
// reviewed 2026-12-05 PT; all three kept). Opt-in like the other Gen-2 course
// keys so the default background delivery set is unchanged.
export const KELPGLASS_DELIVERY_ART = {
  kelpglassKelp: {
    path: `${ROOT}/tiles/kelpglass-glass-kelp.webp`,
    job: 80947,
    image: 285239,
  },
  kelpglassWreckPlanks: {
    path: `${ROOT}/tiles/kelpglass-wreck-planks.webp`,
    job: 80948,
    image: 285240,
  },
  kelpglassAirBell: {
    path: `${ROOT}/props/kelpglass-air-bell.webp`,
    job: 80949,
    image: 285241,
  },
} as const satisfies Record<string, PlumberKeeper>

// Barnacle Bulwark 2-f painted cues and Bosun Brine stills (Conductor
// BARNACLE-BULWARK ledger, reviewed 2026-12-06 PT; all four kept). Opt-in like
// the other Gen-2 course keys so the default background delivery set is unchanged.
export const BULWARK_DELIVERY_ART = {
  bulwarkInterior: {
    path: `${ROOT}/props/bulwark-interior.webp`,
    job: 81556,
    image: 286967,
  },
  bulwarkBarnacleHolds: {
    path: `${ROOT}/props/bulwark-barnacle-holds.webp`,
    job: 81557,
    image: 286968,
  },
  bosunBrineIdle: {
    path: `${ROOT}/bosses/bosun-brine-idle.webp`,
    job: 81558,
    image: 286969,
  },
  bosunBrineTell: {
    path: `${ROOT}/bosses/bosun-brine-tell.webp`,
    job: 81559,
    image: 286970,
  },
} as const satisfies Record<string, PlumberKeeper>

// Lighthouse Hush 2-h interior and Fresnel lens, Moonpool Locks 2-4 masonry
// and valve wheel, and Tidal Drydock 2-castle hull timbers and Hull Roll
// chamber (Conductor LIGHTHOUSE-HUSH, MOONPOOL-LOCKS and TIDAL-DRYDOCK
// ledgers, reviewed 2026-12-07 PT; all six kept). Opt-in like the other Gen-2
// course keys so the default background delivery set is unchanged.
export const LIGHTHOUSE_DELIVERY_ART = {
  lighthouseInterior: {
    path: `${ROOT}/props/lighthouse-hush-interior.webp`,
    job: 81552,
    image: 286963,
  },
  lighthouseLens: {
    path: `${ROOT}/props/lighthouse-fresnel-lens.webp`,
    job: 81553,
    image: 286964,
  },
} as const satisfies Record<string, PlumberKeeper>

export const MOONPOOL_DELIVERY_ART = {
  moonpoolMasonry: {
    path: `${ROOT}/tiles/moonpool-lock-masonry.webp`,
    job: 81554,
    image: 286965,
  },
  moonpoolWheel: {
    path: `${ROOT}/props/moonpool-lock-wheel.webp`,
    job: 81555,
    image: 286966,
  },
} as const satisfies Record<string, PlumberKeeper>

export const DRYDOCK_DELIVERY_ART = {
  drydockHull: {
    path: `${ROOT}/tiles/drydock-hull-timbers.webp`,
    job: 81594,
    image: 286971,
  },
  drydockRoll: {
    path: `${ROOT}/props/drydock-hull-roll-interior.webp`,
    job: 81595,
    image: 286972,
  },
} as const satisfies Record<string, PlumberKeeper>

// The Upstream Sky special zone (Conductor GEN2-ROUND-1 gen2-type-upstream-sky,
// Krea 2 kept 2026-11-02 PT). Painted behind the secret world's overworld map;
// opt-in like the other later keys so the default background set is unchanged.
export const UPSTREAM_SKY_DELIVERY_ART = {
  upstreamSky: {
    path: `${ROOT}/level-types/upstream-sky.webp`,
    job: 43441,
    image: 251350,
  },
} as const satisfies Record<string, PlumberKeeper>

// Lantern Orchard round 1 rendered candidates (not a keeper approval).
// Explicit opt-in only; actual writes still require admin curation.
export const LANTERN_ORCHARD_DELIVERY_CANDIDATES = {
  ciderHouseInterior: {
    path: `${ROOT}/props/cider-house-interior.webp`,
    job: 81945,
    image: 288164,
  },
  pressroomInterior: {
    path: `${ROOT}/props/pressroom-keep-interior.webp`,
    job: 81946,
    image: 288165,
  },
  pulpjawIdle: {
    path: `${ROOT}/bosses/old-pulpjaw-idle.webp`,
    job: 81947,
    image: 288166,
  },
  pulpjawTell: {
    path: `${ROOT}/bosses/old-pulpjaw-tell.webp`,
    job: 81948,
    image: 288167,
  },
  windfallStorm: {
    path: `${ROOT}/props/windfall-ridge-storm.webp`,
    job: 81949,
    image: 288168,
  },
  windfallCart: {
    path: `${ROOT}/props/windfall-fruit-cart.webp`,
    job: 81950,
    image: 288169,
  },
  carryLantern: {
    path: `${ROOT}/props/carry-lantern.webp`,
    job: 81951,
    image: 288170,
  },
  rootcellarRoots: {
    path: `${ROOT}/tiles/rootcellar-roots.webp`,
    job: 81952,
    image: 288171,
  },
  canopyPlanks: {
    path: `${ROOT}/tiles/canopy-treehouse-planks.webp`,
    job: 81953,
    image: 288172,
  },
} as const satisfies Record<string, PlumberKeeper>

// Rendered Lamplight Rapids candidates, not yet reviewed or installed.
export const LAMPLIGHT_DELIVERY_CANDIDATES = {
  lamplightGantry: {
    path: `${ROOT}/props/lamplight-gantry.webp`,
    job: 82098,
    image: 288396,
  },
  lamplightCulvert: {
    path: `${ROOT}/tiles/lamplight-culvert.webp`,
    job: 82099,
    image: 288397,
  },
  // Redraw r2 (Conductor t-089): the first flume, job 82100 image 288398,
  // was rejected for painted plank bridges at the play line.
  lamplightFlume: {
    path: `${ROOT}/props/lamplight-flume.webp`,
    job: 84518,
    image: 291152,
  },
} as const satisfies Record<string, PlumberKeeper>

// Lamplight Rapids keepers after agent visual review (Conductor t-089).
// Gantry and culvert passed on 2026-12-19 PT. The first flume backdrop
// was rejected (painted bridges at the play line); its redraw passed on
// 2026-12-23 PT. Without the flume, sky-1 draws its code gradient sky.
export const LAMPLIGHT_KEEPERS = {
  lamplightGantry: LAMPLIGHT_DELIVERY_CANDIDATES.lamplightGantry,
  lamplightCulvert: LAMPLIGHT_DELIVERY_CANDIDATES.lamplightCulvert,
  lamplightFlume: LAMPLIGHT_DELIVERY_CANDIDATES.lamplightFlume,
} as const satisfies Record<string, PlumberKeeper>

// Rendered Parade Street candidates, not yet visually reviewed or installed.
export const PARADE_DELIVERY_CANDIDATES = {
  paradeFloatHull: {
    path: `${ROOT}/props/parade-float-hull.webp`,
    job: 82858,
    image: 289113,
  },
  paradeBandstandHull: {
    path: `${ROOT}/props/parade-bandstand-hull.webp`,
    job: 82859,
    image: 289114,
  },
  paradeBalloonHull: {
    path: `${ROOT}/props/parade-balloon-hull.webp`,
    job: 82860,
    image: 289115,
  },
  paradeStiltUpper: {
    path: `${ROOT}/props/parade-stilt-walker-upper.webp`,
    job: 82861,
    image: 289116,
  },
  paradeInterior: {
    path: `${ROOT}/props/parade-interior-panel.webp`,
    job: 82862,
    image: 289117,
  },
} as const satisfies Record<string, PlumberKeeper>

// Rendered Cottongear Coaster candidates (Conductor COTTONGEAR-COASTER ledger),
// not yet visually reviewed or installed. Opt-in; actual writes still require
// admin curation. Ride surfaces, forks, bounce and collision stay code-owned.
export const COTTONGEAR_DELIVERY_CANDIDATES = {
  cottongearCottonCar: {
    path: `${ROOT}/props/cottongear-cotton-car.webp`,
    job: 82884,
    image: 289182,
  },
  cottongearSugarCar: {
    path: `${ROOT}/props/cottongear-sugar-car.webp`,
    job: 82885,
    image: 289183,
  },
  cottongearTunnel: {
    path: `${ROOT}/props/cottongear-maintenance-tunnel.webp`,
    job: 82886,
    image: 289184,
  },
  cottongearBrokenLoop: {
    path: `${ROOT}/props/cottongear-broken-loop.webp`,
    job: 82887,
    image: 289185,
  },
  cottongearStationCanopy: {
    path: `${ROOT}/props/cottongear-station-canopy.webp`,
    job: 82888,
    image: 289186,
  },
  cottongearSpunSugarCloud: {
    path: `${ROOT}/props/cottongear-spun-sugar-cloud.webp`,
    job: 82889,
    image: 289187,
  },
} as const satisfies Record<string, PlumberKeeper>

// Strongman Alley keepers (Conductor STRONGMAN-ALLEY ledger, reviewed
// 2026-12-12/13 PT). The striker mast and seesaw pivot come from the
// STRONGMAN-ALLEY-FIXES-1 re-render (closed silhouettes, no bell on the mast).
// Opt-in; writes still require admin curation. Bells, seesaw angles, crate
// breaks, belts and collision stay code-owned.
export const STRONGMAN_DELIVERY_CANDIDATES = {
  strongmanBackdrop: {
    path: `${ROOT}/props/strongman-alley-backdrop.webp`,
    job: 82863,
    image: 289118,
  },
  strongmanStrikerMast: {
    path: `${ROOT}/props/strongman-striker-mast.webp`,
    job: 83647,
    image: 289308,
  },
  strongmanSeesawPlank: {
    path: `${ROOT}/props/strongman-seesaw-plank.webp`,
    job: 82865,
    image: 289120,
  },
  strongmanSeesawPivot: {
    path: `${ROOT}/props/strongman-seesaw-pivot.webp`,
    job: 83648,
    image: 289309,
  },
  strongmanWeighInTent: {
    path: `${ROOT}/props/strongman-weigh-in-tent.webp`,
    job: 82867,
    image: 289122,
  },
  strongmanBigTop: {
    path: `${ROOT}/props/strongman-big-top-gravity.webp`,
    job: 82868,
    image: 289123,
  },
  strongmanFinale: {
    path: `${ROOT}/props/strongman-finale-midway.webp`,
    job: 82869,
    image: 289124,
  },
  strongmanFunhouse: {
    path: `${ROOT}/props/strongman-funhouse.webp`,
    job: 82870,
    image: 289125,
  },
  strongmanEncore: {
    path: `${ROOT}/props/strongman-sideshow-encore.webp`,
    job: 82871,
    image: 289126,
  },
} as const satisfies Record<string, PlumberKeeper>

// Windmill Platform keepers (Conductor WINDMILL-PLATFORM ledger, reviewed
// 2026-12-13): windmill country as the far backdrop, a gear room interior in
// both windmill rooms, the keyed tower behind the mill's tile tower, one sail
// blade drawn along each turning sail and the cloud bank island on the cloud
// ledge. Sail and gear decks, updrafts, kites and collision stay code-owned;
// opt-in, writes still require admin curation.
export const WINDMILL_DELIVERY_CANDIDATES = {
  windmillCountryBackdrop: {
    path: `${ROOT}/props/windmill-country-backdrop.webp`,
    job: 83684,
    image: 289514,
  },
  windmillGearRoomInterior: {
    path: `${ROOT}/props/windmill-gear-room-interior.webp`,
    job: 83685,
    image: 289515,
  },
  windmillTower: {
    path: `${ROOT}/props/windmill-tower.webp`,
    job: 83686,
    image: 289516,
  },
  windmillSail: {
    path: `${ROOT}/props/windmill-sail.webp`,
    job: 83687,
    image: 289517,
  },
  cloudIsland: {
    path: `${ROOT}/props/cloud-island.webp`,
    job: 83688,
    image: 289518,
  },
} as const satisfies Record<string, PlumberKeeper>

// Mirror Ticket Hall keepers (Conductor MIRROR-TICKET-HALL ledger): the four
// renders an agent frame review kept on 2026-12-13. The ticket booth (83633)
// and Hall of Two plate (83637) were rejected for magenta that survives the
// key, so their slots stay code-drawn. Opt-in; actual writes still require
// admin curation. Mirrored collision, turns, exit, twin and crack stay
// code-owned.
export const MIRROR_HALL_DELIVERY_CANDIDATES = {
  mirrorReflectionHall: {
    path: `${ROOT}/props/mirror-reflection-hall.webp`,
    job: 83632,
    image: 289285,
  },
  mirrorCrackedFloor: {
    path: `${ROOT}/props/mirror-cracked-floor.webp`,
    job: 83634,
    image: 289287,
  },
  mirrorGalleryLoop: {
    path: `${ROOT}/props/mirror-gallery-loop.webp`,
    job: 83635,
    image: 289288,
  },
  mirrorStandingFrame: {
    path: `${ROOT}/props/mirror-standing-frame.webp`,
    job: 83636,
    image: 289289,
  },
} as const satisfies Record<string, PlumberKeeper>

// Silica Steps keepers (Conductor SILICA-STEPS ledger, reviewed 2026-12-14):
// the crystal cavern as the far backdrop over the Silica insert, the drip cave
// interior under the quartz arch, and keyed props for the crystal faces, the
// prism locks' prisms and the quartz arch over the mid checkpoint. Pool
// reflections, ricochets, prism timing, Through the Pool and collision stay
// code-owned; opt-in, writes still require admin curation.
export const SILICA_DELIVERY_CANDIDATES = {
  silicaCaveBackdrop: {
    path: `${ROOT}/props/silica-cave-backdrop.webp`,
    job: 83711,
    image: 289601,
  },
  silicaDripCave: {
    path: `${ROOT}/props/silica-drip-cave.webp`,
    job: 83712,
    image: 289602,
  },
  silicaCrystalFace: {
    path: `${ROOT}/props/silica-crystal-face.webp`,
    job: 83713,
    image: 289603,
  },
  silicaPrism: {
    path: `${ROOT}/props/silica-prism.webp`,
    job: 83714,
    image: 289604,
  },
  silicaQuartzArch: {
    path: `${ROOT}/props/silica-quartz-arch.webp`,
    job: 83715,
    image: 289605,
  },
} as const satisfies Record<string, PlumberKeeper>

// Glowpipe Caverns keepers (Conductor GLOWPIPE-CAVERNS ledger, reviewed
// 2026-12-14): the glowpipe cavern as the far backdrop over the 6-2 insert,
// the miners' lamp room interior (also, dimmed, the lower mine's), and keyed
// props for the glowpipes, the carried glowstone and the dead glowpipe at the
// spur's end. Pulse timing, pool reflections, Blackout Beat, the glowstone's
// light and collision stay code-owned; opt-in, writes still require admin
// curation.
export const GLOWPIPE_DELIVERY_CANDIDATES = {
  glowpipeCavernsBackdrop: {
    path: `${ROOT}/props/glowpipe-caverns-backdrop.webp`,
    job: 83721,
    image: 289624,
  },
  glowpipeLampRoom: {
    path: `${ROOT}/props/glowpipe-lamp-room-interior.webp`,
    job: 83722,
    image: 289625,
  },
  glowpipeGlowpipe: {
    path: `${ROOT}/props/glowpipe-glowpipe.webp`,
    job: 83723,
    image: 289626,
  },
  glowpipeGlowstone: {
    path: `${ROOT}/props/glowpipe-glowstone.webp`,
    job: 83724,
    image: 289627,
  },
  glowpipeDeadGlowpipe: {
    path: `${ROOT}/props/glowpipe-dead-glowpipe.webp`,
    job: 83725,
    image: 289628,
  },
} as const satisfies Record<string, PlumberKeeper>

// Hall of Hums keepers (Conductor HALL-OF-HUMS ledger, reviewed 2026-12-14):
// the damask door gallery inside the Hush House rooms (also, dimmed, the
// whispering gallery's), the organ alcove behind its loft and checkpoint, and
// keyed props for the humming doors and every teacup haunt. Door pitches, the
// haunt songs and chip mark, quiet floors, the shades, the silent wall, Hush
// Breaks and collision stay code-owned; opt-in, writes still require admin
// curation. The wallpaper shade (289692) was rejected and is not listed.
export const HALL_OF_HUMS_DELIVERY_CANDIDATES = {
  hallOfHumsGallery: {
    path: `${ROOT}/props/hall-of-hums-gallery.webp`,
    job: 83726,
    image: 289688,
  },
  hallOfHumsOrganAlcove: {
    path: `${ROOT}/props/hall-of-hums-organ-alcove.webp`,
    job: 83727,
    image: 289689,
  },
  hallOfHumsHummingDoor: {
    path: `${ROOT}/props/hall-of-hums-door.webp`,
    job: 83728,
    image: 289690,
  },
  hallOfHumsChippedHaunt: {
    path: `${ROOT}/props/hall-of-hums-haunt.webp`,
    job: 83729,
    image: 289691,
  },
} as const satisfies Record<string, PlumberKeeper>

// Reviewed Quartz Keep paintings. Opt in by key after installation checks.
export const QUARTZ_KEEP_DELIVERY_CANDIDATES = {
  quartzKeepBackdrop: {
    path: `${ROOT}/props/quartz-keep-backdrop.webp`,
    job: 83736,
    image: 289844,
  },
  quartzKeepCuttingRoom: {
    path: `${ROOT}/props/quartz-keep-cutting-room.webp`,
    job: 83737,
    image: 289845,
  },
  quartzKeepWarden: {
    path: `${ROOT}/props/quartz-keep-warden.webp`,
    job: 83738,
    image: 289846,
  },
  quartzKeepLedge: {
    path: `${ROOT}/props/quartz-keep-ledge.webp`,
    job: 83739,
    image: 289847,
  },
  quartzKeepBell: {
    path: `${ROOT}/props/quartz-keep-bell.webp`,
    job: 83740,
    image: 289848,
  },
} as const satisfies Record<string, PlumberKeeper>

// Echo Sluice keepers (Conductor ECHO-SLUICE ledger, reviewed 2026-12-14):
// the crystal aqueduct as the far backdrop over the 6-3 insert, the flooded
// inspection gallery inside the sealed water room over the sluice control,
// and keyed props for the noise gates, the hush gate and the sluice control's
// lever pedestal. Gate state, sound radius, hush-gate logic, mimics and the
// solid ring-waves stay code-owned; opt-in, writes still require admin
// curation.
export const ECHO_SLUICE_DELIVERY_CANDIDATES = {
  echoSluiceBackdrop: {
    path: `${ROOT}/props/echo-sluice-backdrop.webp`,
    job: 83731,
    image: 289839,
  },
  echoSluiceFloodedGallery: {
    path: `${ROOT}/props/echo-sluice-flooded-gallery.webp`,
    job: 83732,
    image: 289840,
  },
  echoSluiceNoiseGate: {
    path: `${ROOT}/props/echo-sluice-noise-gate.webp`,
    job: 83733,
    image: 289841,
  },
  echoSluiceHushGate: {
    path: `${ROOT}/props/echo-sluice-hush-gate.webp`,
    job: 83734,
    image: 289842,
  },
  echoSluiceControl: {
    path: `${ROOT}/props/echo-sluice-control.webp`,
    job: 83735,
    image: 289843,
  },
} as const satisfies Record<string, PlumberKeeper>

// Gondola Keep keepers (Conductor GONDOLA-KEEP ledger, reviewed 2026-12-14):
// the keep-in-the-clouds sky as the far backdrop, the winch room interior
// inside the winch room, and keyed props for The Weathercock's body, the
// gondola baskets on every cable well and the windmill blades of the Test.
// Wind, the Weathercock's rattle, spin and jam, Dead Calm and collision stay
// code-owned; opt-in, writes still require admin curation.
export const GONDOLA_DELIVERY_CANDIDATES = {
  gondolaKeepSky: {
    path: `${ROOT}/props/gondola-keep-sky.webp`,
    job: 83716,
    image: 289612,
  },
  gondolaKeepWinchRoom: {
    path: `${ROOT}/props/gondola-keep-winch-room.webp`,
    job: 83717,
    image: 289613,
  },
  gondolaKeepWeathercock: {
    path: `${ROOT}/props/gondola-keep-weathercock.webp`,
    job: 83718,
    image: 289614,
  },
  gondolaKeepGondola: {
    path: `${ROOT}/props/gondola-keep-gondola.webp`,
    job: 83719,
    image: 289615,
  },
  gondolaKeepWindmillBlade: {
    path: `${ROOT}/props/gondola-keep-windmill-blade.webp`,
    job: 83720,
    image: 289616,
  },
} as const satisfies Record<string, PlumberKeeper>

// Lightning Rod Run keepers (Conductor LIGHTNING-ROD-RUN ledger, reviewed
// 2026-12-13): the storm-tower sky as the far backdrop, the coil room
// interior inside the sealed coil room, and keyed props for the humming
// lightning rods, the transformer on the transformer landing and the storm
// gallery's lattice girders. Rod hum and strike timing, gusts, Ballast Boots,
// Charged Wildwater and collision stay code-owned; opt-in, writes still
// require admin curation.
export const ROD_RUN_DELIVERY_CANDIDATES = {
  rodRunStormSky: {
    path: `${ROOT}/props/rod-run-storm-sky.webp`,
    job: 83706,
    image: 289533,
  },
  rodRunCoilRoom: {
    path: `${ROOT}/props/rod-run-coil-room.webp`,
    job: 83707,
    image: 289534,
  },
  rodRunLightningRod: {
    path: `${ROOT}/props/rod-run-lightning-rod.webp`,
    job: 83708,
    image: 289535,
  },
  rodRunTransformer: {
    path: `${ROOT}/props/rod-run-transformer.webp`,
    job: 83709,
    image: 289536,
  },
  rodRunStormGirder: {
    path: `${ROOT}/props/rod-run-storm-girder.webp`,
    job: 83710,
    image: 289537,
  },
} as const satisfies Record<string, PlumberKeeper>

// Big Top Rigging keepers (Conductor BIG-TOP-RIGGING ledger, reviewed
// 2026-12-13): the tent-interior backdrop behind the five opening tiers, the
// hollow tent pole's interior, and keyed props for the trapeze bar, the
// Ballast-sensitive trampoline drums and the Tent Collapse sheet. Bounce,
// swing, chime timing and collision stay code-owned; opt-in, writes still
// require admin curation.
export const RIGGING_DELIVERY_CANDIDATES = {
  riggingBigTopInterior: {
    path: `${ROOT}/props/rigging-big-top-interior.webp`,
    job: 83661,
    image: 289485,
  },
  riggingTentPoleInterior: {
    path: `${ROOT}/props/rigging-tent-pole-interior.webp`,
    job: 83662,
    image: 289486,
  },
  riggingTrapezeBar: {
    path: `${ROOT}/props/rigging-trapeze-bar.webp`,
    job: 83663,
    image: 289487,
  },
  riggingTrampolineDrum: {
    path: `${ROOT}/props/rigging-trampoline-drum.webp`,
    job: 83664,
    image: 289489,
  },
  riggingCollapseCanvas: {
    path: `${ROOT}/props/rigging-collapse-canvas.webp`,
    job: 83665,
    image: 289490,
  },
} as const satisfies Record<string, PlumberKeeper>

// Becalmed Inn keepers (Conductor BECALMED-INN ledger, reviewed 2026-12-13):
// the dining room (cropped to its painted band) as the Hush House's far
// backdrop, the bell tower interior inside the tower room, the keyed brass
// weathervane over each door, the thrown-open window and the Storm Indoors
// furniture sheet (chair, table, dresser). Draughts, vanes' direction,
// furniture flights and collision stay code-owned; opt-in, writes still
// require admin curation.
export const INN_DELIVERY_CANDIDATES = {
  becalmedInnInterior: {
    path: `${ROOT}/props/becalmed-inn-interior.webp`,
    job: 83675,
    image: 289505,
  },
  becalmedInnBellTower: {
    path: `${ROOT}/props/becalmed-inn-bell-tower.webp`,
    job: 83676,
    image: 289506,
  },
  becalmedInnWeathervane: {
    path: `${ROOT}/props/becalmed-inn-weathervane.webp`,
    job: 83677,
    image: 289507,
  },
  becalmedInnOpenWindow: {
    path: `${ROOT}/props/becalmed-inn-open-window.webp`,
    job: 83678,
    image: 289508,
  },
  becalmedInnFlyingFurniture: {
    path: `${ROOT}/props/becalmed-inn-flying-furniture.webp`,
    job: 83679,
    image: 289509,
  },
} as const satisfies Record<string, PlumberKeeper>

// Calliope Keep keepers (Conductor CALLIOPE-KEEP ledger, reviewed
// 2026-12-13): the organ loft as the keep's far backdrop, the bellows room
// inside the two pipe rooms, the keyed steam organ front for The Calliope and
// the keyed beat piston over each piston deck. Beats, the music box, the
// boss's pipes and collision stay code-owned; opt-in, writes still require
// admin curation.
export const CALLIOPE_DELIVERY_CANDIDATES = {
  calliopeOrganLoft: {
    path: `${ROOT}/props/calliope-organ-loft.webp`,
    job: 83680,
    image: 289510,
  },
  calliopeBellowsRoom: {
    path: `${ROOT}/props/calliope-bellows-room.webp`,
    job: 83681,
    image: 289511,
  },
  calliopeOrganFront: {
    path: `${ROOT}/props/calliope-organ-front.webp`,
    job: 83682,
    image: 289512,
  },
  calliopeBeatPiston: {
    path: `${ROOT}/props/calliope-beat-piston.webp`,
    job: 83683,
    image: 289513,
  },
} as const satisfies Record<string, PlumberKeeper>

// Clocktop Big Wheel keepers (Conductor CLOCKTOP-BIG-WHEEL ledger, reviewed
// 2026-12-14): the big-wheel chamber interior as the castle's far backdrop,
// the clockwork gallery behind each gallery bay, the keyed gondola over each
// wheel gondola and the keyed great clock face behind the wheel hub. The
// wheel's turn, spokes, hub, clock stops and collision stay code-owned;
// opt-in, writes still require admin curation.
export const CLOCKTOP_DELIVERY_CANDIDATES = {
  clocktopWheelInterior: {
    path: `${ROOT}/props/clocktop-wheel-interior.webp`,
    job: 83689,
    image: 289519,
  },
  clocktopClockworkGallery: {
    path: `${ROOT}/props/clocktop-clockwork-gallery.webp`,
    job: 83690,
    image: 289520,
  },
  clocktopGondola: {
    path: `${ROOT}/props/clocktop-gondola.webp`,
    job: 83691,
    image: 289521,
  },
  clocktopClockFace: {
    path: `${ROOT}/props/clocktop-clock-face.webp`,
    job: 83692,
    image: 289522,
  },
} as const satisfies Record<string, PlumberKeeper>

// Ropeway Home keepers (Conductor ROPEWAY-HOME ledger, reviewed 2026-12-13):
// the cliff of hanging homes as the far backdrop, a home interior inside the
// two front-door rooms, the keyed cable car over each moving car and the
// cable station booth behind the station deck. Car schedules, snapping,
// collision and the mite rain stay code-owned; opt-in, writes still require
// admin curation.
export const ROPEWAY_DELIVERY_CANDIDATES = {
  ropewayCliffHomes: {
    path: `${ROOT}/props/ropeway-cliff-homes.webp`,
    job: 83666,
    image: 289491,
  },
  ropewayHomeInterior: {
    path: `${ROOT}/props/ropeway-home-interior.webp`,
    job: 83667,
    image: 289492,
  },
  ropewayCableCar: {
    path: `${ROOT}/props/ropeway-cable-car.webp`,
    job: 83668,
    image: 289493,
  },
  ropewayCableStation: {
    path: `${ROOT}/props/ropeway-cable-station.webp`,
    job: 83669,
    image: 289494,
  },
} as const satisfies Record<string, PlumberKeeper>

// Thunder Station keepers (Conductor THUNDER-STATION ledger, reviewed
// 2026-12-14): the storm sky as the far backdrop over the station extension,
// the signal house interior inside the walk-through house, the storm mast
// behind the Gear ladder and the Eye of the Storm tap gauge. Admiral Gust
// keeps the game's established boss stills. Phases, the deck turn, the eye's
// float, tells and collision stay code-owned; opt-in, writes still require
// admin curation.
export const THUNDER_DELIVERY_CANDIDATES = {
  thunderStationStormSky: {
    path: `${ROOT}/props/thunder-station-storm-sky.webp`,
    job: 83701,
    image: 289527,
  },
  thunderSignalHouseInterior: {
    path: `${ROOT}/props/thunder-signal-house-interior.webp`,
    job: 83702,
    image: 289528,
  },
  thunderStormMast: {
    path: `${ROOT}/props/thunder-storm-mast.webp`,
    job: 83704,
    image: 289530,
  },
  thunderStormGauge: {
    path: `${ROOT}/props/thunder-storm-gauge.webp`,
    job: 83705,
    image: 289531,
  },
} as const satisfies Record<string, PlumberKeeper>

// Airship Sorting Yard keepers (Conductor AIRSHIP-SORTING-YARD ledger,
// reviewed 2026-12-13): the moored-airship sky as the far backdrop, the cargo
// hold interior inside the warehouse hold, the keyed deck crate on each crate
// slot, the Gear's parcel and the crane hook over its pallet. Crate timing,
// Cargo Rains Up, the swing and collision stay code-owned; opt-in, writes
// still require admin curation.
export const AIRSHIP_DELIVERY_CANDIDATES = {
  airshipYardSky: {
    path: `${ROOT}/props/airship-yard-sky.webp`,
    job: 83670,
    image: 289497,
  },
  airshipCargoHold: {
    path: `${ROOT}/props/airship-cargo-hold.webp`,
    job: 83671,
    image: 289498,
  },
  airshipSortingCrate: {
    path: `${ROOT}/props/airship-sorting-crate.webp`,
    job: 83672,
    image: 289499,
  },
  airshipGearParcel: {
    path: `${ROOT}/props/airship-gear-parcel.webp`,
    job: 83673,
    image: 289500,
  },
  airshipCraneHook: {
    path: `${ROOT}/props/airship-crane-hook.webp`,
    job: 83674,
    image: 289501,
  },
} as const satisfies Record<string, PlumberKeeper>

// Long Drop keepers (Conductor LONG-DROP ledger, reviewed 2026-12-15): the
// windward side cave as the Gear cave's backdrop, and keyed props for the
// brittle crystal floors, the shaft wind vents and the mid-shaft inspection
// ledge. Replacement shaft 83776/290053 was reviewed from artifact 16879868529:
// open centre, no false platforms. The rejected 289877 stays excluded.
// Descent camera, wind, crystal breaks,
// Falling Up and collision stay code-owned; opt-in, writes still require admin
// curation.
export const LONG_DROP_DELIVERY_CANDIDATES = {
  longDropShaft: {
    path: `${ROOT}/props/long-drop-shaft.webp`,
    job: 83776,
    image: 290053,
  },
  longDropSideCave: {
    path: `${ROOT}/props/long-drop-side-cave.webp`,
    job: 83742,
    image: 289878,
  },
  longDropCrystalFloor: {
    path: `${ROOT}/props/long-drop-crystal-floor.webp`,
    job: 83743,
    image: 289879,
  },
  longDropWindVent: {
    path: `${ROOT}/props/long-drop-wind-vent.webp`,
    job: 83744,
    image: 289880,
  },
  longDropMidLedge: {
    path: `${ROOT}/props/long-drop-mid-ledge.webp`,
    job: 83745,
    image: 289881,
  },
} as const satisfies Record<string, PlumberKeeper>

// Neon Tiles keepers (Conductor NEON-TILES ledger, reviewed 2026-12-15): the
// night-market rooftops as the far backdrop over the 7-1 rooftop extension,
// the attic laundries interior for the Sub chamber, and keyed props for the
// noodle-stand awning, the rooftop water tank and the paper-lantern string
// (reviewed 2026-12-15 after it finished rendering). Letter signs, the blink clock, Neon Rush bands, momentum and
// collision stay code-owned; opt-in, writes still require admin curation.
export const NEON_TILES_DELIVERY_CANDIDATES = {
  neonTilesRooftopsBackdrop: {
    path: `${ROOT}/props/neon-tiles-rooftops-backdrop.webp`,
    job: 83865,
    image: 290115,
  },
  neonTilesAtticLaundries: {
    path: `${ROOT}/props/neon-tiles-attic-laundries-interior.webp`,
    job: 83866,
    image: 290116,
  },
  neonTilesNoodleAwning: {
    path: `${ROOT}/props/neon-tiles-noodle-awning.webp`,
    job: 83867,
    image: 290117,
  },
  neonTilesWaterTank: {
    path: `${ROOT}/props/neon-tiles-water-tank.webp`,
    job: 83868,
    image: 290118,
  },
  neonTilesLanternString: {
    path: `${ROOT}/props/neon-tiles-lantern-string.webp`,
    job: 83869,
    image: 290119,
  },
} as const satisfies Record<string, PlumberKeeper>

// Chimney Lantern Chase keepers (Conductor CHIMNEY-LANTERN-CHASE ledger,
// reviewed 2026-12-16): the night-market chimney skyline as the far backdrop
// over the 7-2 chimney district and soot chase, plus the bell roof belfry,
// rolling soot crest and rising lantern (reviewed 2026-12-16 PT). The first
// flue facade (83977) was rejected: its upper half is a solid brick wall, not
// the open flue the Gear climb needs. Its retry (84022, reviewed 2026-12-17
// PT) keeps the centre open and dresses the flue walls and cap. Soot tide
// timing, bell respite, lantern swarm lifts and collision stay code-owned;
// opt-in, writes still require admin curation.
export const CHIMNEY_CHASE_DELIVERY_CANDIDATES = {
  chimneyChaseRooftopBackdrop: {
    path: `${ROOT}/props/chimney-chase-rooftop-backdrop.webp`,
    job: 83976,
    image: 290185,
  },
  chimneyChaseBellRoof: {
    path: `${ROOT}/props/chimney-chase-bell-roof.webp`,
    job: 83978,
    image: 290285,
  },
  chimneyChaseSootCrest: {
    path: `${ROOT}/props/chimney-chase-soot-crest.webp`,
    job: 83979,
    image: 290286,
  },
  chimneyChaseRisingLantern: {
    path: `${ROOT}/props/chimney-chase-rising-lantern.webp`,
    job: 83980,
    image: 290287,
  },
  chimneyChaseFlueFacade: {
    path: `${ROOT}/props/chimney-chase-flue-facade.webp`,
    job: 84022,
    image: 290311,
  },
} as const satisfies Record<string, PlumberKeeper>

// Paper Lantern Teahouse keepers (Conductor PAPER-LANTERN-TEAHOUSE ledger,
// reviewed 2026-12-17 PT): the sliding paper screen, the garden pavilion
// backdrop for the Garden Pavilion room, the shadow cabinet behind the hidden
// Gear and the whistle kettle by the final screen. The paper halls interior
// (84076) was rejected: it paints human silhouettes on the screens despite
// the no-people brief, in a receding corridor rather than a side-on view, so
// the other rooms keep the World 7 plates. Screen timing, shadow doors and
// collision stay code-owned; opt-in, writes still require admin curation.
export const TEAHOUSE_DELIVERY_CANDIDATES = {
  teahousePaperHalls: {
    path: `${ROOT}/props/teahouse-paper-halls.webp`,
    job: 84082,
    image: 290382,
  },
  teahouseSlidingScreen: {
    path: `${ROOT}/props/teahouse-sliding-screen.webp`,
    job: 84077,
    image: 290367,
  },
  teahouseGardenPavilion: {
    path: `${ROOT}/props/teahouse-garden-pavilion.webp`,
    job: 84078,
    image: 290368,
  },
  teahouseShadowCabinet: {
    path: `${ROOT}/props/teahouse-shadow-cabinet.webp`,
    job: 84079,
    image: 290369,
  },
  teahouseWhistleKettle: {
    path: `${ROOT}/props/teahouse-whistle-kettle.webp`,
    job: 84080,
    image: 290370,
  },
} as const satisfies Record<string, PlumberKeeper>

// Geode Filter originals reviewed from Actions artifact 16928874468.
export const GEODE_FILTER_DELIVERY_CANDIDATES = {
  geodeFilterBackdrop: {
    path: `${ROOT}/props/geode-filter-backdrop.webp`,
    job: 83768,
    image: 290008,
  },
  geodeFilterBed: {
    path: `${ROOT}/props/geode-filter-bed.webp`,
    job: 83769,
    image: 290009,
  },
  geodeFilterAlcove: {
    path: `${ROOT}/props/geode-filter-prism-alcove.webp`,
    job: 83770,
    image: 290010,
  },
  geodeFilterBridge: {
    path: `${ROOT}/props/geode-filter-prism-bridge.webp`,
    job: 83771,
    image: 290011,
  },
  geodeFilterBurrow: {
    path: `${ROOT}/props/geode-filter-burrow-marker.webp`,
    job: 83772,
    image: 290012,
  },
} as const satisfies Record<string, PlumberKeeper>

// Reviewed Market Clock Spire originals, artifact 17157999160.
export const CLOCK_SPIRE_DELIVERY_CANDIDATES = {
  clockSpireFace: {
    path: `${ROOT}/props/clock-spire-clock-face.webp`,
    job: 84062,
    image: 290352,
  },
  clockSpireMinute: {
    path: `${ROOT}/props/clock-spire-minute-hand.webp`,
    job: 84063,
    image: 290353,
  },
  clockSpireHour: {
    path: `${ROOT}/props/clock-spire-hour-hand.webp`,
    job: 84064,
    image: 290354,
  },
  clockSpireCage: {
    path: `${ROOT}/props/clock-spire-bell-cage.webp`,
    job: 84065,
    image: 290355,
  },
} as const satisfies Record<string, PlumberKeeper>

// World 7 Laundry Line Leap keepers, reviewed in artifact 17157999160.
export const LAUNDRY_DELIVERY_CANDIDATES = {
  laundryRooftops: {
    path: `${ROOT}/props/laundry-line-rooftops.webp`,
    job: 84058,
    image: 290348,
  },
  laundryDryingLoft: {
    path: `${ROOT}/props/laundry-drying-loft.webp`,
    job: 84059,
    image: 290349,
  },
  laundryWashingLine: {
    path: `${ROOT}/props/laundry-washing-line.webp`,
    job: 84060,
    image: 290350,
  },
  laundryFloatingSail: {
    path: `${ROOT}/props/laundry-floating-sail.webp`,
    job: 84061,
    image: 290351,
  },
} as const satisfies Record<string, PlumberKeeper>

// World 7 Bazaar source keepers, visually reviewed in Conductor.
export const BAZAAR_DELIVERY_CANDIDATES = {
  bazaarLanternRow: {
    path: `${ROOT}/props/bazaar-lantern-row.webp`,
    job: 84098,
    image: 290383,
  },
  bazaarTradeStalls: {
    path: `${ROOT}/props/bazaar-trade-stalls.webp`,
    job: 84067,
    image: 290357,
  },
  bazaarDrainGrate: {
    path: `${ROOT}/props/bazaar-drain-grate.webp`,
    job: 84099,
    image: 290416,
  },
  bazaarFoldedStall: {
    path: `${ROOT}/props/bazaar-folded-stall.webp`,
    job: 84069,
    image: 290359,
  },
} as const satisfies Record<string, PlumberKeeper>

// World 7 Pagoda keepers, reviewed in Conductor. Rejected whistle poses omitted.
export const PAGODA_DELIVERY_CANDIDATES = {
  pagodaTiers: {
    path: `${ROOT}/props/pagoda-keep-tiers.webp`,
    job: 84100,
    image: 290417,
  },
  pagodaKettleVent: {
    path: `${ROOT}/props/pagoda-kettle-vent.webp`,
    job: 84071,
    image: 290361,
  },
  pagodaBellLoft: {
    path: `${ROOT}/props/pagoda-bell-loft.webp`,
    job: 84072,
    image: 290362,
  },
  pagodaFloatingTeacup: {
    path: `${ROOT}/props/pagoda-floating-teacup.webp`,
    job: 84073,
    image: 290363,
  },
  pagodaSteepwellIdle: {
    path: `${ROOT}/props/pagoda-sir-steepwell-idle.webp`,
    job: 84074,
    image: 290364,
  },
} as const satisfies Record<string, PlumberKeeper>

// 8-2 The Pump Archives (conductor PUMP-ARCHIVES.yaml): the filing-stacks
// backdrop, the power booth cabinet, the gilded exhibit frame and the reading
// room plate. Booth stock, gates and exhibit rooms stay code-owned.
export const PUMP_ARCHIVES_DELIVERY_CANDIDATES = {
  pumpArchivesStacks: {
    path: `${ROOT}/props/pump-archives-stacks.webp`,
    job: 84459,
    image: 290639,
  },
  pumpArchivesPowerBooth: {
    path: `${ROOT}/props/pump-archives-power-booth.webp`,
    job: 84460,
    image: 290640,
  },
  pumpArchivesExhibitFrame: {
    path: `${ROOT}/props/pump-archives-exhibit-frame.webp`,
    job: 84461,
    image: 290641,
  },
  pumpArchivesReadingRoom: {
    path: `${ROOT}/props/pump-archives-reading-room.webp`,
    job: 84462,
    image: 290642,
  },
} as const satisfies Record<string, PlumberKeeper>

// World 8 Reservoir Assault keepers, visually reviewed in Conductor.
export const RESERVOIR_DELIVERY_CANDIDATES = {
  reservoirDamWalk: {
    path: `${ROOT}/props/reservoir-dam-walk.webp`,
    job: 84451,
    image: 290631,
  },
  reservoirIntakeGrille: {
    path: `${ROOT}/props/reservoir-intake-grille.webp`,
    job: 84452,
    image: 290632,
  },
  reservoirPumpGallery: {
    path: `${ROOT}/props/reservoir-pump-gallery.webp`,
    job: 84453,
    image: 290633,
  },
  reservoirBeachedMachinery: {
    path: `${ROOT}/props/reservoir-beached-machinery.webp`,
    job: 84454,
    image: 290634,
  },
} as const satisfies Record<string, PlumberKeeper>

// World 8 Sky Siphon keepers, reviewed in Conductor (SKY-SIPHON.yaml).
export const SKY_SIPHON_DELIVERY_CANDIDATES = {
  skySiphonInterior: {
    path: `${ROOT}/props/sky-siphon-interior.webp`,
    job: 84455,
    image: 290635,
  },
  skySiphonHalfwayValve: {
    path: `${ROOT}/props/sky-siphon-halfway-valve.webp`,
    job: 84456,
    image: 290636,
  },
  skySiphonPistonHead: {
    path: `${ROOT}/props/sky-siphon-piston-head.webp`,
    job: 84457,
    image: 290637,
  },
  skySiphonWindow: {
    path: `${ROOT}/props/sky-siphon-window.webp`,
    job: 84458,
    image: 290638,
  },
} as const satisfies Record<string, PlumberKeeper>

// World 8 The Curator's Gallery keepers, reviewed in Conductor (CURATORS-GALLERY.yaml).
export const CURATORS_GALLERY_DELIVERY_CANDIDATES = {
  curatorsGalleryHalls: {
    path: `${ROOT}/props/curators-gallery-halls.webp`,
    job: 84525,
    image: 290666,
  },
  curatorsGalleryDoorFrame: {
    path: `${ROOT}/props/curators-gallery-door-frame.webp`,
    job: 84526,
    image: 290667,
  },
  curatorsGalleryPlinth: {
    path: `${ROOT}/props/curators-gallery-plinth.webp`,
    job: 84527,
    image: 290668,
  },
  curatorsGalleryStudio: {
    path: `${ROOT}/props/curators-gallery-restoration-studio.webp`,
    job: 84528,
    image: 290669,
  },
} as const satisfies Record<string, PlumberKeeper>

// World 8 Spillway Bastion keepers, reviewed in Conductor (SPILLWAY-BASTION.yaml).
// Undercurator Ewer's two poses install together in their own batch.
export const SPILLWAY_BASTION_DELIVERY_CANDIDATES = {
  spillwayBastionInterior: {
    path: `${ROOT}/props/spillway-bastion-interior.webp`,
    job: 84529,
    image: 290670,
  },
  spillwayBastionGatehouse: {
    path: `${ROOT}/props/spillway-bastion-gatehouse.webp`,
    job: 84530,
    image: 290671,
  },
  spillwayBastionCurtain: {
    path: `${ROOT}/props/spillway-bastion-curtain.webp`,
    job: 84531,
    image: 290672,
  },
} as const satisfies Record<string, PlumberKeeper>

// Undercurator Ewer's reviewed bow tell and his redrawn idle pose
// (SPILLWAY-BASTION-FIXES-1.yaml). The painted Ewer only appears once both
// poses are delivered.
export const SPILLWAY_EWER_DELIVERY_CANDIDATES = {
  spillwayBastionEwerIdle: {
    path: `${ROOT}/props/spillway-bastion-ewer-idle.webp`,
    job: 84617,
    image: 290714,
  },
  spillwayBastionEwerBow: {
    path: `${ROOT}/props/spillway-bastion-ewer-bow.webp`,
    job: 84533,
    image: 290674,
  },
} as const satisfies Record<string, PlumberKeeper>

// Upstream Sky Orchard Updraft keepers, reviewed in Conductor (ORCHARD-UPDRAFT.yaml).
export const ORCHARD_UPDRAFT_DELIVERY_CANDIDATES = {
  orchardUpdraftBackdrop: {
    path: `${ROOT}/props/orchard-updraft-backdrop.webp`,
    job: 84534,
    image: 290675,
  },
  orchardUpdraftSpringfruit: {
    path: `${ROOT}/props/orchard-updraft-springfruit.webp`,
    job: 84535,
    image: 290676,
  },
  orchardUpdraftCloudIsland: {
    path: `${ROOT}/props/orchard-updraft-cloud-island.webp`,
    job: 84536,
    image: 290677,
  },
  orchardUpdraftBypassValve: {
    path: `${ROOT}/props/orchard-updraft-bypass-valve.webp`,
    job: 84537,
    image: 290678,
  },
} as const satisfies Record<string, PlumberKeeper>

// Upstream Sky Cloudwell keepers, reviewed in Conductor (CLOUDWELL.yaml).
export const CLOUDWELL_DELIVERY_CANDIDATES = {
  cloudwellBackdrop: {
    path: `${ROOT}/props/cloudwell-backdrop.webp`,
    job: 84711,
    image: 290867,
  },
  cloudwellCloudBank: {
    path: `${ROOT}/props/cloudwell-cloud-bank.webp`,
    job: 84712,
    image: 290868,
  },
  cloudwellDraughtVent: {
    path: `${ROOT}/props/cloudwell-draught-vent.webp`,
    job: 84713,
    image: 290869,
  },
  cloudwellWellRim: {
    path: `${ROOT}/props/cloudwell-well-rim.webp`,
    job: 84714,
    image: 290870,
  },
} as const satisfies Record<string, PlumberKeeper>

// Upstream Sky Prism Rain keepers, reviewed in Conductor (PRISM-RAIN.yaml).
export const PRISM_RAIN_DELIVERY_CANDIDATES = {
  prismRainBackdrop: {
    path: `${ROOT}/props/prism-rain-backdrop.webp`,
    job: 84719,
    image: 290875,
  },
  prismRainDrop: {
    path: `${ROOT}/props/prism-rain-drop.webp`,
    job: 84720,
    image: 290876,
  },
  prismRainCrystalFace: {
    path: `${ROOT}/props/prism-rain-crystal-face.webp`,
    job: 84721,
    image: 290877,
  },
  prismRainBypassValve: {
    path: `${ROOT}/props/prism-rain-bypass-valve.webp`,
    job: 84722,
    image: 290878,
  },
} as const satisfies Record<string, PlumberKeeper>

// Upstream Sky Lantern Comet keepers, reviewed in Conductor (LANTERN-COMET.yaml).
export const LANTERN_COMET_DELIVERY_CANDIDATES = {
  lanternCometBackdrop: {
    path: `${ROOT}/props/lantern-comet-backdrop.webp`,
    job: 84715,
    image: 290871,
  },
  lanternCometComet: {
    path: `${ROOT}/props/lantern-comet-comet.webp`,
    job: 84716,
    image: 290872,
  },
  lanternCometBarge: {
    path: `${ROOT}/props/lantern-comet-barge.webp`,
    job: 84717,
    image: 290873,
  },
  lanternCometBlock: {
    path: `${ROOT}/props/lantern-comet-block.webp`,
    job: 84718,
    image: 290874,
  },
} as const satisfies Record<string, PlumberKeeper>

// Upstream Sky Headwater keepers, reviewed in Conductor (HEADWATER.yaml).
export const HEADWATER_DELIVERY_CANDIDATES = {
  headwaterBackdrop: {
    path: `${ROOT}/props/headwater-backdrop.webp`,
    job: 85169,
    image: 291333,
  },
  headwaterFalls: {
    path: `${ROOT}/props/headwater-falls.webp`,
    job: 85170,
    image: 291334,
  },
  headwaterSpring: {
    path: `${ROOT}/props/headwater-spring.webp`,
    job: 85171,
    image: 291335,
  },
  headwaterIslet: {
    path: `${ROOT}/props/headwater-islet.webp`,
    job: 85172,
    image: 291336,
  },
  headwaterDownstreamCoda: {
    path: `${ROOT}/props/headwater-downstream-coda.webp`,
    job: 85173,
    image: 291337,
  },
} as const satisfies Record<string, PlumberKeeper>

// World 8 Valveheart keepers, reviewed in Conductor (VALVEHEART.yaml).
export const VALVEHEART_DELIVERY_CANDIDATES = {
  valveheartInterior: {
    path: `${ROOT}/props/valveheart-interior.webp`,
    job: 84723,
    image: 290879,
  },
  valveheartGateFrame: {
    path: `${ROOT}/props/valveheart-gate-frame.webp`,
    job: 84724,
    image: 290880,
  },
  valveheartGateDoor: {
    path: `${ROOT}/props/valveheart-gate-door.webp`,
    job: 84725,
    image: 290881,
  },
  valveheartValve: {
    path: `${ROOT}/props/valveheart-valve.webp`,
    job: 84726,
    image: 290882,
  },
  valveheartTeoCell: {
    path: `${ROOT}/props/valveheart-teo-cell.webp`,
    job: 84727,
    image: 290883,
  },
  valveheartOutflow: {
    path: `${ROOT}/props/valveheart-outflow.webp`,
    job: 84728,
    image: 290884,
  },
} as const satisfies Record<string, PlumberKeeper>

// The Ballast Boots and Bellows pickups, reviewed in Conductor
// (POWER-UP-PICTURES.yaml). The cabinet already draws props/<power>.webp and
// falls back to a word without it.
export const POWER_UP_DELIVERY_CANDIDATES = {
  powerBallast: {
    path: `${ROOT}/props/ballast.webp`,
    job: 85325,
    image: 291495,
  },
  powerBellows: {
    path: `${ROOT}/props/bellows.webp`,
    job: 85326,
    image: 291515,
  },
} as const satisfies Record<string, PlumberKeeper>

export const PLUMBER_DELIVERY_ART = {
  ...POWER_UP_DELIVERY_CANDIDATES,
  ...CLOUDWELL_DELIVERY_CANDIDATES,
  ...PRISM_RAIN_DELIVERY_CANDIDATES,
  ...LANTERN_COMET_DELIVERY_CANDIDATES,
  ...HEADWATER_DELIVERY_CANDIDATES,
  ...VALVEHEART_DELIVERY_CANDIDATES,
  ...CURATORS_GALLERY_DELIVERY_CANDIDATES,
  ...SPILLWAY_BASTION_DELIVERY_CANDIDATES,
  ...SPILLWAY_EWER_DELIVERY_CANDIDATES,
  ...ORCHARD_UPDRAFT_DELIVERY_CANDIDATES,
  ...SKY_SIPHON_DELIVERY_CANDIDATES,
  ...RESERVOIR_DELIVERY_CANDIDATES,
  ...PUMP_ARCHIVES_DELIVERY_CANDIDATES,
  ...PAGODA_DELIVERY_CANDIDATES,
  ...BAZAAR_DELIVERY_CANDIDATES,
  ...LAUNDRY_DELIVERY_CANDIDATES,
  ...CLOCK_SPIRE_DELIVERY_CANDIDATES,
  ...GEODE_FILTER_DELIVERY_CANDIDATES,
  ...BLUEBELL_GEN2_ART,
  ...WINDMILL_DELIVERY_CANDIDATES,
  ...FOREMAN_DELIVERY_CANDIDATES,
  ...WHARVES_MARKET_ART,
  ...BONEYARD_DELIVERY_ART,
  ...KELPGLASS_DELIVERY_ART,
  ...BULWARK_DELIVERY_ART,
  ...LIGHTHOUSE_DELIVERY_ART,
  ...MOONPOOL_DELIVERY_ART,
  ...DRYDOCK_DELIVERY_ART,
  ...UPSTREAM_SKY_DELIVERY_ART,
  ...LANTERN_ORCHARD_DELIVERY_CANDIDATES,
  ...LAMPLIGHT_DELIVERY_CANDIDATES,
  ...PARADE_DELIVERY_CANDIDATES,
  ...COTTONGEAR_DELIVERY_CANDIDATES,
  ...STRONGMAN_DELIVERY_CANDIDATES,
  ...MIRROR_HALL_DELIVERY_CANDIDATES,
  ...GONDOLA_DELIVERY_CANDIDATES,
  ...SILICA_DELIVERY_CANDIDATES,
  ...GLOWPIPE_DELIVERY_CANDIDATES,
  ...QUARTZ_KEEP_DELIVERY_CANDIDATES,
  ...ECHO_SLUICE_DELIVERY_CANDIDATES,
  ...HALL_OF_HUMS_DELIVERY_CANDIDATES,
  ...ROD_RUN_DELIVERY_CANDIDATES,
  ...RIGGING_DELIVERY_CANDIDATES,
  ...INN_DELIVERY_CANDIDATES,
  ...CALLIOPE_DELIVERY_CANDIDATES,
  ...CLOCKTOP_DELIVERY_CANDIDATES,
  ...ROPEWAY_DELIVERY_CANDIDATES,
  ...THUNDER_DELIVERY_CANDIDATES,
  ...AIRSHIP_DELIVERY_CANDIDATES,
  ...LONG_DROP_DELIVERY_CANDIDATES,
  ...NEON_TILES_DELIVERY_CANDIDATES,
  ...CHIMNEY_CHASE_DELIVERY_CANDIDATES,
  ...TEAHOUSE_DELIVERY_CANDIDATES,
} as const

export type BluebellKeeperKey = keyof typeof BLUEBELL_GEN2_ART

export type PlumberDeliveryKey = keyof typeof PLUMBER_DELIVERY_ART

export const BLUEBELL_KEEPER_KEYS = Object.keys(
  BLUEBELL_GEN2_ART,
) as BluebellKeeperKey[]

/**
 * Select which pinned keepers to deliver. Callers may only name keys; the
 * destination path and ArtImage source are fixed in source, so no request can
 * write an arbitrary file or bind a different image to a runtime slot.
 * Omitted input means every approved background keeper; review candidates
 * must be selected explicitly.
 */
export function parsePlumberKeeperKeys(input: unknown): PlumberDeliveryKey[] {
  if (typeof input === 'undefined') return [...BLUEBELL_KEEPER_KEYS]
  const keys = Object.keys(PLUMBER_DELIVERY_ART)
  if (!Array.isArray(input) || input.length < 1 || input.length > keys.length) {
    throw new Error(`Expected 1-${keys.length} Save the Plumber keeper keys.`)
  }
  const seen = new Set<string>()
  return input.map((key) => {
    if (typeof key !== 'string' || !Object.hasOwn(PLUMBER_DELIVERY_ART, key)) {
      throw new Error(`Unknown Save the Plumber keeper: ${String(key)}.`)
    }
    if (seen.has(key)) throw new Error(`Duplicate keeper: ${key}.`)
    seen.add(key)
    return key as PlumberDeliveryKey
  })
}

/** Path below the mounted IMAGES_PATH share for a pinned keeper URL. */
export function plumberKeeperShareRelative(keeper: PlumberKeeper): string {
  if (
    !keeper.path.startsWith(`${ROOT}/`) ||
    !/^[a-z0-9/._-]+\.webp$/.test(keeper.path) ||
    keeper.path.includes('..')
  ) {
    throw new Error(`Unsafe keeper path: ${keeper.path}.`)
  }
  return keeper.path.slice('/images/'.length)
}
