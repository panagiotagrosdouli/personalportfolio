import {createRequire} from "node:module";
import {resolve,join} from "node:path";
import {mkdirSync,writeFileSync} from "node:fs";
const require=createRequire(import.meta.url),[compiled,out,revision]=process.argv.slice(2);
if(!compiled||!out||!revision)throw Error("Expected compiled directory, output and commit");
const {CampusIndoorMission,evaluateIndoorCoverage}=require(resolve(compiled,"campusIndoorMission.js"));
const rows=[];mkdirSync(out,{recursive:true});
for(const floor of [0,1])for(const scenario of ["ideal","ideal-buffered","estimated","estimated-buffered","estimated-conservative","estimated-guarded","estimated-fine-guarded","estimated-fine-replan","estimated-fine-loop","estimated-fine-multiloop"])for(const seed of scenario.startsWith("ideal")?[6109]:[6109,6110,6111]){
 const m=new CampusIndoorMission(floor,scenario,seed);let exception=null;
 try{while(!m.terminal&&m.steps<m.stepLimit+2)m.step();}catch(e){exception=String(e);}
 const row={...m.summary(),coverage:evaluateIndoorCoverage(m),refinedCoverage:m.refinedMap?evaluateIndoorCoverage(m,m.refinedMap):null,exception};
 rows.push(row);console.log(JSON.stringify(row));
 writeFileSync(join(out,"indoor-reference.json"),JSON.stringify({tested_commit:revision,rows},null,2)+"\n");
}
const {CampusIndoorMultifloor}=require(resolve(compiled,"campusIndoorMultifloor.js"));
const {sharedIndoorMap}=require(resolve(compiled,"campusIndoorSharedMap.js"));
const {indoorWalkingReference}=require(resolve(compiled,"campusIndoorHumanoid.js"));
const multi=[];for(const seed of [6109,6110,6111]){const m=new CampusIndoorMultifloor(seed);let exception=null;try{while(!m.terminal&&m.steps<7002)m.step();}catch(e){exception=String(e);}const row={...m.summary(),exception};if(!exception){const walking=[false,true].flatMap(prefer=>[0,1].map(floor=>({preferRefined:prefer,...indoorWalkingReference(m,floor,prefer)})));writeFileSync(join(out,"walking-references-"+seed+".json"),JSON.stringify(walking,null,2)+"\n");for(const r of walking)console.log(JSON.stringify({seed,...r}));writeFileSync(join(out,"layered-map-"+seed+".json"),JSON.stringify({online:sharedIndoorMap(m),preferred:sharedIndoorMap(m,true)})+"\n");}multi.push(row);console.log(JSON.stringify(row));writeFileSync(join(out,"multifloor-reference.json"),JSON.stringify({tested_commit:revision,rows:multi},null,2)+"\n");}
const {CampusIndoorPortal}=require(resolve(compiled,"campusIndoorPortal.js"));
const portal=[];for(const door of ["open","closed"])for(const scenario of ["ideal","estimated"])for(const seed of scenario==="ideal"?[6109]:[6109,6110,6111]){const m=new CampusIndoorPortal(scenario,door,seed);let exception=null;try{while(!m.terminal&&m.steps<242)m.step();}catch(e){exception=String(e);}const row={...m.summary(),exception};portal.push(row);console.log(JSON.stringify(row));writeFileSync(join(out,"portal-reference.json"),JSON.stringify({tested_commit:revision,rows:portal},null,2)+"\n");}
const {CampusIndoorConnected}=require(resolve(compiled,"campusIndoorConnected.js"));
const connected=[];for(const door of ["open","closed"])for(const seed of [6109,6110,6111]){const m=new CampusIndoorConnected(seed,door);let exception=null;try{while(!m.terminal&&m.steps<7502)m.step();}catch(e){exception=String(e);}const row={...m.summary(),exception};connected.push(row);console.log(JSON.stringify(row));writeFileSync(join(out,"connected-reference.json"),JSON.stringify({tested_commit:revision,rows:connected},null,2)+"\n");}
const aerialConnected=[];for(const door of ["open","closed"])for(const seed of [6109,6110,6111]){const m=new CampusIndoorConnected(seed,door,true);let exception=null;try{while(!m.terminal&&m.steps<8702)m.step();}catch(e){exception=String(e);}const row={...m.summary(),exception};aerialConnected.push(row);console.log(JSON.stringify(row));writeFileSync(join(out,"aerial-connected-reference.json"),JSON.stringify({tested_commit:revision,rows:aerialConnected},null,2)+"\n");}
if([...rows,...multi,...portal,...connected,...aerialConnected].some(r=>r.exception)||portal.some(r=>r.door==="closed"&&(r.crossingRevision!==null||r.stage==="reference-complete"))||aerialConnected.some(r=>r.door==="closed"&&(r.aerial?.receipt||r.entry.scans!==0||r.handoff!==null))||connected.some(r=>r.door==="closed"&&(r.handoff!==null||r.entry.crossingRevision!==null)))process.exitCode=1;
