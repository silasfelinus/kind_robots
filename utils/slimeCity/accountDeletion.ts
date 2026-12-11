/**
 * In-app account deletion for Slime City (slime-city/t-119; Apple App Review
 * 5.1.1(v) and Google Play's account deletion policy). Apps that let people
 * create an account must let them delete it from inside the app. The game
 * reuses the existing self-delete endpoint, DELETE /api/users/:id, which
 * removes the Kind Robots account and every row it owns.
 */

/** The player types their own username to arm the delete button. */
export function slimeCityAccountDeletionConfirmed(
  typed: string,
  username: string | null | undefined,
): boolean {
  const name = (username ?? '').trim()
  return name.length > 0 && typed.trim() === name
}

/** The self-delete endpoint for a signed-in player, or null for a bad id. */
export function slimeCityAccountDeletionPath(
  userId: number | null | undefined,
): string | null {
  return typeof userId === 'number' && Number.isInteger(userId) && userId > 0
    ? `/api/users/${userId}`
    : null
}
