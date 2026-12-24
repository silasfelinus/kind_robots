// This page's line to WizBattle's matches on the room service
// (apps/room-service/wiz-hall.ts): which are open, the one this visitor is in,
// and what goes on in it. Calling, signing in and calling again is liveLink.ts.
import { RULES, parseWizTell } from '../rules/wire'
import type {
  TableCard,
  TableView,
  WizRefusal,
  WizSend,
  WizTell,
} from '../rules/wire'
import type { StepsOut } from '../rules/mirror'
import { LiveLink } from './liveLink'
import type { LinkState } from './liveLink'

export type WizLinkState = LinkState
export class WizLink extends LiveLink<WizSend | StepsOut, WizTell> {
  tables: TableCard[] = []
  table: TableView | null = null
  /** Why the last thing asked for did not happen, until something else is asked for. */
  refusal: WizRefusal | null = null
  /** A match begins, or this page is put back into one. */
  onMatch: (match: Extract<WizTell, { type: 'match' }>) => void = () => {}
  onSee: (seen: Extract<WizTell, { type: 'see' }>) => void = () => {}
  /** No longer at any table. */
  onGone: () => void = () => {}
  private seated = false
  constructor() {
    super({ path: '/wizbattle/live', rules: RULES, key: 'wizbattle.page' })
  }
  protected parse(value: unknown) {
    return parseWizTell(value)
  }
  protected override calls() {
    this.seated = false
  }
  protected gone() {
    this.tables = []
    this.refusal = null
    this.stood()
  }
  private stood() {
    if (!this.table) return
    this.table = null
    this.onGone()
  }
  protected hear(message: WizTell) {
    if (message.type === 'see') {
      this.onSee(message)
      return
    }
    if (message.type === 'hall') {
      // The first word of every call. What is about this page's own table, if it still has one, comes before it.
      if (this.up() && !this.seated) this.stood()
      this.tables = message.tables
    } else if (message.type === 'table') {
      this.seated = !!message.table
      this.refusal = null
      if (message.table) this.table = message.table
      else this.stood()
    } else if (message.type === 'no') this.refusal = message.why
    else this.onMatch(message)
  }
  override say(message: WizSend | StepsOut): boolean {
    const said = super.say(message)
    if (said && message.type !== 'in') this.refusal = null
    return said
  }
}
