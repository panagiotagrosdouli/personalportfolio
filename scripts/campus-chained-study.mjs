import {createRequire} from "node:module";
import {resolve,join} from "node:path";
import {readFileSync,mkdirSync,writeFileSync} from "node:fs";
const require=createRequire(import.meta.url),[compiled,out,revision,footprint]=process.argv.slice(2);
if(!compiled||!out||!revision||!footprint)throw Error("Expected compiled output, artifact directory, SHA and footprint");
const {campusWorldFromGeoJSON}=require(resolve(compiled,"campusMetricWorld.js"));
const {CampusScaleMission}=require(resolve(compiled,"campusScaleMission.js"));
const {CampusIndoorMultifloor}=require(resolve(compiled,"campusIndoorMultifloor.js"));
const {indoorWalkingReference}=require(resolve(compiled,"campusIndoorHumanoid.js"));
const {exteriorIndoorAuthorization,campusChainedEvidence}=require(resolve(compiled,"campusMissionBridge.js"));
const world=campusWorldFromGeoJSON(JSON.parse(readFileSync(footprint,"utf8"))),rows=[];
mkdirSync(out,{recursive:true});
for(const scenario of ["nominalLimitedFrontiers","nominalTaskAware"]){
 const exterior=new CampusScaleMission(world,"cooperative",6107,scenario);let exception=null,source=null,chain=null;
 try{
  while(!exterior.terminal&&exterior.seconds<2400)exterior.step();
  source=exteriorIndoorAuthorization(exterior.summary());
  if(source){const indoor=new CampusIndoorMultifloor(6109);while(!indoor.terminal&&indoor.steps<7002)indoor.step();const walking=[0,1].map(f=>indoorWalkingReference(indoor,f,true));chain=campusChainedEvidence(source,indoor,walking);}
 }catch(e){exception=String(e);}
 const row={scenario,exception,exterior:exterior.summary(),source,chain};rows.push(row);
 console.log(JSON.stringify({scenario,exception,exterior:exterior.stage,authorized:!!source,chain:chain?.stage??null,indoor:chain?.indoor.stage??null,walking:chain?.walking.map(w=>({floor:w.floor,status:w.status,distanceM:w.distanceM}))??[]}));
 writeFileSync(join(out,"chained-reference.json"),JSON.stringify({tested_commit:revision,rows},null,2)+"\n");
}
if(rows.some(r=>r.exception))process.exitCode=1;
