import {
  crewPatrolAftermath,
  crewPatrolNetwork,
  patrolCrewFor,
} from './patrolCrews'
import { patrolIdentityAftermath } from './patrolIdentityAftermath'
import {
  ALL_PATROL_STORIES,
  fillStoryText,
  patrolStoryById,
  storyGrade,
  type PatrolStory,
  type StoryChoice,
  type StoryGrade,
} from './patrolStories'
import {
  ACCUSATION_WINDOW,
  INTERFERENCE_DAYS,
  villainSignsFor,
} from './villainSigns'
import {
  personalQuestEvent,
  personalStanding,
  personalFinale,
  validPersonalHistory,
  type PersonalMemory,
  type PersonalChoice as WitnessChoice,
} from './personalQuests'
import {
  personalEncounter,
  personalEnding,
  isValidPersonalHistory,
  personalOutcomeModifier,
  type PersonalHistory,
  type PersonalChapterDay,
  type PersonalChoice,
} from './identitySerial'
import {
  missionReaction,
  missionRoute,
  reactionSuitability,
} from './missionTeams'
import {
  openingRouteFor,
  isVowMemory,
  routeStanding,
  routeEpilogue,
  type VowMemory,
  type VowAction,
} from './openingRoutes'
import {
  fieldFor,
  identityFor,
  identityStoryFor,
  IDENTITY_ARCS,
} from './identityArcs'
import {
  beginPlayerEvolution,
  evolutionEncounter,
  evolutionNightModifier,
  isValidPlayerEvolution,
  recordPlayerValues,
  resolveEvolution,
  type PlayerEvolution,
  type PlayerForm,
} from './protagonistEvolution'
import {
  antagonistBeat,
  antagonistFinale,
  campaignOpponent,
  opponentPressure,
} from './opponents'
import { GUEST_IDENTITIES } from './guestIdentities'
import { campaignStagesFor } from './identityCampaignStages'
import {
  validPromCrossfireAlliance,
  type PromCrossfireAlliance,
  type CrossfireBondReceipt,
  validPromCrossfireBond,
} from './promCrossfireAlliance'
import {
  recommendedRivalFor,
  validTacticalInterlude,
  validTacticalOutcome,
  crossfirePatrolReport,
  type TacticalInterlude,
  type TacticalOutcome,
} from './tacticalInterlude'
import {
  applySocialChoice,
  applyTriadChoice,
  newSocialState,
  socialChoices,
  socialFinaleText,
  socialMissionBonus,
  triadOffers,
  validSocialState,
  type SocialContext,
  type SocialState,
  type SocialActionId,
  type TriadArcId,
  type TriadOffer,
} from './relationships'
import { CITY_SITES, type SiteId } from './cityMap'
import {
  PATROL_ZONES,
  PATROL_SECRETS,
  patrolSceneFor,
  type PatrolZoneId,
  type PatrolMemory,
  type PatrolChoice,
} from './nightPatrols'
import { districtEncounterFor } from './districtEncounters'
import { LATE_INCIDENTS } from './lateIncidents'
import {
  EXPANDED_INCIDENTS,
  EXPANDED_MISSIONS,
  FIRST_WAVE_MISSIONS,
  expandedMissionFor,
  type MissionApproach,
} from './expandedNightCases'
import { expandedPowerCallback } from './expandedPowerCallbacks'
import { returnVisitFor } from './returnVisits'
import { lateLocationFor } from './lateLocations'
import { realNightCase } from './nightCases'
import { nightCaseMorning } from './earlyNightMornings'
import {
  DISTRICT_WITNESSES,
  caseThread,
  caseTrustModifier,
  districtRecordFor,
  districtFactionRecordFor,
  delayedFactionResponse,
  recordCaseNight,
  validCaseHistory,
  type CaseMemory,
} from './caseMemory'
import {
  DISTRICT_SECRETS,
  FACTION_LABELS,
  UNANSWERED_NAMES,
  URGENCY_LABELS,
  exposedSecretFor,
  districtFinaleAid,
  missionOfferFor,
  missionResult,
  validDistrictSecrets,
  type DistrictSecret,
  type DistrictSecretMemory,
} from './missionOffers'
import {
  CAMPAIGN_ANCHORS,
  campaignAnchor,
  campaignVillain,
  campaignBetrayer,
  campaignPlotEvent,
  betrayalMemory,
  validBetrayalTrail,
  type BetrayalMemory,
  campaignAccomplice,
  CAMPAIGN_VILLAINS,
  GUEST_LIST_EVENT,
} from './campaign'
import {
  accompliceBonus,
  alignmentTrack,
  arcFinale,
  arcSeparated,
  caseLean,
  patrolChoiceLean,
  pendingArcBeat as pendingArcBeatIn,
  recordAlignmentNight,
  resolveArcBeat,
  validAlignmentLog,
  validClassmateArcs,
  type AlignmentActor,
  type AlignmentNight,
  type AlignmentTrack,
  type ArcBeatCard,
  type ArcWorld,
  type ClassmateArcs,
  type Lean,
} from './alignmentArcs'
import {
  finaleFor,
  migrateSignatureId,
  signatureById,
  POWER_VOWS,
  STATS,
  type SignaturePowerId,
  type PowerVowId,
} from './specialPowers'

export type PowerId =
  'kinetic' | 'technopathy' | 'empathy' | 'elemental' | 'spatial' | 'biotech'
export type AcademyPhase =
  'map' | 'dispatch' | 'campus' | 'debrief' | 'finale' | 'ending'
export type Grade = 'honors' | 'pass' | 'partial' | 'failed'

export const POWERS: {
  id: PowerId
  name: string
  ability: string
  drawback: string
  crest: string
}[] = [
  {
    id: 'kinetic',
    name: 'Kinetic',
    ability: 'Shield lives and move what should not move.',
    drawback: 'Collateral damage',
    crest: '✦',
  },
  {
    id: 'technopathy',
    name: 'Technopathy',
    ability: 'Hear machines whisper their secrets.',
    drawback: 'Digital footprints',
    crest: '⌘',
  },
  {
    id: 'empathy',
    name: 'Empathy',
    ability: 'See the truth between two heartbeats.',
    drawback: 'Emotional overload',
    crest: '♡',
  },
  {
    id: 'elemental',
    name: 'Elemental',
    ability: 'Rearrange a storm into an invitation.',
    drawback: 'Unpredictable weather',
    crest: '❋',
  },
  {
    id: 'spatial',
    name: 'Spatial',
    ability: 'Fold distance and bring people home.',
    drawback: 'Unstable anchors',
    crest: '◇',
  },
  {
    id: 'biotech',
    name: 'Biotech',
    ability: 'Adapt, mend and become the solution.',
    drawback: 'Personal exhaustion',
    crest: '❀',
  },
]

export const STUDENTS = [
  {
    id: 'mina',
    name: 'Mina Quill',
    title: 'Rescue engineer',
    skill: 'kinetic',
    portrait: 'MQ',
    note: 'Would rather save one person than win a competition.',
    origin: 'academy',
    introSite: 'engineering-workshop',
  },
  {
    id: 'sol',
    name: 'Sol Navarro',
    title: 'Systems prodigy',
    skill: 'technopathy',
    portrait: 'SN',
    note: 'Knows where the cameras look and where they do not.',
    origin: 'academy',
    introSite: 'archive-stacks',
  },
  {
    id: 'imani',
    name: 'Imani Vale',
    title: 'Mediator',
    skill: 'empathy',
    portrait: 'IV',
    note: 'Has a habit of hearing what people refuse to say.',
    origin: 'academy',
    introSite: 'student-commons',
  },
  {
    id: 'ash',
    name: 'Ash Calder',
    title: 'Weather artisan',
    skill: 'elemental',
    portrait: 'AC',
    note: 'Always remembers the names of the maintenance staff.',
    origin: 'academy',
    introSite: 'academy-roof',
  },
  {
    id: 'nix',
    name: 'Nix Venn',
    title: 'Portal runner',
    skill: 'spatial',
    portrait: 'NV',
    note: 'Can get anywhere except a conversation with their father.',
    origin: 'academy',
    introSite: 'transit-gate',
  },
  {
    id: 'kit',
    name: 'Kit Rowan',
    title: 'Field medic',
    skill: 'biotech',
    portrait: 'KR',
    note: 'Keeps a packet of seeds in every uniform pocket.',
    origin: 'academy',
    introSite: 'botanical-conservatory',
  },
  {
    id: 'veda',
    name: 'Professor Veda Cross',
    title: 'Disgraced stunt instructor',
    skill: 'kinetic',
    portrait: 'VC',
    origin: 'faculty',
    introSite: 'training-arena',
    note: 'An ex-stunt hero taking one last shot at glory; hates being sidelined.',
  },
  {
    id: 'mara',
    name: 'Mara Fen',
    title: 'Transit union organizer',
    skill: 'spatial',
    portrait: 'MF',
    origin: 'city',
    introSite: 'transit-union',
    note: 'Trusts shift workers more than academy legends and refuses publicity stunts.',
  },
  {
    id: 'drift',
    name: 'DRIFT-9',
    title: 'Escaped biotech experiment',
    skill: 'biotech',
    portrait: 'D9',
    origin: 'experiment',
    introSite: 'transit-lab',
    note: 'A lab-grown adult person, not a specimen; fiercely protective of fellow escapees.',
  },
  {
    id: 'tessel',
    name: 'Tessel Mire',
    title: 'Dimensional castaway',
    skill: 'elemental',
    portrait: 'TM',
    origin: 'anomaly',
    introSite: 'skyport',
    note: 'A displaced traveler who can hear weather on the other side of a portal.',
  },
  {
    id: 'jo',
    name: 'Jo Mercer',
    title: 'Underground broadcaster',
    skill: 'technopathy',
    portrait: 'JM',
    origin: 'city',
    introSite: 'media-spire',
    note: 'Will expose a cover-up, even if the revelation wrecks their reputation.',
  },
  {
    id: 'lark',
    name: 'Lark Sato',
    title: 'Civic hospital night medic',
    skill: 'empathy',
    portrait: 'LS',
    origin: 'city',
    introSite: 'civic-hospital',
    note: 'Treats people ignored by famous heroes, including those labeled villains.',
  },
  {
    id: 'vesna',
    name: 'Vesna Duarte',
    title: 'Student-council fixer',
    skill: 'empathy',
    portrait: 'VD',
    origin: 'academy',
    introSite: 'ethics-hall',
    note: 'Knows which student council favors the dean sold, and will not help hide the original minutes.',
  },
  {
    id: 'bram',
    name: 'Bram Kowalczyk',
    title: 'Prom committee organizer',
    skill: 'kinetic',
    portrait: 'BK',
    origin: 'academy',
    introSite: 'theater-wing',
    note: 'Can brace the ballroom rig; distrusts a prom committee that uses volunteers as scapegoats.',
  },
  {
    id: 'femi',
    name: 'Femi Ilunga',
    title: 'Reluctant publicity sidekick',
    skill: 'elemental',
    portrait: 'FI',
    origin: 'academy',
    introSite: 'student-dormitory',
    note: 'Wants to help on patrol but refuses to become a mascot without consent.',
  },
  {
    id: 'cyrus',
    name: 'Cyrus Adeyemi',
    title: 'Retired hero and night cook',
    skill: 'kinetic',
    portrait: 'CA',
    origin: 'city',
    introSite: 'waterfront-market',
    note: 'The former hero Short Order asks who delivers dinner after the sirens stop.',
  },
] as const

export type StudentId = (typeof STUDENTS)[number]['id']
export type Incident = {
  id: string
  title: string
  site: string
  briefing: string
  need: PowerId
  risk: number
  allegiance: 'hero' | 'villain' | 'rogue' | 'shared'
  art: string
}
export const INCIDENTS: Incident[] = [
  {
    id: 'monorail',
    title: 'Runaway Monorail',
    site: 'Comet City Transit',
    briefing:
      'Thirty holographic commuters. One live student on the tracks who was never on the passenger manifest.',
    need: 'spatial',
    risk: 4,
    allegiance: 'hero',
    art: 'A gleaming elevated monorail hangs between glittering towers in violet dusk, a rescuer suspended over the tracks.',
  },
  {
    id: 'museum',
    title: 'Museum of Tomorrow',
    site: 'Civic Museum',
    briefing:
      'A priceless object and twelve guests need rescue. The simulation keeps changing the priceless object.',
    need: 'technopathy',
    risk: 3,
    allegiance: 'villain',
    art: 'A glass museum diorama cracks beneath holographic rescue beacons and a slowly falling silver sculpture.',
  },
  {
    id: 'flood',
    title: 'The Lower Docks',
    site: 'Waterfront',
    briefing:
      'A tidal wall is rushing toward the lower market. The people running it insist they can handle this.',
    need: 'elemental',
    risk: 4,
    allegiance: 'shared',
    art: 'The blue harbor rises into a translucent wall above market stalls and the broken light of rescue sirens.',
  },
  {
    id: 'garden',
    title: 'Greenhouse Breach',
    site: 'Botany Wing',
    briefing:
      'An experimental vine holds two terrified lab technicians. The vine is terrified too.',
    need: 'biotech',
    risk: 3,
    allegiance: 'rogue',
    art: 'An emerald glass greenhouse alive with huge luminous leaves and a tiny amber emergency beacon.',
  },
  {
    id: 'broadcast',
    title: 'The Unwanted Broadcast',
    site: 'Media District',
    briefing:
      'An emergency message that tells the truth is about to trigger a panic.',
    need: 'empathy',
    risk: 3,
    allegiance: 'villain',
    art: 'A city plaza beneath a colossal floating screen, its audience split between celebration and alarm.',
  },
  {
    id: 'skybridge',
    title: 'The Skybridge',
    site: 'Academy East Tower',
    briefing:
      'A shuttle and a collapsing glass walkway are falling at different speeds.',
    need: 'kinetic',
    risk: 4,
    allegiance: 'hero',
    art: 'A brilliant glass bridge falls in shards between immense school towers at sunset.',
  },
]

