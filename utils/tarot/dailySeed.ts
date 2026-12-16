import { hashSeed } from '../oracle/rng'

export function dailyTarotSeed(
  date: string,
  accountId: number | null,
  visitorSeed: string,
  profileId: string | null,
  spread: string,
): string {
  const visitor =
    accountId === null
      ? `visitor:${visitorSeed}`
      : `account:${hashSeed(String(accountId)).toString(36)}`
  return JSON.stringify([date, visitor, profileId, spread])
}
