# DeployProof — deployment evidence & readiness desk

**Live demo:** https://deployproof-codestorm.vercel.app

For solo hackathon builders in the last hour before submission, and judges verifying a build is really live.

**Honest scope:** probes in this app are **synthetic simulations** (deterministic, seeded by URL) — they never contact your server and are never live evidence. Real evidence is the generated curl smoke script that you run yourself. The Vercel deployment is a **prep mirror only**; for CodeStorm IGDTUW × Serverpod the final submission must be deployed on **Serverpod Cloud** (serverpod.dev/to/codestorm-console) or it is not accepted.

## Features
- Weighted readiness score (100 pts) with blocker gating: health endpoint, env vars, secrets, demo/repo links, rollback, Serverpod final deploy
- Synthetic probe rehearsal, clearly labelled everywhere
- Curl smoke-test script generator (real checks, exit code on failure)
- Local secrets-pattern scan (browser-only, redacted findings)
- Incident / rollback plan builder
- Evidence-pack Markdown export + Serverpod migration checklist
- Deadline countdown to 20 Jan 2027, 23:59 IST

## Run
Static site, no dependencies: open `index.html` via any static server.
Tests: `npm test` (node:test). Build check: `npm run build`.

## Stack
Vanilla HTML/CSS/JS, pure logic module (`logic.js`) shared by UI and tests.
