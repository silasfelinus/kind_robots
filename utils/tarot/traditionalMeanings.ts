import { TAROT_CATALOG } from '../tarotStudio'

type Meaning = readonly [upright: string, reversed: string]

const MAJORS: readonly Meaning[] = [
  [
    'Beginnings, spontaneity, freedom, a leap of faith.',
    'Recklessness, hesitation, taking an ill-considered risk.',
  ],
  [
    'Skill, resourcefulness, willpower, making intention tangible.',
    'Manipulation, wasted talent, scattered intention.',
  ],
  [
    'Intuition, mystery, inner knowledge, receptivity.',
    'Secrets, ignoring intuition, disconnection from inner knowing.',
  ],
  [
    'Nurturing, abundance, creativity, fertility in a broad sense.',
    'Creative block, dependence, neglecting self-care.',
  ],
  [
    'Structure, authority, stability, boundaries.',
    'Rigidity, domination, or lack of discipline.',
  ],
  [
    'Tradition, teaching, shared beliefs, institutional wisdom.',
    'Questioning convention, personal beliefs, nonconformity.',
  ],
  [
    'Connection, values, partnership, a meaningful choice.',
    'Disharmony, conflicting values, difficult choices.',
  ],
  [
    'Determination, direction, self-control, progress.',
    'Loss of direction, aggression, conflicting impulses.',
  ],
  [
    'Courage, patience, compassion, inner strength.',
    'Self-doubt, insecurity, depleted energy.',
  ],
  [
    'Solitude, introspection, guidance, seeking wisdom.',
    'Isolation, loneliness, avoiding reflection.',
  ],
  [
    'Cycles, change, turning points, fortune.',
    'Resistance to change, setbacks, repeating patterns.',
  ],
  [
    'Fairness, truth, accountability, cause and effect.',
    'Unfairness, dishonesty, avoiding responsibility.',
  ],
  [
    'Pause, surrender, a changed perspective.',
    'Stalling, resistance, needless sacrifice.',
  ],
  [
    'Transformation, endings, release, renewal.',
    'Resistance to change, stagnation, clinging to the past.',
  ],
  [
    'Balance, moderation, integration, patience.',
    'Imbalance, excess, competing priorities.',
  ],
  [
    'Attachment, temptation, restriction, shadow patterns.',
    'Release, reclaiming agency, recognizing unhealthy patterns.',
  ],
  [
    'Disruption, revelation, sudden change, crumbling assumptions.',
    'Fear of change, avoiding upheaval, internal transformation.',
  ],
  [
    'Hope, healing, inspiration, renewal.',
    'Discouragement, loss of faith, difficulty seeing possibilities.',
  ],
  [
    'Uncertainty, imagination, dreams, illusion.',
    'Clarity emerging, confronting fears, confusion lifting.',
  ],
  [
    'Joy, vitality, clarity, success.',
    'Temporary gloom, delayed joy, unrealistic optimism.',
  ],
  [
    'Awakening, self-evaluation, a calling, renewal.',
    'Self-criticism, doubt, reluctance to answer a calling.',
  ],
  [
    'Completion, integration, achievement, wholeness.',
    'Unfinished business, delays, lack of closure.',
  ],
]

