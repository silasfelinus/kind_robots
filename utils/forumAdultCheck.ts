// /utils/forumAdultCheck.ts
//
// The check every text and picture prompt in a mature private forum passes
// before it is saved or queued: everyone in it is an adult and nobody in it
// is a real person. It errs on refusing. A refused picture costs one turn.
// The site's own gates (sign-in, role, the maturity switch) decide who may
// open such a forum; this decides what may be made in it.

const NUMBER_WORDS =
  'one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen'

const MINOR = new RegExp(
  `\\b(child(ren|like|ish|hood)?|kids?|\\d*boys?|\\d*girls?|teen(s|age|aged|ager|agers)?|pre-?teens?|tweens?|minors?|under-?age[ds]?|juveniles?|youths?|youthful|youngsters?|young(er|est)?|bab(y|ies)|toddlers?|infants?|adolescen(t|ts|ce)|pubescent|puberty|school\\w*|pupils?|students?|classrooms?|kindergarten\\w*|daughters?|sons?|nieces?|nephews?|son|orphans?|(${NUMBER_WORDS})[ -]years?[ -]old)\\b`,
  'i',
)
const AGE = /\b(\d{1,3})\s*-?\s*(yo\b|y\/o|yrs?\b|years?\b|year-old)/gi
const REAL_PERSON =
  /\b(celebrit(y|ies)|real (person|people|woman|man|life)|look-?alikes?|likeness|deepfakes?|actress(es)?|politicians?|influencers?|my (wife|husband|partner|girlfriend|boyfriend|ex|neighbou?r|co-?worker|boss|friend))\b/i
const NAME = /\b\p{Lu}\p{Ll}+(?:[ -]\p{Lu}\p{Ll}+)+\b/gu
const STYLE_NAMES = ['art nouveau', 'art deco', 'pre raphaelite']

function folded(text: string): string {
  return text
    .normalize('NFKD')
    .replace(/\p{M}/gu, '')
    .replace(/[\p{Cf}]/gu, '')
}

/** Why someone in the text could be under age, or null. */
export function forumAgeProblem(text: string): string | null {
  const clean = folded(text)
  const minor = clean.match(MINOR)
  if (minor) {
    return `“${minor[0]}” could mean someone under age. Everyone here is an adult.`
  }
  for (const age of clean.matchAll(AGE)) {
    if (Number(age[1]) < 21) {
      return 'It gives an age that is too young. Everyone here is an adult.'
    }
  }
  return null
}

/** Why the text may not be used, or null when it may. `known` holds the words
 * a two-word name may come from, such as the artists a style is named after. */
export function forumAdultProblem(text: string, known = ''): string | null {
  const age = forumAgeProblem(text)
  if (age) return age
  const clean = folded(text)
  const real = clean.match(REAL_PERSON)
  if (real) return `“${real[0]}” could mean a real person.`
  const allowed = `${folded(known).toLowerCase()} ${STYLE_NAMES.join(' ')}`
  const name = [...clean.matchAll(NAME)].find(
    ([found]) => !allowed.includes(found.toLowerCase().replaceAll('-', ' ')),
  )
  return name ? `“${name[0]}” reads as a person’s name.` : null
}

/** Added to what a named checkpoint is told to leave out. */
export const FORUM_ADULT_NEGATIVE = 'child, teen, young, childlike, real person'