export const ENCOUNTERS = [
  {
    title: 'A Promise on the Roof',
    location: 'Academy Rooftop',
    scene:
      "Imani finds a training incident report with the wrong date. It is tomorrow's report, and it names someone who has never enrolled.",
    options: [
      {
        id: 'truth',
        label: 'Tell the whole class',
        text: 'The rumor spreads, but secrets rarely survive the light.',
        influence: 2,
        danger: -1,
      },
      {
        id: 'cover',
        label: 'Keep the report for yourself',
        text: 'You gain leverage. Imani looks at you as though a friendship has become a negotiation.',
        influence: -2,
        danger: 1,
      },
    ],
  },
  {
    title: "The Fire Drill That Wasn't",
    location: 'Theater Wing',
    scene:
      'The prom committee is rehearsing a rescue act when the stage begins counting down in a language no faculty member admits to knowing.',
    options: [
      {
        id: 'truth',
        label: 'Evacuate the dancers',
        text: 'You lose the applause but gain twenty witnesses who can corroborate the countdown.',
        influence: 2,
        danger: -1,
      },
      {
        id: 'cover',
        label: 'Copy the signal and stay',
        text: 'A secret blueprint appears in your wrist display, and one door in the academy locks forever.',
        influence: -2,
        danger: 1,
      },
    ],
  },
  {
    title: "The Principal's Favor",
    location: 'Archive Stacks',
    scene:
      'An instructor offers to improve your record if you quietly remove a dangerous student from the graduation list.',
    options: [
      {
        id: 'truth',
        label: 'Ask the student for their side',
        text: 'The real trouble began years before either of you arrived. Your friends begin to trust your judgment.',
        influence: 2,
        danger: -1,
      },
      {
        id: 'cover',
        label: 'Take the deal',
        text: 'You get access to the staff tunnels. The excluded student remembers exactly who agreed.',
        influence: -2,
        danger: 1,
      },
    ],
  },
  {
    title: 'The Stray Blade Arrives',
    location: 'Comet City Monorail / Dimensional Gate',
    scene:
      GUEST_IDENTITIES[0]!.arrival +
      ' Zuzu has a wanted poster from another world. The corporation operating the gate calls him an escaped asset and offers you a reward for turning him in.',
    options: [
      {
        id: 'shelter-zuzu',
        label: 'Protect Zuzu and demand a hearing',
        text: 'Zuzu lowers his sword for the first time that afternoon. The company must publicly explain why it believes a person from another dimension is property.',
        influence: 2,
        danger: 1,
      },
      {
        id: 'contract-zuzu',
        label: 'Accept the warrant and ask what it pays',
        text: 'The gate operator gives you the extradition key. Zuzu memorizes your face, while the gate cameras quietly change their records.',
        influence: -2,
        danger: 2,
      },
    ],
  },
  {
    title: 'A Visitor from the Stars',
    location: 'Comet City Observatory',
    scene:
      GUEST_IDENTITIES[1]!.arrival +
      ' Tess Helio of the Space Couch crew needs a transit corridor for a refugee ship, but the academy dean wants a copy of her secret sanctuary map.',
    options: [
      {
        id: 'help-tess',
        label: 'Find a safe route without copying the map',
        text: 'Tess trusts you with one anonymous bearing. A refugee ship crosses the skyline safely, and Starwake gains an ally without sacrificing a sanctuary.',
        influence: 2,
        danger: -1,
      },
      {
        id: 'sell-tess',
        label: 'Trade the chart for a private navigation license',
        text: 'The dean hands you the corridor pass. Tess retrieves her original map, but a shadowy copy reaches the people who sell safe passage.',
        influence: -2,
        danger: 2,
      },
    ],
  },
  {
    title: 'The Unclaimed Scholarship',
    location: 'Graduation Office',
    scene:
      'A scholarship for students injured during rescues was quietly rerouted to the prom fireworks budget. An anonymous donor threatens to withdraw it entirely.',
    options: [
      {
        id: 'fund',
        label: 'Restore the emergency fund in public',
        text: 'The prom loses its fireworks, but a student gets their rehabilitation paid for. Someone has begun auditing the dean.',
        influence: 2,
        danger: -1,
      },
      {
        id: 'leverage',
        label: 'Use the records to blackmail the donor',
        text: 'You get access to the donor registry. The injured students still cannot pay their bills, and the dean now knows you have a price.',
        influence: -2,
        danger: 1,
      },
    ],
  },
  {
    title: 'The Class List Has Two Endings',
    location: 'Academy Transit Lab',
    scene:
      "A machine presents a future where your friend is the city's hero and a second future where the same person commands a prison. Both futures use the same childhood name.",
    options: [
      {
        id: 'agency',
        label: 'Tell your friend both futures and let them choose',
        text: "Your classmate rejects the machine's certainty. They ask you to remember who they are, not just what they might become.",
        influence: 2,
        danger: -1,
      },
      {
        id: 'weaponize',
        label: 'Keep the villain projection for leverage',
        text: 'You keep the evidence, but your classmate catches a glimpse of their projected villain mask on your private display.',
        influence: -2,
        danger: 1,
      },
    ],
  },
]

export type Assignment = { caseId: string; students: StudentId[] }
export type DispatchReport = {
  caseId: string
  title: string
  grade: Grade
  text: string
  names: string
}
export type CampaignPlayOptions = {
  tacticalMissions: boolean
  nightPatrols: boolean
}

export const DEFAULT_CAMPAIGN_OPTIONS: CampaignPlayOptions = {
  tacticalMissions: true,
  nightPatrols: true,
}

export type AcademyRun = {
  version: 1
  seed: number
  power: PowerId
  signature?: SignaturePowerId
  vow?: PowerVowId
  vowHistory?: VowMemory[]
  personalHistory?: PersonalMemory[]
  identityHistory?: PersonalHistory[]
  initialForm?: PlayerForm
  encounterDeckVersion?: 2
  /** 2: the thirty-day run's twelve-case night deck. Older saves keep the first six. */
  incidentDeckVersion?: 2 | 3 | 4
  flowVersion?: 2 | 3
  /** Saved once when the new term starts; absent on previous campaigns. */
  campaignOptions?: CampaignPlayOptions
  selectedSite?: SiteId
  visitedSites?: SiteId[]
  visitedDays?: Partial<Record<SiteId, number>>
  injuries?: Partial<Record<StudentId, number>>
  contacts?: StudentId[]
  /** One night call personally attended by the protagonist; absent on legacy saves. */
  playerCaseId?: string | null
  missionApproach?: MissionApproach | null
  missionClues?: string[]
  /** Verified district outcomes; a player's older run may not have this ledger. */
  caseHistory?: CaseMemory[]
  /** District secrets uncovered by personally led investigations. Absent
   * until the first one is found, so older saves are unchanged. */
  districtSecrets?: DistrictSecretMemory[]
  /** Marks the new solo-rookie prologue; old saved campaigns retain their boards. */
  patrolOpening?: 1
  /** Optional, saved night-neighborhood activity. Disabled for older campaign saves. */
  nightPatrol?: {
    zone: PatrolZoneId
    encounterId: string
    choiceId: string
  } | null
  patrolHistory?: PatrolMemory[]
  infirmaryDays?: number[]
  guestPlan?: 'open' | 'private' | 'duplicate'
  mastermind?: string
  opponentSignature?: SignaturePowerId
  crossfireAlliance?: PromCrossfireAlliance
  crossfireBond?: CrossfireBondReceipt[]
  tacticalBattle?: TacticalInterlude | null
  tacticalResult?: TacticalOutcome | null
  tacticalHistory?: TacticalOutcome[]
  playerEvolution?: PlayerEvolution
  relationships?: SocialState
  betrayer?: StudentId
  betrayal?: {
    day: number
    person: StudentId
    status: 'active' | 'reconciled' | 'isolated'
  }
  plotEvidence?: string[]
  betrayalTrail?: BetrayalMemory[]
  /** t-016: who moved which way on each real night. Absent until the first
   * night that moves anybody, so older saves are unchanged. */
  alignmentLog?: AlignmentNight[]
  /** t-016: the state-driven classmate betrayal and accomplice arcs. */
  classmateArcs?: ClassmateArcs
  /** The mastermind the player named from first-week evidence (days 5-14). */
  suspect?: { id: string; day: number }
  academyStanding?: number
  cityStanding?: number
  phase: AcademyPhase
  day: number
  influence: number
  danger: number
  assignments: Assignment[]
  reports: DispatchReport[]
  scene: string
  log: string[]
  ending: string | null
}

function hash(seed: number, text: string): number {
  let value = seed >>> 0
  for (const letter of text)
    value = Math.imul(value ^ letter.charCodeAt(0), 16777619) >>> 0
  return value
}

/** Every night case a thirty-day run can draw: the first six, then the late six. */
export const NIGHT_DECK: Incident[] = [...INCIDENTS, ...LATE_INCIDENTS]
export const FULL_NIGHT_DECK: Incident[] = [
  ...NIGHT_DECK,
  ...FIRST_WAVE_MISSIONS.map((mission) => mission.incident),
]
export const COMPLETE_NIGHT_DECK: Incident[] = [
  ...NIGHT_DECK,
  ...EXPANDED_INCIDENTS,
]

export function incidentDeck(run: AcademyRun): Incident[] {
  return run.incidentDeckVersion === 4
    ? COMPLETE_NIGHT_DECK
    : run.incidentDeckVersion === 3
      ? FULL_NIGHT_DECK
      : run.incidentDeckVersion === 2
        ? NIGHT_DECK
        : INCIDENTS
}

export function incidentsFor(run: AcademyRun): Incident[] {
  const deck = incidentDeck(run)
  const offset = (run.seed + run.day - 1) % deck.length
  if (run.flowVersion !== 3 || !run.patrolOpening)
    return [deck[offset]!, deck[(offset + deck.length / 2) % deck.length]!]
  // The third night is a double emergency, the first real staffing dilemma.
  const count =
    run.day < 3
      ? 1
      : run.day <= 7
        ? 2
        : run.day <= 14
          ? 3
          : run.day <= 21
            ? 4
            : 5
  return Array.from(
    { length: count },
    (_, index) => deck[(offset + index * 5) % deck.length]!,
  )
}

export function encounterFor(run: AcademyRun) {
  if (run.flowVersion === 3 && run.day === 29) return GUEST_LIST_EVENT
  if (
    run.flowVersion === 3 &&
    (run.day === 16 || run.day === 23) &&
    run.playerEvolution
  ) {
    const event = evolutionEncounter(
      run.signature,
      run.playerEvolution,
      run.day,
    )
    return { ...event, scene: `${campaignAnchor(run.day)} ${event.scene}` }
  }
  if (run.flowVersion === 3) {
    const person = STUDENTS.find(
      (s) => s.id === (run.betrayer ?? campaignBetrayer(run.seed)),
    )!
    const plot = campaignPlotEvent(
      run.seed,
      run.mastermind,
      run.day,
      person.name,
      run.betrayalTrail,
    )
    if (plot) {
      const opponent = run.opponentSignature
        ? campaignOpponent(run.seed, run.signature, run.opponentSignature)
        : null
      return {
        ...plot,
        scene: `${campaignAnchor(run.day)} ${plot.scene} ${opponent ? antagonistBeat(opponent, run.day) : ''}`,
      }
    }
  }
  const characterChapter = personalEncounter(run)
  if (characterChapter)
    return {
      ...characterChapter,
      scene: campaignAnchor(run.day) + ' ' + characterChapter.scene,
    }
  const witnessStory = personalQuestEvent(run)
  if (witnessStory)
    return {
      ...witnessStory,
      scene: campaignAnchor(run.day) + ' ' + witnessStory.scene,
    }
  const personalStory = openingRouteFor(run)
  if (personalStory)
    return {
      ...personalStory,
      scene: campaignAnchor(run.day) + ' ' + personalStory.scene,
    }
  if ([2, 3].includes(run.flowVersion ?? 0) && run.selectedSite) {
    const site = CITY_SITES.find((item) => item.id === run.selectedSite)
    if (site) {
      const districtScene = districtEncounterFor(site.id)
      const base =
        districtScene ??
        (site.encounterIndex !== undefined
          ? ENCOUNTERS[site.encounterIndex]!
          : undefined)
      if (base && run.flowVersion === 3) {
        const previous = run.visitedDays?.[site.id]
        const revisit = previous
          ? (lateLocationFor(site.id, run.day, previous)?.card ??
            returnVisitFor(site.id))
          : undefined
        const card = revisit ?? base
        return {
          ...card,
          title:
            previous && !revisit ? `${base.title} / Return Visit` : card.title,
          scene: `${campaignAnchor(run.day)} ${previous ? `You return to ${site.name}, where residents remember your choice on day ${previous}. ${revisit ? revisit.scene : 'This new visit is another chance to decide.'}` : base.scene} ${run.opponentSignature && [6, 12, 18, 23, 28].includes(run.day) ? antagonistBeat(identityFor(run.opponentSignature), run.day) : ''}`,
        }
      }
      if (base) return base
    }
  }
  // Existing v1 saves keep the original three-card order mid-term.
  const index =
    run.encounterDeckVersion === 2
      ? (run.seed + run.day - 1) % ENCOUNTERS.length
      : (run.day - 1) % 3
  return ENCOUNTERS[index]!
}

export function visitCitySite(run: AcademyRun, siteId: SiteId): AcademyRun {
  if (![2, 3].includes(run.flowVersion ?? 0) || run.phase !== 'map') return run
  const site = CITY_SITES.find((entry) => entry.id === siteId)
  if (!site || (run.flowVersion === 2 && run.visitedSites?.includes(siteId)))
    return run
  if (run.flowVersion === 3 && (run.visitedDays?.[siteId] ?? -7) > run.day - 7)
    return run
  return {
    ...run,
    selectedSite: siteId,
    phase: 'campus',
    scene: `Day ${run.day}: you visit ${site.name} before the evening sirens. The city's future is still unwritten.`,
  }
}

export function startAcademy(
  power: PowerId,
  seed = Date.now(),
  signature?: SignaturePowerId,
  vow?: PowerVowId,
): AcademyRun {
  if (!POWERS.some((entry) => entry.id === power))
    throw new Error('Unknown power set')
  if (signature && (!signatureById(signature) || fieldFor(signature) !== power))
    throw new Error('Unknown power combination')
  if (vow && !POWER_VOWS.some((entry) => entry.id === vow))
    throw new Error('Unknown hero vow')
  return {
    version: 1,
    seed: Math.abs(Math.floor(seed)) || 1,
    power,
    ...(signature ? { signature } : {}),
    ...(vow ? { vow } : {}),
    encounterDeckVersion: 2,
    flowVersion: 2,
    phase: 'map',
    visitedSites: [],
    academyStanding: 0,
    cityStanding: 0,
    day: 1,
    influence: 0,
    danger: 2,
    assignments: [],
    reports: [],
    scene:
      'The first bell rings. A thirty-day final month begins with a strange week of field simulations.',
    log: [],
    ending: null,
  }
}

export function startFullAcademy(
  power: PowerId,
  seed = Date.now(),
  signature?: SignaturePowerId,
  vow?: PowerVowId,
  initialForm: PlayerForm = 'student',
  campaignOptions: CampaignPlayOptions = DEFAULT_CAMPAIGN_OPTIONS,
): AcademyRun {
  if (initialForm !== 'student' && !signature)
    throw new Error('An earned identity requires a signature')
  const base = startAcademy(power, seed, signature, vow)
  return {
    ...base,
    flowVersion: 3,
    campaignOptions: { ...campaignOptions },
    incidentDeckVersion: 4,
    missionClues: [],
    caseHistory: [],
    initialForm,
    playerEvolution: beginPlayerEvolution(initialForm),
    relationships: newSocialState(),
    visitedDays: {},
    injuries: {},
    infirmaryDays: [],
    contacts: startingContacts(base.seed),
    patrolOpening: 1,
    patrolHistory: [],
    mastermind: campaignVillain(base.seed).id,
    opponentSignature: campaignOpponent(base.seed, base.signature).signature,
    betrayer: campaignBetrayer(base.seed),
    plotEvidence: [],
    scene: `Final month, day one of thirty. ${campaignAnchor(1)} ${campaignVillain(base.seed).clue}`,
  }
}

export function chooseRecommendedRival(run: AcademyRun): AcademyRun {
  if (
    run.flowVersion !== 3 ||
    run.phase !== 'map' ||
    run.day !== 1 ||
    !run.signature ||
    run.crossfireAlliance ||
    run.tacticalBattle ||
    run.tacticalHistory?.length
  )
    return run
  const rival = recommendedRivalFor(run.signature)
  return {
    ...run,
    opponentSignature: rival.signature,
    scene: `Your academy dossier names ${rival.hero.alias} as the one hero most likely to challenge your choices. Their future is still theirs to decide.`,
  }
}

export function startingContacts(_seed: number): StudentId[] {
  // The rookie starts alone. Existing saved contacts are not stripped.
  return []
}

/** The friend who calls during night three knows the protagonist from daytime school. */
export function openingNightFriend(seed: number): (typeof STUDENTS)[number] {
  // Preserve the original six night-three candidates for legacy seeds.
  const academy = STUDENTS.slice(0, 6)
  return academy[Math.abs(seed) % academy.length]!
}

export function nightPatrolBeat(
  run: AcademyRun,
): { title: string; text: string } | null {
  if (run.flowVersion !== 3 || !run.patrolOpening || run.phase !== 'dispatch')
    return null
  const nickname = run.signature
    ? identityFor(run.signature).hero.alias
    : 'rookie'
  if (run.day === 1)
    return {
      title: 'NIGHT ONE · THE EMPTY RADIO',
      text: `The final bell is hours behind you. Nobody has volunteered to patrol with you. "All right, ${nickname}," you tell your own reflection in a shop window. "One street at a time. Don't try to save the entire city tonight." A call crackles from the neighborhood you chose to watch.`,
    }
  if (run.day === 2)
    return {
      title: 'NIGHT TWO · TALKING TO THE ROOFTOPS',
      text: `The classroom felt smaller today than this skyline. You check your gear twice and hear your own voice again: "I can handle one call. I can ask for help without being a fraud." The rooftops offer no reply; the night's first emergency does.`,
    }
  if (run.day === 3) {
    const friend = openingNightFriend(run.seed)
    return {
      title: 'NIGHT THREE · THE CITY BREAKS IN TWO',
      text: `Two emergencies flare on opposite sides of Comet City at once. Your hand shakes over the radio. "I can't be in two places," you hear yourself say, almost shouting. Then your phone rings. ${friend.name}: "I'm on your frequency. I'm coming, whether you split us up or keep us together. Just tell me where." Your first real friend is now on call. Split up to attempt both rescues, or stay together to make one rescue exceptional while the other goes unanswered.`,
    }
  }
  const previous = run.patrolHistory?.at(-1)
  const reminder =
    crewPatrolAftermath(run) ??
    (previous
      ? `Last night in ${PATROL_ZONES.find((zone) => zone.id === previous.zone)!.title}, you made a choice the neighborhood hasn't forgotten.`
      : 'The city is awake after the school day. Not every wrong can wait for a siren.')
  return {
    title: `NIGHT ${run.day} · THE STREETS REMEMBER`,
    text: `${reminder} Your radio lists urgent calls across Comet City, but ordinary people still need a hero on the blocks nobody puts on the dispatch board. Choose a named emergency or walk a district. You have only one night.`,
  }
}

