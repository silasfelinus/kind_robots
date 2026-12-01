/**
 * MONSTRIQUE touch stage (conductor monstress-convention t-028, Silas
 * 2026-12-01: "single click on looking around. Multiple options should
 * handle in game screen ... The descriptions that show up should be in
 * screen as well"). One tap on a hotspot looks at it; its other options
 * (verbs, held item, romance answers, hanging out, topics) open in a popover
 * on the stage at the hotspot; lines and portraits show in a caption over
 * the stage; every hotspot, verb and topic stays reachable in both editions.
 */
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import {
  HOTEL_ROOMS,
  TOPICS,
  newCase,
  topicChips,
  type CaseState,
  type HotelHotspot,
  type RoomId,
} from '../monstressConvention/prologue'
import { roomForAudience, topicInEdition } from '../monstressConvention/edition'
import { friendshipFor, romanceChoices } from '../monstressConvention/romance'
import { stageHotspots } from '../monstrique/stageObjects'
import { UI_ICON_ART, uiIconArt } from '../monstrique/stageArt'
import {
  hotspotOptions,
  popoverVerbs,
  tapAction,
  type StageOption,
} from '../monstrique/stageActions'

const read = (path: string) =>
  readFileSync(new URL('../../' + path, import.meta.url), 'utf8')

const allTopics: CaseState = {
  ...newCase(),
  topics: Object.keys(TOPICS),
}

function optionsFor(
  state: CaseState,
  hotspot: Pick<HotelHotspot, 'id' | 'verbs'>,
  audience: 'general' | 'mature',
  held: string | null,
  romance: boolean,
): StageOption[] {
  const chips = topicChips(state, hotspot.id).filter((chip) =>
    topicInEdition(chip.topic, audience),
  )
  return hotspotOptions({
    hotspot,
    held,
    heldLabel: held ?? '',
    romance: romanceChoices(state, hotspot.id, romance),
    friendship: !!friendshipFor(hotspot.id),
    chips,
    topicLabel: (topic) => TOPICS[topic] ?? topic,
    otherActor: 'Norb',
  })
}

// --- 1. Every hotspot, verb and topic is reachable from the stage -------

let hotspots = 0
let verbs = 0
let topics = 0
const askable = new Set<string>()
for (const audience of ['general', 'mature'] as const)
  for (const id of Object.keys(HOTEL_ROOMS) as RoomId[]) {
    const room = roomForAudience(id, audience, {
      romance: audience === 'mature',
    })
    for (const hotspot of stageHotspots(room, allTopics)) {
      hotspots += 1
      assert.deepEqual(
        tapAction(hotspot, null),
        { verb: 'look', target: hotspot.id },
        hotspot.id + ': one tap looks',
      )
      assert.equal(
        tapAction(hotspot, 'camera'),
        null,
        hotspot.id + ': a tap while holding an item never spends it',
      )
      const options = optionsFor(
        allTopics,
        hotspot,
        audience,
        null,
        audience === 'mature',
      )
      for (const verb of popoverVerbs(hotspot.verbs)) {
        verbs += 1
        assert.ok(
          options.some(
            (option) =>
              option.kind === 'verb' &&
              option.action.verb === verb &&
              option.action.target === hotspot.id,
          ),
          hotspot.id + ' offers ' + verb + ' on the stage',
        )
      }
      for (const chip of topicChips(allTopics, hotspot.id)) {
        if (!topicInEdition(chip.topic, audience)) {
          assert.ok(
            !options.some((option) => option.action.topic === chip.topic),
            chip.topic + ' stays out of the ' + audience + ' edition',
          )
          continue
        }
        topics += 1
        askable.add(chip.topic)
        assert.ok(
          options.some(
            (option) =>
              option.kind === 'topic' &&
              option.action.verb === 'ask' &&
              option.action.topic === chip.topic,
          ),
          hotspot.id + ' offers ' + chip.topic + ' on the stage',
        )
      }
      const held = optionsFor(allTopics, hotspot, audience, 'camera', false)
      assert.equal(held[0]?.kind, 'held', 'the held item leads')
      assert.deepEqual(held[0]?.action, {
        verb: 'use',
        target: hotspot.id,
        item: 'camera',
      })
      assert.equal(held[0]?.testid, 'monstrique-use-held')
      assert.ok(
        held.some((option) => option.kind === 'look'),
        'holding an item, Look moves into the popover',
      )
      assert.ok(
        !options.some((option) => option.kind === 'look'),
        'empty-handed, Look is the tap itself',
      )
      const friend = friendshipFor(hotspot.id)
      if (friend)
        assert.ok(
          options.some(
            (option) =>
              option.testid === 'monstrique-hang-out' &&
              option.action.topic === 'friend',
          ),
          hotspot.id + ' offers Hang out',
        )
    }
  }
