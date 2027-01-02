import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import {
  resolveChannelLocation,
  resolveChannels,
  type ChannelContentItem,
} from '../../stores/helpers/channelContent'
import { launcherSections } from '../channelLauncher'
import { getProjectPlacement } from '../projectPlacements'

const entries: ChannelContentItem[] = [
  { contentType: 'channel', channelKey: 'arcade', label: 'Play' },
  { contentType: 'channel', channelKey: 'projects', label: 'Projects' },
  {
    contentType: 'tab',
    channelKey: 'arcade',
    tabKey: 'holodeck',
    route: '/play/holodeck',
    title: 'Holodeck',
  },
  {
    contentType: 'tab',
    channelKey: 'projects',
    tabKey: 'holodeck',
    route: '/play/holodeck',
    title: 'Holodeck',
  },
  {
    contentType: 'tab',
    channelKey: 'arcade',
    tabKey: 'arcade',
    route: '/play/arcade',
  },
  {
    contentType: 'tab',
    channelKey: 'arcade',
    tabKey: 'kind-band',
    route: '/play/kind-band',
    description: 'Also available in Holodeck.',
  },
  {
    contentType: 'tab',
    channelKey: 'projects',
    tabKey: 'holodeck-gallery',
    parentTabKey: 'holodeck',
    route: '/play/holodeck/gallery',
  },
]

test('stale Play hero is not shown; other Play and Holodeck links remain', () => {
  const channels = resolveChannels(entries)
  const play = channels.find((channel) => channel.channelKey === 'arcade')!
  const projects = channels.find((channel) => channel.channelKey === 'projects')!
  const tabs = (channel: typeof play) =>
    launcherSections(channel).flatMap((section) => section.tabs)
  assert.deepEqual(
    tabs(play).map((tab) => tab.tabKey),
    ['arcade', 'kind-band'],
  )
  assert.deepEqual(
    tabs(projects).map((tab) => tab.route),
    ['/play/holodeck', '/play/holodeck/gallery'],
  )
  assert.equal(
    resolveChannelLocation(channels, { path: '/play/holodeck' })?.channel
      .channelKey,
    'projects',
  )
})

test('placement fallback and authored Project tab keep the public Holodeck route', () => {
  assert.deepEqual(getProjectPlacement('holodeck'), {
    channelKey: 'projects',
    tabKey: 'holodeck',
    route: '/play/holodeck',
  })
  const content = readFileSync(
    'content/channels/projects/holodeck.md',
    'utf8',
  )
  assert.match(content, /^channelKey: projects$/m)
  assert.match(content, /^route: \/play\/holodeck$/m)
  assert.match(
    readFileSync('pages/play/holodeck/index.vue', 'utf8'),
    /href="https:\/\/holodeck\.kindrobots\.org\/"/,
  )
})
