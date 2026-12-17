#!/usr/bin/env node
/**
 * Real-browser Slime City Clash control-rail regression.
 *
 * The general responsive audit visits routes, but does not enter a CPU match.
 * This one follows the player-facing VS flow and measures actual DOM boxes.
 * The TAP variant clones the rendered UNDO button so it inherits Vue scoped
 * styles; it tests the extra control's geometry, not its gameplay effect.
 *
 * At each wide width it also holds a card and checks that the centre of every
 * alley the card can go to still takes a click (the held card used to stand
 * on the middle alley; narrow boards rely on drag for the bigger card), and at three laptop heights it checks that the
 * versus rail fits: crew powers inside their panel and under no other control.
 *
 * It then plays one match to the end and measures the result controls
 * (BACK, REWARDS, REMATCH) at the same widths, with the reward report open
 * and with the board showing: every control inside the console and the
 * viewport, no label clipped, no two controls overlapping, and no sideways
 * page scroll.
 *
 * /play/slime-city is account-gated, so the audit needs a signed-in session:
 * --storage-state <file>, or KR_AUDIT_USERNAME and KR_AUDIT_PASSWORD (see
 * lib/auditSession.mjs). Without one it stops with SIGNED_OUT (exit 2)
 * instead of racing the redirect to /login.
 *
 * npm run audit:slime-city-clash-layout -- --base https://kindrobots.org
 *   [--storage-state /path/outside/repo/kr-qa-state.json] [--proxy <url>]
 */
import { mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { chromium } from 'playwright'
import {
  auditBrowserOptions,
  dismissSiteDialogs,
  openGatedRoute,
  resolveAuditSession,
} from './lib/auditSession.mjs'
import { clickActivate, playMatch } from './lib/slimeCityClashDriver.mjs'

const args = process.argv.slice(2)
const flag = (name, fallback) => {
  const i = args.indexOf('--' + name)
  return i === -1 || !args[i + 1] ? fallback : args[i + 1]
}
const base = flag('base', 'https://kindrobots.org').replace(/\/$/, '')
const shots = flag('shots', 'audit-shots/slime-city-clash')
const viewports = [
  { name: 'phone', width: 390, height: 844 },
  { name: 'tablet', width: 768, height: 1024 },
  { name: 'phone-landscape', width: 844, height: 390 },
  { name: 'tablet-landscape', width: 1024, height: 768 },
  { name: 'desktop', width: 1440, height: 900 },
  { name: 'xl', width: 1920, height: 1080 },
]
// What a laptop leaves the page once the browser's own chrome is taken out.
const laptopViewports = [
  { name: 'laptop-1440x780', width: 1440, height: 780 },
  { name: 'laptop-1366x768', width: 1366, height: 768 },
  { name: 'laptop-1280x720', width: 1280, height: 720 },
]
mkdirSync(shots, { recursive: true })
const session = await resolveAuditSession({
  base,
  storageStatePath: flag('storage-state', undefined),
})
if (!session) {
  console.error(
    'SIGNED_OUT: /play/slime-city needs an account. Pass --storage-state ' +
      '<signed-in QA state file>, or set KR_AUDIT_USERNAME and ' +
      'KR_AUDIT_PASSWORD.',
  )
  process.exit(2)
}
console.log('Clash control layout: signed in with ' + session.source)
const browserOptions = auditBrowserOptions(
  flag('proxy', process.env.AUDIT_PROXY),
)

function measureClashControls(withTap) {
  const rail = document.querySelector('.clash-console')
  const row = rail?.querySelector('.clash-console-row')
  const fight = row?.querySelector('[data-testid="clash-pass"]')
  if (!rail || !row || !fight)
    return { ok: false, reason: 'Clash console or FIGHT is missing' }

  let tap = row.querySelector('[data-testid="clash-tap"]')
  let simulated = false
  if (withTap && !tap) {
    const undo = row.querySelector('[data-testid="clash-undo"]')
    if (!undo)
      return { ok: false, reason: 'UNDO control is missing for TAP fixture' }
    tap = undo.cloneNode(false)
    tap.className = 'clash-reset clash-tap'
    tap.textContent = '↷ TAP'
    tap.setAttribute('data-testid', 'clash-tap-audit')
    undo.before(tap)
    simulated = true
  }

  const railBox = rail.getBoundingClientRect()
  const rowBox = row.getBoundingClientRect()
  const fightBox = fight.getBoundingClientRect()
  const tapBox = withTap ? tap?.getBoundingClientRect() : null
  const viewport = window.innerWidth
  const tolerance = 1
  // No control may be squeezed narrower than its own label.
  const clipped = [...row.children]
    .filter(
      (el) =>
        el.getClientRects().length > 0 &&
        el.scrollWidth > el.clientWidth + tolerance,
    )
    .map((el) => el.dataset.testid || String(el.className).split(' ').pop())
  const ok =
    clipped.length === 0 &&
    fightBox.width >= 32 &&
    fightBox.height >= 20 &&
    fightBox.left >= railBox.left - tolerance &&
    fightBox.right <= railBox.right + tolerance &&
    fightBox.right <= viewport + tolerance &&
    rowBox.right <= railBox.right + tolerance &&
    row.scrollWidth <= row.clientWidth + tolerance &&
    (!withTap ||
      (tapBox &&
        tapBox.width >= 24 &&
        tapBox.left >= railBox.left - tolerance &&
        tapBox.right <= fightBox.left + tolerance))

  return {
    ok: Boolean(ok),
    withTap,
    simulated,
    viewport,
    rail: [Math.round(railBox.left), Math.round(railBox.right)],
    row: [Math.round(rowBox.left), Math.round(rowBox.right)],
    rowScrollWidth: row.scrollWidth,
    rowClientWidth: row.clientWidth,
    fight: [Math.round(fightBox.left), Math.round(fightBox.right)],
    tap: tapBox ? [Math.round(tapBox.left), Math.round(tapBox.right)] : null,
    clipped,
  }
}

function measureFightHitTarget() {
  const fight = document.querySelector('[data-testid="clash-pass"]')
  if (!fight || fight.disabled)
    return { ok: false, reason: 'Fight unavailable during a playable turn' }
  const box = fight.getBoundingClientRect()
  const hit = document.elementFromPoint(
    box.left + box.width / 2,
    box.top + box.height / 2,
  )
  return {
    ok: Boolean(hit && fight.contains(hit)),
    blockedBy: hit?.className || null,
  }
}

function measureRestingHand() {
  const hand = document.querySelector('.cxh.open')
  if (!hand) return { ok: false, reason: 'Open hand missing' }
  const bounds = hand.getBoundingClientRect()
  const tray = document.querySelector('.clash-tray')?.getBoundingClientRect()
  const cards = [...hand.querySelectorAll('.cxh-slot > .cxh-card')]
  const clipped = cards.filter((card) => {
    const box = card.getBoundingClientRect()
    return (
      box.left < bounds.left - 1 ||
      box.right > bounds.right + 1 ||
      box.left < -1 ||
      box.right > window.innerWidth + 1
    )
  })
  const boxes = cards.map((card) => card.getBoundingClientRect())
  const outsideTray = boxes.some(
    (box) =>
      !tray ||
      box.top < tray.top - 2 ||
      box.bottom > tray.bottom + 2 ||
      box.left < tray.left - 2 ||
      box.right > tray.right + 2,
  )
  const rulesVisible = cards.every((card) => {
    const rules = card.querySelector('.ccf-rules')
    return rules && Number(getComputedStyle(rules).opacity) > 0.95
  })
  const fillHeight =
    !!tray && boxes.every((box) => box.height >= tray.height - 16)
  const noToggle = !document.querySelector('[data-testid="clash-hand-toggle"]')
  const narrow = window.innerWidth <= 690
  const lane = document.querySelector('.clash-slot')?.getBoundingClientRect()
  const nearSquare = !narrow || (!!lane && lane.height <= lane.width * 1.2)
  const overlapping = boxes.some((box, i) =>
    boxes
      .slice(i + 1)
      .some((next) => box.right > next.left + 1 && next.right > box.left + 1),
  )
  const hiddenStats = cards.flatMap((card) =>
    [...card.querySelectorAll('.ccf-attack, .ccf-toughness')]
      .filter((stat) => {
        const box = stat.getBoundingClientRect()
        const hit = document.elementFromPoint(
          box.left + box.width / 2,
          box.top + box.height / 2,
        )
        return !hit || !card.contains(hit)
      })
      .map((stat) => stat.getAttribute('aria-label')),
  )
  return {
    ok:
      cards.length > 0 &&
      clipped.length === 0 &&
      !overlapping &&
      !outsideTray &&
      rulesVisible &&
      fillHeight &&
      noToggle &&
      nearSquare &&
      hiddenStats.length === 0,
    count: cards.length,
    clipped: clipped.map((card) => card.dataset.testid),
    overlapping,
    outsideTray,
    rulesVisible,
    fillHeight,
    noToggle,
    nearSquare,
    hiddenStats,
  }
}

/** With a card held, the centre of each alley it can go to must take a click. */
function measureHeldCard() {
  const targets = [...document.querySelectorAll('.clash-slot.target')]
  if (!targets.length)
    return { ok: false, reason: 'No alley lights up for the held card' }
  const covered = targets
    .filter((el) => {
      const box = el.getBoundingClientRect()
      const hit = document.elementFromPoint(
        box.left + box.width / 2,
        box.top + box.height / 2,
      )
      return !(hit === el || el.contains(hit))
    })
    .map((el) => el.dataset.testid)
  // Silas, 2026-11-23 PT: on narrow or tall layouts the held card is 1.5x
  // larger and may cover alley centres "as long as they can still drag onto
  // the screen": there a drag reaches every alley, so only wide boards
  // promise a click on every alley centre.
  const clash = document.querySelector('.clash')?.getBoundingClientRect()
  const remPx = parseFloat(getComputedStyle(document.documentElement).fontSize)
  const narrow =
    !!clash && (clash.width <= 46 * remPx || clash.width <= clash.height)
  const card = document
    .querySelector('.cxh-card.big:not(.cxh-inspect)')
    ?.getBoundingClientRect()
  const tabs = document
    .querySelector('[data-testid="clash-level-tabs"]')
    ?.getBoundingClientRect()
  const gap = card && tabs ? card.top - tabs.bottom : null
  const centerOffset =
    card && tabs
      ? Math.abs(card.left + card.width / 2 - tabs.left - tabs.width / 2)
      : null
  const tabsAligned =
    tabs &&
    gap !== null &&
    gap >= -2 &&
    gap <= remPx &&
    centerOffset !== null &&
    centerOffset <= 3 &&
    tabs.top >= 0 &&
    tabs.left >= 0 &&
    tabs.right <= window.innerWidth
  const soundControls = [
    ...document.querySelectorAll('.sc-sound-toggle'),
  ].filter((el) => el.getClientRects().length > 0).length
  return {
    ok: Boolean(
      (narrow || covered.length === 0) && tabsAligned && soundControls === 1,
    ),
    layout: narrow ? 'narrow-drag' : 'wide-click',
    gap,
    centerOffset,
    soundControls,
    targets: targets.length,
    covered,
  }
}

/** The versus rail fits: nothing spills out of a boss panel or sits under another control. */
function measureRail() {
  const tolerance = 2
  const spill = []
  const blocked = []
  for (const side of ['enemy', 'player']) {
    const panel = document.querySelector('.clash-boss.is-' + side)
    if (!panel) return { ok: false, reason: side + ' boss panel is missing' }
    const panelBox = panel.getBoundingClientRect()
    for (const el of panel.querySelectorAll(
      '.clash-power, .clash-hp, strong',
    )) {
      if (!el.getClientRects().length) continue
      const box = el.getBoundingClientRect()
      const name = String(el.className || el.tagName).split(' ')[0]
      if (
        box.bottom > panelBox.bottom + tolerance ||
        box.top < panelBox.top - tolerance
      )
        spill.push(side + ':' + name)
      if (!el.matches('button.clash-power')) continue
      const hit = document.elementFromPoint(
        box.left + box.width / 2,
        box.top + box.height / 2,
      )
      if (!(hit === el || el.contains(hit)))
        blocked.push(side + ':' + el.textContent.trim())
    }
  }
  const fight = document.querySelector('[data-testid="clash-pass"]')
  const fightBox = fight?.getBoundingClientRect()
  const fightVisible =
    !!fightBox && fightBox.bottom <= window.innerHeight + tolerance
  return {
    ok: !spill.length && !blocked.length && fightVisible,
    viewport: [window.innerWidth, window.innerHeight],
    spill,
    blocked,
    fightVisible,
  }
}

/** Pick up the first playable card; false if there is none. */
async function holdFirstCard(page) {
  const card = page.locator('.cxh-card:not(.dim) .cxh-select').first()
  if (!(await card.count())) return false
  await card.click()
  // Look up at the board: the pointer is off the hand, nothing is hovered.
  await page.mouse.move(8, 8)
  await page.waitForTimeout(400)
  return true
}

/** Result controls after a match: BACK, REWARDS and REMATCH. */
function measureResultControls() {
  const rail = document.querySelector('.clash-console')
  const row = rail?.querySelector('.clash-console-row')
  if (!rail || !row)
    return { ok: false, reason: 'Clash console or its control row is missing' }
  const tolerance = 1
  const railBox = rail.getBoundingClientRect()
  const controls = [...row.children]
    .filter((el) => el.getClientRects().length > 0)
    .map((el) => {
      const box = el.getBoundingClientRect()
      return {
        id: el.dataset.testid || String(el.className).split(' ').pop(),
        left: Math.round(box.left),
        right: Math.round(box.right),
        top: Math.round(box.top),
        bottom: Math.round(box.bottom),
        clipped: el.scrollWidth > el.clientWidth + tolerance,
      }
    })
  const inside = controls.every(
    (c) =>
      c.left >= railBox.left - tolerance &&
      c.right <= railBox.right + tolerance &&
      c.right <= window.innerWidth + tolerance &&
      c.bottom <= window.innerHeight + tolerance,
  )
  const overlap = controls.some((a, i) =>
    controls.some(
      (b, j) =>
        j > i &&
        a.top < b.bottom &&
        b.top < a.bottom &&
        a.left < b.right - tolerance &&
        b.left < a.right - tolerance,
    ),
  )
  const clipped = controls.filter((c) => c.clipped).map((c) => c.id)
  const pageOverflow =
    document.documentElement.scrollWidth > window.innerWidth + tolerance
  return {
    ok:
      controls.length >= 2 &&
      inside &&
      !overlap &&
      !clipped.length &&
      !pageOverflow &&
      railBox.left >= -tolerance &&
      railBox.right <= window.innerWidth + tolerance,
    viewport: window.innerWidth,
    rail: [Math.round(railBox.left), Math.round(railBox.right)],
    inside,
    overlap,
    clipped,
    pageOverflow,
    controls: controls.map((c) => [c.id, c.left, c.right, c.top]),
  }
}

const browser = await chromium.launch(browserOptions.launch)
let failures = 0
try {
  for (const vp of viewports) {
    const context = await browser.newContext({
      viewport: { width: vp.width, height: vp.height },
      reducedMotion: 'reduce',
      storageState: session.storageState,
      ...browserOptions.context,
    })
    const page = await context.newPage()
    await dismissSiteDialogs(page)
    try {
      await openGatedRoute(
        page,
        base + '/play/slime-city',
        '[data-testid="slime-city-lab"]',
        true,
      )
      await page.getByTestId('slime-splash-battle').click({ timeout: 20000 })
      await page.getByTestId('slime-vs-fight-cpu').click({
        timeout: 20000,
      })
      await page.getByTestId('clash-pass').waitFor({
        state: 'visible',
        timeout: 30000,
      })

      for (const withTap of [false, true]) {
        const result = await page.evaluate(measureClashControls, withTap)
        const caseName = vp.name + (withTap ? '-with-tap' : '-normal')
        await page.screenshot({
          path: join(shots, caseName + '.png'),
          animations: 'disabled',
        })
        console.log(caseName + ': ' + JSON.stringify(result))
        if (!result.ok) failures += 1
      }

      await page.mouse.move(8, 8)
      await page.waitForTimeout(800)
      const fan = await page.evaluate(measureRestingHand)
      console.log(vp.name + '-resting-hand: ' + JSON.stringify(fan))
      if (!fan.ok) failures += 1
      if (vp.width >= 1000) {
        const first = page.locator('.cxh-select').first()
        const resting = await first.boundingBox()
        await first.hover()
        await page
          .locator('.cxh-card.highlighted')
          .waitFor({ state: 'visible' })
        await page.waitForTimeout(250)
        const expanded = await first.boundingBox()
        if (
          (await page.locator('.cxh-select').count()) > 1 &&
          resting &&
          expanded &&
          expanded.width <= resting.width
        )
          throw new Error('Hovered card did not widen in the tray')
        if (await page.getByTestId('clash-peek').count())
          throw new Error('Hand hover opened a detached preview')
        await page.mouse.move(8, 8)
        await page.locator('.cxh-card.highlighted').waitFor({ state: 'hidden' })
      }
      const openFight = await page.evaluate(measureFightHitTarget)
      console.log(vp.name + '-open-hand-fight: ' + JSON.stringify(openFight))
      if (!openFight.ok) failures += 1

      const held = (await holdFirstCard(page))
        ? await page.evaluate(measureHeldCard)
        : { ok: false, reason: 'No playable card in the opening hand' }
      await page.screenshot({
        path: join(shots, vp.name + '-held-card.png'),
        animations: 'disabled',
      })
      console.log(vp.name + '-held-card: ' + JSON.stringify(held))
      if (!held.ok) failures += 1
      const heldFight = await page.evaluate(measureFightHitTarget)
      console.log(vp.name + '-held-card-fight: ' + JSON.stringify(heldFight))
      if (!heldFight.ok) failures += 1
    } catch (error) {
      failures += 1
      console.error(vp.name + ': Clash flow failed: ' + String(error))
      await page
        .screenshot({ path: join(shots, vp.name + '-failed.png') })
        .catch(() => {})
    } finally {
      await context.close()
    }
  }

  // Result controls: one finished match, measured at every width in both
  // result states. The layout answers to container queries, so resizing the
  // finished match is the same page a player at that width would see.
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    reducedMotion: 'reduce',
    storageState: session.storageState,
    ...browserOptions.context,
  })
  const page = await context.newPage()
  await dismissSiteDialogs(page)
  try {
    await openGatedRoute(
      page,
      base + '/play/slime-city',
      '[data-testid="slime-city-lab"]',
      true,
    )
    await page.getByTestId('slime-splash-battle').click({ timeout: 20000 })
    await page.getByTestId('slime-vs-fight-cpu').click({ timeout: 20000 })
    await page.getByTestId('clash-pass').waitFor({ timeout: 30000 })
    for (const vp of laptopViewports) {
      await page.setViewportSize({ width: vp.width, height: vp.height })
      await page.waitForTimeout(400)
      const rail = await page.evaluate(measureRail)
      await page.screenshot({
        path: join(shots, vp.name + '-rail.png'),
        animations: 'disabled',
      })
      console.log(vp.name + '-rail: ' + JSON.stringify(rail))
      if (!rail.ok) failures += 1
      const held = (await holdFirstCard(page))
        ? await page.evaluate(measureHeldCard)
        : { ok: false, reason: 'No playable card in the opening hand' }
      console.log(vp.name + '-held-card: ' + JSON.stringify(held))
      if (!held.ok) failures += 1
      // Put the card back so the next size starts from the same hand.
      await page
        .locator('[data-testid^="clash-hand-"][aria-pressed="true"]')
        .first()
        .click()
        .catch(() => {})
    }
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.waitForTimeout(300)
    await playMatch(page, clickActivate, 60)
    // The reward report rises a beat after the final blow.
    const seeBoard = page.getByTestId('slime-match-report-close')
    await seeBoard.first().waitFor({ state: 'visible', timeout: 15000 })
    for (const state of ['report', 'board']) {
      if (state === 'board') {
        await seeBoard.first().click()
        await page.getByTestId('clash-show-report').waitFor({ timeout: 10000 })
      }
      for (const vp of viewports) {
        await page.setViewportSize({ width: vp.width, height: vp.height })
        await page.waitForTimeout(400)
        const result = await page.evaluate(measureResultControls)
        const caseName = vp.name + '-result-' + state
        await page.screenshot({
          path: join(shots, caseName + '.png'),
          animations: 'disabled',
        })
        console.log(caseName + ': ' + JSON.stringify(result))
        if (!result.ok) failures += 1
      }
    }
  } catch (error) {
    failures += 1
    console.error('result controls: Clash flow failed: ' + String(error))
    await page
      .screenshot({ path: join(shots, 'result-failed.png') })
      .catch(() => {})
  } finally {
    await context.close()
  }
} finally {
  await browser.close()
}

if (failures) {
  console.error('Clash control layout: ' + failures + ' failed case(s)')
  process.exitCode = 1
} else {
  console.log(
    'Clash control layout: 390, 768, 1440, TAP, held card, laptop rail and ' +
      'result controls passed',
  )
}
