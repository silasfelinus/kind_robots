import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  readDatabaseSslCa as readMigrateDatabaseSslCa,
  stripMatchedQuotes as stripMigrateMatchedQuotes,
} from '../scripts/prisma-migrate-deploy.mjs'
import {
  readDatabaseSslCa as readAdapterDatabaseSslCa,
  stripMatchedQuotes as stripAdapterMatchedQuotes,
} from '../server/utils/databaseAdapterConfig'

const SAMPLE_PEM = [
  '-----BEGIN CERTIFICATE-----',
  'MIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEA',
  '-----END CERTIFICATE-----',
].join('\n')

const SAMPLE_PEM_BASE64 = Buffer.from(SAMPLE_PEM, 'utf8').toString('base64')
const SAMPLE_PEM_ESCAPED = SAMPLE_PEM.replaceAll('\n', '\\n')

function withSslEnv(
  env: {
    DATABASE_SSL_CA_BASE64?: string
    DATABASE_SSL_CA?: string
  },
  run: () => void,
) {
  const prevBase64 = process.env.DATABASE_SSL_CA_BASE64
  const prevPlain = process.env.DATABASE_SSL_CA

  if (env.DATABASE_SSL_CA_BASE64 === undefined) {
    delete process.env.DATABASE_SSL_CA_BASE64
  } else {
    process.env.DATABASE_SSL_CA_BASE64 = env.DATABASE_SSL_CA_BASE64
  }

  if (env.DATABASE_SSL_CA === undefined) {
    delete process.env.DATABASE_SSL_CA
  } else {
    process.env.DATABASE_SSL_CA = env.DATABASE_SSL_CA
  }

  try {
    run()
  } finally {
    if (prevBase64 === undefined) {
      delete process.env.DATABASE_SSL_CA_BASE64
    } else {
      process.env.DATABASE_SSL_CA_BASE64 = prevBase64
    }

    if (prevPlain === undefined) {
      delete process.env.DATABASE_SSL_CA
    } else {
      process.env.DATABASE_SSL_CA = prevPlain
    }
  }
}

const readers = [
  {
    name: 'databaseAdapterConfig',
    read: readAdapterDatabaseSslCa,
    strip: stripAdapterMatchedQuotes,
  },
  {
    name: 'prisma-migrate-deploy',
    read: readMigrateDatabaseSslCa,
    strip: stripMigrateMatchedQuotes,
  },
] as const

test('stripMatchedQuotes handles matched and unmatched quotes', () => {
  for (const { name, strip } of readers) {
    assert.equal(strip('plain'), 'plain', name)
    assert.equal(strip('"quoted"'), 'quoted', name)
    assert.equal(strip("'single'"), 'single', name)
    assert.equal(strip('  "padded"  '), 'padded', name)
    assert.equal(strip('"line1\nline2"'), 'line1\nline2', name)
    assert.equal(strip('""'), '', name)
    assert.equal(strip("''"), '', name)
    assert.equal(strip('"unmatched'), '"unmatched', name)
    assert.equal(strip('unmatched"'), 'unmatched"', name)
    assert.equal(strip("'unmatched"), "'unmatched", name)
    assert.equal(strip("unmatched'"), "unmatched'", name)
    assert.equal(strip('"mismatched\''), '"mismatched\'', name)
    assert.equal(strip('\'mismatched"'), '\'mismatched"', name)
  }
})

test('readDatabaseSslCa decodes quoted DATABASE_SSL_CA_BASE64', () => {
  const wrappedBase64 = [
    SAMPLE_PEM_BASE64.slice(0, 16),
    SAMPLE_PEM_BASE64.slice(16),
  ].join('\n  ')
  const variants = [
    SAMPLE_PEM_BASE64,
    `"${SAMPLE_PEM_BASE64}"`,
    `'${SAMPLE_PEM_BASE64}'`,
    `  "${SAMPLE_PEM_BASE64}"  `,
    `" ${wrappedBase64} "`,
  ]

  for (const { name, read } of readers) {
    for (const value of variants) {
      withSslEnv({ DATABASE_SSL_CA_BASE64: value }, () => {
        assert.equal(read(), SAMPLE_PEM, `${name}: ${value}`)
      })
    }
  }
})

test('readDatabaseSslCa decodes quoted DATABASE_SSL_CA', () => {
  const validVariants = [
    SAMPLE_PEM_ESCAPED,
    `"${SAMPLE_PEM_ESCAPED}"`,
    `'${SAMPLE_PEM_ESCAPED}'`,
    `  "${SAMPLE_PEM_ESCAPED}"  `,
    `"${SAMPLE_PEM}"`,
  ]

  for (const { name, read } of readers) {
    for (const value of validVariants) {
      withSslEnv({ DATABASE_SSL_CA: value }, () => {
        assert.equal(read(), SAMPLE_PEM, `${name}: ${value}`)
      })
    }

    withSslEnv({ DATABASE_SSL_CA: `"${SAMPLE_PEM_ESCAPED}` }, () => {
      assert.equal(read(), `"${SAMPLE_PEM}`, `${name}: unmatched leading quote`)
    })

    withSslEnv({ DATABASE_SSL_CA: `"${SAMPLE_PEM_ESCAPED}'` }, () => {
      assert.equal(
        read(),
        `"${SAMPLE_PEM}'`,
        `${name}: mismatched surrounding quotes`,
      )
    })

    withSslEnv({ DATABASE_SSL_CA_BASE64: '""', DATABASE_SSL_CA: '""' }, () => {
      assert.equal(read(), undefined, `${name}: empty quoted values`)
    })
  }
})
