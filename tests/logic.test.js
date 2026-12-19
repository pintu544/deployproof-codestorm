import { test } from "node:test";
import assert from "node:assert/strict";
import { CHECKLIST, computeReadiness, validateUrl, syntheticProbes, smokeScript, secretsScan, rollbackPlan, countdown, evidencePack } from "../logic.js";

test("weights sum to 100", ()=> assert.equal(CHECKLIST.reduce((s,i)=>s+i.weight,0),100));
test("empty checklist scores 0 with blockers", ()=>{ const r=computeReadiness([]); assert.equal(r.score,0); assert.ok(r.blockers.length>=5); assert.match(r.verdict,/NOT READY/); });
test("full checklist scores 100 ready", ()=>{ const r=computeReadiness(CHECKLIST.map(i=>i.id)); assert.equal(r.score,100); assert.equal(r.grade,"A"); assert.match(r.verdict,/READY/); });
test("blocker open prevents ready even at high score", ()=>{ const ids=CHECKLIST.map(i=>i.id).filter(id=>id!=="serverpod"); const r=computeReadiness(ids); assert.ok(r.score>=90); assert.match(r.verdict,/NOT READY/); });
test("validateUrl", ()=>{ assert.equal(validateUrl("https://a.b/c").ok,true); assert.equal(validateUrl("notaurl").ok,false); assert.equal(validateUrl("").ok,false); assert.equal(validateUrl("ftp://x.y").ok,false); });
test("synthetic probes deterministic and labelled", ()=>{ const a=syntheticProbes("https://x.example"),b=syntheticProbes("https://x.example"); assert.deepEqual(a,b); assert.ok(a.every(p=>p.synthetic && /SYNTHETIC/.test(p.note))); });
test("smoke script contains curl + paths + fail exit", ()=>{ const s=smokeScript("https://app.example","/api/items, status"); assert.match(s,/curl/); assert.match(s,/\/api\/items/); assert.match(s,/\/status/); assert.match(s,/SMOKE FAIL/); });
test("secrets scan flags and redacts, clean passes", ()=>{ const bad=secretsScan("api_key = 'abcdef1234567890'"); assert.equal(bad.clean,false); assert.ok(!JSON.stringify(bad).includes("abcdef1234567890")); assert.equal(secretsScan("PORT=3000\nNODE_ENV=production").clean,true); });
test("rollback plan mentions platform + verify", ()=>{ const p=rollbackPlan({platform:"Serverpod Cloud"}); assert.match(p,/Serverpod Cloud/); assert.match(p,/smoke/); });
test("countdown before/after deadline", ()=>{ assert.equal(countdown(new Date("2026-12-20T00:00:00+05:30")).passed,false); assert.equal(countdown(new Date("2027-02-01T00:00:00+05:30")).passed,true); });
test("evidence pack honest scope + serverpod + gaps", ()=>{ const md=evidencePack({project:"Demo",url:"https://d.example",doneIds:["health"]}); assert.match(md,/Honest scope/); assert.match(md,/Serverpod/); assert.match(md,/Open blockers/); assert.match(md,/SYNTHETIC|synthetic/); });
