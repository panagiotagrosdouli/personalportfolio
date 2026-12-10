import {createRequire} from "node:module";
import {mkdirSync,writeFileSync} from "node:fs";
import {resolve} from "node:path";
const require=createRequire(import.meta.url);
const [compiled,out,subset]=process.argv.slice(2);
if(!compiled||!out)throw Error("Usage: node scripts/phase-four-evidence.mjs <compiled lib dir> <out dir> [subset]");
const fusion=require(resolve(compiled,"phaseFourBenchmark.js")),nav=require(resolve(compiled,"recedingPrediction.js")),marker=require(resolve(compiled,"markerStudy.js")),{WORLDS}=require(resolve(compiled,"phaseThreeBenchmark.js"));
mkdirSync(out,{recursive:true});
function save(name,rows,summary){writeFileSync(resolve(out,name+".json"),JSON.stringify({scope:"synthetic educational experiments, not physical robot validation",node:process.version,rows,summary},null,2));const keys=Object.keys(rows[0]).filter(k=>!Array.isArray(rows[0][k])&&typeof rows[0][k]!=="object"||rows[0][k]===null);writeFileSync(resolve(out,name+".csv"),[keys.join(","),...rows.map(r=>keys.map(k=>r[k]??"").join(","))].join("\n"));}
const navigation=nav.runNavigationStudy();save("navigation",navigation,nav.summarizeNavigation(navigation));
const fixtures=marker.runMarkerStudy();save("marker",fixtures,{truePositive:fixtures.filter(r=>r.present&&r.detected).length,falseNegative:fixtures.filter(r=>r.present&&!r.detected).length,falsePositive:fixtures.filter(r=>!r.present&&r.detected).length,trueNegative:fixtures.filter(r=>!r.present&&!r.detected).length});
const rows=[];for(const w of WORLDS)for(const seed of subset==="subset"?fusion.FUSION_SEEDS.slice(0,2):fusion.FUSION_SEEDS)for(const p of fusion.FUSION_POLICIES)for(const c of ["nominal","low-traction","initial-pose-error"]){rows.push(fusion.runFusionTrial(w,seed,p,c));save("fusion",rows,fusion.summarizeFusion(rows));}
console.log("Recorded",rows.length,navigation.length,fixtures.length,"trials");
