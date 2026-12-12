import {describe,it,expect} from "vitest";
import {GroundForecastAudit} from "../lib/groundForecastAudit";
import {createGroundPedestrian} from "../lib/groundPedestrian";
describe("paired ground forecast evaluation",()=>{
 it("compares all models on the same horizons without altering the observation state",()=>{
  const s=createGroundPedestrian(1);
  s.history=[0,.25,.5,.75,1].map(t=>({t,x:2+t,y:3-.2*t}));
  const before=JSON.stringify(s),a=new GroundForecastAudit();
  a.observe(s,1,t=>({x:2+t,y:3-.2*t}));
  a.observe(s,1.1,t=>({x:2+t,y:3-.2*t}));
  const r=a.result();
  expect(r.compared).toBe(1);expect(r.eligible).toBe(1);
  expect(r.models.every(m=>m.horizons.every(h=>h.samples===1&&h.meanErrorM!<1e-8))).toBe(true);
  expect(r.models[0].horizons.every(h=>h.empiricalCoverage===1&&h.meanRadiusM!>0)).toBe(true);
  expect(r.models.filter(m=>m.model==='acceleration'||m.model==='recent-cv').every(m=>m.horizons.every(h=>h.empiricalCoverage===null&&h.meanRadiusM===null))).toBe(true);
  expect(r.models.find(m=>m.model==='recent-guarded')?.horizons.every(h=>h.empiricalCoverage===1&&h.meanRadiusM!>0)).toBe(true);
  expect(JSON.stringify(s)).toBe(before);
 });
 it("excludes stale or insufficient observations and never fabricates coverage",()=>{
  const s=createGroundPedestrian(2),a=new GroundForecastAudit();
  s.history=[{t:0,x:1,y:2}];a.observe(s,1,()=>({x:1,y:2}));
  expect(a.result().compared).toBe(0);
  expect(a.result().models.every(m=>m.horizons.every(h=>h.meanErrorM===null))).toBe(true);
 });
});
