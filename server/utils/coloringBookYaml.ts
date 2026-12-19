// The two line readers every coloring-book state parser uses on the
// project's hand-written YAML.

export function capture(
  text: string,
  pattern: RegExp,
  group = 1,
): string | undefined {
  return pattern.exec(text)?.[group]
}

export function yamlValue(value: string | undefined): string | null {
  const clean = String(value ?? '').trim()
  if (!clean || clean === 'null' || clean === '~') return null
  if (clean.startsWith('"')) {
    try {
      return String(JSON.parse(clean))
    } catch {
      // Not valid JSON: fall through to the bare value.
    }
  }
  return clean.replace(/^['"]|['"]$/g, '')
}
