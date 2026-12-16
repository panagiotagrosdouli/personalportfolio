import {createRequire} from "node:module";
import {resolve,join} from "node:path";
import {mkdirSync,writeFileSync} from "node:fs";
const require=createRequire(import.meta.url),[compiled,out,revision]=process.argv.slice(2);
if(!compiled||!out||!revision)throw Error("Expected compiled output, artifact directory and SHA");
const {CampusIndoorConnected}=require(resolve(compiled,"campusIndoorConnected.js"));
mkdirSync(out,{recursive:true});const rows=[];
for(const door of ["open","closed"])for(const seed of [6109,6110,6111]){
 const r=new CampusIndoorConnected(seed,door,true);let exception=null;
 try{while(r.stage==="aerial"&&r.steps<1202)r.step();}catch(e){exception=String(e);}
 const row={seed,door,stage:r.stage,groundRevision:r.portal.map.revision,aerial:r.aerial.summary(),exception};rows.push(row);console.log(JSON.stringify(row));
}
writeFileSync(join(out,"aerial-gate-reference.json"),JSON.stringify({tested_commit:revision,rows},null,2)+"\n");
if(rows.some(r=>r.exception||r.groundRevision!==0||r.door==="closed"&&(r.stage!=="hold"||r.aerial.receipt!==null))||!rows.some(r=>r.door==="open"&&r.stage==="entry"&&r.aerial.receipt))process.exitCode=1;
