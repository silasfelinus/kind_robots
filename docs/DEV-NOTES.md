# Developer notes / command cheatsheet

Working notes for people developing on this repo. Not part of the public README because it's
operational scratch, not an introduction to the project.

## Everyday commands

```bash
# Install
npm install

# Dev server
npm run dev

# Production build
npm run build
npm run start

# Lint + prettier
npm run lint

# Prisma studio (DB browser UI)
npx prisma studio
```

## Database

Prisma migration and schema-write commands (`prisma migrate ...`, `prisma db execute`,
`prisma db push`) intentionally fail closed unless `MIGRATION_DATABASE_URL` is set in
the shell — `prisma.config.ts` refuses `DATABASE_URL` for schema writes. On a disposable
local database you can point `MIGRATION_DATABASE_URL` at the same local database for the
command, without adding it to `.env`. Never run `prisma migrate reset` on a real
database. See [`docs/runbooks/migration-credential-boundary.md`](./runbooks/migration-credential-boundary.md).

```bash
# Apply pending migrations on a local database
MIGRATION_DATABASE_URL="mysql://user:password@localhost:3306/kindrobots" npx prisma migrate deploy
npx prisma generate

# Create a new migration after a schema change
MIGRATION_DATABASE_URL="mysql://user:password@localhost:3306/kindrobots" npx prisma migrate dev --name add_example_field
npx prisma generate
```

### Manual migration-diff fix (when the shadow DB path doesn't apply cleanly)

`prisma.config.ts` configures the multi-file schema directory (`schema: 'prisma'`) and
requires `MIGRATION_DATABASE_URL` for all migration/execute commands:

```bash
# Set MIGRATION_DATABASE_URL in your shell first (never commit it or put it in .env)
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

## Tests

```bash
# TypeScript and Vue typecheck
npm run test

# Cypress (full suite)
npm run cypress:run

# Cypress (single spec)
npx cypress run --spec "cypress/e2e/api/users.cy.ts"
```

## Assets and one-off scripts

```bash
# Regenerate smart icons
node utils/scripts/updateKindIcons.js

# Convert a folder of PNGs to webp
node ./utils/scripts/convertImagesToWebp.mjs <source-dir> <source-dir>/webp
```

## Recovering from a whitespace-only git desync

If `git status` shows tracked files diverged from `origin/main` by whitespace-only churn:

```bash
# Inspect status, staged changes, and unstaged changes separately before discarding anything
git status --short
git diff --cached --stat
git diff --summary
git diff --check
git diff --ignore-space-at-eol --stat

# Discard unstaged tracked working-tree noise without touching staged or untracked files
git restore --worktree .
git status --short

# Only when the index and working tree are clean and you have no unpushed commits:
git fetch origin
git reset --hard origin/main
git status --short
```
