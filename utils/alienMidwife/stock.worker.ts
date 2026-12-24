// Models the whole ward away from the page. Nothing is fetched and nothing is sent.
import { LIGHT, makeAll } from './stock'
import { roughly } from './mold'

const scope = globalThis as unknown as {
  name?: string
  postMessage(message: unknown, transfer: Transferable[]): void
}
// Whoever hires it by this name wants the lighter ward.
if (scope.name === 'light') roughly(LIGHT)
makeAll((name, mesh, buffers) => scope.postMessage({ name, mesh }, buffers))
