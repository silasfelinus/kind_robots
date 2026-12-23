// Who the three voices are, for whoever is about to speak as them. Used on the
// admin page only: the game never shows anyone.
import type { Speaker } from '../hero/nam/line'

export type CastSheet = {
  who: Speaker
  name: string
  tagline: string
  about: string
  sheet: readonly { label: string; text: string }[]
  /** How to give the performance the voice model needs. */
  recording: readonly string[]
  /** ArtJobs whose pictures can be chosen from as his portrait. */
  portraitJobs: readonly number[]
}

export const CAST_SHEETS: readonly CastSheet[] = [
  {
    who: 'sully',
    name: 'Sully',
    tagline: 'The friend in the dark who needs you to stop tinging',
    about:
      'Herman’s best friend, somewhere in a treeline in 1968. A born talker who has to whisper. For most of the night he is begging for silence; by the end he is shouting at Herman to play louder. We only ever hear him.',
    sheet: [
      { label: 'Age', text: 'About twenty.' },
      {
        label: 'Sound',
        text: 'Warm, quick and light. A smile is never far away, even when he is desperate.',
      },
      {
        label: 'Wants',
        text: 'Everybody home, and one minute of quiet. He loves Herman and cannot believe him.',
      },
      {
        label: 'Play it',
        text: 'Completely sincere. He is funny because he means every word. In Act II each line is a little louder than the last, until he is pleading at full voice.',
      },
      {
        label: 'Never',
        text: 'A drill sergeant, a cartoon, or a man who knows he is in a comedy. He is never hurt and never says goodbye.',
      },
    ],
    recording: [
      'For whispered lines, speak low and close but keep some voice in it. The breath is added afterwards.',
      'For the shouted ones, step back from the phone and really let go.',
    ],
    portraitJobs: [84974, 84975, 84976],
  },
  {
    who: 'herman',
    name: 'Herman',
    tagline: 'First triangle at Carnegie Hall',
    about:
      'The triangle player, older now, on the biggest night of his life. Part of him is still sitting beside Sully. We hear his thoughts until the fifth interlude, and then he answers out loud for the first time.',
    sheet: [
      { label: 'Age', text: 'In his seventies.' },
      {
        label: 'Sound',
        text: 'Plain, dry and precise. Low, close and unhurried, like a man reading a checklist to himself.',
      },
      {
        label: 'Wants',
        text: 'To get thirteen notes right, and for nobody to notice anything is wrong.',
      },
      {
        label: 'Play it',
        text: 'He is keeping himself in order. Say the strange things as if they were reasonable. In the epilogue, slow down and let it be simple.',
      },
      {
        label: 'Never',
        text: 'Sorry for himself, or in on the joke. He has no idea any of it is funny.',
      },
    ],
    recording: [
      'Stay close to the phone and speak quietly, as if nobody else should hear.',
      'Leave the pauses in. They are kept.',
    ],
    portraitJobs: [84977, 84978, 84979],
  },
  {
    who: 'announcer',
    name: 'Announcer',
    tagline: 'The grandest voice in New York',
    about:
      'The voice of Carnegie Hall. He introduces the smallest instrument in the orchestra as though it were a head of state, and he has never been amused.',
    sheet: [
      {
        label: 'Age',
        text: 'About sixty, and he has sounded it since he was nine.',
      },
      {
        label: 'Sound',
        text: 'Deep, slow and enormous. Every word gets its own chair.',
      },
      {
        label: 'Wants',
        text: 'The occasion to be equal to the triangle.',
      },
      {
        label: 'Play it',
        text: 'Total reverence. Wait a full second before “Herman”. The bigger the nonsense, the calmer he is.',
      },
      {
        label: 'Never',
        text: 'A ringmaster or a game-show host. No wink, no sale, no hurry.',
      },
    ],
    recording: [
      'Stand up, take a breath and speak to the back row.',
      'The hall’s echo is added afterwards, so record somewhere that has none.',
    ],
    portraitJobs: [84980, 84981, 84982],
  },
]
