export const MAX_FEEDBACK_LENGTH = 4000

export function parseSlimeCityFeedback(body: unknown) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) return null
  const fields = body as Record<string, unknown>
  if (fields.website) return null
  const message =
    typeof fields.message === 'string' ? fields.message.trim() : ''
  const replyEmail =
    typeof fields.replyEmail === 'string' ? fields.replyEmail.trim() : ''
  if (!message || message.length > MAX_FEEDBACK_LENGTH) return null
  if (
    replyEmail &&
    (replyEmail.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(replyEmail))
  )
    return null
  return { message, replyEmail }
}

export function slimeCityFeedbackEmail(message: string, replyEmail: string) {
  const text = [
    'Slime City Alpha feedback',
    replyEmail ? 'Reply email: ' + replyEmail : 'No reply email supplied.',
    '',
    message,
  ].join('\n')
  const html =
    '<pre style="white-space:pre-wrap;overflow-wrap:anywhere">' +
    text
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;') +
    '</pre>'
  return { text, html }
}
