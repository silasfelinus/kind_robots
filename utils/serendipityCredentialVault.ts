export function relayCredentialId(accountId: number): string {
  return 'serendipity-relay:' + accountId
}

export function matchingRelayCredential(
  candidate: unknown,
  accountId: number,
): string | null {
  if (!candidate || typeof candidate !== 'object') return null
  if (
    !('type' in candidate) ||
    candidate.type !== 'password' ||
    !('id' in candidate) ||
    candidate.id !== relayCredentialId(accountId) ||
    !('password' in candidate) ||
    typeof candidate.password !== 'string' ||
    candidate.password.length < 32 ||
    /\s/.test(candidate.password)
  )
    return null
  return candidate.password
}

export function passwordCredentialConstructor() {
  if (typeof window === 'undefined' || !window.isSecureContext) return null
  const browser = window as Window & {
    PasswordCredential?: new (data: {
      id: string
      name: string
      password: string
    }) => Credential
  }
  if (!navigator.credentials || !browser.PasswordCredential) return null
  return browser.PasswordCredential
}

export function relayAutoConnectPreference(
  accountId: number,
  enabled?: boolean,
  storage?: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>,
): boolean {
  if (!Number.isSafeInteger(accountId) || accountId <= 0) return false
  try {
    const preferences =
      storage ?? (typeof window !== 'undefined' ? window.localStorage : null)
    if (!preferences) return false
    const key = relayCredentialId(accountId) + ':auto-connect'
    if (enabled === true) preferences.setItem(key, 'on')
    else if (enabled === false) preferences.removeItem(key)
    return preferences.getItem(key) === 'on'
  } catch {
    return false
  }
}
