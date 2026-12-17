# CI: the lean gate (Silas, 2026-12-17)

Kind Robots CI was cut from 208 workflows to 17 on 2026-12-17. It had grown
into ~530 source-text "guards" (scripts that read a `.vue`/`.ts` file and assert
that a past fix's text is still there), guard self-tests, per-level and
per-game browser acceptances, and delivery receipts that kept running long
after the delivery. They broke on harmless refactors, caught little, and made
every pull request wait behind thousands of runs a day.

## What runs on a pull request

| Check                                                                            | Workflow                               | Why                                                                                                                                     |
| -------------------------------------------------------------------------------- | -------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| `TypeScript` (required)                                                          | `typecheck.yml`                        | vue-tsc and Vue template compile                                                                                                        |
| `Contract verifiers` (required)                                                  | `contract-tests.yml`                   | generated Prisma client matches the schema, plus the security boundary checks (auth, ownership, credentials, secrets, maturity/privacy) |
| `verify` (required)                                                              | `schema-migration-parity-contract.yml` | schema edits ship with a migration                                                                                                      |
| `Changed-file Prettier`                                                          | `fast-changed-format.yml`              | formatting, with the autofix job                                                                                                        |
| Docker build (only when `Dockerfile`, `.dockerignore` or `package*.json` change) | `publish-container.yml`                | the production image still builds                                                                                                       |

End-to-end coverage is Cypress (`cypress.yml`, run on demand). Device, art and
playthrough QA is the human playtest, not CI.

## Everything else

The remaining workflows do work rather than test it: production deploy,
nightly backup, health monitor, catalog maintenance, Tzaddik post-deploy pool,
Slime City app builds, branch janitor, test-user cleanup and the CI failure
dispatcher (which now fires only for the gate workflows above).

## Rules

- **No new workflow files** without Silas's approval. No new steps in the gate
  workflows without it either.
- **A bug fix gets a behaviour test or no test.** Never add a script that reads
  source files and asserts their text. Never add a test for a test.
- **A delivery is verified once, at delivery.** Don't turn a receipt, art
  check or one-time migration check into permanent CI.
- **Tests leave with their project.** When a project finishes or is retired,
  delete its checks.
- "Merge when green" means the required checks above.
