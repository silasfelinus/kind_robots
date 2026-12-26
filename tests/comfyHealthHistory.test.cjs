const assert = require('node:assert/strict'),
  fs = require('node:fs'),
  vm = require('node:vm')
const { test } = require('node:test')
const ts = require('typescript'),
  vue = require('@vue/compiler-sfc')
const entries = []
const add = (serverId, source, ok, hours, latencyMs) =>
  entries.push({
    id: entries.length + 1,
    serverId,
    source,
    ok,
    checkedAt: new Date(Date.now() - hours * 3600000),
    latencyMs,
  })
for (let i = 0; i < 80; i++) add(1, 'browser', false, 0.12, 2000)
add(1, 'server', false, 0.15, 2000)
add(1, 'relay', true, 0.08, 300)
add(1, 'relay', false, 5, 2100)
add(1, 'relay', true, 9, 600)
add(2, 'relay', true, 7, 120)
add(2, 'browser', true, 0.08, 120)
add(3, 'browser', true, 0.1, 80)
const pick = (where) =>
  entries.filter((e) =>
    Object.entries(where).every(([k, v]) =>
      k === 'checkedAt' ? e[k] >= v.gte : e[k] === v,
    ),
  )
const db = {
  server: {
    findMany: async () =>
      [1, 2, 3].map((id) => ({
        id,
        title: 'test ' + id,
        serverType: id < 3 ? 'COMFY' : 'A1111',
      })),
  },
  serverHealthCheck: {
    findFirst: async ({ where }) => pick(where)[0] ?? null,
    count: async ({ where }) => pick(where).length,
    findMany: async ({ where, take }) =>
      pick(where)
        .sort((a, b) => b.checkedAt - a.checkedAt)
        .slice(0, take),
  },
}
const file = 'server/api/server/uptime.get.ts'
const out = ts.transpileModule(fs.readFileSync(file, 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, esModuleInterop: true },
})
const m = { exports: {} }
vm.runInNewContext(out.outputText, {
  exports: m.exports,
  require(n) {
    if (n === 'h3')
      return { defineEventHandler: (x) => x, getQuery: (e) => e.query }
    if (n.endsWith('/prisma')) return db
    if (n.endsWith('/error'))
      return { errorHandler: (e) => ({ statusCode: 403, message: e.message }) }
    if (n.endsWith('/authGuard'))
      return {
        requireAdminApiUser: async (e) => {
          if (!e.admin) throw Error('admin only')
        },
      }
    if (n.endsWith('/serverUptimeScope'))
      return { getUptimeDefaultServerTypes: () => ['COMFY', 'A1111'] }
    throw Error(n)
  },
})
test('Comfy history uses relay reports and distinguishes no data from outage', async () => {
  const event = {
    admin: true,
    query: { window: 6, samples: 1 },
    node: { res: {} },
  }
  let r = await m.exports.default(event)
  assert.equal(r.success, true)
  let [a, b, c] = r.data.servers
  assert.equal(a.reportSource, 'relay')
  assert.equal(a.uptimePct, 50)
  assert.equal(a.sampleCount, 2)
  assert.equal(a.samples.length, 1)
  assert.equal(a.avgLatencyMs, 300)
  assert.equal(b.uptimePct, null)
  assert.equal(b.sampleCount, 0)
  assert.equal(c.reportSource, 'all')
  assert.equal(c.uptimePct, 100)
  event.query.window = 168
  r = await m.exports.default(event)
  assert.equal(r.data.servers[0].sampleCount, 3)
  assert.equal(r.data.servers[0].uptimePct, 66.7)
  event.admin = false
  assert.equal((await m.exports.default(event)).statusCode, 403)
  const source = fs.readFileSync(
    'components/art/artjob-queue-browser.vue',
    'utf8',
  )
  const parsed = vue.parse(source)
  assert.equal(parsed.errors.length, 0)
  const result = vue.compileTemplate({
    id: 'health-test',
    filename: 'artjob-queue-browser.vue',
    source: parsed.descriptor.template.content,
  })
  assert.equal(result.errors.length, 0)
  assert.match(source, /Bars show the latest/)
  assert.match(source, /No checks in this window/)
})
