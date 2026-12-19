import { CHECKLIST, computeReadiness, validateUrl, syntheticProbes, smokeScript, secretsScan, rollbackPlan, countdown, evidencePack, SERVERPOD_STEPS } from "./logic.js";
const $=id=>document.getElementById(id);
let probes=[];
// checklist render
let lastGroup="";
for(const i of CHECKLIST){
  if(i.group!==lastGroup){ lastGroup=i.group; const h=document.createElement("div"); h.className="group"; h.textContent=i.group; $("checklist").append(h); }
  const d=document.createElement("label"); d.className="item";
  d.innerHTML=`<input type="checkbox" value="${i.id}"><span>${i.label}${i.blocker?' <span class="chip">blocker</span>':""}<small>${i.hint}</small></span><span class="pts">${i.weight} pts</span>`;
  $("checklist").append(d);
}
$("serverpod-steps").innerHTML=SERVERPOD_STEPS.map(s=>`<li>${s}</li>`).join("");
const done=()=>[...document.querySelectorAll("#checklist input:checked")].map(x=>x.value);
function refresh(){
  const r=computeReadiness(done());
  $("score").textContent=r.score; $("grade").textContent=r.grade; $("verdict").textContent=r.verdict;
  $("ring").style.setProperty("--p",r.score);
  $("blockers").textContent=r.blockers.length?`Open blockers: ${r.blockers.map(b=>b.label).join(" · ")}`:"No blockers open. Remaining items are polish.";
  const v=validateUrl($("url").value); $("urlerr").textContent=$("url").value&&!v.ok?v.error:"";
}
document.addEventListener("change",refresh); $("url").addEventListener("input",refresh);
$("preset").onclick=()=>{ const ids=CHECKLIST.map(i=>i.id).filter(id=>id!=="serverpod"&&id!=="cold-start");
  document.querySelectorAll("#checklist input").forEach(x=>x.checked=ids.includes(x.value)); refresh(); };
$("clear").onclick=()=>{ document.querySelectorAll("#checklist input").forEach(x=>x.checked=false); refresh(); };
$("probe").onclick=()=>{ probes=syntheticProbes($("url").value);
  $("probes").innerHTML=probes.map(p=>`<div><span class="chip">SYNTHETIC</span> ${p.path} → simulated ${p.simulatedStatus} · ${p.simulatedMs}ms <small>${p.note}</small></div>`).join(""); };
const genSmoke=()=>$("smoke").textContent=smokeScript($("url").value,$("paths").value);
$("gen-smoke").onclick=genSmoke;
$("copy-smoke").onclick=()=>navigator.clipboard?.writeText($("smoke").textContent);
$("scan").onclick=()=>{ const r=secretsScan($("secret-input").value);
  $("scan-out").textContent=r.clean?"✅ No secret patterns found (names-only config looks clean).":"⚠️ Findings (redacted): "+r.findings.map(f=>`${f.type} ×${f.count}`).join(", ")+" — rotate anything real that was exposed."; };
const genRb=()=>$("rollback").textContent=rollbackPlan({platform:$("rb-platform").value,trigger:$("rb-trigger").value});
$("gen-rb").onclick=genRb;
$("export").onclick=()=>{ if(!$("rollback").textContent)genRb();
  $("pack").value=evidencePack({project:$("project").value,url:$("url").value,repo:$("repo").value,demo:$("demo").value,doneIds:done(),probes,rollback:$("rollback").textContent}); };
$("copy-pack").onclick=()=>navigator.clipboard?.writeText($("pack").value);
$("download").onclick=()=>{ if(!$("pack").value)$("export").click();
  const a=document.createElement("a"); a.href=URL.createObjectURL(new Blob([$("pack").value],{type:"text/markdown"})); a.download="deployproof-evidence-pack.md"; a.click(); };
setInterval(()=>$("countdown").textContent="⏳ "+countdown().label,1000); $("countdown").textContent="⏳ "+countdown().label;
genSmoke(); genRb(); refresh();
