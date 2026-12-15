// server/utils/sessionUser.ts
// The signed-in user's own record, as login and the session check return it.
// Credentials stay server-side: the bcrypt hash, the user's personal API key
// (a non-expiring bearer credential accepted by authGuard), and the legacy
// `token` column. Login adds the freshly issued session JWT on its own.
export const SESSION_USER_SECRET_FIELDS = [
  'password',
  'apiKey',
  'token',
] as const

type SessionUserSecretField = (typeof SESSION_USER_SECRET_FIELDS)[number]

export function toSessionUser<
  T extends { Role: string; UserRoles: { role: T['Role'] }[] },
>(row: T) {
  const {
    password: _password,
    apiKey: _apiKey,
    token: _token,
    UserRoles,
    ...user
  } = row as T & Partial<Record<SessionUserSecretField, unknown>>

  const roles: T['Role'][] = [
    ...new Set([row.Role, ...UserRoles.map((grant) => grant.role)]),
  ]

  return {
    ...(user as Omit<T, SessionUserSecretField | 'UserRoles'>),
    roles,
  }
}

export function withoutUserSecrets<T extends object>(row: T) {
  const {
    password: _password,
    apiKey: _apiKey,
    token: _token,
    ...user
  } = row as T & Partial<Record<SessionUserSecretField, unknown>>

  return user as Omit<T, SessionUserSecretField>
}
