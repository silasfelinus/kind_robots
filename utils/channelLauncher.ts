// /utils/channelLauncher.ts
//
// The channel launcher displays one role-filtered channel at a time,
// retaining nested groups such as Retired and Storybook as folders.

import type {
  ResolvedChannel,
  ResolvedTab,
} from '@/stores/helpers/channelContent'
import { channelTabGroups, navigationSubtabs } from './channelTabGroups'

export type LauncherSection = {
  key: string
  label: string
  admin: boolean
  parent: ResolvedTab | null
  tabs: ResolvedTab[]
}

export function selectedLauncherChannel(
  channels: ResolvedChannel[],
  selectedKey: string,
  activeKey: string,
): ResolvedChannel | null {
  return (
    channels.find((channel) => channel.channelKey === selectedKey) ??
    channels.find((channel) => channel.channelKey === activeKey) ??
    channels[0] ??
    null
  )
}

export function launcherSections(channel: ResolvedChannel): LauncherSection[] {
  const sections: LauncherSection[] = []
  for (const group of channelTabGroups(channel)) {
    const leaves = group.tabs.filter(
      (tab) => navigationSubtabs(channel, tab).length === 0,
    )
    if (leaves.length) {
      sections.push({
        key: group.key,
        label: group.label,
        admin: group.admin,
        parent: null,
        tabs: leaves,
      })
    }

    for (const parent of group.tabs) {
      const subtabs = navigationSubtabs(channel, parent)
      if (!subtabs.length) continue

      sections.push({
        key: `${group.key}:${parent.tabKey}`,
        label: parent.label,
        admin: group.admin,
        parent,
        tabs: parent.route ? [parent, ...subtabs] : subtabs,
      })
    }
  }
  return sections
}

export function launcherSectionId(
  channelKey: string,
  sectionKey: string,
): string {
  return `${channelKey}::${sectionKey}`
}

export function isCollapsibleSection(section: LauncherSection): boolean {
  return section.parent !== null
}

export function initiallyExpandedSections(
  channel: ResolvedChannel | null,
  activeTab: ResolvedTab | null,
): Set<string> {
  const parentKey = activeTab?.parentTabKey
  if (!channel || !parentKey) return new Set()
  const section = launcherSections(channel).find(
    (entry) => entry.parent?.tabKey === parentKey,
  )
  return section
    ? new Set([launcherSectionId(channel.channelKey, section.key)])
    : new Set()
}

