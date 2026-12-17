import {describe,it,expect} from "vitest";
import {referenceFacadeRows,referenceRibbonAssembly} from "../lib/campusFacadeV2";
describe("photo-referenced ECE facade",()=>{
 it("uses broad thin upper window ribbons and distinct ground-level glazing",()=>{
  const rows=referenceFacadeRows(26,true);
  expect(rows).toHaveLength(9);
  expect(rows.filter(r=>!r.ground).every(r=>r.width>7&&r.height<1)).toBe(true);
  expect(rows.filter(r=>r.ground).every(r=>r.height===2.16)).toBe(true);
  expect(rows.every(r=>Math.abs(r.u)+r.width/2+.06<13)).toBe(true);
 });
 it("keeps all decorative frames shallow, without thick projecting surrounds",()=>{
  const parts=referenceRibbonAssembly(8, .96);
  expect(parts.filter(p=>p.finish==="glazing")).toHaveLength(1);
  expect(parts.every(p=>p.n+p.depth/2<.12)).toBe(true);
  expect(parts.filter(p=>p.finish==="frame").length).toBeGreaterThan(8);
  expect(referenceRibbonAssembly(NaN,1)).toEqual([]);
  expect(referenceFacadeRows(1,false)).toEqual([]);
 });
});
