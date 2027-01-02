// /scripts/prisma-migrate-deploy.mjs
import { X509Certificate } from 'node:crypto'
import { realpathSync } from 'node:fs'
import { writeFile, unlink } from 'node:fs/promises'
import path from 'node:path'
import { spawn } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import mariadb from 'mariadb'
import { repairKnownFailedMigrations } from './repair-known-prisma-migrations.mjs'
import { repairStorybookEndingDeckMigration } from './repair-storybook-ending-deck-migration.mjs'
import { withConnectionRetry } from './db-connection-retry.mjs'

const caFilePath = '/tmp/kindrobots-proxysql-ca.pem'

function resolveMigrationDatabaseUrl() {
  // Production migration execution must use the explicitly elevated migration
  // credential. DATABASE_URL belongs to the normal application/coding-agent lane
  // and is intentionally not accepted here.
  //
  // Strip surrounding quotes, for the same reason prisma.config.ts strips them
  // from SHADOW_DATABASE_URL: `import 'dotenv/config'` and docker compose's
  // `env_file:` both unquote values as they read them, but `docker run
  // --env-file` does NOT, because it is not a shell parser. So a perfectly
  // ordinary MIGRATION_DATABASE_URL="mysql://..." line in .env reaches this
  // script with the double quote as part of the value, and the failure lands
  // several steps later as an opaque
  //
  //   TypeError [ERR_INVALID_URL]: Invalid URL ... input: '"mysql:/
  //
  // from `new URL(databaseUrl)` further down -- after the CA has already loaded
  // and printed, which makes it read like a certificate problem rather than a
  // quoting one (2026-08-25: this blocked a production migration on Alexandria).
  // The runbook's documented invocation passes the credential from the shell via
  // `-e MIGRATION_DATABASE_URL`, where it is already unquoted; this is the
  // fallback path when it comes from --env-file instead.
  const databaseUrl = process.env.MIGRATION_DATABASE_URL?.trim().replace(
    /^(["'])(.*)\1$/,
    '$2',
  )

  if (!databaseUrl) {
    throw new Error(
      'MIGRATION_DATABASE_URL is required for migration execution; DATABASE_URL is intentionally not accepted.',
    )
  }

  // The credential boundary has to check the ACCOUNT, not just the variable name.
  //
  // Refusing DATABASE_URL above only stops someone passing the wrong VARIABLE. It
  // does nothing about the wrong VALUE, and on 2026-08-25 that is exactly what
  // production had: .env line 103 defined MIGRATION_DATABASE_URL pointing at
  // `kindrobot`, the ordinary application account, not `kindrobot_migrate`. Every
  // check in this repo passed, because every check looked at the name. The boundary
  // was not merely bypassed, it was inverted -- schema writes would have run as the
  // web process's own user, which is the precise thing the two-lane design exists
  // to prevent.
  //
  // Comparing the two URLs' usernames catches it without hardcoding an account
  // name, so this keeps working if the lanes are ever renamed. DATABASE_URL is
  // normally present here because the migrate container is given --env-file .env
  // (compose passes it too); when it is absent there is nothing to compare and the
  // check is skipped rather than guessed at.
  const appUrlRaw = process.env.DATABASE_URL?.trim().replace(
    /^(["'])(.*)\1$/,
    '$2',
  )
  if (appUrlRaw) {
    let migrateUser
    let appUser
    try {
      migrateUser = new URL(databaseUrl).username
      appUser = new URL(appUrlRaw).username
    } catch {
      // A malformed URL is diagnosed further down with better context; do not
      // pre-empt it with a confusing message from this check.
      migrateUser = undefined
    }
    if (migrateUser && appUser && migrateUser === appUser) {
      throw new Error(
        `MIGRATION_DATABASE_URL and DATABASE_URL are the same database account ` +
          `('${migrateUser}'). Schema changes must run as the elevated migration ` +
          `account, not the application account -- see ` +
          `docs/runbooks/migration-credential-boundary.md. Regenerate the handoff ` +
          `file with scripts/provision-migrate-db-lane.sh --apply and source it, ` +
          `rather than pointing MIGRATION_DATABASE_URL at the app credential.`,
      )
    }
  }

  return databaseUrl
}

export function stripMatchedQuotes(value) {
  return value.trim().replace(/^(["'])([\s\S]*)\1$/, '$2')
}

export function readDatabaseSslCa() {
  const encodedRaw = process.env.DATABASE_SSL_CA_BASE64
  const encoded = encodedRaw
    ? stripMatchedQuotes(encodedRaw).replace(/\s+/g, '')
    : undefined
  if (encoded) {
    const decoded = Buffer.from(encoded, 'base64').toString('utf8').trim()
    if (!decoded.includes('BEGIN CERTIFICATE')) {
      throw new Error(
        'DATABASE_SSL_CA_BASE64 does not decode to a PEM certificate',
      )
    }
    return decoded
  }

  const plainRaw = process.env.DATABASE_SSL_CA
  const plain = plainRaw
    ? stripMatchedQuotes(plainRaw).replace(/\\n/g, '\n').trim()
    : undefined
  return plain || undefined
}

function runPrismaCommand(url, args) {
  const prismaBinary = path.resolve('node_modules/.bin/prisma')

  return new Promise((resolve, reject) => {
    const child = spawn(prismaBinary, args, {
      stdio: 'inherit',
      env: {
        ...process.env,
        // Force both variables to the SSL-augmented elevated URL. The child
        // process remains in the elevated migration lane even when Prisma reads
        // datasource configuration through prisma.config.ts.
        DATABASE_URL: url,
        MIGRATION_DATABASE_URL: url,
      },
    })

    child.once('error', reject)
    child.once('exit', (code, signal) => {
      if (code === 0) {
        resolve()
        return
      }

      reject(
        new Error(
          signal
            ? `prisma ${args.join(' ')} terminated by ${signal}`
            : `prisma ${args.join(' ')} exited with code ${code ?? 'unknown'}`,
        ),
      )
    })
  })
}

function runPrismaMigrate(url) {
  return runPrismaCommand(url, ['migrate', 'deploy'])
}

async function createTlsConnection(parsedUrl, sslCa) {
  const connection = await mariadb.createConnection({
    host: parsedUrl.hostname,
    port: Number.parseInt(parsedUrl.port || '3306', 10),
    user: decodeURIComponent(parsedUrl.username),
    password: decodeURIComponent(parsedUrl.password),
    database: decodeURIComponent(parsedUrl.pathname.replace(/^\/+/, '')),
    connectTimeout: 5_000,
    ssl: {
      ca: sslCa,
      rejectUnauthorized: true,
    },
  })

  await connection.query('SELECT 1 AS tls_connection_ok')
  console.log(
    '[database] Verified TLS connection to ProxySQL before migration.',
  )
  return connection
}

async function main() {
  const databaseUrl = resolveMigrationDatabaseUrl()
  const sslCa = readDatabaseSslCa()

  if (!sslCa) {
    console.warn(
      '[database] No custom CA configured; running Prisma Migrate with MIGRATION_DATABASE_URL unchanged.',
    )
    await runPrismaMigrate(databaseUrl)
    return
  }

  let certificate
  try {
    certificate = new X509Certificate(sslCa)
  } catch (error) {
    throw new Error('Configured database CA is not a valid X.509 certificate', {
      cause: error,
    })
  }

  console.log(
    `[database] Loaded ProxySQL CA subject=${certificate.subject} fingerprint=${certificate.fingerprint256} validTo=${certificate.validTo}`,
  )

  await writeFile(caFilePath, `${sslCa}\n`, { mode: 0o600 })

  try {
    const parsedUrl = new URL(databaseUrl)
    parsedUrl.searchParams.set('sslcert', caFilePath)
    parsedUrl.searchParams.set('sslaccept', 'strict')
    const prismaUrl = parsedUrl.toString()

    // The repairs run short sequences of idempotent, existence-guarded
    // statements against ProxySQL, which can drop the connection mid-sequence
    // (SQLState 08S01, "socket has unexpectedly been closed") or briefly refuse
    // a new session while the shared user is at max_user_connections. Reconnect
    // and re-run on connection-level failures instead of failing the whole
    // production deploy. Each repair verifies its final state before changing
    // Prisma migration bookkeeping.
    await withConnectionRetry(
      async () => {
        let connection
        try {
          connection = await createTlsConnection(parsedUrl, sslCa)
          await repairKnownFailedMigrations({
            connection,
            prismaUrl,
            runPrismaCommand,
          })
          await repairStorybookEndingDeckMigration({
            connection,
            prismaUrl,
            runPrismaCommand,
          })
        } finally {
          await connection?.end().catch(() => undefined)
        }
      },
      {
        attempts: 6,
        baseDelayMs: 3_000,
        onRetry: ({ attempt, attempts, error, backoff }) => {
          console.warn(
            `[database repair] Attempt ${attempt}/${attempts} hit a transient connection error (${
              error?.code || error?.sqlState || 'unknown'
            }); reconnecting in ${backoff}ms.`,
          )
        },
      },
    )

    await runPrismaMigrate(prismaUrl)
  } finally {
    await unlink(caFilePath).catch(() => undefined)
  }
}

function isMainModule() {
  if (!process.argv[1]) return false
  try {
    return (
      realpathSync(process.argv[1]) ===
      realpathSync(fileURLToPath(import.meta.url))
    )
  } catch {
    return path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)
  }
}

if (isMainModule()) {
  await main()
}
