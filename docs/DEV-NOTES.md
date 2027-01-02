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
requires `MIGRATION_DATABASE_URL` for all migration/execute commands. Export
`MIGRATION_DATABASE_URL` in your shell first (never commit it or add it to `.env`), and
run each phase separately so a failed diff or partial apply is never recorded as applied:

1. Generate and inspect the SQL (refusing an empty diff):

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

3. Only after step 2 succeeds without error, record the migration folder, resolve it,
   and verify status (replace `describe_change` with a short snake_case name):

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

If `git status` shows tracked files with suspected whitespace-only churn, inspect first
without modifying anything:

```bash
git status --short
git diff --cached --stat
git diff --summary
git diff -w --stat
```

If `git diff -w --stat` confirms specific unstaged files have zero non-whitespace
changes, restore only those explicitly reviewed paths (leaving staged and untracked
files untouched):

```bash
git restore --worktree -- path/to/file1 path/to/file2
git status --short
```

If you also want to fast-forward `main` to `origin/main`, confirm you are on `main`,
the index and working tree are clean, and there are no local commits before syncing:

```bash
git branch --show-current
git status --short
git fetch origin && git log --oneline origin/main..HEAD
```

Only when `git branch --show-current` prints `main` and both `git status --short` and
`git log --oneline origin/main..HEAD` are empty:

```bash
git merge --ff-only origin/main
```
