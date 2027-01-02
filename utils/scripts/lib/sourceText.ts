export function stripComments(text: string): string {
  return text
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/(^|[^:'"`\\])\/\/[^\n]*/g, '$1')
}

export function containsCode(text: string, fragment: string): boolean {
  return stripComments(text).includes(fragment)
}

export function requireText(source: string, text: string, label: string): void {
  if (!containsCode(source, text)) {
    throw new Error(`${label}: expected to find ${JSON.stringify(text)}`)
  }
}

export function forbidText(source: string, text: string, label: string): void {
  if (containsCode(source, text)) {
    throw new Error(`${label}: forbidden text found ${JSON.stringify(text)}`)
  }
}

export function forbidPattern(
  source: string,
  pattern: RegExp,
  label: string,
): void {
  if (pattern.test(stripComments(source))) {
    throw new Error(`${label}: forbidden pattern matched ${String(pattern)}`)
  }
}