assert.ok(hotspots >= 300, 'both editions sweep every room')
assert.ok(verbs > 100 && topics > 50 && askable.size > 20)

// Spent topics stay visible but disabled; another investigator's asks echo.
{
  const options = hotspotOptions({
    hotspot: { id: 'x', verbs: ['look', 'ask', 'talk', 'flirt'] },
    held: null,
    heldLabel: '',
    romance: [
      { answer: 'yes', label: 'Yes please' },
      { answer: 'no', label: 'Not tonight' },
    ],
    friendship: true,
    chips: [
      { topic: 'a', status: 'new' },
      { topic: 'b', status: 'echo' },
      { topic: 'c', status: 'spent' },
    ],
    topicLabel: (topic) => topic.toUpperCase(),
    otherActor: 'Norb',
  })
  assert.deepEqual(
    options.map((option) => option.kind),
    ['romance', 'romance', 'verb', 'verb', 'friend', 'topic', 'topic', 'topic'],
  )
  assert.deepEqual(
    options.filter((option) => option.kind === 'romance').map((o) => o.action),
    [
      { verb: 'flirt', target: 'x', topic: 'yes' },
      { verb: 'flirt', target: 'x', topic: 'no' },
    ],
  )
  const [fresh, echo, spent] = options.filter((o) => o.kind === 'topic')
  assert.equal(fresh?.disabled, false)
  assert.equal(echo?.tag, 'Norb asked')
  assert.equal(spent?.disabled, true)
  assert.equal(spent?.tag, 'spent')
}

// --- 2. Painted icons slot in; vector glyphs are only the fallback ------

const paintedPhotograph = uiIconArt('verb:photograph')
assert.ok(paintedPhotograph, 'the photograph verb has delivered painted art')
UI_ICON_ART['verb:photograph'] = {
  src: '/painted/photograph.webp',
  alt: '',
  artImageId: 0,
}
{
  const [photo] = hotspotOptions({
    hotspot: { id: 'x', verbs: ['look', 'photograph'] },
    held: null,
    heldLabel: '',
    romance: [],
    friendship: false,
    chips: [],
    topicLabel: (topic) => topic,
    otherActor: 'Norb',
  })
  assert.equal(photo?.art, '/painted/photograph.webp')
}
UI_ICON_ART['verb:photograph'] = paintedPhotograph

// --- 3. The scene plays on one full stage --------------------------------

