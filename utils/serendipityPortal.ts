type SavedConversation = {
  lastMessageAt?: string | Date | null
  createdAt?: string | Date | null
}
export function newestSerendipityThread<T extends SavedConversation>(
  rows: readonly T[],
): T | undefined {
  const time = (row: T) =>
    new Date(row.lastMessageAt ?? row.createdAt ?? 0).getTime() || 0
  return rows.reduce<T | undefined>(
    (latest, row) => (!latest || time(row) > time(latest) ? row : latest),
    undefined,
  )
}
