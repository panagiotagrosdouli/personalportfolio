// Run after compiling only the numerical modules into a temporary directory.
import {createRequire} from "node:module";
import {mkdirSync,writeFileSync} from "node:fs";
import {resolve} from "node:path";
const require=createRequire(import.meta.url);
const [compiled,out,worldId]=process.argv.slice(2);
if(!compiled||!out)throw Error("Usage: node scripts/phase-three-benchmark.mjs <compiled lib dir> <output dir> [world]");
const {EVALUATION_SEEDS,WORLDS,CONDITIONS,runPhaseThreeTrial,summarizePhaseThree,phaseThreeCsv}=require(resolve(compiled,"phaseThreeBenchmark.js"));
const worlds=worldId?WORLDS.filter(w=>w.id===worldId):WORLDS;
if(!worlds.length)throw Error("Unknown world");
mkdirSync(out,{recursive:true});
const rows=[];
for(const world of worlds)for(const condition of CONDITIONS)for(const seed of EVALUATION_SEEDS)for(const policy of ["baseline","slip-aware"]){
 rows.push(runPhaseThreeTrial(seed,world,condition,policy));
 if(condition==="low-traction")rows.push(runPhaseThreeTrial(seed,world,condition,policy,2700));
 const summary=summarizePhaseThree(rows);
 writeFileSync(resolve(out,"trials.json"),JSON.stringify({scope:"synthetic fixed-route benchmark; 25s original, separate 45s low-traction sensitivity",node:process.version,rows,summary},null,2));
 writeFileSync(resolve(out,"trials.csv"),phaseThreeCsv(rows));
}
console.log("Recorded "+rows.length+" trials; completion and failure outcomes retained.");