/** District patrols are separate from the mission board, and consume the protagonist's time. */
export function patrolOptionsFor(
  run: AcademyRun,
  zone: PatrolZoneId,
): PatrolChoice[] {
  const story = activePatrolStory(run, zone)
  if (story)
    return storyChoicesFor(run, story).map((option) => ({
      id: option.id,
      label: fillStoryText(option.label, storyNames(run)),
      result: '',
      influence: 0,
      danger: 0,
      standing: 0,
    }))
  const scene = patrolSceneFor(run.seed, run.day, zone)
  const options: PatrolChoice[] = [...scene.choices]
  const crew = patrolCrewFor(run, zone)
  if (crew) options.push(...crew.choices)
  const secret = PATROL_SECRETS[zone]
  if (
    knownContacts(run).includes(secret.ally as StudentId) &&
    run.patrolHistory?.some(
      (memory) =>
        memory.zone === zone && memory.choiceId.endsWith('-investigate'),
    )
  )
    options.push(secret.choice)
  return options
}

export function chooseNightPatrol(
  run: AcademyRun,
  zone: PatrolZoneId,
  choiceId: string,
): AcademyRun {
  if (
    run.flowVersion !== 3 ||
    run.patrolOpening !== 1 ||
    run.day < 4 ||
    run.phase !== 'dispatch' ||
    !PATROL_ZONES.some((item) => item.id === zone)
  )
    return run
  if (!patrolOptionsFor(run, zone).some((option) => option.id === choiceId))
    return run
  return {
    ...run,
    playerCaseId: null,
    missionApproach: null,
    nightPatrol: {
      zone,
      encounterId: patrolEncounterFor(run, zone).id,
      choiceId,
    },
  }
}

/** A commissioned story waiting on this district tonight: once per term,
 * inside its own window, only for runs that opened with solo patrols. */
export function activePatrolStory(
  run: AcademyRun,
  zone: PatrolZoneId,
): PatrolStory | null {
  if (run.flowVersion !== 3 || run.patrolOpening !== 1) return null
  return (
    ALL_PATROL_STORIES.find(
      (story) =>
        story.zone === zone &&
        run.day >= story.window.from &&
        run.day <= story.window.to &&
        !run.patrolHistory?.some(
          (memory) => memory.encounterId === story.id && memory.day !== run.day,
        ),
    ) ?? null
  )
}

/** What tonight's patrol in a district holds: a story, else a rotating scene. */
export function patrolEncounterFor(run: AcademyRun, zone: PatrolZoneId) {
  const story = activePatrolStory(run, zone)
  if (story)
    return {
      id: story.id,
      title: story.title,
      scene: story.scene,
      story,
      hint: storySecretUnlocked(run, story) ? null : story.secretHint,
    }
  const scene = patrolSceneFor(run.seed, run.day, zone)
  const crew = patrolCrewFor(run, zone)
  return {
    id: scene.id,
    title: crew ? `${scene.title} · ${crew.title}` : scene.title,
    scene: crew ? `${scene.scene} ${crew.scene}` : scene.scene,
    story: null,
    hint: null,
  }
}

function storyNames(run: AcademyRun) {
  const person = run.betrayal
    ? STUDENTS.find((member) => member.id === run.betrayal!.person)
    : undefined
  return { betrayer: person?.name }
}

/** The available teammate you trust most, sent to the other roof. */
export function storyTeammate(run: AcademyRun): StudentId | null {
  const trust = (id: StudentId) =>
    run.relationships?.connections[id]?.trust ?? 0
  return (
    knownContacts(run)
      .filter(
        (id) =>
          studentAvailable(run, id) &&
          !run.assignments.some((entry) => entry.students.includes(id)),
      )
      .sort((a, b) => trust(b) - trust(a))[0] ?? null
  )
}

/** Secrets are earned earlier in the term, never bought on the night. */
export function storySecretUnlocked(run: AcademyRun, story: PatrolStory) {
  const before = (day: number | undefined) => day !== undefined && day < run.day
  if (story.id === 'story-clocktower')
    return (
      before(run.visitedDays?.['engineering-workshop']) ||
      before(run.visitedDays?.['botanical-conservatory']) ||
      Boolean(run.missionClues?.includes('frog-serum'))
    )
  if (story.id === 'story-last-stop') {
    const roster = knownContacts(run)
    return (
      (roster.includes('mara') &&
        (roster.includes('imani') || roster.includes('lark'))) ||
      Boolean(
        run.patrolHistory?.some(
          (memory) => memory.zone === 'transit' && memory.day < run.day,
        ),
      )
    )
  }
  if (story.id === 'story-two-shadows')
    return run.betrayal?.status === 'reconciled'
  // The Oct 29 cast: each secret answers something the player did before.
  if (story.id === 'cast-afterparty')
    return Boolean(
      run.playerEvolution &&
      (run.playerEvolution.form === 'villain' ||
        run.playerEvolution.exploit > run.playerEvolution.protect),
    )
  if (story.id === 'cast-asterisk') return (run.plotEvidence?.length ?? 0) > 0
  if (story.id === 'cast-event-horizon')
    return knownContacts(run).some((id) => id === 'kit' || id === 'lark')
  if (story.id === 'cast-choir') return (run.missionClues?.length ?? 0) >= 2
  if (story.id === 'cast-pledgebreaker')
    return Boolean(run.relationships?.romance)
  if (story.id === 'cast-miss-reflection')
    return (
      (run.plotEvidence?.length ?? 0) >= 2 ||
      run.betrayal?.status === 'reconciled'
    )
  if (story.id === 'cast-standing-ovation') return (run.cityStanding ?? 0) >= 2
  if (story.id === 'cast-lady-hemline')
    return Boolean(
      run.relationships?.partner ||
      Object.values(run.relationships?.triads ?? {}).some(
        (triad) => triad?.status === 'committed',
      ),
    )
  return false
}

function storyChoicesFor(run: AcademyRun, story: PatrolStory): StoryChoice[] {
  return story.choices.filter((option) =>
    option.kind === 'secret'
      ? storySecretUnlocked(run, story)
      : option.requires === 'teammate'
        ? storyTeammate(run) !== null
        : option.requires === 'rival'
          ? Boolean(run.opponentSignature)
          : true,
  )
}

/** A former teammate who betrayed you and never came back works the trap. */
function storyHostile(run: AcademyRun, story: PatrolStory) {
  return (
    story.id === 'story-two-shadows' &&
    Boolean(run.betrayal && run.betrayal.status !== 'reconciled')
  )
}

export function resolvePatrolStory(
  run: AcademyRun,
  story: PatrolStory,
  choiceId: string,
) {
  const choice = story.choices.find((option) => option.id === choiceId)
  if (!choice) return null
  const zone = PATROL_ZONES.find((entry) => entry.id === story.zone)!
  const standing =
    zone.siteId === 'academy-roof'
      ? (run.academyStanding ?? 0)
      : (run.cityStanding ?? 0)
  const hostile = storyHostile(run, story)
  const bonus =
    (choice.need && choice.need === run.power ? 2 : 0) +
    (standing >= 2 ? 1 : standing <= -2 ? -1 : 0) -
    (hostile ? 2 : 0)
  const grade = storyGrade(run.seed, run.day, choice, bonus)
  const outcome = choice.outcomes[grade]!
  const names = storyNames(run)
  const teammate =
    outcome.injuresTeammate && choice.requires === 'teammate'
      ? storyTeammate(run)
      : null
  return {
    grade,
    outcome,
    teammate,
    text:
      fillStoryText(outcome.text, names) +
      (hostile && choice.kind !== 'refuse'
        ? ` On the far roof, ${names.betrayer ?? 'your old teammate'} is working for the other side tonight.`
        : ''),
    morning: fillStoryText(outcome.morning, names),
  }
}

/** Later nights remember the story: a matching call gains or loses a step. */
export function storyLaterModifier(run: AcademyRun, incident: Incident) {
  return (run.patrolHistory ?? []).reduce((total, memory) => {
    if (!memory.outcome || memory.day >= run.day) return total
    const story = patrolStoryById(memory.encounterId)
    const later = story?.choices.find((c) => c.id === memory.choiceId)
      ?.outcomes[memory.outcome]?.later
    if (!later) return total
    const matches =
      (later.need !== undefined && later.need === incident.need) ||
      (later.allegiance !== undefined &&
        later.allegiance === incident.allegiance)
    return total + (matches ? later.modifier : 0)
  }, 0)
}

const STORY_REPORT_GRADE: Record<StoryGrade, Grade> = {
  secret: 'honors',
  success: 'pass',
  mixed: 'partial',
  refusal: 'partial',
  failure: 'failed',
}

/** Night three is an authored allocation dilemma, not two automatic dice rolls. */
export function planThirdNight(
  run: AcademyRun,
  caseId: string,
  approach: 'split' | 'concentrate',
): AcademyRun {
  if (run.phase !== 'dispatch' || run.patrolOpening !== 1 || run.day !== 3)
    return run
  const cases = incidentsFor(run)
  if (!cases.some((incident) => incident.id === caseId) || cases.length !== 2)
    return run
  const friend = openingNightFriend(run.seed).id
  if (!knownContacts(run).includes(friend) || !studentAvailable(run, friend))
    return run
  const companionCaseId =
    approach === 'concentrate'
      ? caseId
      : cases.find((incident) => incident.id !== caseId)!.id
  return {
    ...run,
    playerCaseId: caseId,
    assignments: [{ caseId: companionCaseId, students: [friend] }],
  }
}

export function knownContacts(run: AcademyRun): StudentId[] {
  if (run.flowVersion !== 3 || !run.contacts)
    // Old runs implicitly knew only the original twelve companions.
    return STUDENTS.slice(0, 12).map((person) => person.id)
  return run.contacts
}

const STORY_LOCK_DAYS = [8, 11, 15, 16, 17, 20, 23, 24, 26, 29]

export function recruitableContact(run: AcademyRun) {
  if (
    run.flowVersion !== 3 ||
    run.phase !== 'campus' ||
    (run.patrolOpening === 1 && run.day <= 3) ||
    !run.selectedSite ||
    run.day >= 29 ||
    STORY_LOCK_DAYS.includes(run.day)
  )
    return null
  return (
    STUDENTS.find(
      (person) =>
        person.introSite === run.selectedSite &&
        !knownContacts(run).includes(person.id) &&
        studentAvailable(run, person.id),
    ) ?? null
  )
}

export const RECRUIT_INTROS: Record<StudentId, string> = {
  mina: 'Mina is testing a folding ramp with a sack of sand instead of a volunteer. You help her shore up the weak hinge; she clips a spare rescue radio to your belt and asks you to remember the person at the back of the queue.',
  sol: "Sol has mapped the blind spots in the academy's transit cameras. You agree to use his map to find missing commuters, not monitor classmates. He programs your frequency into a battered handheld radio.",
  imani:
    "Imani is clearing chairs after a shelter meeting that faculty refused to attend. You help her carry the residents' written requests to the office. She offers to answer calls where the people at risk have not been heard.",
  ash: "Ash is replacing a damaged weather sensor on the academy roof. You steady their ladder while they write the night maintenance crew's names on the repair sheet. They offer to watch the skies on your patrol frequency.",
  nix: 'Nix is tracing a portal that keeps opening three inches above the wrong platform. You agree on a two-tap rescue signal and practice it together. They give you their spare transit token and ask you to use the signal when it matters.',
  kit: 'Kit is potting clinic seedlings before the conservatory closes. You help her sort the medicinal plants from the dangerous ones. She adds a field dressing to your kit and asks you to call her for injured enemies as readily as friends.',
  veda: 'Professor Cross is rehearsing a failed stunt landing in an empty training arena. You help her reset the safety mats rather than ask for an autograph. She offers to brace your next rescue, provided the crew gets to veto the stunt.',
  mara: "Mara is inspecting a shuttle brake assembly at the union hall. You wait while the shift workers finish their safety vote, then help carry the flagged parts to the depot. She shares the union's emergency frequency, not its membership list.",
  drift:
    'DRIFT-9 is gathering proof of the recovery orders against fellow escapees. You help them copy the records into an independent case file under their chosen names. They give you a contact code and insist their autonomy is part of every rescue.',
  tessel:
    "Tessel listens to a storm through a flickering aperture at the skyport. You help mark the safe approach on a paper chart and leave the route home open. He agrees to relay weather warnings when the city's own instruments cannot hear them.",
  jo: "Jo is editing a rescue recording at the media spire. You help blur the witnesses' faces while preserving the official's admission. They hand you a radio and ask for a truthful account of every call, including the ones that go badly.",
  lark: "Lark is restocking the hospital's improvised triage tent. You help carry clean dressings to the waiting patients regardless of their uniforms. He adds your call sign to the night shift board and asks you to bring every injured person out.",
  vesna:
    'Vesna shows you two different emergency-council minutes. You help her release the original record; she joins only if you protect witnesses instead of trading their names for favors.',
  bram: 'Bram takes you above the theater rigging. You discover a transmitter invoice inside the prom decorations budget and make the volunteer riggers responsible for the ballroom safety plan.',
  femi: 'Femi refuses an academy recruitment poster bearing their face. You agree to keep their image private; they accept a sidekick role only when they choose when to be seen.',
  cyrus:
    'Cyrus asks you to work a quiet market shift instead of posing for another heroic photograph. You serve meals to the night crews; only then does Short Order agree to patrol with you.',
}

/** Backward-compatible name for the authored recruitment catalog. */
export const LATE_RECRUIT_INTROS = RECRUIT_INTROS

export function recruitContact(run: AcademyRun, id: StudentId): AcademyRun {
  const person = recruitableContact(run)
  if (!person || person.id !== id) return run
  return {
    ...run,
    contacts: [...knownContacts(run), id],
    phase: 'dispatch',
    scene: `You meet ${person.name} at ${CITY_SITES.find((site) => site.id === run.selectedSite)?.name}. ${RECRUIT_INTROS[id]} You explain the danger honestly and they choose to join your calls, keeping the right to refuse any job. The conversation costs your daylight investigation.`,
    log: [...run.log, `Day ${run.day}: ${person.name} joins the call roster`],
  }
}

export function emergencyContact(run: AcademyRun) {
  if (
    run.flowVersion !== 3 ||
    run.phase !== 'dispatch' ||
    run.day <= 3 ||
    knownContacts(run).some((id) => studentAvailable(run, id))
  )
    return null
  const available = STUDENTS.filter(
    (member) =>
      !knownContacts(run).includes(member.id) &&
      studentAvailable(run, member.id),
  )
  const candidates = available.filter((member) => member.origin !== 'academy')
  const fallback = candidates.length ? candidates : available
  return fallback.length
    ? fallback[(run.seed + run.day) % fallback.length]!
    : null
}

export function callEmergencyVolunteer(run: AcademyRun): AcademyRun {
  const helper = emergencyContact(run)
  if (!helper) return run
  return {
    ...run,
    contacts: [...knownContacts(run), helper.id],
    danger: run.danger + 1,
    influence: run.influence - 1,
    scene: `No known hero can answer the call. You ask Comet City's mutual-aid dispatcher for one volunteer. ${helper.name}, ${helper.title}, answers with conditions: ${helper.note} They agree to join tonight's patrol. The urgent favor raises the city's risk and costs your reputation.`,
    log: [
      ...run.log,
      `Day ${run.day}: Emergency mutual-aid call answered by ${helper.name}`,
    ],
  }
}

export function studentAvailable(run: AcademyRun, id: StudentId): boolean {
  return (
    (run.injuries?.[id] ?? 0) <= run.day &&
    !(
      run.flowVersion === 3 &&
      run.day >= 20 &&
      run.betrayal?.person === id &&
      run.betrayal.status !== 'reconciled'
    ) &&
    !(run.flowVersion === 3 && arcSeparated(run.classmateArcs, id, run.day))
  )
}

const infirmaryLogLine = (day: number, id: StudentId) =>
  `Day ${day}: Infirmary treatment for ${id}`

