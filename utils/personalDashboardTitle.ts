type DashboardViewer = {
  name?: string | null
  username?: string | null
}

export function personalDashboardTitle(
  path: string,
  viewer?: DashboardViewer | null,
): string | undefined {
  if (path !== '/dashboard' && path !== '/dashboard/') return undefined
  const name = viewer?.name?.trim() || viewer?.username?.trim()
  return name ? `${name}’s Dashboard` : 'Dashboard'
}
