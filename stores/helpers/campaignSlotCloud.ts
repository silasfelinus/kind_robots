import { MAX_SAVE_BYTES, serializedSaveBytes } from '../../utils/arcade/saves'
import {
  isCampaignCloudKey,
  isRainbowFlightProgressKey,
  masteryGameForKey,
} from '../../utils/arcade/campaignCloudKeys'
import { unionMasteryCloud } from '../../utils/arcade/mastery'
import {
  CHESSWEEPER_PROFILE,
  CHESSWEEPER_CAMPAIGN,
  mergeChessweeperArchive,
} from '../../utils/chessweeper/accountSave'

export type SlotCopy = { save: unknown; updatedAt: string; revision: number }
type LocalCopy = {
  save: unknown
  updatedAt: string
  dirty: boolean
  baseRevision?: number | null
}
export type CampaignSlotConflict = {
  device: unknown
  account: SlotCopy | null
}
export type CampaignConflictChoice = 'device' | 'account'
type Dependencies = {
  read(owner: string, key: string): unknown
  write(owner: string, key: string, copy: LocalCopy): void
  get(token: string, key: string): Promise<SlotCopy | null>
  put(
    token: string,
    key: string,
    save: unknown,
    expectedRevision: number | null,
  ): Promise<Omit<SlotCopy, 'save'>>
  changed(key: string, save: unknown): void
  changedConflict?(key: string, conflict: CampaignSlotConflict | null): void
  now(): number
}

function fits(save: unknown): boolean {
  const bytes = serializedSaveBytes(save)
  return bytes !== null && bytes <= MAX_SAVE_BYTES
}

function validDate(value: unknown): value is string {
  return typeof value === 'string' && Number.isFinite(Date.parse(value))
}

function validSlot(remote: SlotCopy | null): boolean {
  return (
    !remote ||
    (fits(remote.save) &&
      validDate(remote.updatedAt) &&
      Number.isSafeInteger(remote.revision) &&
      remote.revision >= 0)
  )
}

function local(raw: unknown): LocalCopy | null {
  if (!raw || typeof raw !== 'object') return null
  const copy = raw as LocalCopy
  return fits(copy.save) &&
    validDate(copy.updatedAt) &&
    typeof copy.dirty === 'boolean'
    ? {
        ...copy,
        baseRevision:
          copy.baseRevision === null ||
          (typeof copy.baseRevision === 'number' &&
            Number.isSafeInteger(copy.baseRevision) &&
            copy.baseRevision >= 0)
            ? copy.baseRevision
            : undefined,
      }
    : null
}

function same(a: unknown, b: unknown): boolean {
  return JSON.stringify(a) === JSON.stringify(b)
}

/** Per-owner, per-slot serialization; null is an explicit deletion, not a missing row. */
export class CampaignSlotCloud {
  private owner: string | null = null
  private epoch = 0
  private slots = new Map<string, LocalCopy>()
  private jobs = new Map<string, Promise<void>>()
  private conflicts = new Map<string, CampaignSlotConflict>()

  constructor(private readonly deps: Dependencies) {}

  select(owner: string) {
    if (owner === this.owner) return
    this.owner = owner
    this.epoch++
    this.slots.clear()
    this.jobs.clear()
    this.conflicts.clear()
  }

  load(owner: string, key: string, legacy?: unknown): unknown {
    if (owner !== this.owner || !isCampaignCloudKey(key)) return undefined
    if (!this.slots.has(key)) {
      const cached = local(this.deps.read(owner, key))
      // Old unscoped device saves remain guest saves. Never expose them to a different account.
      const copy =
        cached ??
        (owner === 'guest' && legacy != null && fits(legacy)
          ? { save: legacy, updatedAt: new Date(0).toISOString(), dirty: true }
          : null)
      if (copy) {
        this.slots.set(key, copy)
        this.deps.write(owner, key, copy)
      }
    }
    return this.slots.get(key)?.save ?? undefined
  }

  record(owner: string, token: string | null, key: string, save: unknown) {
    if (owner !== this.owner || !isCampaignCloudKey(key) || !fits(save)) return
    const prior = this.slots.get(key)
    if (prior && same(prior.save, save)) return
    const updatedAt = new Date(
      Math.max(this.deps.now(), prior ? Date.parse(prior.updatedAt) + 1 : 0),
    ).toISOString()
    this.set(owner, key, {
      save,
      updatedAt,
      dirty: true,
      baseRevision: prior?.baseRevision,
    })
    void this.sync(owner, token, key)
  }

  private set(owner: string, key: string, copy: LocalCopy) {
    this.slots.set(key, copy)
    this.deps.write(owner, key, copy)
    this.deps.changed(key, copy.save)
  }

  private setConflict(key: string, conflict: CampaignSlotConflict | null) {
    if (conflict) this.conflicts.set(key, conflict)
    else if (!this.conflicts.delete(key)) return
    this.deps.changedConflict?.(key, conflict)
  }