export function tendInfirmary(run: AcademyRun, id: StudentId): AcademyRun {
  if (run.flowVersion !== 3 || run.phase !== 'map' || run.day >= 29) return run
  if (
    !STUDENTS.some((person) => person.id === id) ||
    (run.injuries?.[id] ?? 0) <= run.day ||
    (run.betrayal?.person === id && run.betrayal.status !== 'reconciled')
  )
    return run
  return {
    ...run,
    phase: 'dispatch',
    injuries: { ...run.injuries, [id]: run.day },
    infirmaryDays: [...(run.infirmaryDays ?? []), run.day],
    scene: `You spend the morning arranging treatment for ${STUDENTS.find((s) => s.id === id)!.name}. They can join tonight, but not alone: on their first night back they want a healthy partner or you beside them. You forgo a city lead.`,
    influence: run.influence + 1,
    log: [...run.log, infirmaryLogLine(run.day, id)],
  }
}

/** A follower rushed back through the infirmary this morning answers calls
 * tonight but is not whole yet. The saved log line marks the treatment, so a
 * follower who rested a full night out is not affected, and older saves read
 * the same way. */
export function recoveringFollower(run: AcademyRun, id: StudentId): boolean {
  return (
    run.flowVersion === 3 &&
    run.injuries?.[id] === run.day &&
    studentAvailable(run, id) &&
    run.log.includes(infirmaryLogLine(run.day, id))
  )
}

export type RosterConflict = {
  id: StudentId
  name: string
  /** 'you' when the protagonist leads the call, a healthy teammate's name, or
   * null when the recovering follower goes out without cover. */
  partner: string | null
  /** Dispatch-card wording; matches the penalty dispatchModifier applies. */
  card: string
  /** Night-report wording for the same conflict. */
  report: string
}

/** Rushed-back followers refuse to work a call without a healthy partner. If
 * the player leads the call or a healthy teammate shares it, they are covered
 * at no cost; otherwise they go anyway and the call takes -1 for each. */
export function rosterConflicts(
  run: AcademyRun,
  caseId: string,
  students: readonly StudentId[],
): RosterConflict[] {
  if (run.flowVersion !== 3) return []
  const nameOf = (id: StudentId) =>
    STUDENTS.find((person) => person.id === id)?.name ?? id
  const healthy = students.find((id) => !recoveringFollower(run, id))
  const partner =
    run.playerCaseId === caseId ? 'you' : healthy ? nameOf(healthy) : null
  return students
    .filter((id) => recoveringFollower(run, id))
    .map((id) => {
      const name = nameOf(id)
      return {
        id,
        name,
        partner,
        card: partner
          ? `${name} was rushed back from the infirmary this morning and won't work a call without a healthy partner. ${partner === 'you' ? 'You take' : `${partner} takes`} the heavy work, so there is no penalty.`
          : `${name} was rushed back from the infirmary this morning and wanted a healthy partner. Sent without one, ${name} goes anyway, favoring the injury: -1 to this call. Add a healthy hero or lead it yourself to cover them.`,
        report: partner
          ? `RECOVERING: ${partner === 'you' ? 'You' : partner} covered ${name} on their first night out of the infirmary.`
          : `RECOVERING: ${name} went out without a healthy partner hours after infirmary treatment and worked through the pain (-1).`,
      }
    })
}

export function rosterConflictPenalty(
  run: AcademyRun,
  caseId: string,
  students: readonly StudentId[],
): number {
  return rosterConflicts(run, caseId, students).filter(
    (conflict) => !conflict.partner,
  ).length
}

/** The protagonist's own field, acknowledged on an expanded case they lead.
 * The stated bonus mirrors dispatchModifier: +2 on a matching field, +1
 * for any other personal lead. Flavor never changes the odds. */
export function playerPowerCallback(
  run: AcademyRun,
  caseId: string,
): {
  power: PowerId
  /** The stat name the dispatch card already uses for this field. */
  stat: string
  line: string
  matched: boolean
  odds: string
} | null {
  if (run.flowVersion !== 3 || run.playerCaseId !== caseId) return null
  const mission = expandedMissionFor(caseId)
  const line = expandedPowerCallback(caseId, run.power)
  if (!mission || !line) return null
  const statName = (field: PowerId) =>
    STATS.find((stat) => stat.field === field)?.name ?? field
  const matched = run.power === mission.incident.need
  const stat = statName(run.power)
  return {
    power: run.power,
    stat,
    line,
    matched,
    odds: matched
      ? `${stat} is what this call needs: +2 while you lead it.`
      : `This call needs ${statName(mission.incident.need)}; leading it with ${stat} still adds +1.`,
  }
}

/** How a person sees the protagonist today: injured people can still be
 * visited, while a betrayer separated from the network cannot be reached. */
export function socialContextFor(
  run: AcademyRun,
  id: StudentId,
): SocialContext {
  const injured = (run.injuries?.[id] ?? 0) > run.day
  const separated =
    run.flowVersion === 3 &&
    run.day >= 20 &&
    run.betrayal?.person === id &&
    run.betrayal.status !== 'reconciled'
  return {
    unavailable: separated,
    otherDatingAgreement: run.crossfireBond?.at(-1)?.state === 'reciprocated',
    injured,
    onRoster: knownContacts(run).includes(id),
    form: run.playerEvolution?.form,
    danger: run.danger,
    vow: run.vow,
    power: run.power,
  }
}

export function socialize(
  run: AcademyRun,
  id: StudentId,
  choice: SocialActionId,
): AcademyRun {
  if (run.flowVersion !== 3 || run.phase !== 'map' || !run.relationships)
    return run
  const ctx = socialContextFor(run, id)
  if (ctx.unavailable) return run
  const options = socialChoices(run.relationships, id, run.day, ctx)
  const selection = options.find((option) => option.id === choice)
  if (!selection) return run
  const relationships = applySocialChoice(
    run.relationships,
    id,
    run.day,
    choice,
    ctx,
  )
  if (!relationships) return run
  const person = STUDENTS.find((student) => student.id === id)!
  return {
    ...run,
    relationships,
    phase: 'dispatch',
    scene:
      choice === 'visit'
        ? `Day ${run.day}: ${person.name} is recovering in the Campus Infirmary. ${selection.text} They still cannot answer tonight's calls, and the daylight is spent.`
        : `Day ${run.day}: ${person.name}. ${selection.text} The daylight is spent; night patrol still needs a team.`,
    log: [...run.log, `Day ${run.day}: ${person.name} — ${selection.label}`],
  }
}

const SOCIAL_NAMES = Object.fromEntries(
  STUDENTS.map((person) => [person.id, person.name]),
) as Record<StudentId, string>

export function academyTriadOffers(run: AcademyRun): TriadOffer[] {
  if (run.flowVersion !== 3 || run.phase !== 'map' || !run.relationships)
    return []
  return triadOffers(
    run.relationships,
    run.day,
    (id) => socialContextFor(run, id),
    SOCIAL_NAMES,
  )
}

/** A three-person conversation spends the day like any other social scene. */
export function negotiateTriad(
  run: AcademyRun,
  arcId: TriadArcId,
  optionId: string,
): AcademyRun {
  if (run.flowVersion !== 3 || run.phase !== 'map' || !run.relationships)
    return run
  if (run.crossfireBond?.at(-1)?.state === 'reciprocated') return run
  const result = applyTriadChoice(
    run.relationships,
    arcId,
    run.day,
    optionId,
    (id) => socialContextFor(run, id),
    SOCIAL_NAMES,
  )
  if (!result) return run
  const arc = result.state.triads![arcId]!
  return {
    ...run,
    relationships: result.state,
    phase: 'dispatch',
    ...(result.option.city
      ? { cityStanding: (run.cityStanding ?? 0) + result.option.city }
      : {}),
    ...(result.option.academy
      ? { academyStanding: (run.academyStanding ?? 0) + result.option.academy }
      : {}),
    scene: `Day ${run.day}: ${result.text}${arc.status === 'committed' ? ' All three of you said yes, to each other and out loud.' : ''} The daylight is spent; night patrol still needs a team.`,
    log: [...run.log, `Day ${run.day}: ${result.label}`],
  }
}

/** Joining a call is separate from asking a classmate to volunteer for it. */
/** Hidden until after a personally led mission succeeds. Prior evidence and
 * the right field power open a real alternate resolution, not a cosmetic badge. */
export function missionSecretFor(
  run: AcademyRun,
  caseId: string,
): string | null {
  const mission = expandedMissionFor(caseId)
  if (
    !mission ||
    run.flowVersion !== 3 ||
    run.playerCaseId !== caseId ||
    run.power !== mission.incident.need ||
    !(run.missionClues ?? []).some(
      (id) =>
        id !== caseId && expandedMissionFor(id)?.thread === mission.thread,
    )
  )
    return null
  return mission.secret
}

export function selectMissionApproach(
  run: AcademyRun,
  caseId: string,
  approach: MissionApproach,
): AcademyRun {
  if (
    run.phase !== 'dispatch' ||
    run.flowVersion !== 3 ||
    run.playerCaseId !== caseId ||
    !expandedMissionFor(caseId) ||
    !['rescue', 'investigate', 'coordinate'].includes(approach) ||
    (approach === 'coordinate' && run.day < 4)
  )
    return run
  return { ...run, missionApproach: approach }
}

export function assignPlayerCase(run: AcademyRun, caseId: string): AcademyRun {
  if (
    run.flowVersion !== 3 ||
    run.phase !== 'dispatch' ||
    !incidentsFor(run).some((incident) => incident.id === caseId)
  )
    return run
  return {
    ...run,
    playerCaseId: run.playerCaseId === caseId ? null : caseId,
    missionApproach: 'rescue',
    nightPatrol: null,
  }
}

function followerAssignmentLimit(day: number): number {
  return day <= 7 ? 1 : day <= 14 ? 2 : 3
}

/** Narrative-first nights retain exactly the same incident deck, seeded
 * resolution, contacts, injuries, evidence and thirty-day finale. Only the
 * manual roster/patrol board is replaced by one consequential story choice. */
export function chooseNovelNight(
  run: AcademyRun,
  caseId: string,
  choice: MissionApproach | 'split' | 'concentrate',
): AcademyRun {
  if (
    run.flowVersion !== 3 ||
    run.campaignOptions?.nightPatrols !== false ||
    run.phase !== 'dispatch' ||
    run.tacticalBattle ||
    !incidentsFor(run).some((incident) => incident.id === caseId)
  )
    return run
  if (run.day === 3) {
    if (choice !== 'split' && choice !== 'concentrate') return run
    const planned = planThirdNight(run, caseId, choice)
    return planned === run
      ? run
      : {
          ...planned,
          scene:
            choice === 'split'
              ? 'You take one emergency while your new friend takes the other. Neither of you will have enough backup, but both streets will see help.'
              : 'You and your new friend face this crisis together. The other neighborhood will bear the cost of your full attention.',
        }
  }
  if (
    choice !== 'rescue' &&
    choice !== 'investigate' &&
    choice !== 'coordinate'
  )
    return run
  if (choice !== 'rescue' && !expandedMissionFor(caseId)) return run
  if (choice === 'coordinate' && run.day < 4) return run
  const cases = incidentsFor(run)
  // Recovering followers will not take a call alone, so healthy contacts fill
  // the solo calls first; the stable sort leaves every other night unchanged.
  const available = knownContacts(run)
    .filter((id) => studentAvailable(run, id))
    .sort(
      (a, b) =>
        Number(recoveringFollower(run, a)) - Number(recoveringFollower(run, b)),
    )
  const assignments: Assignment[] = []
  if (run.day > 3) {
    // Contacts volunteer for the remaining emergencies rather than vanishing
    // just because the player chose the visual-novel interface.
    const others = cases.filter((incident) => incident.id !== caseId)
    const limit = followerAssignmentLimit(run.day)
    // Coordination reserves a partner before staffing the other calls.
    const offset = choice === 'coordinate' && available.length ? 1 : 0
    if (offset) assignments.push({ caseId, students: [available[0]!] })
    for (const [index, incident] of others.entries()) {
      if (assignments.length >= limit) break
      const friend = available[index + offset]
      if (friend) assignments.push({ caseId: incident.id, students: [friend] })
    }
    if (!offset && assignments.length < limit) {
      const leadSupport = available[others.length]
      if (leadSupport) assignments.push({ caseId, students: [leadSupport] })
    }
  }
  const incident = cases.find((entry) => entry.id === caseId)!
  return {
    ...run,
    playerCaseId: caseId,
    nightPatrol: null,
    assignments,
    missionApproach: choice,
    scene:
      choice === 'investigate'
        ? `You follow the evidence behind ${incident.title}. The immediate rescue is more dangerous, but a secret may survive.`
        : choice === 'coordinate'
          ? `You organize a joint response at ${incident.title}. Backup goes to your call first; the other streets may have fewer responders.`
          : `You put people first at ${incident.title}. There may be clues you will not recover tonight.`,
  }
}

export function assignTeam(
  run: AcademyRun,
  caseId: string,
  selected: StudentId[],
): AcademyRun {
  if (run.phase !== 'dispatch') return run
  if (!incidentsFor(run).some((incident) => incident.id === caseId)) return run
  if (selected.length > 3 || new Set(selected).size !== selected.length)
    return run
  if (selected.some((id) => !STUDENTS.some((student) => student.id === id)))
    return run
  if (
    run.flowVersion === 3 &&
    selected.some(
      (id) => !knownContacts(run).includes(id) || !studentAvailable(run, id),
    )
  )
    return run
  const remaining = run.assignments.filter(
    (assignment) => assignment.caseId !== caseId,
  )
  if (
    selected.some((id) =>
      remaining.some((assignment) => assignment.students.includes(id)),
    )
  )
    return run
  if (
    run.flowVersion === 3 &&
    selected.length &&
    remaining.length >= followerAssignmentLimit(run.day)
  )
    return run
  return {
    ...run,
    assignments: selected.length
      ? [...remaining, { caseId, students: [...selected] }]
      : remaining,
  }
}

export function dispatchModifier(
  run: AcademyRun,
  incident: Incident,
  students: readonly StudentId[],
): number {
  const affinity = students.some(
    (id) =>
      STUDENTS.find((person) => person.id === id)?.skill === incident.need,
  )
  const cityStanding = run.cityStanding ?? 0
  const academyStanding = run.academyStanding ?? 0
  const civicSupport =
    [2, 3].includes(run.flowVersion ?? 0) && run.day > 2
      ? incident.allegiance === 'villain'
        ? cityStanding <= -2
          ? 1
          : cityStanding >= 2
            ? -1
            : 0
        : cityStanding >= 2
          ? 1
          : cityStanding <= -2
            ? -1
            : 0
      : 0
  const academySupport =
    [2, 3].includes(run.flowVersion ?? 0) && run.day > 2
      ? academyStanding >= 2
        ? 1
        : academyStanding <= -2
          ? -1
          : 0
      : 0
  const reportedNetwork = run.plotEvidence?.length ?? 0
  const activeNetwork =
    run.flowVersion === 3 &&
    run.day >= 11 &&
    reportedNetwork < (run.day >= 26 ? 3 : run.day >= 17 ? 2 : 1)
  const sabotagePenalty =
    activeNetwork && incident.allegiance !== 'villain' ? 1 : 0
  const identityPressure =
    run.flowVersion === 3 && run.day >= 15 && incident.allegiance !== 'villain'
      ? opponentPressure(run.signature, run.opponentSignature)
      : 0
  const response =
    run.flowVersion === 3
      ? Math.max(
          -2,
          Math.min(
            2,
            students.reduce(
              (total, id) =>
                total +
                reactionSuitability(missionReaction(id, incident.id).mood),
              0,
            ),
          ),
        )
      : 0
  const route =
    run.flowVersion === 3 ? missionRoute(incident.id, students) : null
  return (
    students.length +
    (run.flowVersion === 3 && run.playerCaseId === incident.id ? 1 : 0) +
    (run.patrolOpening === 1 &&
    run.day === 3 &&
    run.playerCaseId === incident.id &&
    students.includes(openingNightFriend(run.seed).id)
      ? 2
      : 0) +
    (affinity ? 2 : 0) +
    (run.flowVersion === 3
      ? run.playerCaseId === incident.id
        ? run.power === incident.need
          ? 2
          : 1
        : 0
      : run.power === incident.need
        ? 1
        : 0) +
    civicSupport +
    academySupport -
    sabotagePenalty -
    identityPressure +
    (run.flowVersion === 3
      ? evolutionNightModifier(run.playerEvolution, incident.allegiance) +
        socialMissionBonus(run.relationships, [...students]) +
        Math.sign(personalStanding(run.personalHistory))
      : 0) +
    response +
    (route?.boost ?? 0) +
    (run.flowVersion === 3 &&
    run.playerCaseId === incident.id &&
    expandedMissionFor(incident.id)
      ? run.missionApproach === 'investigate'
        ? -1
        : run.missionApproach === 'coordinate'
          ? students.length > 0
            ? 2
            : -1
          : 1
      : 0) +
    (missionSecretFor(run, incident.id) ? 2 : 0) +
    (run.flowVersion === 3 ? storyLaterModifier(run, incident) : 0) +
    (run.flowVersion === 3 &&
    run.playerCaseId === incident.id &&
    run.missionApproach === 'investigate'
      ? caseTrustModifier(run.caseHistory, run.day, incident.id)
      : 0) +
    districtSecretModifier(run, incident.id) +
    (run.flowVersion === 3
      ? accompliceBonus(
          run.classmateArcs,
          run.day,
          incident.allegiance,
          students,
        )
      : 0) -
    rosterConflictPenalty(run, incident.id, students) -
    villainInterference(run, incident)
  )
}

