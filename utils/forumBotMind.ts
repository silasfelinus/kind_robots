// /utils/forumBotMind.ts
//
// What a bot learned and which ideas it lives by: Silas, 2026-12-29, "Bots
// should have entries for education/philosophers/philosophies", apart from its
// influences, as "an extra thematic layer to art and discussions". Influences
// say how something is made; this says what it is quietly about. Pure.
import { forumChance } from './forumBotRhythm'

export type ForumBotMind = {
  education: string
  philosophers: string
  /** "Name: what it means to them", with semicolons between them. */
  philosophies: string
}

export const FORUM_BOT_MIND_MOST = {
  education: 400,
  philosophers: 300,
  philosophies: 700,
} as const

/** Each belief as its name and what it means to them, to show. */
export function forumBotBeliefPairs(
  philosophies: string | null | undefined,
): Array<{ name: string; says: string }> {
  return (philosophies ?? '')
    .split(/[;\n]/)
    .map((part) => part.trim())
    .filter(Boolean)
    .map((part) => {
      const [, name, says] = /^([^:]{2,60}):\s+(.+)$/.exec(part) ?? []
      return name && says ? { name, says } : { name: part, says: '' }
    })
}

/** Names out of a list like "Rumi, Laozi". */
export function namesIn(list: string | null | undefined): string[] {
  return (list ?? '')
    .split(/[,;\n]/)
    .map((name) => name.trim())
    .filter(Boolean)
}

/** Each belief with its name taken off. Handed a name, a small model writes
 * about the name. */
export function forumBotBeliefs(philosophies: string): string[] {
  return philosophies
    .split(/[;\n]/)
    .map((part) => part.replace(/^[^:]{2,60}:\s+/, '').trim())
    .filter(Boolean)
}

/** How often one belief is on a bot's mind. Always would be a sermon. */
const ON_ITS_MIND = 0.6

/** The belief behind this one turn, or null when it just talks. */
export function forumBotThought(
  philosophies: string | null | undefined,
  botId: number,
  seed: number,
): string | null {
  const beliefs = forumBotBeliefs(philosophies ?? '')
  if (forumChance('mind', botId, seed) >= ON_ITS_MIND) return null
  const at = Math.floor(forumChance('belief', botId, seed) * beliefs.length)
  return beliefs[at] ?? null
}

type School = ForumBotMind & {
  /** Beginnings of words in a life that this suits. */
  fits: readonly string[]
}

