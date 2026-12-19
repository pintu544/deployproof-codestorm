// DeployProof core logic — pure, testable, no network. Probes are SYNTHETIC simulations.
export const DEADLINE_IST = "2027-01-20T23:59:00+05:30";

export const CHECKLIST = [
  { id:"health", group:"Live proof", label:"Health endpoint returns 200", weight:14, blocker:true, hint:"GET /health or /api/health from a clean network" },
  { id:"homepage", group:"Live proof", label:"Homepage loads without console errors", weight:10, blocker:true, hint:"Hard-refresh, check console + network tab" },
  { id:"demo-link", group:"Live proof", label:"Demo video link opens publicly", weight:8, blocker:true, hint:"Open in incognito; no login wall" },
  { id:"repo-public", group:"Live proof", label:"Repo is public with README + run steps", weight:8, blocker:false, hint:"Judge can clone and run in <5 min" },
  { id:"env-vars", group:"Config", label:"All env vars set in production (names listed, values hidden)", weight:12, blocker:true, hint:"Compare .env.example vs console, name by name" },
  { id:"secrets-scan", group:"Config", label:"No secrets in repo / client bundle", weight:12, blocker:true, hint:"Run the scan below + grep history" },
  { id:"cors", group:"Config", label:"CORS / allowed origins match the live domain", weight:6, blocker:false, hint:"API calls succeed from the deployed origin" },
  { id:"smoke", group:"Verification", label:"Smoke script run against production, output saved", weight:10, blocker:false, hint:"Use the generated curl script below" },
  { id:"cold-start", group:"Verification", label:"Cold start tested after idle period", weight:5, blocker:false, hint:"First hit after 30+ min idle still succeeds" },
  { id:"rollback", group:"Recovery", label:"Rollback path known and rehearsed", weight:8, blocker:false, hint:"Previous deploy can be restored in one step" },
  { id:"incident", group:"Recovery", label:"Incident note ready (who/what/first checks)", weight:4, blocker:false, hint:"Use the rollback builder below" },
  { id:"serverpod", group:"Serverpod final", label:"Final build deployed on Serverpod Cloud (mandatory for CodeStorm)", weight:3, blocker:true, hint:"Vercel/prep mirror does NOT count for submission" },
];

export function computeReadiness(doneIds){
  const done = new Set(doneIds||[]);
  const total = CHECKLIST.reduce((s,i)=>s+i.weight,0);
  const earned = CHECKLIST.filter(i=>done.has(i.id)).reduce((s,i)=>s+i.weight,0);
  const score = Math.round((earned/total)*100);
  const blockers = CHECKLIST.filter(i=>i.blocker && !done.has(i.id));
  const missing = CHECKLIST.filter(i=>!done.has(i.id));
  let verdict;
  if(blockers.length) verdict = "NOT READY — blockers open";
  else if(score>=90) verdict = "READY TO SUBMIT";
  else if(score>=70) verdict = "SUBMITTABLE — polish remaining";
  else verdict = "RISKY — keep fixing";
  return { score, earned, total, blockers, missing, verdict,
    grade: score>=90?"A":score>=75?"B":score>=60?"C":score>=40?"D":"F" };
}

export function validateUrl(raw){
  if(!raw || !String(raw).trim()) return { ok:false, error:"URL is empty" };
  try{ const u=new URL(String(raw).trim());
    if(!/^https?:$/.test(u.protocol)) return { ok:false, error:"Only http/https URLs" };
    return { ok:true, url:u.toString().replace(/\/$/,""), host:u.host };
  }catch{ return { ok:false, error:"Not a valid URL (include https://)" }; }
}

// Deterministic synthetic probe: seeded by URL so repeat runs agree. NEVER a live measurement.
function seedFrom(str){ let h=2166136261; for(const c of String(str)){ h^=c.charCodeAt(0); h=Math.imul(h,16777619);} return h>>>0; }
export function syntheticProbes(rawUrl){
  const v=validateUrl(rawUrl); const base=v.ok?v.url:"https://example.invalid";
  let s=seedFrom(base); const rnd=()=>{ s=(Math.imul(s,1664525)+1013904223)>>>0; return s/4294967296; };
  const paths=["/","/health","/api/health","/favicon.ico"];
  return paths.map(p=>({ path:p, synthetic:true,
    simulatedStatus: rnd()>0.18?200:503,
    simulatedMs: Math.round(60+rnd()*900),
    note:"SYNTHETIC simulation — run the curl smoke script for real evidence" }));
}

export function smokeScript(rawUrl, extraPaths=""){
  const v=validateUrl(rawUrl); const base=v.ok?v.url:"https://YOUR-APP.example";
  const extras=String(extraPaths).split(/[\n,]/).map(x=>x.trim()).filter(Boolean)
    .map(x=>x.startsWith("/")?x:"/"+x);
  const paths=[...new Set(["/","/health",...extras])];
  const lines=["#!/usr/bin/env bash","# DeployProof smoke test — REAL checks, run this yourself against production.",
    "set -u",`BASE="${base}"`,'FAIL=0'];
  for(const p of paths){
    lines.push(`code=$(curl -s -o /dev/null -w "%{http_code} %{time_total}s" --max-time 15 "$BASE${p}"); echo "${p} -> $code"; case "$code" in 2*|3*) ;; *) FAIL=1;; esac`);
  }
  lines.push('echo "---"','[ "$FAIL" = 0 ] && echo "SMOKE PASS" || { echo "SMOKE FAIL"; exit 1; }');
  return lines.join("\n");
}