/** A district secret uncovered on an earlier night exposes its faction: on
 * that district's later calls where the same faction would interfere, any
 * team the player sends gains +1. */
export function districtSecretModifier(run: AcademyRun, caseId: string) {
  return run.flowVersion === 3 &&
    exposedSecretFor(run.districtSecrets, run.day, caseId)
    ? 1
    : 0
}

/** The district secret a personally led investigation would uncover tonight
 * if it succeeds (pass or honors): it needs an earlier casebook clue from the
 * same district, and that district's secret must still be hidden. */
export function districtSecretWithin(
  run: AcademyRun,
  caseId: string,
): DistrictSecret | null {
  const thread = caseThread(caseId)
  if (
    run.flowVersion !== 3 ||
    !thread ||
    !expandedMissionFor(caseId) ||
    (run.districtSecrets ?? []).some((memory) => memory.thread === thread) ||
    !(run.missionClues ?? []).some(
      (id) => id !== caseId && caseThread(id) === thread,
    )
  )
    return null
  return DISTRICT_SECRETS[thread]
}

export type MissionOfferCard = {
  asker: string
  plea: string
  urgency: string
  deadline: string
  faction: string
  interference: string
  /** The exposed interference, once the district secret is known (+1). */
  secretKnown: string | null
  /** Shown when a successful personal investigation would uncover it. */
  secretHint: string | null
}

/** What the dispatch board shows for a call in the thirty-day term. */
export function missionOfferCard(
  run: AcademyRun,
  caseId: string,
): MissionOfferCard | null {
  const offer = missionOfferFor(caseId)
  if (run.flowVersion !== 3 || !offer) return null
  const exposed = exposedSecretFor(run.districtSecrets, run.day, caseId)
  return {
    asker: offer.asker,
    plea: offer.plea,
    urgency: URGENCY_LABELS[offer.urgency],
    deadline: offer.deadline,
    faction: FACTION_LABELS[offer.faction],
    interference: `${offer.interferer} will try to ${offer.interference}.`,
    secretKnown: exposed ? `${exposed.title} (+1): ${offer.exposed}` : null,
    secretHint:
      !exposed && districtSecretWithin(run, caseId)
        ? 'Your casebook already holds a clue from this district. Lead the investigation yourself and earn a pass or better to uncover its secret.'
        : null,
  }
}

/** Days 5-7 of a thirty-day run: the seeded mastermind jams one power field
 * until the player names them. Older campaigns without the patrol opening are
 * left exactly as they were saved. */
export function villainInterference(run: AcademyRun, incident: Incident) {
  if (
    run.flowVersion !== 3 ||
    run.patrolOpening !== 1 ||
    !INTERFERENCE_DAYS.some((day) => day === run.day)
  )
    return 0
  const villain = campaignVillain(run.seed, run.mastermind)
  if (run.suspect?.id === villain.id) return 0
  return villainSignsFor(villain.id)?.interference.jams === incident.need
    ? 1
    : 0
}

/** A dispatch-board callback to the district's last recorded call. It names
 * that call and states the exact district-trust change a personal
 * investigation would receive, so the hidden modifier is never a surprise. */
export function districtMemory(
  run: AcademyRun,
  incidentId: string,
): string | null {
  if (run.flowVersion !== 3) return null
  const thread = caseThread(incidentId)
  const record = districtRecordFor(run.caseHistory, run.day, incidentId)
  if (!thread || !record) return null
  const title =
    COMPLETE_NIGHT_DECK.find((entry) => entry.id === record.caseId)?.title ??
    'the last call'
  const witnesses = DISTRICT_WITNESSES[thread][
    record.unanswered ? 'refused' : record.grade
  ].replace('{case}', title)
  const trust = expandedMissionFor(incidentId)
    ? caseTrustModifier(run.caseHistory, run.day, incidentId)
    : 0
  const odds =
    trust > 0
      ? ` Leading the investigation yourself gains +${trust} from district trust.`
      : trust < 0
        ? ` Leading the investigation yourself costs ${-trust} from district distrust.`
        : ''
  // Faction news sits before the odds so the mechanical promise stays last.
  const factionRecord = districtFactionRecordFor(
    run.caseHistory,
    run.day,
    incidentId,
  )
  const faction = factionRecord
    ? delayedFactionResponse(factionRecord, run.day)
    : null
  return `Night ${record.day}: ${witnesses}${faction ? ` Since then: ${faction}` : ''}${odds}`
}

/** Name the mastermind from the first-week omens. One accusation per term:
 * the right name breaks the interference and steadies the city; a wrong
 * name sends investigators after the wrong person while the real plot grows. */
export function accuseMastermind(
  run: AcademyRun,
  villainId: string,
): AcademyRun {
  if (
    run.flowVersion !== 3 ||
    run.phase !== 'map' ||
    run.suspect ||
    run.day < ACCUSATION_WINDOW.first ||
    run.day > ACCUSATION_WINDOW.last ||
    !CAMPAIGN_VILLAINS.some((villain) => villain.id === villainId)
  )
    return run
  const villain = campaignVillain(run.seed, run.mastermind)
  const named = CAMPAIGN_VILLAINS.find((entry) => entry.id === villainId)!
  const correct = villain.id === villainId
  const scene = correct
    ? `You pin ${named.name} to the case board and walk the dean through every omen. The pattern holds. ${villainSignsFor(villain.id)?.interference.broken ?? ''}`
    : `You pin ${named.name} to the case board. Investigators chase the wrong conspiracy for a week while the real one keeps building. ${villain.clue}`
  return {
    ...run,
    suspect: { id: villainId, day: run.day },
    influence: run.influence + (correct ? 2 : 0),
    danger: Math.max(0, run.danger + (correct ? -1 : 1)),
    scene,
    log: [
      ...run.log,
      `Day ${run.day}: you named ${named.name} as the mastermind${correct ? ' and the evidence held' : ', but the evidence did not hold'}.`,
    ],
  }
}

export function dispatchChance(
  run: AcademyRun,
  caseId: string,
  students: readonly StudentId[],
): number {
  const incident = incidentsFor(run).find((item) => item.id === caseId)
  if (
    !incident ||
    (!students.length &&
      !(run.flowVersion === 3 && run.playerCaseId === caseId)) ||
    students.length > 3 ||
    new Set(students).size !== students.length ||
    students.some(
      (id) =>
        !STUDENTS.some((member) => member.id === id) ||
        (run.flowVersion === 3 && !studentAvailable(run, id)),
    )
  )
    return 0
  const network =
    run.flowVersion === 3 ? crewPatrolNetwork(run, incident.allegiance) : null
  const baseline =
    dispatchModifier(run, incident, students) + (network?.modifier ?? 0)
  return Math.round(
    (100 *
      [0, 1, 2, 3, 4, 5].filter((roll) => roll + baseline >= incident.risk)
        .length) /
      6,
  )
}

export function patrolInjuryNotice(name: string, day: number): string {
  const recoveryDay = day + 2
  if (day >= 29)
    return `INJURED: ${name} was hurt on the final patrol and needs recovery.`
  const treatment =
    day < 28 ? ' Infirmary treatment tomorrow can bring them back early.' : ''
  return `INJURED: ${name} is out tomorrow, recovering until day ${recoveryDay}.${treatment}`
}

