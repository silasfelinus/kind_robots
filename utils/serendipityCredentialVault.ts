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
