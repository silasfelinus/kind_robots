// /server/utils/textScheduleValidate.ts
//
// A schedule is only saved if its template, rendered for a real occurrence,
// passes the same TextJob enqueue contract every occurrence will use (t-019).
import { parseTextJobEnqueue, textJobDefaultsFromEnv } from './textJobContract'
import {
  nextTextScheduleOccurrence,
  renderTextScheduleTemplate,
  type TextScheduleInput,
} from './textScheduleRules'

export function assertTextScheduleEnqueueable(
  input: TextScheduleInput,
  now: Date,
) {
  const occurrence = nextTextScheduleOccurrence(input.recurrence, now)
  const t = input.template
  parseTextJobEnqueue(
    {
      provider: input.provider,
      model: input.model,
      prompt: renderTextScheduleTemplate(t.prompt, occurrence),
      ...(t.system
        ? { system: renderTextScheduleTemplate(t.system, occurrence) }
        : {}),
      format: t.format,
      maxTokens: t.maxTokens,
      ...(t.temperature != null ? { temperature: t.temperature } : {}),
      priority: t.priority,
      deadlineAt: new Date(
        occurrence.getTime() + input.dueMinutes * 60_000,
      ).toISOString(),
    },
    textJobDefaultsFromEnv(process.env),
    now,
  )
}
