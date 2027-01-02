# Manual Prisma migration-diff repair (no shadow DB)

`prisma.config.ts` uses the multi-file `prisma` schema directory and refuses
`DATABASE_URL` for `prisma migrate ...` and `prisma db execute`. Export
`MIGRATION_DATABASE_URL` in your shell first (never add it to `.env`). See
[`docs/DEV-NOTES.md`](./docs/DEV-NOTES.md) and
[`docs/runbooks/migration-credential-boundary.md`](./docs/runbooks/migration-credential-boundary.md).

```bash
# 1) Create SQL from live DB vs multi-file schema (no shadow)
npx prisma migrate diff \
  --from-config-datasource \
  --to-schema prisma \
  --script > migration.sql

# Inspect migration.sql before applying it!
# 2) Apply it to the DB (uses prisma.config.ts + MIGRATION_DATABASE_URL)
npx prisma db execute --file migration.sql

# 3) Record it as a proper migration folder (replace describe_change with a short snake_case name)
NAME="describe_change"
TS=$(date +%Y%m%d%H%M%S); MIGR="${TS}_${NAME}"
mkdir -p prisma/migrations/"$MIGR"
mv migration.sql prisma/migrations/"$MIGR"/migration.sql
npx prisma migrate resolve --applied "$MIGR"

# 4) Regenerate + sanity check
npx prisma generate
npx prisma migrate status
```