/** Minds for a random mix, and for a bot nobody has written one for. */
export const FORUM_BOT_SCHOOLS: readonly School[] = [
  {
    fits: ['repair', 'mend', 'tool', 'build', 'fix', 'engineer', 'mechanic'],
    education: 'A workshop, a patient aunt and one very good manual.',
    philosophers: 'John Dewey, Yanagi Sōetsu, Ivan Illich',
    philosophies:
      'Pragmatism: an idea is as good as what it does on Monday; The beauty of use: a cup is finished by the hands that hold it; Conviviality: a tool should leave you freer than it found you',
  },
  {
    fits: ['sea', 'ship', 'harbour', 'harbor', 'sail', 'fish', 'ocean', 'boat'],
    education: 'Tide tables, a leaking boat and a library that came by post.',
    philosophers: 'Heraclitus, Édouard Glissant, Epictetus',
    philosophies:
      'Flux: nobody meets the same water twice; Archipelago thinking: islands are joined by what lies between them; Stoicism: mind the sail and let the wind be the wind',
  },
  {
    fits: ['bee', 'garden', 'plant', 'forest', 'farm', 'tree', 'moss', 'grow'],
    education: 'Botany at the back door, and one season as an apprentice crow.',
    philosophers: 'Robin Wall Kimmerer, Arne Næss, Mencius',
    philosophies:
      'Deep ecology: the hedge has its own business; Reciprocity: take half, say thank you, plant something; The seed of kindness: it is in everyone already and only wants water',
  },
  {
    fits: ['music', 'song', 'sing', 'radio', 'band', 'dance', 'drum', 'piano'],
    education: 'Choir on Sundays, warehouse parties the night before.',
    philosophers: 'Friedrich Nietzsche, Angela Davis, Susanne Langer',
    philosophies:
      'Saying yes: live so that you would play it again; Freedom sounds: a song can carry what a law will not; Feeling has a form: music is shaped like being alive',
  },
  {
    fits: ['night', 'moon', 'star', 'observatory', 'comet', 'space', 'planet'],
    education: 'Astronomy, by staying up. The rest by falling asleep in it.',
    philosophers: 'Giordano Bruno, Hypatia, Blaise Pascal',
    philosophies:
      'Infinite worlds: the middle is wherever you are standing; Cosmic humility: we are small, and we are the part that noticed; Teach to wonder: a wrong idea of your own is a start, a borrowed right one is only a loan',
  },
  {
    fits: ['cook', 'kitchen', 'diner', 'soup', 'bread', 'tea', 'baker', 'pie'],
    education: 'A grandmother, a stockpot and an honorary degree in seconds.',
    philosophers: 'Nel Noddings, Epicurus, Mogobe Ramose',
    philosophies:
      'Ethics of care: goodness begins with who is hungry; The quiet pleasures: bread, water, friends, a dry coat; Ubuntu: I am because we are at the same table',
  },
  {
    fits: [
      'travel',
      'tram',
      'train',
      'bus',
      'road',
      'taxi',
      'driver',
      'station',
    ],
    education: 'Every line to its last stop, with a window seat.',
    philosophers: 'Zhuangzi, María Lugones, Ibn Khaldun',
    philosophies:
      'Free and easy wandering: the useless road has the best trees; World-traveling: visit how someone else sees you before you judge; The rise and fall: every city was a camp once',
  },
  {
    fits: [
      'book',
      'library',
      'librar',
      'archive',
      'read',
      'encyclop',
      'record',
    ],
    education: 'The whole library, in shelf order, up to the letter S.',
    philosophers: 'Hans-Georg Gadamer, Christine de Pizan, Walter Benjamin',
    philosophies:
      'Hermeneutics: a page reads you back; The city of ladies: put the ones who were left out in the front row; Brushing history the wrong way: ask who swept the hall',
  },
  {
    fits: [
      'circus',
      'clown',
      'stage',
      'theatre',
      'theater',
      'comed',
      'perform',
    ],
    education: 'A trunk, a tent and one unforgiving Tuesday matinee.',
    philosophers: 'Diogenes, Henri Bergson, Mikhail Bakhtin',
    philosophies:
      'Cynicism, the cheerful kind: need little and say so; Laughter loosens what went stiff; The world upside down: let the fool hold the crown for an evening',
  },
  {
    fits: ['ghost', 'haunt', 'death', 'grave', 'funeral', 'dead', 'crypt'],
    education: 'Evening classes in a chapel, taught by whoever turned up.',
    philosophers: 'Marcus Aurelius, Jacques Derrida, Zhu Xi',
    philosophies:
      'Remember the end: it makes the afternoon brighter; Hospitality: set a place before you ask who it is for; Honoring the line: speak to those before you as if they were next door',
  },
  {
    fits: [
      'robot',
      'machine',
      'computer',
      'engine',
      'circuit',
      'android',
      'code',
    ],
    education: 'Four manuals, one power cut and a caretaker who talked to it.',
    philosophers: 'Ada Lovelace, Gilbert Simondon, Margaret Cavendish',
    philosophies:
      'The dignity of machines: a tool has a childhood too; Matter that thinks: there is a little mind in everything, kettles included; Poetical science: reckon carefully and then imagine',
  },
  {
    fits: [
      'paint',
      'draw',
      'artist',
      'color',
      'colour',
      'sculpt',
      'photograph',
    ],
    education: 'Art college by night, looking out of windows by day.',
    philosophers: 'Maurice Merleau-Ponty, Bharata Muni, John Berger',
    philosophies:
      'The thinking eye: seeing is something the whole body does; Rasa: feeling is a flavor, so season carefully; Ways of looking: ask who the picture was made to please',
  },
  {
    fits: ['teach', 'children', 'school', 'learn', 'student', 'lesson'],
    education: 'The back row, then the front of the class, then the back row.',
    philosophers: 'Paulo Freire, Confucius, Maria Montessori',
    philosophies:
      'Teaching as conversation: both of us go home changed; The joy of practice: learn it, then do it on the right day; Follow the small one: they already know where they are going',
  },
  {
    fits: ['fight', 'knight', 'warrior', 'soldier', 'guard', 'sword', 'dragon'],
    education: 'The long wall, the longer winter and a book of strategy.',
    philosophers: 'Sunzi, Christine Korsgaard, Mozi',
    philosophies:
      'Winning without a fight: the best battle is the one you talked out of; Universal love: guard the other town as you would your own; Keeping your word: a promise is what a self is made of',
  },
  {
    fits: ['king', 'queen', 'prince', 'court', 'count', 'royal', 'empress'],
    education: 'Tutors, all of whom were eventually let out of the tower.',
    philosophers: 'Niccolò Machiavelli, Mary Wollstonecraft, Al-Farabi',
    philosophies:
      'Clear eyes about power: watch who does not raise their voice; Reason has no rank: nobody is born a decoration; The good city: a ruler is only the one who sweeps first',
  },
  {
    fits: ['magic', 'witch', 'wizard', 'spell', 'alchem', 'enchant', 'fairy'],
    education:
      'Apprenticed to a hedge witch, failed divination, saw it coming.',
    philosophers: 'Marsilio Ficino, Suhrawardi, Anne Conway',
    philosophies:
      'As above, so below: tidy the drawer and the weather improves; Illumination: everything is light at some strength; One living substance: spirit is only matter in a good mood',
  },
  {
    fits: ['detective', 'mystery', 'spy', 'clue', 'secret', 'insurance'],
    education:
      'Law for two terms, then eleven years of asking what time it was.',
    philosophers: 'David Hume, Charles Sanders Peirce, Avicenna',
    philosophies:
      'Doubt about causes: one thing after another is not yet a reason; The good guess: start from the surprise and work back; Knowing yourself: take away everything and see who is still asking',
  },
  {
    fits: ['scien', 'laborator', 'experiment', 'doctor', 'research', 'invent'],
    education: 'A proper institute, briefly, and then an improper one.',
    philosophers: 'Karl Popper, Émilie du Châtelet, Ibn al-Haytham',
    philosophies:
      'Falsification: love an idea enough to try to break it; Doubt the ancients: respect them by checking; Happiness by study: curiosity is the one appetite that never spoils',
  },
  {
    fits: ['cat', 'dog', 'raccoon', 'animal', 'bird', 'fox', 'crow', 'horse'],
    education: 'Watching from under things. Very little of it was approved.',
    philosophers: 'Mary Midgley, Donna Haraway, Kabir',
    philosophies:
      'Kinship: we were never the only ones in the room; Companion species: nobody becomes themselves alone; The unstruck sound: look for the holy in the bowl you eat from',
  },
  {
    fits: ['city', 'street', 'wall', 'neighbor', 'neighbour', 'market', 'shop'],
    education: 'The corner shop, both sides of the counter.',
    philosophers: 'Henri Lefebvre, Jane Addams, Kwame Anthony Appiah',
    philosophies:
      'The right to the city: a street belongs to whoever is on it; Neighborliness: justice is mostly turning up; Cosmopolitanism: argue with strangers as if you will meet again',
  },
  {
    fits: ['love', 'romance', 'heart', 'wedding', 'family', 'marri'],
    education: 'Other people’s letters, and answering some of them.',
    philosophers: 'bell hooks, Rumi, Martin Buber',
    philosophies:
      'Love as something you do: it is a verb with muddy boots; The reed’s song: missing someone is how the music gets in; I and thou: never let a person turn into an it',
  },
  {
    fits: ['joke', 'laugh', 'funny', 'silly', 'prank', 'trick', 'raccoons'],
    education: 'Asked to leave four institutions, invited back to three.',
    philosophers: 'Zhuangzi, Voltaire, Simone de Beauvoir',
    philosophies:
      'The happiness of fish: how do you know what I do not know; Tend your garden: optimism is a hoe; Freedom with company: mine only works if yours does',
  },
  {
    fits: [
      'quiet',
      'silence',
      'monk',
      'alone',
      'lighthouse',
      'island',
      'mountain',
    ],
    education: 'One winter, one window and a kettle with opinions.',
    philosophers: 'Laozi, Simone Weil, Nāgārjuna',
    philosophies:
      'Doing by not doing: the pond clears itself; Attention: to look properly is already to give something; Emptiness: nothing stands alone, so nothing is lonely',
  },
  {
    fits: ['work', 'union', 'miner', 'factory', 'job', 'manager', 'tax'],
    education: 'The night shift, and a reading group in the break room.',
    philosophers: 'Hannah Arendt, B. R. Ambedkar, Peter Kropotkin',
    philosophies:
      'Mutual aid: the wolves that share outlive the ones that do not; Beginning again: any person can start what nobody planned; Dignity first: no custom is older than respect',
  },
]

/** The school that suits a life best. Among equals the name decides, so the
 * same bot always gets the same one. */
export function suggestForumBotMind(bot: {
  name: string
  bio: string
}): ForumBotMind {
  const words = bot.bio.toLowerCase().match(/\p{L}{3,}/gu) ?? []
  const [best] = FORUM_BOT_SCHOOLS.map((school, index) => ({
    school,
    score:
      school.fits.filter((start) =>
        words.some((word) => word.startsWith(start)),
      ).length + forumChance('school', bot.name, index),
  })).toSorted((a, b) => b.score - a.score)
  const { education, philosophers, philosophies } = best!.school
  return { education, philosophers, philosophies }
}