const scene = read(
  'components/monstress-convention/monstress-convention-scene.vue',
)
const popover = read('components/monstrique/monstrique-stage-popover.vue')
const caption = read('components/monstrique/monstrique-stage-caption.vue')
const template = scene.slice(0, scene.indexOf('<script setup'))
const stageStart = template.indexOf('ref="sceneEl"')
const stageEnd = template.indexOf('v-if="story.activeCutscene"')
assert.ok(stageStart > 0 && stageEnd > stageStart, 'the stage block is found')
const stage = template.slice(stageStart, stageEnd)
for (const [hook, label] of [
  ['@click="tapHotspot(hotspot, $event)"', 'hotspots answer one tap'],
  ['<MonstriqueStagePopover', 'options render on the stage'],
  [':options="stageOptions"', 'the popover lists the hotspot options'],
  ['<MonstriqueStageCaption', 'lines render on the stage'],
  ['class="mc-caption-dock"', 'a docked caption shows when no popover is up'],
  ['data-testid="monstrique-hud"', 'the HUD sits on the stage'],
  ['data-testid="monstrique-score"', 'the score is on the stage'],
  ['data-testid="monstrique-bag"', 'inventory opens from the stage'],
  ['data-testid="monstrique-notebook"', 'the notebook opens from the stage'],
  ['data-testid="monstrique-map"', 'exits open from the stage'],
  ['@click="pickInventory(item)"', 'items are held from the stage drawer'],
  ['data-testid="monstrique-held"', 'a held item shows on the stage'],
] as const)
  assert.ok(stage.includes(hook), label)
assert.equal(
  (template.match(/<MonstriqueStageCaption/g) ?? []).length,
  2,
  'one caption inside the popover, one docked',
)
assert.doesNotMatch(
  template,
  /class="mc-(dialogue|verbs|footer|action-bar)\b|monstrique-verb-tray/,
  'the tiny text strip and tray under the stage are gone',
)
assert.match(scene, /const look = tapAction\(hotspot, held\.value\)/)
assert.match(scene, /if \(look\) act\(look\)/)
assert.match(scene, /act\(option\.action\)/)
assert.match(scene, /closest\('button, aside, \[data-stage-ui\]'\)/)
assert.match(scene, /@keydown\.left\.prevent="selectAdjacent\(-1\)"/)
assert.match(scene, /focusOptions\.value = event\.detail === 0/)
assert.match(popover, /event\.key === 'Escape'/)
assert.match(popover, /event\.key !== 'ArrowDown' && event\.key !== 'ArrowUp'/)
assert.match(popover, /:data-testid="option\.testid"/)
assert.match(popover, /data-stage-ui/)
assert.match(caption, /aria-live="polite"/)
assert.match(caption, /v-if="portrait"[\s\S]*?:src="portrait\.src"/)
assert.match(caption, /<MonstriqueCharacterSprite\s+v-else-if="speaker"/)
assert.match(scene, /:portrait="speakerPortrait"/)
assert.match(scene, /uiIconArt\('avatar:' \+ lead\) \?\? portraitFor\(lead\)/)

// --- 4. Touch-first: 44px targets and no hover-only affordance ------------

assert.match(popover, /\.mq-option \{[^}]*min-height: 2\.9rem;/)
assert.match(popover, /\.mq-popover-close \{[^}]*width: 2\.75rem;/)
assert.match(caption, /\.mq-caption-unfold \{[^}]*min-height: 2\.75rem;/)
assert.match(scene, /\.mc-hotspot-pip \{[^}]*width: 2\.75rem;/)
assert.match(scene, /\.mc-icon-button \{[^}]*min-width: 2\.75rem;/)
assert.match(scene, /\.mc-actor-chip \{[^}]*min-height: 2\.75rem;/)
for (const [name, source] of [
  ['scene', scene],
  ['popover', popover],
  ['caption', caption],
] as const) {
  const css = source.slice(source.indexOf('<style'))
  const outsideHoverMedia = css.replace(
    /@media \(hover: hover\) \{(?:[^{}]*\{[^}]*\})*\s*\}/g,
    '',
  )
  assert.doesNotMatch(
    outsideHoverMedia,
    /:hover/,
    name + ' keeps hover styling behind @media (hover: hover)',
  )
}
for (const source of [scene, popover, caption])
  assert.doesNotMatch(source, /\$fetch|localStorage/)

console.log(
  `Monstrique touch stage: ${hotspots} hotspots look on one tap; ${verbs} verbs and ${topics} topic asks reachable on the stage in both editions; captions, HUD and drawers on the stage passed`,
)
