import assert from 'node:assert/strict'
import { build } from 'esbuild'
const replacement = {
  h3: 'export const defineEventHandler = f => f; export const createError = e => e; export const setResponseHeader = (e,k,v) => e.headers[k]=v;',
  '~/server/utils/authGuard':
    'export async function requireAdminApiUser(e){if(!e.session)throw {statusCode:401};return e.session}',
  '~/server/utils/error':
    'export const errorHandler = err => ({success:false,statusCode:err.statusCode})',
}
const result = await build({
  stdin: {
    contents:
      "export { default } from './server/api/animator-studio/animation-catalog.get.ts'",
    resolveDir: process.cwd(),
  },
  write: false,
  bundle: true,
  platform: 'node',
  format: 'esm',
  plugins: [
    {
      name: 'proof',
      setup(b) {
        b.onResolve({ filter: /.*/ }, (x) =>
          replacement[x.path]
            ? { path: x.path, namespace: 'fixture' }
            : /^~\//.test(x.path)
              ? b.resolve('./' + x.path.slice(2), {
                  resolveDir: process.cwd(),
                  kind: x.kind,
                })
              : undefined,
        )
        b.onLoad({ filter: /.*/, namespace: 'fixture' }, (x) => ({
          contents: replacement[x.path],
        }))
      },
    },
  ],
})
const { default: handler } = await import(
  'data:text/javascript;base64,' +
    Buffer.from(result.outputFiles[0].text).toString('base64')
)
for (const session of [
  null,
  { kind: 'api-key' },
  { kind: 'jwt', user: { isGuest: true } },
  { kind: 'jwt', user: { isRestricted: true } },
  { kind: 'jwt', user: {} },
]) {
  const event = { session, headers: {}, node: { res: {} } }
  const r = await handler(event)
  assert.equal(event.headers['Cache-Control'], 'private, no-store')
  if (
    !session ||
    session.kind !== 'jwt' ||
    session.user?.isGuest ||
    session.user?.isRestricted
  )
    assert.ok(
      !r.success && !r.data && [401, 403].includes(event.node.res.statusCode),
    )
  else
    assert.deepEqual(
      r.data.libraries.map(({ id, clips }) => [id, clips.length]),
      [
        ['quaternius-ual1-standard', 46],
        ['quaternius-ual2-standard', 43],
      ],
    )
}
console.log(
  'Motion catalog handler gated; authorized view returns the exact two source libraries',
)
