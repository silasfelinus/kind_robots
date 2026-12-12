# API docs page

`/api-docs` lists every route in `server/api`, grouped into friendly areas and
labeled with who can call it.

- `utils/apiCatalog.ts` holds the shared types, the area map and the helpers
  that turn a route file into a method, path, access level and summary.
- `utils/scripts/generateApiCatalog.ts` walks `server/api` and writes
  `utils/apiCatalog.generated.json`. `npm run build` runs it first, so every
  production image documents the routes it ships. `npm run docs:api`
  refreshes the committed copy; `--check` reports whether it is current.
- `GET /api/api-docs` serves the catalog; `stores/apiDocsStore.ts` loads and
  filters it; `components/pages/api-docs-page.vue` renders it through
  `content/api-docs.md`.

## Access levels

Read from the guard each route calls, following wrapper helpers in
`server/utils`:

| Level      | Detected from                                                                                                |
| ---------- | ------------------------------------------------------------------------------------------------------------ |
| `admin`    | `requireAdminApiUser` (or a wrapper of it), a top-level `if (!…isAdmin) throw`, or a path under `/api/admin` |
| `worker`   | an admin-or-server-key check, `require…Worker`/`requireLoraOperator`, or a `/webhook` path                   |
| `user`     | `requireApiUser` and its siblings, or `validateApiKey` followed by an `!isValid` rejection                   |
| `optional` | `getOptionalApiUser`, `getOptionalAuthUser`, or `validateApiKey` without a rejection                         |
| `public`   | none of the above                                                                                            |

The labels explain the routes; the server stays the authority.

## Summaries

A route's summary is the first sentence of the JSDoc (or `//` comment block)
directly above its `export default`. Task ids and dated owner notes are
stripped, and a comment that looks like it holds a credential is skipped.
Without a comment, the summary is built from the method and path. To improve
a route's entry, add a one-line JSDoc above its handler.
