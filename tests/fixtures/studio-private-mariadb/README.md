# Disposable private Studio approval fixture

Never run this against a live server. Use a new, disposable MariaDB data
directory and the synthetic schema in `schema.sql`. The test requires the
fixture marker and empty ArtJob table before making any writes. The normal
Kind Robots approval route still has no private resolver configured.

Generate a client for this fixture only:

```sh
npx prisma generate --schema tests/fixtures/studio-private-mariadb/schema.prisma
```

Use only an owner-accessible Unix socket under `/tmp` named
`studio-mariadb.sock` and set `KR_STUDIO_APPROVAL_FIXTURE_SOCKET`. On a sandbox
that does not support Unix sockets, bind the disposable server only to
`127.0.0.1` on a high port. Give its temporary `studio_fixture` account
SELECT/INSERT access to the fixture database alone. Set the port in
`KR_STUDIO_APPROVAL_FIXTURE_PORT` and a freshly generated 64-hex-character
fixture password in `KR_STUDIO_APPROVAL_FIXTURE_PASSWORD`. The fixture never
reads a production connection URL or a configurable host.

```sh
node --import tsx --test tests/studioPrivateApprovalDb.test.ts
```

Stop the temporary server after the tests. The generated fixture client and
database files are not source assets.
