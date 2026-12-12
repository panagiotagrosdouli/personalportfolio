import {createRequire} from "node:module";
import {mkdirSync,writeFileSync,readFileSync} from "node:fs";
import {resolve,join} from "node:path";
const require=createRequire(import.meta.url);
const [compiled,out,revision,scenario,priorFile]=process.argv.slice(2);
if(!compiled||!out||!revision||!["nominal","noisy-lidar","low-traction"].includes(scenario))throw Error("Usage: node scripts/ground-mission-study.mjs COMPILED_DIR OUTPUT_DIR TESTED_COMMIT SCENARIO [PRIOR_JSON]");
const {runGroundMissionTrial,GROUND_MISSION_BATCHES}=require(resolve(compiled,"groundMissionStudy.js"));
let prior;
if(priorFile){
 const values=JSON.parse(readFileSync(priorFile,"utf8"));
 if(!Array.isArray(values)||!values.every(v=>typeof v==="number"&&Number.isFinite(v)&&v>=-.180001&&v<=0))throw Error("Expected explicit weak-prior array");
 prior=Float32Array.from(values);
}
const rows=GROUND_MISSION_BATCHES.flatMap(batch=>["uncertainty-cv","unprotected","experimental-reverse"].map(policy=>runGroundMissionTrial(scenario,batch,policy,prior)));
mkdirSync(out,{recursive:true});
writeFileSync(join(out,"ground-mission-study.json"),JSON.stringify({schema:"pg-ground-mission-study/1",testedCommit:revision,scope:"Offline ground-only diagnostics; unprotected and experimental-reverse comparators are not deployed; no production acceptance; prior is absent unless explicitly supplied.",rows},null,2)+"\n");
const summary=rows.map(({trace,...r})=>({...r,traceSamples:trace.length}));
console.log(JSON.stringify({scenario,summary},null,2));