export function resolveDispatch(run: AcademyRun): AcademyRun {
  if (
    run.phase !== 'dispatch' ||
    (run.assignments.length === 0 && !run.playerCaseId && !run.nightPatrol) ||
    (run.patrolOpening === 1 && !run.playerCaseId && !run.nightPatrol)
  )
    return run
  if (run.tacticalBattle) return run
  let influence = run.influence
  let danger = run.danger
  const injuries = { ...(run.injuries ?? {}) }
  const missionClues = [...(run.missionClues ?? [])]
  const districtSecrets = [...(run.districtSecrets ?? [])]
  const reports = incidentsFor(run).map((incident) => {
    const assignment =
      run.assignments.find((entry) => entry.caseId === incident.id) ??
      (run.playerCaseId === incident.id
        ? { caseId: incident.id, students: [] as StudentId[] }
        : undefined)
    if (!assignment) {
      danger += 1
      return {
        caseId: incident.id,
        title: incident.title,
        names: UNANSWERED_NAMES,
        grade: 'failed' as Grade,
        text:
          [2, 3].includes(run.flowVersion ?? 0) && run.day > 2
            ? (realNightCase(incident.id)?.refused ??
              'No one answers this call. Comet City bears the cost.')
            : 'A training team from another class steps in. Your empty assignment slot is logged as a refusal.',
      }
    }
    const roll =
      hash(
        run.seed,
        `${run.day}:${incident.id}:${assignment.students.join(',')}`,
      ) % 6
    const crewNetwork =
      run.flowVersion === 3 ? crewPatrolNetwork(run, incident.allegiance) : null
    const score =
      roll +
      dispatchModifier(run, incident, assignment.students) +
      (crewNetwork?.modifier ?? 0)
    const villain =
      run.flowVersion === 3
        ? campaignVillain(run.seed, run.mastermind)
        : undefined
    const reportedNetwork = run.plotEvidence?.length ?? 0
    const activeNetwork =
      run.flowVersion === 3 &&
      run.day >= 11 &&
      reportedNetwork < (run.day >= 26 ? 3 : run.day >= 17 ? 2 : 1)
    const isThirdNight = run.patrolOpening === 1 && run.day === 3
    const focusTogether =
      isThirdNight &&
      run.playerCaseId === incident.id &&
      assignment.students.includes(openingNightFriend(run.seed).id)
    const splitting =
      isThirdNight &&
      !focusTogether &&
      run.assignments.some((entry) =>
        entry.students.includes(openingNightFriend(run.seed).id),
      )
    const playedBattle =
      run.tacticalResult?.day === run.day &&
      run.tacticalResult.caseId === incident.id
        ? run.tacticalResult
        : null
    const grade: Grade = playedBattle
      ? playedBattle.grade
      : focusTogether
        ? 'honors'
        : splitting && score < incident.risk
          ? 'partial'
          : score >= incident.risk + 4
            ? 'honors'
            : score >= incident.risk + 2
              ? 'pass'
              : score >= incident.risk
                ? 'partial'
                : 'failed'
    if (playedBattle?.discovered) {
      influence += 1
      danger = Math.max(0, danger - 1)
    }
    if (playedBattle?.lieutenantParley === 'ally') {
      influence += 2
      danger = Math.max(0, danger - 1)
    } else if (playedBattle?.lieutenantParley === 'truce') {
      danger = Math.max(0, danger - 2)
    }
    influence +=
      grade === 'honors'
        ? 2
        : grade === 'pass'
          ? 1
          : grade === 'failed'
            ? -1
            : 0
    danger +=
      grade === 'failed'
        ? 2
        : grade === 'partial'
          ? 1
          : grade === 'honors'
            ? -1
            : 0
    const trainingText = {
      honors:
        'An elegant rescue, with time left to notice the simulation has hidden a real distress code.',
      pass: 'Everyone is accounted for. The instructor marks your judgment as sound, but the evidence is stranger than the scenario.',
      partial:
        'Most people make it out. Your team refuses to pretend the ones left behind were only numbers.',
      failed:
        'The exercise collapses into a rescue of the rescuers. Nobody dies here, but the argument about your choices is real.',
    }[grade]
    const baseText =
      (playedBattle && crossfirePatrolReport(playedBattle)) ||
      ((((run.flowVersion === 3 || run.flowVersion === 2) && run.day > 2) ||
      run.flowVersion === 3
        ? realNightCase(incident.id)?.consequences[grade]
        : undefined) ??
        trainingText)
    const sabotagedBy =
      villain && activeNetwork
        ? campaignAccomplice(villain, run.day >= 26 ? 2 : run.day >= 17 ? 1 : 0)
        : undefined
    const bondedSupport = socialMissionBonus(
      run.relationships,
      assignment.students,
    )
    const textWithBonds = bondedSupport
      ? `${baseText} Your negotiated field-partner and sidekick signals strengthen this team's coordination without removing their right to refuse.`
      : baseText
    const special =
      run.flowVersion === 3
        ? missionRoute(incident.id, assignment.students)
        : null
    const text =
      sabotagedBy && incident.allegiance !== 'villain'
        ? `${textWithBonds} Witnesses report that ${sabotagedBy.name} ${sabotagedBy.sabotage}.`
        : textWithBonds
    const dramaticText = focusTogether
      ? `${text} You and ${openingNightFriend(run.seed).name} coordinate every move. The rescue is extraordinary, but you both hear the other emergency go unanswered.`
      : splitting
        ? `${text} Over a shared radio channel, you and ${openingNightFriend(run.seed).name} hold two separate fronts at once. Neither gets all the help they need, but neither is forgotten.`
        : text
    const expanded = expandedMissionFor(incident.id)
    const personallyLed = run.playerCaseId === incident.id
    const approach = personallyLed
      ? (run.missionApproach ?? 'rescue')
      : 'rescue'
    const succeeded = grade !== 'failed'
    const foundClue = Boolean(
      expanded && personallyLed && approach === 'investigate' && succeeded,
    )
    if (foundClue && !missionClues.includes(incident.id))
      missionClues.push(incident.id)
    const secret = succeeded ? missionSecretFor(run, incident.id) : null
    const hiddenDistrictSecret =
      personallyLed &&
      approach === 'investigate' &&
      (grade === 'honors' || grade === 'pass')
        ? districtSecretWithin(run, incident.id)
        : null
    if (hiddenDistrictSecret)
      districtSecrets.push({
        thread: hiddenDistrictSecret.thread,
        day: run.day,
        caseId: incident.id,
      })
    const exposed = exposedSecretFor(run.districtSecrets, run.day, incident.id)
    const tacticalText =
      expanded && personallyLed
        ? approach === 'investigate'
          ? succeeded
            ? ' You accepted greater danger to preserve testimony. The evidence enters your casebook, and may change a later mission in this district.'
            : ' Your investigation was overtaken by the emergency. No usable evidence survived.'
          : approach === 'coordinate'
            ? assignment.students.length
              ? succeeded
                ? ' You coordinated with your backup team. The joint response helped resolve the immediate emergency; no new investigation evidence was collected.'
                : ' The joint response could not overcome the emergency. Your backup team regroups; no new investigation evidence was collected.'
              : ' You attempted a coordinated response without backup. The missing teammate left gaps in the plan.'
            : ' You prioritized the immediate rescue, but the underlying investigation remains open.'
        : ''
    const powerCallback = playerPowerCallback(run, incident.id)
    const resolvedText = [
      dramaticText,
      ...rosterConflicts(run, incident.id, assignment.students).map(
        (conflict) =>
          // A played tactical fight replaces the roll, so no roll penalty.
          playedBattle ? conflict.report.replace(' (-1)', '') : conflict.report,
      ),
      powerCallback
        ? `YOUR POWER · ${powerCallback.stat.toUpperCase()}: ${powerCallback.line}`
        : '',
      ...(playedBattle
        ? [
            `TACTICAL ${playedBattle.role.toUpperCase()}: ${playedBattle.grade.toUpperCase()} after ${playedBattle.turns} turns, ${playedBattle.fallen} allies down. Your decisions in the fight determined this mission's result, not the dispatch probability roll.`,
            ...(playedBattle.stageId && !crossfirePatrolReport(playedBattle)
              ? [
                  playedBattle.stageId.startsWith('hero-origin-') &&
                  run.signature
                    ? `ORIGIN MISSION: ${campaignStagesFor(run.signature).opening.title}. ${playedBattle.secured ? 'The immediate emergency is resolved.' : 'The emergency remains unresolved.'}`
                    : `RIVAL LAIR: ${campaignStagesFor(playedBattle.opponent).lair.title}. ${playedBattle.secured ? 'The mission objective is secure.' : 'The objective was lost.'}`,
                ]
              : []),
            ...(playedBattle.lieutenantParley
              ? [
                  `LIEUTENANT ${playedBattle.lieutenantParley === 'ally' ? 'DEFECTED' : 'CEASEFIRE'}: ${campaignStagesFor(playedBattle.opponent).lieutenant.name}. ${campaignStagesFor(playedBattle.opponent).lieutenant.agenda} ${playedBattle.lieutenantParley === 'ally' ? 'Their testimony changes the graduation alliances and wins two civic influence.' : 'The lieutenant withdraws under a civilian-safety ceasefire, reducing danger by two.'}`,
                ]
              : []),
            ...(playedBattle.discovered
              ? [
                  playedBattle.stageId?.startsWith('hero-origin-') &&
                  run.signature
                    ? `ORIGIN DISCOVERY: ${campaignStagesFor(run.signature).opening.choice} Your recorded choice restores one civic influence and reduces danger by one.`
                    : `HIDDEN REVELATION: ${campaignStagesFor(playedBattle.opponent).lair.secret} You return with evidence, restoring one civic influence and reducing danger by one.`,
                ]
              : []),
          ]
        : []),
      tacticalText,
      crewNetwork && !playedBattle ? crewNetwork.report : '',
      secret ? `POWER SECRET: ${secret}` : '',
      hiddenDistrictSecret
        ? `DISTRICT SECRET · ${hiddenDistrictSecret.title.toUpperCase()}: ${hiddenDistrictSecret.reveal} Later calls in this district where the same people interfere now start with +1.`
        : '',
      exposed && run.flowVersion === 3
        ? // A played tactical fight replaces the roll, so no roll bonus.
          `SECRET KNOWN · ${exposed.title.toUpperCase()}${playedBattle ? '' : ' (+1)'}: ${missionOfferFor(incident.id)?.exposed ?? ''}`
        : '',
      special ? `SPECIAL ROUTE: ${special.label}. ${special.result}` : '',
      run.flowVersion === 3 &&
      !playedBattle &&
      accompliceBonus(
        run.classmateArcs,
        run.day,
        incident.allegiance,
        assignment.students,
      )
        ? `ACCOMPLICE (+1): ${STUDENTS.find((s) => s.id === run.classmateArcs!.accomplice!.person)!.name} has done this kind of job with you before and knows where the back doors are.`
        : '',
    ]
      .filter(Boolean)
      .join(' ')
    let injuryNotice = ''
    if (
      run.flowVersion === 3 &&
      run.day > 2 &&
      assignment.students.length > 0 &&
      (grade === 'failed' || (grade === 'partial' && roll % 2 === 0))
    ) {
      const index =
        hash(run.seed, `${run.day}:${incident.id}:injury`) %
        assignment.students.length
      const injured = assignment.students[index]!
      injuries[injured] = Math.max(injuries[injured] ?? 0, run.day + 2)
      injuryNotice = patrolInjuryNotice(
        STUDENTS.find((student) => student.id === injured)!.name,
        run.day,
      )
    }
    return {
      caseId: incident.id,
      title: incident.title,
      grade,
      text: [resolvedText, injuryNotice].filter(Boolean).join(' '),
      names: [
        ...(run.playerCaseId === incident.id ? ['YOU · on patrol'] : []),
        ...assignment.students.map(
          (id) => STUDENTS.find((s) => s.id === id)!.name,
        ),
      ].join(' · '),
    }
  })
  const patrol = run.nightPatrol
  const patrolScene = patrol ? patrolEncounterFor(run, patrol.zone) : null
  const patrolChoice = patrol
    ? patrolOptionsFor(run, patrol.zone).find(
        (choice) => choice.id === patrol?.choiceId,
      )
    : null
  const zone = patrol
    ? PATROL_ZONES.find((candidate) => candidate.id === patrol.zone)
    : null
  const story = patrol ? activePatrolStory(run, patrol.zone) : null
  const storyResult =
    story && patrol && patrolChoice
      ? resolvePatrolStory(run, story, patrol.choiceId)
      : null
  if (storyResult && story && zone) {
    influence += storyResult.outcome.influence
    danger += storyResult.outcome.danger
    if (storyResult.teammate)
      injuries[storyResult.teammate] = Math.max(
        injuries[storyResult.teammate] ?? 0,
        run.day + 2,
      )
    reports.push({
      caseId: `patrol-${run.day}-${zone.id}`,
      title: `${zone.title}: ${story.title}`,
      grade: STORY_REPORT_GRADE[storyResult.grade],
      text: storyResult.teammate
        ? [
            storyResult.text,
            patrolInjuryNotice(
              STUDENTS.find((member) => member.id === storyResult.teammate)!
                .name,
              run.day,
            ),
          ].join(' ')
        : storyResult.text,
      names: storyResult.teammate
        ? `YOU · ${STUDENTS.find((member) => member.id === storyResult.teammate)?.name ?? ''} (injured)`
        : 'YOU · night neighborhood patrol',
    })
  } else if (patrolChoice && patrolScene && zone) {
    influence += patrolChoice.influence
    danger += patrolChoice.danger
    reports.push({
      caseId: `patrol-${run.day}-${zone.id}`,
      title: `${zone.title}: ${patrolScene.title}`,
      grade: patrolChoice.id.endsWith('-secret')
        ? 'honors'
        : patrolChoice.id.endsWith('-investigate')
          ? 'partial'
          : 'pass',
      text: patrolChoice.result,
      names: 'YOU · night neighborhood patrol',
    })
  }
  const patrolMemory: PatrolMemory | null =
    patrol && patrolScene && patrolChoice
      ? {
          day: run.day,
          zone: patrol.zone,
          encounterId: patrolScene.id,
          choiceId: patrolChoice.id,
          ...(storyResult ? { outcome: storyResult.grade } : {}),
        }
      : null
  const patrolStanding = storyResult
    ? storyResult.outcome.standing
    : (patrolChoice?.standing ?? 0)
  const alignmentLog =
    run.flowVersion === 3
      ? recordAlignmentNight(
          run.alignmentLog,
          run.day,
          nightAlignmentMarks(
            run,
            patrolChoice
              ? patrolChoiceLean(
                  patrolChoice.id,
                  story?.choices.find((c) => c.id === patrolChoice.id)?.stance,
                )
              : null,
          ),
        )
      : undefined
  return {
    ...run,
    phase: [2, 3].includes(run.flowVersion ?? 0) ? 'debrief' : 'campus',
    ...(run.flowVersion === 3
      ? {
          injuries,
          playerCaseId: null,
          nightPatrol: null,
          missionApproach: null,
          missionClues,
          ...(districtSecrets.length ? { districtSecrets } : {}),
          caseHistory: recordCaseNight(run.caseHistory ?? [], run.day, reports),
          tacticalBattle: null,
          tacticalResult: null,
          ...(alignmentLog ? { alignmentLog } : {}),
        }
      : {}),
    ...(patrolMemory
      ? {
          patrolHistory: [...(run.patrolHistory ?? []), patrolMemory],
          academyStanding:
            (run.academyStanding ?? 0) +
            (zone?.siteId === 'academy-roof' ? patrolStanding : 0),
          cityStanding:
            (run.cityStanding ?? 0) +
            (zone?.siteId !== 'academy-roof' ? patrolStanding : 0),
        }
      : {}),
    influence,
    danger: Math.max(0, danger),
    reports,
    scene: storyResult
      ? `Night ${run.day} ends. ${storyResult.text}`
      : patrolChoice
        ? `Night ${run.day} ends. ${patrolChoice.result} The school will hear about this tomorrow.`
        : [2, 3].includes(run.flowVersion ?? 0)
          ? `Night ${run.day} ends. Comet City's lights return, but every call leaves a mark on the people who answered it.`
          : 'The training siren fades. Your campus pass vibrates: someone is asking to see you before nightfall.',
    log: [
      ...run.log,
      ...reports.map(
        (report) =>
          `Day ${run.day}: ${report.title} — ${missionResult(report)}`,
      ),
    ],
  }
}

/** Who moves on tonight's track, read from the run before the night resolves:
 * the call the player leads (or the district they walk), and, when the player
 * chose the teams themselves, every classmate sent on a hero, villain or rogue
 * contract. The visual-novel mode assigns volunteers itself, so only the
 * player moves there. */
export function nightAlignmentMarks(
  run: AcademyRun,
  patrolLean: Lean | null = null,
): Partial<Record<AlignmentActor, Lean>> {
  const marks: Partial<Record<AlignmentActor, Lean>> = {}
  const cases = incidentsFor(run)
  const led = run.playerCaseId
    ? cases.find((incident) => incident.id === run.playerCaseId)
    : undefined
  const yours = led
    ? caseLean(led.allegiance, true, run.missionApproach)
    : patrolLean
  if (yours) marks.you = yours
  if (run.campaignOptions?.nightPatrols !== false)
    for (const assignment of run.assignments) {
      const incident = cases.find((entry) => entry.id === assignment.caseId)
      const lean = incident ? caseLean(incident.allegiance, false) : null
      if (!lean) continue
      for (const id of assignment.students) marks[id] = lean
    }
  return marks
}

function arcWorld(run: AcademyRun): ArcWorld {
  return {
    run,
    order: STUDENTS.map((person) => person.id),
    names: Object.fromEntries(
      STUDENTS.map((person) => [person.id, person.name]),
    ) as Record<StudentId, string>,
    contacts: knownContacts(run),
  }
}

/** Tonight's classmate arc beat at the debrief, if the track has earned one. */
export function pendingArcBeat(run: AcademyRun): ArcBeatCard | null {
  return pendingArcBeatIn(arcWorld(run))
}

/** Answer tonight's arc beat. The answer is saved and changes later nights,
 * the roster and the prom. */
export function answerArcBeat(run: AcademyRun, choiceId: string): AcademyRun {
  const result = resolveArcBeat(arcWorld(run), choiceId)
  if (!result) return run
  const evidence = [...(run.plotEvidence ?? [])]
  if (result.evidence && !evidence.includes(result.evidence))
    evidence.push(result.evidence)
  return {
    ...run,
    classmateArcs: result.arcs,
    ...(result.evidence ? { plotEvidence: evidence } : {}),
    influence: run.influence + (result.influence ?? 0),
    danger: Math.max(0, run.danger + (result.danger ?? 0)),
    ...(result.cityStanding
      ? { cityStanding: (run.cityStanding ?? 0) + result.cityStanding }
      : {}),
    scene: `${run.scene} ${result.card.title.toUpperCase()}: ${result.option.text}`,
    log: [
      ...run.log,
      `Day ${run.day}: ${result.card.title} — ${result.option.label}`,
    ],
  }
}

/** The visible hero <-> villain track for the player or a classmate. */
export function alignmentTrackFor(
  run: AcademyRun,
  actor: AlignmentActor,
): AlignmentTrack {
  const name =
    actor === 'you'
      ? 'You'
      : (STUDENTS.find((person) => person.id === actor)?.name ?? actor)
  return alignmentTrack(run.alignmentLog, actor, name)
}

/** The steps taken on the night being debriefed, for the debrief strip. */
export function tonightsAlignment(run: AcademyRun) {
  const night = run.alignmentLog?.find((entry) => entry.day === run.day)
  if (!night || run.phase !== 'debrief') return []
  return (Object.entries(night.marks) as [AlignmentActor, Lean][]).map(
    ([actor, lean]) => ({ ...alignmentTrackFor(run, actor), lean }),
  )
}

export function chooseEncounter(run: AcademyRun, optionId: string): AcademyRun {
  if (run.phase !== 'campus') return run
  const option = encounterFor(run).options.find(
    (entry) => entry.id === optionId,
  )
  if (!option) return run
  const isEvolution =
    run.flowVersion === 3 &&
    [16, 23].includes(run.day) &&
    Boolean(run.playerEvolution)
  const evolved = isEvolution
    ? resolveEvolution(run.playerEvolution!, optionId, run.day, run.signature)
    : null
  if (isEvolution && !evolved) return run
  const powerUsed =
    (option.id === 'truth' && run.power === 'empathy') ||
    (option.id === 'cover' && run.power === 'technopathy')
  const special = run.signature ? signatureById(run.signature) : undefined
  const scene =
    option.text +
    (powerUsed ? ' Your power opens a detail that nobody else notices.' : '') +
    (special
      ? ` Your signature technique, ${special.name}, offers another approach: ${special.action}. ${special.cost}.`
      : '')
  const plot =
    run.flowVersion === 3
      ? campaignPlotEvent(
          run.seed,
          run.mastermind,
          run.day,
          STUDENTS.find(
            (s) => s.id === (run.betrayer ?? campaignBetrayer(run.seed)),
          )!.name,
          run.betrayalTrail,
        )
      : undefined
  const personalDay = [4, 12, 21, 27].includes(run.day) && run.flowVersion === 3
  const personalAction =
    personalDay &&
    [
      'investigate',
      'conceal',
      'delegate',
      'ally',
      'court',
      'distance',
      'expose',
      'leverage',
      'listen',
      'hero',
      'villain',
      'independent',
    ].includes(option.id)
      ? {
          day: run.day as PersonalChapterDay,
          choice: option.id as PersonalChoice,
        }
      : null
  const identityHistory = personalAction
    ? [...(run.identityHistory ?? []), personalAction]
    : run.identityHistory
  const vowMatch =
    /^vow-(shelter|unmask|claim)-(3|10|18|25|28)-(protect|bargain|refuse)$/.exec(
      option.id,
    )
  const vowAction =
    vowMatch?.[1] === run.vow && Number(vowMatch?.[2]) === run.day
      ? (vowMatch?.[3] as VowAction)
      : null
  const vowHistory = vowAction
    ? [...(run.vowHistory ?? []), { day: run.day, action: vowAction }]
    : run.vowHistory
  const witnessMatch = /^personal-(6|9|19|22)-(protect|confront|exploit)$/.exec(
    option.id,
  )
  const witnessChoice =
    Number(witnessMatch?.[1]) === run.day
      ? (witnessMatch?.[2] as WitnessChoice)
      : null
  const personalHistory = witnessChoice
    ? [...(run.personalHistory ?? []), { day: run.day, choice: witnessChoice }]
    : run.personalHistory
  const betrayerId = run.betrayer ?? campaignBetrayer(run.seed)
  const betrayalBeat =
    run.flowVersion === 3 ? betrayalMemory(run.day, option.id) : undefined
  const plotEvidence = [...(run.plotEvidence ?? [])]
  if (
    run.flowVersion === 3 &&
    option.id.startsWith('plot-a') &&
    option.id.endsWith('-expose')
  ) {
    const villain = campaignVillain(run.seed, run.mastermind)
    const index = Number(option.id[6]) - 1
    const evidence = villain.accomplices?.[index]?.id
    if (evidence && !plotEvidence.includes(evidence))
      plotEvidence.push(evidence)
  }
  const betrayal =
    run.flowVersion === 3 && run.day === 20
      ? { day: 20, person: betrayerId, status: 'active' as const }
      : run.flowVersion === 3 && run.day === 24
        ? {
            day: 20,
            person: betrayerId,
            status:
              option.id === 'plot-return-accountable'
                ? ('reconciled' as const)
                : ('isolated' as const),
          }
        : run.betrayal
  const neighborhood = CITY_SITES.find((site) => site.id === run.selectedSite)
  const trustChange =
    'trust' in option && typeof option.trust === 'number' ? option.trust : 0
  return {
    ...run,
    phase: [2, 3].includes(run.flowVersion ?? 0) ? 'dispatch' : 'debrief',
    ...(vowAction ? { vowHistory } : {}),
    ...(witnessChoice ? { personalHistory } : {}),
    ...(personalAction ? { identityHistory } : {}),
    ...(run.flowVersion === 3 && run.day === 29
      ? {
          guestPlan:
            option.id === 'guest-open'
              ? ('open' as const)
              : option.id === 'guest-private'
                ? ('private' as const)
                : ('duplicate' as const),
        }
      : {}),
    ...(run.flowVersion === 3 && plot
      ? {
          plotEvidence,
          ...(betrayalBeat
            ? { betrayalTrail: [...(run.betrayalTrail ?? []), betrayalBeat] }
            : {}),
          ...(betrayal ? { betrayal } : {}),
        }
      : {}),
    ...(run.flowVersion === 3 && run.playerEvolution
      ? {
          playerEvolution:
            evolved ?? recordPlayerValues(run.playerEvolution, option),
        }
      : {}),
    influence: run.influence + option.influence,
    academyStanding:
      (run.academyStanding ?? 0) +
      (neighborhood?.district === 'academy' ? trustChange : 0),
    cityStanding:
      (run.cityStanding ?? 0) +
      (neighborhood?.district === 'city' ? trustChange : 0),
    danger: Math.max(0, run.danger + option.danger - (powerUsed ? 1 : 0)),
    scene:
      run.flowVersion === 2
        ? `${scene} Dusk settles; you must now assign a night team.`
        : run.patrolOpening === 1 && run.day === 3
          ? `${scene} After the last bell, two emergency frequencies go live. ${openingNightFriend(run.seed).name} calls and volunteers to help you. Tonight your decisions decide who goes home.`
          : scene,
    ...(run.patrolOpening === 1 && run.day === 3
      ? {
          contacts: [
            ...new Set([
              ...knownContacts(run),
              openingNightFriend(run.seed).id,
            ]),
          ],
        }
      : {}),
    ...(run.flowVersion === 3 && run.selectedSite
      ? {
          visitedDays: { ...run.visitedDays, [run.selectedSite]: run.day },
        }
      : {}),
    visitedSites:
      [2, 3].includes(run.flowVersion ?? 0) && run.selectedSite
        ? [...(run.visitedSites ?? []), run.selectedSite]
        : run.visitedSites,
    log: [
      ...run.log,
      `Day ${run.day}: ${encounterFor(run).title} — ${option.label}`,
    ],
  }
}

