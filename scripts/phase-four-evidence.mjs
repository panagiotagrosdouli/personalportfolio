import {createRequire} from "node:module";
import {mkdirSync,writeFileSync} from "node:fs";
import {resolve} from "node:path";
const require=createRequire(import.meta.url);
const [compiled,out,selection]=process.argv.slice(2);
if(!compiled||!out)throw Error("Usage: node scripts/phase-four-evidence.mjs <compiled lib dir> <out dir> [subset|world:<id>]");
const fusion=require(resolve(compiled,"phaseFourBenchmark.js")),nav=require(resolve(compiled,"recedingPrediction.js")),marker=require(resolve(compiled,"markerStudy.js")),{WORLDS}=require(resolve(compiled,"phaseThreeBenchmark.js"));
const worlds=selection?.startsWith("world:")?WORLDS.filter(w=>w.id===selection.slice(6)):WORLDS;
if(!worlds.length||selection&&selection!=="subset"&&!selection.startsWith("world:"))throw Error("Unknown benchmark selection");
const seeds=selection==="subset"?fusion.FUSION_SEEDS.slice(0,2):fusion.FUSION_SEEDS;
const revision=process.env.TESTED_COMMIT??"local-unverified";
mkdirSync(out,{recursive:true});
function save(name,rows,summary){writeFileSync(resolve(out,name+".json"),JSON.stringify({scope:"synthetic educational experiments, not physical robot validation",node:process.version,testedCommit:revision,selection:selection??"all",rows,summary},null,2));const keys=Object.keys(rows[0]).filter(k=>!Array.isArray(rows[0][k])&&typeof rows[0][k]!=="object"||rows[0][k]===null);writeFileSync(resolve(out,name+".csv"),[keys.join(","),...rows.map(r=>keys.map(k=>r[k]??"").join(","))].join("\n"));}
const navigation=nav.runNavigationStudy();save("navigation",navigation,nav.summarizeNavigation(navigation));
const fixtures=marker.runMarkerStudy();save("marker",fixtures,{truePositive:fixtures.filter(r=>r.present&&r.detected).length,falseNegative:fixtures.filter(r=>r.present&&!r.detected).length,falsePositive:fixtures.filter(r=>!r.present&&r.detected).length,trueNegative:fixtures.filter(r=>!r.present&&!r.detected).length});
const rows=[];for(const w of worlds)for(const seed of seeds)for(const p of fusion.FUSION_POLICIES)for(const c of ["nominal","low-traction","initial-pose-error"]){rows.push(fusion.runFusionTrial(w,seed,p,c));save("fusion",rows,fusion.summarizeFusion(rows));}
const expected=worlds.length*seeds.length*fusion.FUSION_POLICIES.length*3;
const keys=new Set(rows.map(r=>[r.world,r.seed,r.policy,r.condition].join(":")));
if(rows.length!==expected||keys.size!==expected||rows.some(r=>!Number.isFinite(r.computeMs)||!Number.isSafeInteger(r.scans)||r.scans<0))throw Error("Incomplete or invalid fusion experiment");
console.log("Recorded",rows.length,navigation.length,fixtures.length,"trials for",revision);
console.log("PHASE_IV_FUSION_SUMMARY "+JSON.stringify(fusion.summarizeFusion(rows)));
