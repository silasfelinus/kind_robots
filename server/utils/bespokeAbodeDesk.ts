import { createError } from 'h3'
import type { AuthGuardResult } from './authGuard'

export const ABODE_REQUEST_PREFIX = '[Bespoke Abode request]'
export const ABODE_REQUEST_KINDS = ['feature', 'item', 'theme', 'bug'] as const
export type AbodeRequestKind = (typeof ABODE_REQUEST_KINDS)[number]

const SUPERKATE_USER_ID = 1279
const SUPERKATE_EMAILS = ['superkate@kindrobots.org', 'superkate@gmail.com']

export function canUseAbodeDesk(auth: AuthGuardResult): boolean {
  if (auth.isAdmin) return true
  const user = auth.user as {
    id: number
    username?: string | null
    email?: string | null
  }
  return (
    user.id === SUPERKATE_USER_ID ||
    user.username?.trim().toLowerCase() === 'superkate' ||
    SUPERKATE_EMAILS.includes(user.email?.trim().toLowerCase() ?? '')
  )
}

export function requireAbodeDesk(auth: AuthGuardResult) {
  if (!canUseAbodeDesk(auth))
    throw createError({
      statusCode: 403,
      message: 'The Request Desk is for the Bespoke Abode team.',
    })
}

export function workerUserId(): number {
  const raw = Number(process.env.BETA_ADMIN_USER_ID || 1)
  return Number.isInteger(raw) && raw > 0 ? raw : 1
}

export function requesterTag(auth: AuthGuardResult): string {
  const user = auth.user as { id: number; username?: string | null }
  return `Requested by: ${user.username || 'user'} (#${user.id})`
}

export function kindOfTitle(title: string): string {
  const match = /^\[Bespoke Abode request\] \[(\w+)\]/.exec(title)
  return match?.[1] ?? 'feature'
}

export function cleanRequestText(value: unknown, max: number): string {
  if (typeof value !== 'string') return ''
  return Array.from(value.replace(/\r\n?/g, '\n'))
    .filter((char) => {
      const code = char.charCodeAt(0)
      return code === 10 || (code >= 32 && code !== 127)
    })
    .join('')
    .trim()
    .slice(0, max)
}
