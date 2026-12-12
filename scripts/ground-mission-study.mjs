import {createRequire} from "node:module";
import {mkdirSync,writeFileSync,readFileSync} from "node:fs";
import {resolve,join} from "node:path";
import {createHash} from "node:crypto";
const require=createRequire(import.meta.url);
const [compiled,out,revision,scenario,priorFile]=process.argv.slice(2);
if(!compiled||!out||!revision||!["nominal","noisy-lidar","low-traction"].includes(scenario))throw Error("Usage: node scripts/ground-mission-study.mjs COMPILED_DIR OUTPUT_DIR TESTED_COMMIT SCENARIO [PRIOR_JSON]");
const {runGroundMissionTrial,GROUND_MISSION_BATCHES}=require(resolve(compiled,"groundMissionStudy.js"));
let prior,priorSource=null;
if(priorFile){
 const input=JSON.parse(readFileSync(priorFile,"utf8")),values=Array.isArray(input)?input:input?.values;
 if(!Array.isArray(values)||values.length!==18000||!values.every(v=>typeof v==="number"&&Number.isFinite(v)&&v>=-.180001&&v<=0))throw Error("Expected explicit weak-prior raster");
 prior=Float32Array.from(values);
 const bytes=Buffer.alloc(prior.length*4);
 prior.forEach((v,i)=>bytes.writeFloatLE(v,i*4));
 const digest=createHash("sha256").update(bytes).digest("hex"),count=prior.reduce((n,v)=>n+Number(v<0),0);
 if(!Array.isArray(input)){
  if(input.schema!=="pg-aerial-prior-evidence/1"||input.cols!==180||input.rows!==100||input.cellSizeUnits!==5||input.metersPerUnit!==.012||input.priorCells!==count||count<=0||input.sha256Float32LE!==digest||typeof input.testedCommit!=="string"||!/^[a-f0-9]{40}$/.test(input.testedCommit))throw Error("Invalid captured prior provenance or digest");
  priorSource={testedCommit:input.testedCommit,sha256Float32LE:digest,priorCells:count};
 }else priorSource={testedCommit:null,sha256Float32LE:digest,priorCells:count};
}
const rows=GROUND_MISSION_BATCHES.flatMap(batch=>["uncertainty-cv","unprotected","experimental-reverse","experimental-arc"].map(policy=>runGroundMissionTrial(scenario,batch,policy,prior)));
mkdirSync(out,{recursive:true});
writeFileSync(join(out,"ground-mission-study.json"),JSON.stringify({schema:"pg-ground-mission-study/1",testedCommit:revision,priorSource,scope:"Offline ground-only diagnostics; unprotected, experimental-reverse and experimental-arc comparators are not deployed; no production acceptance; prior is absent unless explicitly supplied.",rows},null,2)+"\n");
const summary=rows.map(({trace,...r})=>({...r,traceSamples:trace.length}));
console.log(JSON.stringify({scenario,summary},null,2));
