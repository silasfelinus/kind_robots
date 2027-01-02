# Manual Prisma migration-diff repair (no shadow DB)

`prisma.config.ts` uses the multi-file `prisma` schema directory and refuses
`DATABASE_URL` for `prisma migrate ...` and `prisma db execute`. Export
`MIGRATION_DATABASE_URL` in your shell first (never add it to `.env`), and run
each phase separately so a failed diff or partial apply is never recorded as
applied. See [`docs/DEV-NOTES.md`](./docs/DEV-NOTES.md) and
[`docs/runbooks/migration-credential-boundary.md`](./docs/runbooks/migration-credential-boundary.md).

1. Generate and inspect `migration.sql` (stopping if the diff fails or is empty):

```bash
npx prisma migrate diff \
  --from-config-datasource \
  --to-schema prisma \
  --script > migration.sql \
  && test -s migration.sql \
  && cat migration.sql
```

2. Only after reviewing `migration.sql`, apply it and confirm it exited cleanly:

```bash
npx prisma db execute --file migration.sql
```

3. Only after step 2 succeeds without error, record the migration folder,
   resolve it, and verify status (replace `describe_change` with a short
   snake_case name):

```bash
(
  set -euo pipefail
  NAME="describe_change"
  TS=$(date +%Y%m%d%H%M%S)
  MIGR="${TS}_${NAME}"
  mkdir -p "prisma/migrations/${MIGR}"
  mv migration.sql "prisma/migrations/${MIGR}/migration.sql"
  npx prisma migrate resolve --applied "$MIGR"
  npx prisma generate
  npx prisma migrate status
)
```
