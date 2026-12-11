# Bravo Central transfer (review/integration workspace only)

This directory contains the source tree transferred from the dedicated Bravo Central project, plus integration findings and boundary tests. It is not Edumax application source. Do not copy these files into the Edumax runtime or deploy from this checkout.

Start with [`INTEGRATION-BOUNDARY.md`](INTEGRATION-BOUNDARY.md) for the **current agreed hosted architecture and blockers**. The adjacent archive documents preserve useful source context but may contain old recommendations. In particular, the current production architecture is hosted vendor service + Turso-hosted registry/dashboard/licensing data; SQLite is local activities only. The transferred runtime itself still uses synchronous local SQLite and is not yet production-integrated with Turso.

- `TRANSFER-MANIFEST.txt` — source identity and tree digest.
- `licensing/` — transferred vendor licensing runtime and tests.
- `dashboard/` — transferred operator UI and read-only synthetic demo, not production-authenticated.
- `RUNTIME-AND-STORE.md`, `DASHBOARD-CONTRACT.md`, `REPLY-PHASES-AND-DATES.md` — original handoff notes; read with the boundary document's superseding clarifications.

Run only isolated tests with synthetic data:

```sh
cd services/bravo-central/licensing
npm ci --ignore-scripts --no-audit --no-fund
npm test
```

No production deployment or live payment is part of this workspace.
