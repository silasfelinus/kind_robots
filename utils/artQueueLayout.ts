export const DEFAULT_QUEUE_PANELS = {
  text: false,
  art: true,
  active: true,
  groups: true,
  finished: true,
}

export type QueuePanel = keyof typeof DEFAULT_QUEUE_PANELS
export type QueuePanelState = Record<QueuePanel, boolean>

export const QUEUE_PANEL_SIZES = {
  textHeight: { min: 25, max: 65, defaultValue: 40 },
  finishedWidth: { min: 30, max: 65, defaultValue: 40 },
}

export type QueuePanelSize = keyof typeof QUEUE_PANEL_SIZES
export type QueuePanelSizeState = Record<QueuePanelSize, number>

export function normalizeQueuePanelSize(key: QueuePanelSize, value: unknown) {
  const { min, max, defaultValue } = QUEUE_PANEL_SIZES[key]
  if (typeof value !== 'number' || !Number.isFinite(value)) return defaultValue
  return Math.min(max, Math.max(min, Math.round(value)))
}

export function normalizeQueueLayout(value: unknown) {
  const saved =
    value !== null && typeof value === 'object'
      ? (value as Record<string, unknown>)
      : {}
  const panels = { ...DEFAULT_QUEUE_PANELS }
  for (const panel of Object.keys(panels) as QueuePanel[]) {
    const choice = saved[panel]
    if (typeof choice === 'boolean') panels[panel] = choice
  }
  const sizes: QueuePanelSizeState = {
    textHeight: normalizeQueuePanelSize('textHeight', saved.textHeight),
    finishedWidth: normalizeQueuePanelSize(
      'finishedWidth',
      saved.finishedWidth,
    ),
  }
  return { panels, sizes }
}