export function nextSchoolDay(current: AcademyRun): AcademyRun {
  if (current.phase !== 'debrief') return current
  // An unanswered arc beat is answered by silence, which is itself authored.
  const pending = pendingArcBeat(current)
  const run = pending ? answerArcBeat(current, pending.silent) : current
  const arcMorning = arcMorningFor(run)
  const injuredNames =
    run.flowVersion === 3
      ? STUDENTS.filter(
          (student) => (run.injuries?.[student.id] ?? 0) > run.day + 1,
        ).map((student) => student.name)
      : []
  const injuryMorning = injuredNames.length
    ? ` Infirmary roll call: ${injuredNames.join(', ')}. ${run.day < 28 ? 'They need rest tonight unless you spend a daytime action on treatment.' : 'They need rest; the infirmary treatment action is closed for graduation.'}`
    : ''
  if (run.flowVersion === 3 && run.day >= 29)
    return {
      ...run,
      day: 30,
      phase: 'finale',
      assignments: [],
      reports: [],
      scene: `${CAMPAIGN_ANCHORS[29]} The ${campaignVillain(run.seed, run.mastermind).name} conspiracy now ${campaignVillain(run.seed, run.mastermind).method}. ${run.opponentSignature ? antagonistBeat(identityFor(run.opponentSignature), 30) : ''} This is real, not a simulation.`,
      log: [...run.log, 'Day 30: The fourth dance and the real Prom of Doom'],
    }
  if (run.flowVersion !== 3 && run.day >= 7)
    return {
      ...run,
      phase: 'finale',
      scene:
        'At the end of week one, the faculty projects a prom-night disaster simulation. Real graduation is still weeks away.',
    }
  const morningFor = (report: DispatchReport) =>
    nightCaseMorning(
      report.caseId,
      report.grade,
      report.names === UNANSWERED_NAMES,
    )
  const lastPatrol = run.patrolHistory?.at(-1)
  const madeNeighborhoodCall = lastPatrol?.day === run.day
  // A player-led neighborhood patrol owns the next morning; an unanswered
  // ordinary assignment must never replace that consequence on the report.
  const morningReport =
    run.reports.find(
      (report) => report.names.includes('YOU') && morningFor(report),
    ) ??
    (madeNeighborhoodCall
      ? undefined
      : run.reports.find((report) => morningFor(report)))
  const morningMemory = morningReport ? morningFor(morningReport) : null
  const storyNight =
    lastPatrol?.day === run.day && lastPatrol.outcome
      ? patrolStoryById(lastPatrol.encounterId)
      : undefined
  const storyMorning =
    storyNight && lastPatrol?.outcome
      ? fillStoryText(
          storyNight.choices.find((c) => c.id === lastPatrol.choiceId)
            ?.outcomes[lastPatrol.outcome]?.morning ?? '',
          storyNames(run),
        )
      : ''
  const identityMorning =
    storyMorning && lastPatrol?.outcome && run.flowVersion === 3
      ? patrolIdentityAftermath(run.signature, lastPatrol.outcome)
      : ''
  return {
    ...run,
    phase: [2, 3].includes(run.flowVersion ?? 0) ? 'map' : 'dispatch',
    day: run.day + 1,
    selectedSite: undefined,
    nightPatrol: null,
    missionApproach: null,
    assignments: [],
    reports: [],
    scene:
      (storyMorning
        ? `The next bell rings. ${[storyMorning, identityMorning].filter(Boolean).join(' ')}`
        : morningMemory
          ? `The next bell rings. ${morningMemory} Last night, the outcome was recorded as ${morningReport!.names === UNANSWERED_NAMES ? 'unanswered' : morningReport!.grade}.`
          : run.patrolHistory?.at(-1)?.day === run.day
            ? `The next bell rings. Your overnight decision has become a morning argument: ${run.reports.find((report) => report.caseId.startsWith('patrol-'))?.text ?? 'The neighborhood remembers who came.'}`
            : run.missionClues?.length &&
                run.reports.some((report) => report.text.includes('casebook'))
              ? 'The next bell rings. The evidence you saved on night patrol has reached the morning bulletin board; somebody else has seen the same clue.'
              : 'The next bell rings. Yesterday has already changed who will answer your calls.') +
      arcMorning +
      injuryMorning,
  }
}

/** The morning after an arc beat closes on that beat's own line. The beat's
 * card is rebuilt as it stood on that debrief. */
function arcMorningFor(run: AcademyRun): string {
  const arcs = run.classmateArcs ?? {}
  const betrayalBeat = arcs.betrayal?.beats.find((m) => m.day === run.day)
  const accompliceBeat = arcs.accomplice?.beats.find((m) => m.day === run.day)
  const memory = betrayalBeat ?? accompliceBeat
  if (!memory) return ''
  const replayArcs: ClassmateArcs = {}
  if (arcs.betrayal)
    replayArcs.betrayal = betrayalBeat
      ? {
          ...arcs.betrayal,
          beats: arcs.betrayal.beats.slice(0, memory.beat - 1),
          outcome: undefined,
          ...(memory.beat === 3 ? {} : { promise: undefined }),
        }
      : arcs.betrayal
  if (arcs.accomplice)
    replayArcs.accomplice = accompliceBeat
      ? {
          ...arcs.accomplice,
          beats: arcs.accomplice.beats.slice(0, memory.beat - 1),
          outcome: undefined,
        }
      : arcs.accomplice
  if (replayArcs.betrayal && !replayArcs.betrayal.beats.length)
    delete replayArcs.betrayal
  if (replayArcs.accomplice && !replayArcs.accomplice.beats.length)
    delete replayArcs.accomplice
  const card = pendingArcBeat({
    ...run,
    phase: 'debrief',
    classmateArcs: replayArcs,
  })
  const line = card?.options.find((entry) => entry.id === memory.choice)
  return line ? ` ${line.morning}` : ''
}

export function finishAcademy(
  run: AcademyRun,
  choice: 'protect' | 'command' | 'share' | 'evacuate',
): AcademyRun {
  if (run.phase !== 'finale') return run
  if (run.flowVersion === 3) {
    const villain = campaignVillain(run.seed, run.mastermind)
    const evidenceCount = run.plotEvidence?.length ?? 0
    const identityForm = run.playerEvolution?.form ?? 'student'
    const roleStanding =
      identityForm === 'hero' ? 2 : identityForm === 'villain' ? -2 : 0
    const roleEpilogue =
      run.signature && run.playerEvolution
        ? identityForm === 'hero'
          ? `${identityFor(run.signature).realName} graduates as ${identityFor(run.signature).hero.alias}: ${identityFor(run.signature).hero.method} Their promise persists after the shattered prom.`
          : identityForm === 'villain'
            ? `${identityFor(run.signature).realName} leaves the ballroom as ${identityFor(run.signature).villain.alias}: ${identityFor(run.signature).villain.method} The city remembers the cost of their bargain.`
            : `${identityFor(run.signature).realName} remains ${identityFor(run.signature).student.alias}, choosing a future without compulsory transformation.`
        : ''
    const reconciled = run.betrayal?.status === 'reconciled'
    const lieutenantSettlement = [...(run.tacticalHistory ?? [])]
      .reverse()
      .find(
        (entry) =>
          entry.opponent === run.opponentSignature && entry.lieutenantParley,
      )
    const lieutenantBonus =
      lieutenantSettlement?.lieutenantParley === 'ally'
        ? 2
        : lieutenantSettlement?.lieutenantParley === 'truce'
          ? 1
          : 0
    const lieutenantFinale = lieutenantSettlement
      ? lieutenantSettlement.lieutenantParley === 'ally'
        ? `${campaignStagesFor(lieutenantSettlement.opponent).lieutenant.name} returns with sworn testimony and a rescued crew, turning the rival's own command network against the prom-night catastrophe.`
        : `${campaignStagesFor(lieutenantSettlement.opponent).lieutenant.name} honors the ceasefire: no lieutenant squad joins the assault on civilians, leaving emergency routes open as the ballroom falls.`
      : ''
    const districtAid = districtFinaleAid(run.districtSecrets, choice)
    const support =
      districtAid.support +
      lieutenantBonus +
      (run.cityStanding ?? 0) +
      (run.academyStanding ?? 0) +
      evidenceCount * 2 +
      (reconciled ? 2 : 0) +
      routeStanding(run.vowHistory) +
      personalStanding(run.personalHistory) +
      personalOutcomeModifier(run.identityHistory)
    const identityPressure = opponentPressure(
      run.signature,
      run.opponentSignature,
    )
    const arcs = arcFinale(arcWorld(run))
    const earned =
      support + arcs.support + roleStanding >= 2 + identityPressure &&
      run.danger <= 48 + evidenceCount * 2 - identityPressure
    const opponent = run.opponentSignature
      ? identityFor(run.opponentSignature)
      : null
    const opponentEpilogue = opponent ? antagonistFinale(opponent, earned) : ''
    const rescue = choice === 'protect' || choice === 'evacuate'
    const shared = choice === 'share'
    // Nobody exposed an accomplice and nobody came: the mastermind takes
    // every tower the player did not hand to the neighborhoods.
    const villainTakesShield = !earned && evidenceCount === 0 && !shared
    const coalitionEnding = !earned
      ? null
      : choice === 'share' &&
          evidenceCount === 3 &&
          run.guestPlan === 'duplicate' &&
          districtAid.leads.some((lead) => lead.matched)
        ? 'THE CITY ELECTS ITS GUARDIANS'
        : choice === 'command' && evidenceCount === 3 && reconciled
          ? 'THE VILLAIN SIGNS THE RECORD'
          : choice === 'protect' &&
              run.guestPlan === 'open' &&
              districtAid.leads.length >= 2 &&
              districtAid.leads.some((lead) => lead.matched)
            ? 'THE PROM MOVES TO THE STREETS'
            : choice === 'evacuate' &&
                lieutenantBonus > 0 &&
                run.guestPlan === 'duplicate' &&
                evidenceCount >= 1
              ? 'A CEASEFIRE AT DAWN'
              : null
    const ending =
      coalitionEnding ??
      (villainTakesShield
        ? 'THE SHIELD CHANGES HANDS'
        : shared
          ? earned
            ? 'A CITY WITH A THOUSAND KEYS'
            : 'THE BROKEN GRID'
          : rescue
            ? earned
              ? choice === 'evacuate'
                ? 'THE TRANSMITTER GOES DARK'
                : 'THE LAST DANCE LEAVES BY BOAT'
              : 'THE MUSIC AFTER GLASS'
            : earned
              ? 'MASTER OF THE SHIELD'
              : 'THE PRICE OF A SINGLE SWITCH')
    const coalitionEpilogue =
      coalitionEnding === 'THE CITY ELECTS ITS GUARDIANS'
        ? 'At dawn residents elect rotating shield stewards in the damaged ballroom. You surrender your privileged access; the neighborhood delegates keep the keys and the public can contest their decisions.'
        : coalitionEnding === 'THE VILLAIN SIGNS THE RECORD'
          ? `You secure the console just long enough to transfer it to independent oversight. ${villain.name} signs sworn testimony before the affected residents. They can challenge the settlement; neither the mastermind nor your returning classmate receives an automatic pardon.`
          : coalitionEnding === 'THE PROM MOVES TO THE STREETS'
            ? 'Neighborhood responders carry the last guests into their shelters. The shield remains damaged, and nobody promises the academy will reopen. At dawn the graduates dance in the market among lanterns and first-aid stations.'
            : coalitionEnding === 'A CEASEFIRE AT DAWN'
              ? 'The transmitter goes dark. Former enemy crews carry injured civilians beside neighborhood rescuers under a monitored ceasefire. The agreement saves lives without forgiving past harm.'
              : ''
    const endingTurn =
      ending === 'THE SHIELD CHANGES HANDS'
        ? `Nobody exposed a single accomplice operation, so nobody knows which relay to cut. While you ${choice === 'command' ? 'fight for a console that is already answering someone else' : 'carry guests out through the broken glass'}, ${villain.name} takes the shield towers whole, and by dawn the city's protection answers to a new owner.`
        : ending === 'THE TRANSMITTER GOES DARK'
          ? 'Your allies hold the doors while the transmitter dies in a shower of sparks with the beam still climbing. The shield towers fall dark and stay dark, and the city starts rebuilding its defenses by hand, block by block, with the people who carried the injured out.'
          : ''
    const keys =
      run.guestPlan === 'duplicate'
        ? 'Independent rescuers possess duplicate emergency keys.'
        : run.guestPlan === 'open'
          ? 'The ballroom serves as public shelter, crowding the exits.'
          : 'Private security controls the ballroom doors.'
    const conspiracyOutcome = earned ? villain.fall : villain.coup
    const betrayalOutcome = run.betrayal
      ? `${STUDENTS.find((s) => s.id === run.betrayal!.person)!.name} betrayed the rescue network on day 20. ${reconciled ? 'They returned under public oversight and helped repair the damage.' : 'The damaged relationship never received an easy pardon.'}`
      : 'An unidentified classmate remains connected to the compromised emergency grid.'
    const relationshipEpilogue = socialFinaleText(
      run.relationships,
      Object.fromEntries(STUDENTS.map((s) => [s.id, s.name])) as Record<
        StudentId,
        string
      >,
      run.betrayal && !reconciled ? run.betrayal.person : undefined,
    )
    const cost = coalitionEnding
      ? coalitionEpilogue
      : shared
        ? 'Independent district shields save neighborhoods but lose precise coordination; some homes suffer damage.'
        : rescue
          ? 'Guests escape, but the ballroom and nearby streets are damaged as people carry the injured through debris.'
          : 'The centralized shield remains operable, but people who trusted the operator cannot easily reclaim their safety.'
    return {
      ...run,
      phase: 'ending',
      ending,
      scene: `Midway through the fourth dance the twelve-sided chandelier turns over, the glass roof fractures, and a beam joins the ballroom to the city shield towers. ${villain.name} ${villain.method}. You choose to ${choice === 'protect' ? 'save guests before hardware' : choice === 'evacuate' ? 'destroy the transmitter and evacuate' : shared ? 'distribute shield keys to the neighborhoods' : 'seize the control console'}. ${keys} ${earned ? 'Your accumulated allies answer the call.' : 'Your scattered allies cannot coordinate in time.'} ${cost} ${endingTurn} ${conspiracyOutcome ?? ''} ${roleEpilogue} ${opponentEpilogue} ${lieutenantFinale} ${districtAid.leads.map((lead) => lead.line).join(' ')} ${betrayalOutcome} ${arcs.lines.join(' ')} ${relationshipEpilogue} ${personalEnding(run)} ${routeEpilogue(run.vow, run.vowHistory)} ${personalFinale(run.signature, run.personalHistory)} ${evidenceCount} of three accomplice operations were exposed. At dawn the survivors decide what graduation and rebuilding mean.`,
      log: [
        ...run.log,
        `Day 30: ${choice} against ${villain.name}`,
        `Finale: ${ending}`,
        `Finale dossier: ${districtAid.leads.length} district secrets, ${districtAid.support} additional support`,
      ],
    }
  }
  if (choice === 'share' || choice === 'evacuate') return run
  const protect = choice === 'protect'
  const earned = protect
    ? run.influence >= 2 && run.danger <= 12
    : run.influence <= -2
  const ending = protect
    ? earned
      ? 'HONORS IN THE PROM SIMULATION'
      : 'THE RESCUE THAT COUNTED'
    : earned
      ? 'MASTER OF THE SIMULATION'
      : 'AN UNEXPECTED REBOOT'
  const scene = protect
    ? earned
      ? 'You refuse the easy sacrifice. Your classmates stand with you and the projected comet turns aside. The simulation records a lesson worth remembering.'
      : 'Your simulated rescue costs the perfect training grade, but the classmates beside you remember who you protected.'
    : earned
      ? 'You hijack the simulated catastrophe engine and rewrite its rules. The dean files a very interesting report.'
      : 'You seize the simulated controls. The machine decides what control means. Your rival pulls you free before the exercise can complete.'
  const identity = run.signature ? identityFor(run.signature) : undefined
  const projectedStory = identity
    ? identityStoryFor(identity, 'protagonist', protect ? 'hero' : 'villain')
    : null
  const identityProjection = projectedStory
    ? `The rehearsal yearbook imagines ${projectedStory.person}, once ${projectedStory.studentAlias}, becoming ${projectedStory.alias}: ${sentence(projectedStory.setup)} ${sentence(projectedStory.decision)} That transformation is ${protect ? 'not yet earned' : 'not yet inevitable'}.`
    : ''
  const zuzuChoice = run.log.find((line) =>
    line.includes('The Stray Blade Arrives —'),
  )
  const tessChoice = run.log.find((line) =>
    line.includes('A Visitor from the Stars —'),
  )
  const visitorProjection = [
    zuzuChoice?.includes('Protect Zuzu')
      ? 'Zuzu remembers that you refused to sell him. In one projected future the Koala Assassin stands beside Comet City defenders, still free to disagree.'
      : zuzuChoice
        ? 'Zuzu remembers the warrant. A possible future flashes Shogun Null, his exosuit aimed at the registry of people Comet City can erase.'
        : '',
    tessChoice?.includes('Find a safe route')
      ? 'Tess Helio sends a discreet Starwake bearing for a rescue, with the sanctuary coordinates removed by her own hand.'
      : tessChoice
        ? 'Tess Helio knows her map was copied. The rehearsal hints at the Void Cartographer, a name born from the cost of someone else owning her routes.'
        : '',
  ].filter(Boolean)
  const signature = run.signature ? signatureById(run.signature) : undefined
  const signatureProjection =
    signature && identity && run.vow
      ? `The first-week projection also shows a possible real graduation: ${finaleFor(signature, identity.realName, identity.villain.alias, run.vow)}`
      : ''
  return {
    ...run,
    phase: 'ending',
    ending,
    scene: [
      scene,
      identityProjection,
      signatureProjection,
      ...visitorProjection,
    ]
      .filter(Boolean)
      .join(' '),
    log: [...run.log, `Finale: ${ending}`],
  }
}

