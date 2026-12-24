import {
  adminHeaders,
  bearerHeaders,
  createLoggedInTestUser,
  deleteTestUser,
  getApiEnv,
  jsonHeaders,
} from '../../support/api-auth'
import {
  encodeMakerLevel,
  newMakerLevel,
  paintMakerTile,
  type MakerLevel,
} from '../../../utils/arcade/games/savePlumberMaker'
import type {
  HostedCourse,
  OpenedCourse,
} from '../../../utils/arcade/games/savePlumberHosting'

type Answer<T> = { success: boolean; message?: string; data: T | null }
type Who = 'builder' | 'player' | 'guest' | 'admin'
type CourseList = { released: boolean; more: boolean; courses: HostedCourse[] }

/** A flat course: holding right for this long reaches the finish and stops. */
const HEROINE = 11
const CLEAR_REPLAY = 'CLgC'

describe('Save the Plumber player courses', () => {
  const stamp = Date.now().toString(36)
  const flat: MakerLevel = { ...newMakerLevel(), title: `Flat ${stamp}` }
  const walled = {
    ...paintMakerTile(paintMakerTile(flat, 30, 21, 'B'), 30, 20, 'B'),
    title: `Walled ${stamp}`,
  }
  const tokens: Partial<Record<Who, string>> = {}
  const ids: number[] = []
  let apiBase = ''
  let adminToken = ''
  let code = ''
  let released = false

  const call = <T>(
    who: Who,
    method: 'GET' | 'POST' | 'PATCH' | 'DELETE',
    path = '',
    body?: object,
  ) =>
    cy.request<Answer<T>>({
      method,
      url: `${apiBase}/plumber-courses${path}`,
      headers:
        who === 'guest'
          ? jsonHeaders()
          : who === 'admin'
            ? adminHeaders(adminToken)
            : bearerHeaders(tokens[who]!),
      ...(body ? { body } : {}),
      failOnStatusCode: false,
      timeout: 60_000,
    })
  const answers = <T>(
    who: Who,
    status: number,
    method: 'GET' | 'POST' | 'PATCH' | 'DELETE',
    path = '',
    body?: object,
  ) =>
    call<T>(who, method, path, body).then((response) => {
      expect(
        response.status,
        `${who} ${method} ${path} ${response.body.message ?? ''}`,
      ).to.eq(status)
      return cy.wrap(response.body.data as T, { log: false })
    })

  before(() => {
    getApiEnv()
      .then((env) => {
        apiBase = env.apiBase
        adminToken = env.adminToken
        return createLoggedInTestUser()
      })
      .then((user) => {
        tokens.builder = user.token
        ids.push(user.id)
        return createLoggedInTestUser({ role: 'second' })
      })
      .then((user) => {
        tokens.player = user.token
        ids.push(user.id)
      })
  })
  after(() => {
    if (code) call('builder', 'DELETE', '/' + code)
    for (const id of ids) deleteTestUser(apiBase, adminToken, id)
  })

  it('keeps guests from saving and refuses levels that are not levels', () => {
    const level = encodeMakerLevel(flat)
    answers('guest', 401, 'POST', '', { level })
    answers('guest', 401, 'GET', '?scope=mine')
    answers('builder', 400, 'POST', '', { level: 'not-a-course' })
    answers('builder', 400, 'POST', '', { level, tags: ['made-up'] })
  })

  it('saves a course privately, to its builder alone', () => {
    answers<OpenedCourse>('builder', 200, 'POST', '', {
      level: encodeMakerLevel(flat),
      summary: 'A test course.',
      tags: ['gentle'],
    }).then((course) => {
      code = course.code
      expect(code).to.match(/^[a-z0-9]{8}$/)
      expect(course.version).to.eq(1)
      expect(course.published).to.eq(false)
      expect(course.level).to.eq(encodeMakerLevel(flat))
      answers('guest', 404, 'GET', '/' + code)
      answers('player', 404, 'GET', '/' + code)
      answers('player', 404, 'PATCH', '/' + code, { summary: 'Mine now' })
      answers('player', 404, 'POST', `/${code}/fork`, {})
      answers('player', 404, 'DELETE', '/' + code)
    })
  })

  it('publishes only on a clear the server has watched', () => {
    const publish = (body: object) => ({ publish: true, ...body })
    answers('builder', 422, 'POST', `/${code}/publish`, publish({}))
    answers(
      'builder',
      422,
      'POST',
      `/${code}/publish`,
      publish({ heroine: HEROINE, replay: 'EAo=' }),
    )
    answers<OpenedCourse>(
      'builder',
      200,
      'POST',
      `/${code}/publish`,
      publish({ heroine: HEROINE, replay: CLEAR_REPLAY }),
    ).then((course) => {
      expect(course.published).to.eq(true)
      expect(course.proven).to.eq(true)
    })
  })

  it('shows a published course to others only once courses are released', () => {
    answers<CourseList>('player', 200, 'GET', `?q=${stamp}`).then((list) => {
      released = list.released
      expect(list.courses.map((course) => course.code)).to.deep.eq(
        released ? [code] : [],
      )
      answers('player', released ? 200 : 404, 'GET', '/' + code)
      answers('guest', released ? 200 : 404, 'GET', '/' + code)
    })
    answers<CourseList>('builder', 200, 'GET', `?q=${code}`).then((list) =>
      expect(list.courses).to.have.length(1),
    )
  })

  it('counts runs and checked clears by other players', function () {
    if (!released) return this.skip()
    const plays = `/${code}/plays`
    answers('guest', 401, 'POST', plays, { version: 1 })
    answers('player', 200, 'POST', plays, { version: 1 })
    answers('player', 422, 'POST', plays, {
      version: 1,
      heroine: HEROINE,
      replay: 'EAo=',
    })
    answers('player', 200, 'POST', plays, {
      version: 1,
      heroine: HEROINE,
      replay: CLEAR_REPLAY,
    })
    answers<OpenedCourse>('player', 200, 'GET', '/' + code).then((course) => {
      expect([course.attempts, course.clears]).to.deep.eq([1, 1])
      expect(course.cleared).to.eq(true)
    })
    answers<CourseList>('player', 200, 'GET', `?q=${stamp}&uncleared=1`).then(
      (list) => expect(list.courses).to.have.length(0),
    )
  })

  it('takes reports to a moderator, who can take a course down', function () {
    answers('builder', 403, 'GET', '/reports')
    answers('builder', 403, 'POST', `/${code}/moderate`, { action: 'remove' })
    if (released) {
      answers('player', 400, 'POST', `/${code}/reports`, { reason: 'nope' })
      answers('player', 200, 'POST', `/${code}/reports`, {
        reason: 'unfair',
        detail: stamp,
      })
      answers<{ detail: string }[]>('admin', 200, 'GET', '/reports').then(
        (open) => expect(open.map((report) => report.detail)).to.include(stamp),
      )
    }
    answers('admin', 200, 'POST', `/${code}/moderate`, {
      action: 'remove',
      note: 'Test removal',
    })
    answers('player', 404, 'GET', '/' + code)
    answers('builder', 403, 'POST', `/${code}/publish`, { publish: true })
    answers<OpenedCourse>('builder', 200, 'GET', '/' + code).then((course) =>
      expect(course.removedNote).to.eq('Test removal'),
    )
    answers('admin', 200, 'POST', `/${code}/moderate`, { action: 'restore' })
  })

  it('makes a new private version of an edited course and keeps the old', () => {
    const level = encodeMakerLevel(walled)
    answers('builder', 409, 'PATCH', '/' + code, { level, from: 7 })
    answers<OpenedCourse>('builder', 200, 'PATCH', '/' + code, {
      level,
      from: 1,
    }).then((course) => {
      expect([course.version, course.published, course.proven]).to.deep.eq([
        2,
        false,
        false,
      ])
    })
    answers('builder', 422, 'POST', `/${code}/publish`, {
      publish: true,
      heroine: HEROINE,
      replay: CLEAR_REPLAY,
    })
    answers<OpenedCourse>('builder', 200, 'GET', `/${code}?version=1`).then(
      (course) => expect(course.level).to.eq(encodeMakerLevel(flat)),
    )
  })

  it('copies and deletes courses', () => {
    answers<OpenedCourse>('builder', 200, 'POST', `/${code}/fork`, {}).then(
      (copy) => {
        expect(copy.code).to.not.eq(code)
        expect(copy.forkedFrom?.code).to.eq(code)
        answers('builder', 200, 'DELETE', '/' + copy.code)
        answers('builder', 404, 'GET', '/' + copy.code)
      },
    )
    answers('builder', 200, 'DELETE', '/' + code).then(() => {
      code = ''
    })
  })
})
