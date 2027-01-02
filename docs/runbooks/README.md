# Infrastructure runbooks

Coding agents do not have a standing direct database lane. Ordinary record changes go through the authenticated Kind Robots API; schema/database administration remains an explicit human-operated boundary.

- [Alexandria automatic deployment](./unraid-auto-deploy.md) — Unraid User Scripts auto-deploy, guarded migrations, health recovery, and manual fallback
- [Migration credential boundary](./migration-credential-boundary.md) — how schema changes reach production, and the `kindrobot_migrate` lane
- [Narrowing the application database account](./app-account-privilege-narrowing.md) — least-privilege DML-only grants for the `kindrobot` MariaDB account
- [ProxySQL connection capacity](./proxysql-connection-capacity.md) — current Alexandria topology, read-only diagnostics, and steady-state targets
- [Connection-capacity investigation](./connection-capacity-investigation.md) — historical 2026-08-04 Vercel frontend-session exhaustion postmortem (superseded by ProxySQL connection capacity)
- [Payment environment configuration](./payment-environment.md) — Stripe and Printful variables, route consumers, and production vs. Docker Compose config
- [Rotating the admin token](./admin-token-rotation.md) — replacing the shared `ADMIN_TOKEN` / `KR_API_TOKEN` value, and every consumer that has to move with it
- [K8 Wildlife bridge](./k8-wildlife-bridge.md) — scoped Kind Robots ↔ Critical Mass auth boundary and release checklist
