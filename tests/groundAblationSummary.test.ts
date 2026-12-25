import {describe,it,expect} from "vitest";
import evidence from "../docs/evidence/ground/ablation-a5f81eb-summary.json";
import {summarizeGroundAblations} from "../lib/groundAblationSummary";
describe("retained ground study",()=>{
 it("preserves each matched condition and the original outcome counts",()=>{
  expect(evidence.rows).toHaveLength(204);
  const a=summarizeGroundAblations(evidence.rows);
  expect(a).toHaveLength(17);
  expect(a.every(r=>r.n===12)).toBe(true);
  expect(new Set(evidence.rows.map(r=>[r.policy,r.scenario,r.batch,r.priorCells].join("|"))).size).toBe(204);
  expect(a.filter(r=>r.policy!=="unprotected").every(r=>r.verified===0)).toBe(true);
  expect(a.find(r=>r.policy==="unprotected")).toMatchObject({verified:2,conflictTicks:233,blockedTicks:268});
  expect(a.find(r=>r.policy==="experimental-first-return-turn-range-static")?.meanTravelM).toBeCloseTo(7.3862909732,8);
  expect(a.find(r=>r.policy==="experimental-first-return-turn-range-active-scan")?.meanTravelM).toBeCloseTo(12.0529559234,8);
 });
});
