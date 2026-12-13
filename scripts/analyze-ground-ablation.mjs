import {readFileSync} from "node:fs";
import assert from "node:assert/strict";
const path=process.argv[2]??"docs/evidence/ground/ablation-a5f81eb-summary.json";
const d=JSON.parse(readFileSync(path,"utf8"));
assert.equal(d.schema,"pg-ground-ablation-summary/1");
assert.equal(d.testedCommit,"a5f81eb96d82f50842042abe47f92d3352327e4c");
assert.equal(d.sourceRun,49097125321);
assert.equal(d.rows.length,204);
const key=r=>[r.scenario,r.batch,r.priorCells].join("|");
const groups=new Map();
for(const r of d.rows){
 for(const k of ["truthTravelM","truthHomeErrorM","estimatedHomeErrorM","frontiersReached","conflictTicks","blockedTicks","staticVetoes","adaptiveScans"])assert(Number.isFinite(r[k])&&r[k]>=0,k);
 assert(typeof r.truthReturnVerified==="boolean");
 assert(["nominal","noisy-lidar","low-traction"].includes(r.scenario)&&[2,15].includes(r.batch)&&[0,1423].includes(r.priorCells));
 if(r.truthReturnVerified)assert(r.returnOutcome==="returned"&&r.frontiersReached>0&&r.settled===true&&r.truthHomeErrorM<.036,"Inconsistent verified return");
 if(!groups.has(r.policy))groups.set(r.policy,new Map());
 assert(!groups.get(r.policy).has(key(r)),"Duplicate matched condition");
 groups.get(r.policy).set(key(r),r);
}
assert.equal(groups.size,17);
const control=groups.get("experimental-first-return-turn-range-long");
assert.equal(control.size,12);
const sum=(a,k)=>a.reduce((s,r)=>s+r[k],0);
const mean=(a,k)=>sum(a,k)/a.length;
const results=[];
for(const [policy,group] of groups){
 assert.equal(group.size,12);
 assert([...control.keys()].every(k=>group.has(k)),"Missing matched condition");
 const a=[...group.values()],outcomes={};
 for(const r of a)outcomes[r.returnOutcome??"null"]=(outcomes[r.returnOutcome??"null"]??0)+1;
 const pairs=[...group].map(([k,r])=>({condition:k,deltaTravelM:r.truthTravelM-control.get(k).truthTravelM,deltaHomeErrorM:r.truthHomeErrorM-control.get(k).truthHomeErrorM}));
 results.push({policy,n:a.length,verified:a.filter(r=>r.truthReturnVerified).length,frontiers:sum(a,"frontiersReached"),meanTravelM:mean(a,"truthTravelM"),meanHomeErrorM:mean(a,"truthHomeErrorM"),conflicts:sum(a,"conflictTicks"),blocked:sum(a,"blockedTicks"),outcomes,pairs});
}
console.log(JSON.stringify({testedCommit:d.testedCommit,sourceRun:d.sourceRun,scope:"Descriptive matched-condition analysis only; no independence or safety claim",results},null,2));
