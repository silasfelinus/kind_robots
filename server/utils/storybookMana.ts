export function storybookOpenManaRef(created: {
  run: { id: number }
  pendingTurn: unknown
  narrationError: string | null
}): string | null {
  if (created.narrationError || !created.pendingTurn) return null
  return `storybook-run:${created.run.id}:open`
}

export function storybookTurnManaRef(
  runId: number,
  result: {
    turnIndex: number
    replayed: boolean
    narrated: boolean
    narrationError?: string | null
  },
): string | null {
  if (result.replayed || !result.narrated || result.narrationError) {
    return null
  }
  return `storybook-run:${runId}:turn:${result.turnIndex}`
}