const SECRET_PATTERNS=[
  {name:"AWS access key", re:/AKIA[0-9A-Z]{16}/g},
  {name:"Private key block", re:/-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/g},
  {name:"GitHub token", re:/gh[pousr]_[A-Za-z0-9]{20,}/g},
  {name:"Generic API key assignment", re:/(?:api[_-]?key|secret|password|token)\s*[:=]\s*["']?[A-Za-z0-9_\-]{12,}/gi},
  {name:"Bearer token", re:/Bearer\s+[A-Za-z0-9_\-.]{20,}/g},
  {name:"Database URL with password", re:/(?:postgres|mysql|mongodb(?:\+srv)?):\/\/[^\s:]+:[^\s@]+@/g},
];
export function secretsScan(text){
  const findings=[];
  for(const p of SECRET_PATTERNS){
    const m=String(text||"").match(p.re);
    if(m) findings.push({ type:p.name, count:m.length, sample:"[redacted]" });
  }
  return { clean: findings.length===0, findings };
}

export function rollbackPlan({platform="Serverpod Cloud", trigger="health check failing", owner="solo builder"}={}){
  return [
    `Trigger: ${trigger}. Owner: ${owner}. Platform: ${platform}.`,
    "1. Freeze: stop new deploys; note current version/commit and time (IST).",
    "2. Confirm: run the curl smoke script; capture status codes, do not guess.",
    `3. Roll back on ${platform}: restore the last known-good deployment/version.`,
    "4. Verify: smoke script passes on /, /health and the demo path; open demo link in incognito.",
    "5. Communicate: update submission notes/README with what changed and when.",
    "6. Fix forward only after rollback is verified; rotate any exposed secret immediately.",
  ].join("\n");
}

export function countdown(now=new Date(), deadline=new Date(DEADLINE_IST)){
  const ms=deadline-now;
  if(ms<=0) return { passed:true, days:0,hours:0,minutes:0,seconds:0, label:"Deadline passed" };
  const s=Math.floor(ms/1000);
  const d=Math.floor(s/86400),h=Math.floor(s%86400/3600),m=Math.floor(s%3600/60),sec=s%60;
  return { passed:false,days:d,hours:h,minutes:m,seconds:sec,
    label:`${d}d ${h}h ${m}m ${sec}s to 20 Jan 2027, 23:59 IST` };
}

export function evidencePack({project="Untitled project",url="",repo="",demo="",doneIds=[],probes=[],rollback=""}={}){
  const r=computeReadiness(doneIds);
  const lines=[`# ${project} — Deployment Evidence Pack`,"",
    `Readiness: **${r.score}/100 (grade ${r.grade}) — ${r.verdict}**`,"",
    `- Live URL: ${url||"(not provided)"}`,`- Repo: ${repo||"(not provided)"}`,`- Demo: ${demo||"(not provided)"}`,
    `- Deadline: CodeStorm, 20 Jan 2027 23:59 IST`,"","## Checklist"];
  for(const i of CHECKLIST) lines.push(`- [${doneIds.includes(i.id)?"x":" "}] (${i.weight} pts${i.blocker?", blocker":""}) ${i.label}`);
  lines.push("","## Open blockers", ...(r.blockers.length?r.blockers.map(b=>`- ${b.label}`):["- None"]));
  lines.push("","## Synthetic probes (simulation only — NOT live evidence)");
  if(probes.length) for(const p of probes) lines.push(`- SYNTHETIC ${p.path}: simulated ${p.simulatedStatus} in ${p.simulatedMs}ms`);
  else lines.push("- Not run");
  lines.push("","## Real smoke test (run it yourself)","```bash",smokeScript(url),"```",
    "","## Rollback / incident plan","```",rollback||rollbackPlan({}),"```",
    "","## Serverpod migration (mandatory final deploy)",
    "- [ ] Create Serverpod Cloud trial via serverpod.dev/to/codestorm-console",
    "- [ ] Port/deploy final build on Serverpod Cloud; set env vars there",
    "- [ ] Run smoke script against the Serverpod URL; update submission links",
    "- [ ] Keep prep mirror labelled as mirror only — submission must be on Serverpod",
    "","_Honest scope: DeployProof probes are synthetic simulations. Real evidence is the curl smoke output you run and paste._");
  return lines.join("\n");
}

export const SERVERPOD_STEPS=[
  "Open serverpod.dev/to/codestorm-console and start the free trial (sign-in is your step).",
  "Create the Serverpod project/app; note the assigned Serverpod URL.",
  "Deploy the final build to Serverpod Cloud (follow console/CLI prompts for your stack).",
  "Set every production env var in Serverpod — names from .env.example, values never committed.",
  "Run the generated curl smoke script against the Serverpod URL; save the output.",
  "Update Unstop submission + README to the Serverpod URL; label any Vercel link 'prep mirror only'.",
  "Re-open demo + live links in incognito before final submit.",
];
