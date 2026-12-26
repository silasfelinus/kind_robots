const assert = require('node:assert/strict')
const { readFileSync, existsSync } = require('node:fs')
const { test } = require('node:test')
const Vue = require('vue')
const { renderToString } = require('vue/server-renderer')
const { parse, compileTemplate } = require('@vue/compiler-sfc')

test('Studio launcher is discoverable to admins and gives no guest launch action', async () => {
  const filename = 'pages/admin/resonance-studio.vue'
  const { descriptor, errors } = parse(readFileSync(filename, 'utf8'), {
    filename,
  })
  assert.deepEqual(errors, [])
  const template = compileTemplate({
    filename,
    id: 'studio-launcher',
    source: descriptor.template.content,
    compilerOptions: { mode: 'function' },
  })
  assert.deepEqual(template.errors, [])
  const render = new Function('Vue', template.code)(Vue)
  const simulate = (ready, isAdmin) =>
    renderToString(
      Vue.createSSRApp({
        setup: () => ({ ready, user: { isAdmin } }),
        components: {
          'header-page-bar': {
            render() {
              return this.$slots.default?.()
            },
          },
        },
        render,
      }),
    )
  const admin = await simulate(true, true)
  assert.match(admin, /href="https:\/\/holodeck\.kindrobots\.org\/\?studio=1"/)
  assert.match(await simulate(true, false), /for administrators/)
  assert.doesNotMatch(await simulate(true, false), /studio=1/)
  assert.doesNotMatch(await simulate(false, true), /studio=1/)
  assert.match(
    readFileSync('content/channels/admin/resonance-studio.md', 'utf8'),
    /^requiredRole: ADMIN$/m,
  )
  assert.ok(existsSync('public/holodeck-worlds/abyssal.webp'))
})
