import {
  parseCharacterVoiceProfile,
  type CharacterVoiceProfile,
} from './characterVoiceProfile'

export type CharacterReply = {
  jobId: number
  state: 'queued' | 'done' | 'failed' | 'unknown'
  text: string
}

export function characterQuestion(
  profile: CharacterVoiceProfile,
  text: string,
) {
  const voice = parseCharacterVoiceProfile(profile)
  if (voice.subject.kind !== 'bot')
    throw new Error('Only catalog bots support this conversation route.')
  const question = text.trim().replace(/\s+/g, ' ')
  const command = 'Serendipity: ask ' + voice.subject.id + ' ' + question
  if (!question || command.length > 2000)
    throw new Error('Enter a question within the relay text limit.')
  return { voice, command }
}

export function parseCharacterReply(
  input: unknown,
  subjectId: string,
  expectedJobId?: number,
): CharacterReply {
  if (!input || typeof input !== 'object')
    throw new Error('Invalid character reply.')
  const row = input as Record<string, unknown>
  const request = row.request as Record<string, unknown> | undefined
  const job = row.textJob as Record<string, unknown> | undefined
  const state = job?.state
  const jobId = job?.id
  if (
    row.adapter !== 'character' ||
    request?.domain !== 'character' ||
    request?.characterSlug !== subjectId ||
    row.requiresConfirmation !== false ||
    row.blockedReason ||
    row.command ||
    row.music ||
    typeof row.spokenText !== 'string' ||
    !row.spokenText.trim() ||
    row.spokenText.length > 16000 ||
    typeof jobId !== 'number' ||
    !Number.isSafeInteger(jobId) ||
    jobId < 1 ||
    (expectedJobId !== undefined && jobId !== expectedJobId) ||
    (state !== 'queued' &&
      state !== 'done' &&
      state !== 'failed' &&
      state !== 'unknown')
  )
    throw new Error(
      'No matching confirmed character reply. Check the existing text job before retrying.',
    )
  return { jobId, state, text: row.spokenText }
}
