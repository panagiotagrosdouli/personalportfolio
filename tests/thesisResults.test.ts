import {describe,it,expect} from "vitest";
import {controlledResults,matchedResults,riskResults,exploratoryAblations,vruClasses} from "../data/thesisResults";
describe("published thesis aggregate evidence",()=>{
 it("contains exactly five model families for each of the four controlled VRU categories",()=>{
  expect(controlledResults).toHaveLength(20);
  for(const vru of vruClasses){const rows=controlledResults.filter(r=>r.vru===vru);expect(new Set(rows.map(r=>r.model)).size).toBe(5);expect(rows.every(r=>r.ade>0&&r.fde>0)).toBe(true);}
  expect(controlledResults.filter(r=>r.nll!==null)).toHaveLength(4);
 });
 it("keeps matched and calibration cohorts separate",()=>{expect(matchedResults).toHaveLength(3);expect(riskResults.windows).toBe(27);expect(riskResults.brier).toBeCloseTo(.00547037,7);});
 it("never treats historical ablation rows as final",()=>{expect(exploratoryAblations.every(r=>!r.eligible)).toBe(true);expect(new Set(exploratoryAblations.map(r=>r.stride)).size).toBe(2);});
});