  async resolve(
    owner: string,
    token: string | null,
    key: string,
    choice: CampaignConflictChoice,
    expectedRevision: number | null,
  ): Promise<boolean> {
    if (owner !== this.owner || owner === 'guest' || !token) return false
    const epoch = this.epoch
    await this.jobs.get(key)
    const shown = this.conflicts.get(key)
    const device = this.slots.get(key)
    if (
      epoch !== this.epoch ||
      !shown ||
      !device?.dirty ||
      (shown.account?.revision ?? null) !== expectedRevision
    )
      return false
    try {
      const latest = await this.deps.get(token, key)
      if (epoch !== this.epoch || this.slots.get(key) !== device) return false
      if (
        !validSlot(latest) ||
        (latest?.revision ?? null) !== expectedRevision ||
        !same(latest?.save, shown.account?.save)
      ) {
        await this.sync(owner, token, key)
        return false
      }
      if (choice === 'account') {
        this.set(owner, key, {
          save: latest?.save ?? null,
          updatedAt:
            latest?.updatedAt ?? new Date(this.deps.now()).toISOString(),
          dirty: false,
          baseRevision: expectedRevision,
        })
        this.setConflict(key, null)
        return true
      }
      this.set(owner, key, { ...device, baseRevision: expectedRevision })
      await this.sync(owner, token, key)
      return epoch === this.epoch && this.slots.get(key)?.dirty === false
    } catch {
      return false
    }
  }

  async sync(owner: string, token: string | null, key: string) {
    if (
      owner !== this.owner ||
      owner === 'guest' ||
      !token ||
      !isCampaignCloudKey(key)
    )
      return
    const active = this.jobs.get(key)
    if (active) return active
    const epoch = this.epoch
    const work = this.reconcile(owner, epoch, token, key)
    this.jobs.set(key, work)
    try {
      await work
    } finally {
      if (epoch === this.epoch) this.jobs.delete(key)
    }
  }

  private async reconcile(
    owner: string,
    epoch: number,
    token: string,
    key: string,
  ) {
    try {
      for (let attempt = 0; attempt < 5; attempt++) {
        if (epoch !== this.epoch) return
        const remote = await this.deps.get(token, key)
        if (epoch !== this.epoch) return
        if (!validSlot(remote)) throw new Error('Invalid account slot')
        let device = this.slots.get(key)
        const protectFlight = isRainbowFlightProgressKey(key)
        if (protectFlight && device?.dirty) {
          const changed = remote
            ? device.baseRevision !== remote.revision &&
              !same(remote.save, device.save)
            : typeof device.baseRevision === 'number'
          if (changed) {
            this.setConflict(key, { account: remote, device: device.save })
            return
          }
        }
        this.setConflict(key, null)
        const chessArchive =
          key === CHESSWEEPER_PROFILE || key === CHESSWEEPER_CAMPAIGN
        const permanent = masteryGameForKey(key) !== null || chessArchive
        if (permanent && remote && device) {
          const remoteNewer =
            !device.dirty ||
            Date.parse(remote.updatedAt) >= Date.parse(device.updatedAt)
          const merged = chessArchive
            ? mergeChessweeperArchive(
                key,
                remoteNewer ? device.save : remote.save,
                remoteNewer ? remote.save : device.save,
              )
            : unionMasteryCloud(remote.save, device.save)
          if (!merged || !fits(merged))
            throw new Error('Invalid or oversized permanent record union')
          if (same(remote.save, merged)) {
            this.set(owner, key, {
              save: merged,
              updatedAt: remote.updatedAt,
              dirty: false,
            })
            return
          }
          if (!same(device.save, merged)) {
            this.set(owner, key, {
              save: merged,
              updatedAt: device.updatedAt,
              dirty: true,
            })
            device = this.slots.get(key)
          }
        }
        if (
          remote &&
          (!permanent || !device) &&
          (!device ||
            !device.dirty ||
            (!protectFlight &&
              Date.parse(remote.updatedAt) >= Date.parse(device.updatedAt)))
        ) {
          this.set(owner, key, {
            save: remote.save,
            updatedAt: remote.updatedAt,
            dirty: false,
            ...(protectFlight ? { baseRevision: remote.revision } : {}),
          })
          return
        }
        if (!device) return
        if (remote && same(remote.save, device.save)) {
          this.set(owner, key, {
            ...device,
            updatedAt: remote.updatedAt,
            dirty: false,
            ...(protectFlight ? { baseRevision: remote.revision } : {}),
          })
          return
        }
        try {
          const ack = await this.deps.put(
            token,
            key,
            device.save,
            remote?.revision ?? null,
          )
          if (epoch !== this.epoch) return
          if (
            !validDate(ack.updatedAt) ||
            !Number.isSafeInteger(ack.revision) ||
            ack.revision < 0
          )
            throw new Error('Invalid account slot acknowledgment')
          // A local edit during upload must remain dirty and win over this older acknowledgment.
          const latest = this.slots.get(key)
          if (latest === device) {
            this.set(owner, key, {
              ...device,
              updatedAt: ack.updatedAt,
              dirty: false,
              ...(protectFlight ? { baseRevision: ack.revision } : {}),
            })
            return
          }
          if (latest)
            this.set(owner, key, {
              ...latest,
              updatedAt: new Date(
                Math.max(
                  Date.parse(latest.updatedAt),
                  Date.parse(ack.updatedAt) + 1,
                ),
              ).toISOString(),
              dirty: true,
              ...(protectFlight ? { baseRevision: ack.revision } : {}),
            })
        } catch (error) {
          const response = error as { status?: number; statusCode?: number }
          if (response.status !== 409 && response.statusCode !== 409)
            throw error
        }
      }
    } catch {
      // Keep the last device copy, including a pending erase, for reconnect or cabinet boot.
    }
  }
}
