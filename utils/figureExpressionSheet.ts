export const FIGURE_EXPRESSION_KEY_PREFIX = 'figure-expression:'
export const FIGURE_EXPRESSION_EXPRESSIONS = [
  'neutral',
  'smile',
  'laugh',
  'angry',
  'sad',
  'surprised',
] as const

export const FIGURE_EXPRESSION_RECEIPT = {
  kind: 'expression-sheet',
  version: 1,
  classification: 'clothed',
} as const

export function isFigureExpressionKey(key: unknown): key is string {
  return typeof key === 'string' && key.startsWith(FIGURE_EXPRESSION_KEY_PREFIX)
}

export function isFigureExpressionReceipt(payload: unknown): boolean {
  if (!payload || typeof payload !== 'object') return false
  const { requestKey, figureExpression } = payload as {
    requestKey?: unknown
    figureExpression?: Partial<typeof FIGURE_EXPRESSION_RECEIPT>
  }
  return (
    isFigureExpressionKey(requestKey) &&
    figureExpression?.kind === FIGURE_EXPRESSION_RECEIPT.kind &&
    figureExpression.version === FIGURE_EXPRESSION_RECEIPT.version &&
    figureExpression.classification === FIGURE_EXPRESSION_RECEIPT.classification
  )
}
