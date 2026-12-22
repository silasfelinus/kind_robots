// One spoken line, whoever says it. The id is the one in Conductor's
// projects/kind-band/NAM-EDITION-SCRIPT.md, and it names the recording too.

export type Speaker = 'sully' | 'herman' | 'announcer'

export const SPEAKER_NAMES: Record<Speaker, string> = {
  sully: 'Sully',
  herman: 'Herman',
  announcer: 'Announcer',
}

export type FriendLine = {
  id: string
  who: Speaker
  text: string
  /** 1 is a whisper, 0 is out loud. */
  hush: number
  /** How loud, and how fast it is said. */
  level: number
  speed: number
}

export const lineFor =
  (who: Speaker, usual = 0.8) =>
  (
    id: string,
    text: string,
    hush: number,
    level = usual,
    speed = 1,
  ): FriendLine => ({ id, who, text, hush, level, speed })

/** About how long a line takes, for captions when nothing can say it aloud. */
export const spokenSeconds = (text: string, speed = 1) =>
  Math.max(1.1, (0.35 + text.length * 0.058) / speed)