function sentence(text: string): string {
  return /[.!?]$/.test(text) ? text : `${text}.`
}

function migrateSignature(data: Partial<AcademyRun>): Partial<AcademyRun> {
  if (data.signature === undefined) return data
  const signature = migrateSignatureId(data.signature)
  if (!signature || signature === data.signature) return data
  return { ...data, signature, power: fieldFor(signature) }
}

function validStoryMemory(
  entry: PatrolMemory,
  history: readonly PatrolMemory[],
): boolean {
  const story = patrolStoryById(entry.encounterId)
  const choice = story?.choices.find((option) => option.id === entry.choiceId)
  return Boolean(
    story &&
    choice &&
    story.zone === entry.zone &&
    entry.day >= story.window.from &&
    entry.day <= story.window.to &&
    entry.outcome &&
    choice.outcomes[entry.outcome] &&
    history.filter((memory) => memory.encounterId === story.id).length === 1,
  )
}

export function restoreAcademy(raw: unknown): AcademyRun | null {
  if (!raw || typeof raw !== 'object') return null
  const data = migrateSignature(raw as Partial<AcademyRun>)
  if (
    data.version !== 1 ||
    (data.campaignOptions !== undefined &&
      (data.flowVersion !== 3 ||
        !data.campaignOptions ||
        typeof data.campaignOptions !== 'object' ||
        typeof data.campaignOptions.tacticalMissions !== 'boolean' ||
        typeof data.campaignOptions.nightPatrols !== 'boolean')) ||
    (data.patrolOpening !== undefined &&
      (data.flowVersion !== 3 || data.patrolOpening !== 1)) ||
    (data.missionApproach !== undefined &&
      data.missionApproach !== null &&
      (data.flowVersion !== 3 ||
        !['rescue', 'investigate', 'coordinate'].includes(
          data.missionApproach,
        ) ||
        (data.missionApproach !== 'rescue' &&
          (!data.playerCaseId || !expandedMissionFor(data.playerCaseId))) ||
        (data.missionApproach === 'coordinate' && (data.day ?? 0) < 4))) ||
    (data.caseHistory !== undefined &&
      (data.flowVersion !== 3 ||
        !validCaseHistory(
          data.caseHistory,
          data.day ?? 0,
          data.phase ?? '',
        ))) ||
    (data.districtSecrets !== undefined &&
      (data.flowVersion !== 3 ||
        !validDistrictSecrets(data.districtSecrets, data.day ?? 0, (id) =>
          Boolean(expandedMissionFor(id)),
        ) ||
        !Array.isArray(data.missionClues) ||
        data.districtSecrets.some(
          (memory) => !data.missionClues!.includes(memory.caseId),
        ))) ||
    (data.missionClues !== undefined &&
      (!Array.isArray(data.missionClues) ||
        data.flowVersion !== 3 ||
        data.missionClues.length > EXPANDED_MISSIONS.length ||
        new Set(data.missionClues).size !== data.missionClues.length ||
        data.missionClues.some(
          (id) => typeof id !== 'string' || !expandedMissionFor(id),
        ))) ||
    (data.playerCaseId != null &&
      (data.flowVersion !== 3 ||
        typeof data.playerCaseId !== 'string' ||
        !incidentsFor(data as AcademyRun).some(
          (caseFile) => caseFile.id === data.playerCaseId,
        ))) ||
    !POWERS.some((p) => p.id === data.power) ||
    (data.signature !== undefined &&
      (!signatureById(data.signature) ||
        fieldFor(data.signature) !== data.power)) ||
    (data.vow !== undefined && !POWER_VOWS.some((v) => v.id === data.vow)) ||
    (data.vowHistory !== undefined &&
      (!data.vow || !isVowMemory(data.vowHistory, data.day ?? 0))) ||
    (data.personalHistory !== undefined &&
      (!data.signature ||
        data.flowVersion !== 3 ||
        !validPersonalHistory(data.personalHistory, data.day ?? 0))) ||
    (data.identityHistory !== undefined &&
      (!data.signature ||
        !isValidPersonalHistory(data.identityHistory, data.day ?? 0))) ||
    (data.initialForm !== undefined &&
      (!['student', 'hero', 'villain'].includes(data.initialForm) ||
        (data.initialForm !== 'student' && !data.signature))) ||
    typeof data.seed !== 'number' ||
    !Number.isFinite(data.seed) ||
    typeof data.day !== 'number' ||
    !Number.isInteger(data.day) ||
    data.day < 1 ||
    data.day > (data.flowVersion === 3 ? 30 : 7) ||
    (data.flowVersion !== undefined && ![2, 3].includes(data.flowVersion)) ||
    (data.incidentDeckVersion !== undefined &&
      (![2, 3, 4].includes(data.incidentDeckVersion) ||
        data.flowVersion !== 3)) ||
    !['map', 'dispatch', 'campus', 'debrief', 'finale', 'ending'].includes(
      data.phase ?? '',
    ) ||
    ([2, 3].includes(data.flowVersion ?? 0) &&
      (!Array.isArray(data.visitedSites) ||
        data.visitedSites.some(
          (site) => !CITY_SITES.some((node) => node.id === site),
        ) ||
        (data.selectedSite !== undefined &&
          !CITY_SITES.some((node) => node.id === data.selectedSite)))) ||
    (![2, 3].includes(data.flowVersion ?? 0) && data.phase === 'map') ||
    (data.flowVersion === 3 &&
      (!data.visitedDays ||
        typeof data.visitedDays !== 'object' ||
        !data.injuries ||
        typeof data.injuries !== 'object' ||
        !Array.isArray(data.infirmaryDays) ||
        (data.contacts !== undefined &&
          (!Array.isArray(data.contacts) ||
            data.contacts.length > STUDENTS.length ||
            new Set(data.contacts).size !== data.contacts.length ||
            data.contacts.some(
              (id) => !STUDENTS.some((person) => person.id === id),
            ))) ||
        (data.mastermind !== undefined &&
          !CAMPAIGN_VILLAINS.some((v) => v.id === data.mastermind)) ||
        (data.relationships !== undefined &&
          !validSocialState(data.relationships, data.day!)) ||
        (data.playerEvolution !== undefined &&
          (!isValidPlayerEvolution(
            data.playerEvolution,
            data.signature,
            data.initialForm ?? 'student',
          ) ||
            data.playerEvolution.milestones.some(
              (event) => event.day > data.day!,
            ))) ||
        (data.opponentSignature !== undefined &&
          ((data.signature !== undefined &&
            data.opponentSignature === data.signature) ||
            !IDENTITY_ARCS.some(
              (arc) => arc.signature === data.opponentSignature,
            ))) ||
        (data.betrayer !== undefined &&
          data.betrayer !== campaignBetrayer(data.seed ?? 0)) ||
        (data.suspect !== undefined &&
          (!data.suspect ||
            typeof data.suspect !== 'object' ||
            !CAMPAIGN_VILLAINS.some((v) => v.id === data.suspect?.id) ||
            !Number.isInteger(data.suspect.day) ||
            data.suspect.day < ACCUSATION_WINDOW.first ||
            data.suspect.day > Math.min(ACCUSATION_WINDOW.last, data.day!))) ||
        (data.plotEvidence !== undefined &&
          (!Array.isArray(data.plotEvidence) ||
            data.plotEvidence.some(
              (id) =>
                !campaignVillain(
                  data.seed ?? 0,
                  data.mastermind,
                ).accomplices?.some((a) => a.id === id),
            ) ||
            new Set(data.plotEvidence).size !== data.plotEvidence.length)) ||
        (data.betrayalTrail !== undefined &&
          !validBetrayalTrail(
            data.betrayalTrail,
            ['map', 'campus'].includes(data.phase ?? '')
              ? data.day! - 1
              : data.day!,
          )) ||
        (data.alignmentLog !== undefined &&
          !validAlignmentLog(
            data.alignmentLog,
            data.day!,
            STUDENTS.map((person) => person.id),
          )) ||
        (data.classmateArcs !== undefined &&
          !validClassmateArcs(
            data.classmateArcs,
            {
              seed: data.seed ?? 0,
              day: data.day!,
              alignmentLog: data.alignmentLog,
            },
            STUDENTS.map((person) => person.id),
          )) ||
        (data.betrayal !== undefined &&
          (!['active', 'reconciled', 'isolated'].includes(
            data.betrayal.status,
          ) ||
            data.betrayal.day !== 20 ||
            data.betrayal.person !== campaignBetrayer(data.seed ?? 0))) ||
        Object.entries(data.visitedDays).some(
          ([site, day]) =>
            !CITY_SITES.some((entry) => entry.id === site) ||
            !Number.isInteger(day) ||
            (day as number) < 1 ||
            (day as number) > data.day!,
        ) ||
        Object.entries(data.injuries).some(
          ([student, until]) =>
            !STUDENTS.some((entry) => entry.id === student) ||
            !Number.isInteger(until) ||
            (until as number) < 0 ||
            (until as number) > 32,
        ))) ||
    !Array.isArray(data.log) ||
    !Array.isArray(data.assignments) ||
    !Array.isArray(data.reports) ||
    typeof data.influence !== 'number' ||
    typeof data.danger !== 'number' ||
    (data.academyStanding !== undefined &&
      (!Number.isFinite(data.academyStanding) ||
        !Number.isInteger(data.academyStanding))) ||
    (data.cityStanding !== undefined &&
      (!Number.isFinite(data.cityStanding) ||
        !Number.isInteger(data.cityStanding)))
  )
    return null
  if (
    (data.tacticalBattle != null &&
      !validTacticalInterlude(data.tacticalBattle, data as AcademyRun)) ||
    (data.tacticalResult != null &&
      (!validTacticalOutcome(data.tacticalResult, data as AcademyRun) ||
        data.tacticalResult.day !== data.day ||
        data.tacticalResult.caseId !== data.playerCaseId)) ||
    (data.tacticalHistory !== undefined &&
      (!Array.isArray(data.tacticalHistory) ||
        data.tacticalHistory.length > 30 ||
        new Set(data.tacticalHistory.map((entry) => entry.day)).size !==
          data.tacticalHistory.length ||
        data.tacticalHistory.some(
          (entry) =>
            !validTacticalOutcome(entry, data as AcademyRun) ||
            entry.day > (data.day ?? 0) ||
            (entry.day === data.day && data.phase === 'dispatch'),
        ))) ||
    (data.tacticalBattle != null && data.tacticalResult != null)
  )
    return null
  // Validate optional patrol state only after primitive, roster and date checks.
  // Otherwise a malformed imported save could cause a lookup to throw.
  if (
    (data.nightPatrol !== undefined &&
      data.nightPatrol !== null &&
      (data.flowVersion !== 3 ||
        data.patrolOpening !== 1 ||
        data.phase !== 'dispatch' ||
        data.day! < 4 ||
        !PATROL_ZONES.some((zone) => zone.id === data.nightPatrol?.zone) ||
        patrolEncounterFor(data as AcademyRun, data.nightPatrol.zone).id !==
          data.nightPatrol.encounterId ||
        !patrolOptionsFor(data as AcademyRun, data.nightPatrol.zone).some(
          (option) => option.id === data.nightPatrol?.choiceId,
        ) ||
        Boolean(data.playerCaseId))) ||
    (data.patrolHistory !== undefined &&
      (!Array.isArray(data.patrolHistory) ||
        data.flowVersion !== 3 ||
        (data.patrolOpening !== 1 && data.patrolHistory.length > 0) ||
        data.patrolHistory.length > 26 ||
        data.patrolHistory.some(
          (entry, i) =>
            !entry ||
            !Number.isInteger(entry.day) ||
            entry.day < 4 ||
            entry.day > data.day! ||
            (i > 0 && entry.day <= data.patrolHistory![i - 1]!.day) ||
            !PATROL_ZONES.some((zone) => zone.id === entry.zone) ||
            (patrolStoryById(entry.encounterId)
              ? !validStoryMemory(entry, data.patrolHistory!)
              : entry.outcome !== undefined ||
                patrolSceneFor(data.seed ?? 0, entry.day, entry.zone).id !==
                  entry.encounterId ||
                ![
                  ...patrolSceneFor(
                    data.seed ?? 0,
                    entry.day,
                    entry.zone,
                  ).choices.map((option) => option.id),
                  PATROL_SECRETS[entry.zone].choice.id,
                  ...(patrolCrewFor(
                    {
                      day: entry.day,
                      opponentSignature: data.opponentSignature,
                      patrolHistory: data.patrolHistory!.slice(0, i),
                    },
                    entry.zone,
                  )?.choices.map((choice) => choice.id) ?? []),
                ].includes(entry.choiceId)),
        )))
  )
    return null
  if (
    data.crossfireAlliance !== undefined &&
    !validPromCrossfireAlliance(data.crossfireAlliance, data as AcademyRun)
  )
    return null
  if (
    data.crossfireBond !== undefined &&
    !validPromCrossfireBond(data.crossfireBond, data as AcademyRun)
  )
    return null
  return data as AcademyRun
}
