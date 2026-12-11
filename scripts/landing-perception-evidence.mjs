import { createRequire } from "node:module";
import { resolve } from "node:path";
const require = createRequire(import.meta.url);
if (!process.argv[2]) throw Error("Supply the compiled module directory");
const root = resolve(process.argv[2]);
const { landingGearDrop } = require(resolve(root, "landingGearStudy.js"));
const { runMarkerStudy, MARKER_CONDITIONS } = require(resolve(root, "markerStudy.js"));
const markers = {};
for (const policy of ["legacy", "chroma"]) {
  const rows = runMarkerStudy(policy);
  const detected = rows.filter(r => r.detected);
  const tp = detected.filter(r => r.present).length;
  const positives = rows.filter(r => r.present).length;
  markers[policy] = {
    tp, fn: positives - tp, fp: detected.length - tp,
    tn: rows.length - positives - (detected.length - tp),
    recall: tp / positives, precision: detected.length ? tp / detected.length : null,
    byCondition: Object.fromEntries(MARKER_CONDITIONS.map(condition => {
      const trials = rows.filter(r => r.condition === condition);
      const accepted = trials.filter(r => r.detected);
      const errors = accepted.flatMap(r => r.positionErrorM === null ? [] : [r.positionErrorM]);
      return [condition, { trials: trials.length, accepted: accepted.length,
        rmseM: errors.length ? Math.sqrt(errors.reduce((s,e)=>s+e*e,0)/errors.length) : null }];
    })),
  };
}
const drops = [480,960,1920,3840].flatMap(hz =>
  [[.12,0,0],[.25,.04,.3],[1,0,0]].map(([v,tilt,lateral])=>landingGearDrop(v,tilt,lateral,hz)));
console.log(JSON.stringify({scope:"Synthetic marker fixtures and isolated drop rig",markers,drops},null,2));
