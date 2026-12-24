// utils/momentLabel.ts
//
// A short day and time in the viewer's own zone, such as "Dec 23, 5:44 PM".
export function momentLabel(value: string | null | undefined): string {
  const at = value ? new Date(value) : null
  if (!at || Number.isNaN(at.getTime())) return ''
  return at.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  })
}