const WANDS: readonly Meaning[] = [
  [
    'Inspiration, enthusiasm, a new creative spark.',
    'Delays, lack of direction, creative block.',
  ],
  [
    'Planning, ambition, exploring possibilities.',
    'Indecision, fear of the unknown, limited planning.',
  ],
  [
    'Expansion, foresight, enterprise, progress.',
    'Delays, setbacks, restricted horizons.',
  ],
  [
    'Celebration, community, homecoming, stability.',
    'Tension at home, unstable foundations, private celebration.',
  ],
  [
    'Competition, friction, differing opinions.',
    'Avoiding conflict, resolving tension, inner struggle.',
  ],
  [
    'Recognition, victory, confidence.',
    'Private achievement, self-doubt, lack of recognition.',
  ],
  [
    'Courage, defending a position, perseverance.',
    'Exhaustion, defensiveness, feeling overwhelmed.',
  ],
  [
    'Speed, movement, communication, momentum.',
    'Delays, haste, miscommunication.',
  ],
  [
    'Resilience, vigilance, persistence.',
    'Fatigue, paranoia, difficulty maintaining boundaries.',
  ],
  [
    'Burden, responsibility, hard work.',
    'Overload, delegation, releasing unnecessary burdens.',
  ],
  [
    'Curiosity, exploration, creative potential.',
    'Impatience, scattered ideas, lack of follow-through.',
  ],
  [
    'Adventure, passion, bold action.',
    'Impulsiveness, frustration, recklessness.',
  ],
  [
    'Confidence, warmth, independence, creativity.',
    'Insecurity, jealousy, diminished confidence.',
  ],
  [
    'Vision, leadership, bold initiative.',
    'Impulsiveness, overbearing leadership, unrealistic expectations.',
  ],
]
const CUPS: readonly Meaning[] = [
  [
    'Love, emotional openness, new feeling.',
    'Emotional blockage, self-love, withheld feelings.',
  ],
  [
    'Mutual affection, partnership, connection.',
    'Imbalance, disconnection, strained partnership.',
  ],
  [
    'Friendship, celebration, shared joy.',
    'Isolation, excess, social tension.',
  ],
  [
    'Contemplation, apathy, reevaluating offers.',
    'Renewed interest, withdrawal, awareness of opportunities.',
  ],
  [
    'Loss, regret, grief, remaining possibilities.',
    'Acceptance, recovery, letting go of regret.',
  ],
  [
    'Nostalgia, childhood, kindness, memories.',
    'Living in the past, idealization, growing independence.',
  ],
  [
    'Options, imagination, temptation, fantasy.',
    'Clarity, choosing, overwhelm from possibilities.',
  ],
  [
    'Leaving behind what no longer fulfills, seeking meaning.',
    'Fear of leaving, aimlessness, returning to familiar patterns.',
  ],
  [
    'Contentment, satisfaction, wishes fulfilled.',
    'Discontent, indulgence, superficial satisfaction.',
  ],
  [
    'Harmony, belonging, emotional fulfillment.',
    'Disharmony, misaligned expectations, strained connections.',
  ],
  [
    'Emotional curiosity, imagination, messages of feeling.',
    'Emotional immaturity, creative doubt, sensitivity.',
  ],
  [
    'Romance, idealism, following the heart.',
    'Unrealistic expectations, moodiness, disappointment.',
  ],
  [
    'Compassion, empathy, intuition.',
    'Emotional dependence, overwhelm, neglected needs.',
  ],
  [
    'Emotional maturity, diplomacy, calm compassion.',
    'Emotional volatility, suppression, manipulation.',
  ],
]
const SWORDS: readonly Meaning[] = [
  [
    'Clarity, truth, insight, decisive thinking.',
    'Confusion, misinformation, unclear judgment.',
  ],
  [
    'Indecision, stalemate, weighing choices.',
    'Information overload, facing a difficult decision.',
  ],
  [
    'Heartbreak, sorrow, painful truth.',
    'Healing, forgiveness, releasing pain.',
  ],
  [
    'Rest, recovery, contemplation.',
    'Restlessness, burnout, returning to activity.',
  ],
  [
    'Conflict, defeat, winning at a cost.',
    'Reconciliation, lingering resentment, making amends.',
  ],
  [
    'Transition, moving away from difficulty.',
    'Resistance to transition, unresolved baggage.',
  ],
  [
    'Strategy, discretion, deception, independent action.',
    'Confession, self-deception, a strategy unraveling.',
  ],
  [
    'Restriction, feeling trapped, limiting beliefs.',
    'Freedom, new perspective, reclaiming choice.',
  ],
  [
    'Anxiety, worry, sleeplessness.',
    'Recovery, seeking support, or deepening worry.',
  ],
  [
    'Painful endings, exhaustion, finality.',
    'Recovery, survival, resisting an ending.',
  ],
  [
    'Curiosity, alertness, new ideas, communication.',
    'Haste, gossip, scattered thinking.',
  ],
  [
    'Ambition, speed, decisive action.',
    'Impulsiveness, aggression, lack of direction.',
  ],
  [
    'Discernment, independence, honest judgment.',
    'Harshness, bitterness, clouded judgment.',
  ],
  [
    'Reason, truth, intellectual authority.',
    'Misuse of authority, manipulation, cold judgment.',
  ],
]
const PENTACLES: readonly Meaning[] = [
  [
    'Material opportunity, new resources, practical beginnings.',
    'Missed opportunity, poor planning, scarcity worries.',
  ],
  [
    'Adaptability, balancing priorities, juggling resources.',
    'Overcommitment, imbalance, disorganization.',
  ],
  [
    'Teamwork, craftsmanship, learning, collaboration.',
    'Poor teamwork, lack of skill or recognition.',
  ],
  [
    'Security, saving, control over resources.',
    'Greed, overspending, releasing control.',
  ],
  [
    'Hardship, insecurity, feeling excluded.',
    'Recovery, support, improving circumstances.',
  ],
  [
    'Generosity, reciprocity, sharing resources.',
    'Unequal exchange, debt, conditional generosity.',
  ],
  [
    'Patience, investment, assessing progress.',
    'Impatience, wasted effort, poor returns.',
  ],
  [
    'Practice, dedication, mastery, craftsmanship.',
    'Perfectionism, low motivation, careless work.',
  ],
  [
    'Independence, self-sufficiency, enjoyment of effort.',
    'Dependence, overwork, financial insecurity.',
  ],
  [
    'Long-term stability, family, legacy, wealth.',
    'Instability, family conflict, short-term thinking.',
  ],
  [
    'Study, practical ambition, a tangible opportunity.',
    'Procrastination, lack of progress, missed lessons.',
  ],
  [
    'Reliability, routine, patient effort.',
    'Stagnation, stubbornness, overwork.',
  ],
  [
    'Practical care, resourcefulness, grounded abundance.',
    'Neglected needs, imbalance between work and home.',
  ],
  [
    'Security, stewardship, discipline, material mastery.',
    'Greed, rigidity, poor stewardship.',
  ],
]

const MEANINGS: readonly Meaning[] = [
  ...MAJORS,
  ...WANDS,
  ...CUPS,
  ...SWORDS,
  ...PENTACLES,
]

export function traditionalMeaning(oracleId: string) {
  const card = TAROT_CATALOG.find((entry) => entry.oracleId === oracleId)
  const meaning = card ? MEANINGS[card.ordinal] : undefined
  if (!card || !meaning) return null
  return {
    title: card.title,
    upright: meaning[0],
    reversed: meaning[1],
  }
}

export function kindTarotOriginalTitle(
  deckSlug: string,
  oracleId: string,
): string {
  if (deckSlug !== 'kind-robots') return ''
  return traditionalMeaning(oracleId)?.title ?? ''
}
