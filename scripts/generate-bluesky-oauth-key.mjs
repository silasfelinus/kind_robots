#!/usr/bin/env node
// Make the private signing key for Connect with Bluesky.
//
// It writes one line, BLUESKY_OAUTH_PRIVATE_KEY=<private JWK>, to standard
// output, and refuses to run when standard output is a terminal, so the key
// can only go straight into a file. Append it to the Kind Robots env file:
//
//   docker run --rm --entrypoint node ghcr.io/silasfelinus/kind_robots:latest \
//     scripts/generate-bluesky-oauth-key.mjs >> /mnt/user/appdata/kind_robots/.env
//
// Run it once. A second key replaces the first and signs everyone out of
// Connect with Bluesky.
import { exportJWK, generateKeyPair } from 'jose'

if (process.stdout.isTTY) {
  process.stderr.write(
    'Refusing to print a private key to the screen. Redirect the output into the env file with >>.\n',
  )
  process.exit(1)
}

const { privateKey } = await generateKeyPair('ES256', { extractable: true })
const jwk = await exportJWK(privateKey)
const line = `\nBLUESKY_OAUTH_PRIVATE_KEY=${JSON.stringify({
  ...jwk,
  kid: 'kr-bluesky-1',
  alg: 'ES256',
  use: 'sig',
})}\n`
process.stdout.write(line)
process.stderr.write('Added BLUESKY_OAUTH_PRIVATE_KEY to the file.\n')
