# DeployProof — SPEC
Event: CodeStorm IGDTUW x Serverpod (Unstop, online solo, 15 Dec 2026–20 Jan 2027 23:59 IST, ₹3,00,000 cash pool stated; split unpublished). Mandatory final deploy on Serverpod Cloud; Vercel build here is a disclosed prep mirror only.
Audience: solo hackathon builders in the last hour before submission, and judges verifying a submission is really live.
Problem: builders claim "deployed" with no evidence — dead health endpoints, missing env vars, leaked secrets, no rollback, demo links that 404.
Product: readiness desk that (1) scores a weighted checklist, (2) runs clearly-labelled SYNTHETIC probes (deterministic simulation, never presented as live), (3) generates a real curl smoke-test script the builder runs themselves, (4) scans pasted config text for secret patterns locally, (5) builds incident/rollback plan, (6) exports an evidence-pack markdown, (7) counts down to 20 Jan 2027 23:59 IST, (8) Serverpod migration checklist.
Non-goals: no server-side probing (CORS/false claims), no storing secrets (scan is local, redacted), no fake live metrics.
Acceptance: score math tested; synthetic label everywhere probes appear; export contains score, checklist, script, rollback, Serverpod steps, honest-scope note; works offline as static site; node tests pass.
