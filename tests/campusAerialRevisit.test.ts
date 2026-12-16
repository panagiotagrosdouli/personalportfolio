import {describe,it,expect} from "vitest";
import {CampusMetricWorld} from "../lib/campusMetricWorld";
import {planAerialRevisit} from "../lib/campusAerialRevisit";
import {MetricOccupancy} from "../lib/metricOccupancy";
const w=new CampusMetricWorld([{x:-20,z:-20},{x:20,z:-20},{x:20,z:20},{x:-20,z:20}]),home={x:0,y:15,z:33};
describe("observation-driven aerial revisits and map counters",()=>{
 it("selects an exterior revisit with a high return route and explicit budgets",()=>{
  const plan=planAerialRevisit(w,[{x:0,y:9,z:0}],home,[],400,30,160);
  expect(plan).toBeDefined();expect(w.groundClear(plan!.target,2)).toBe(true);
  expect(plan!.route[0].y).toBe(15);expect(plan!.route.at(-1)).toEqual(home);
  expect(planAerialRevisit(w,[{x:0,y:9,z:0}],home,[],15,1,160)).toBeUndefined();
  expect(planAerialRevisit(w,[],home,[],400,30,160)).toBeUndefined();
 });
 it("tracks exact sparse free/occupied counts after contradictory observations",()=>{
  const g=new MetricOccupancy(.25);g.integrateScan({x:.125,z:.125},[{end:{x:1.125,z:.125},hit:true}],1);
  for(let i=2;i<10;i++)g.integrateScan({x:.125,z:.125},[{end:{x:2.125,z:.125},hit:false}],i);
  const c=[...g.observed()];expect(g.counts).toEqual({free:c.filter(v=>v.state==="free").length,occupied:c.filter(v=>v.state==="occupied").length});
  expect(g.replaceRaster(Float32Array.from([-1,1,0,0]),2,2,10)).toBe(true);expect(g.counts).toEqual({free:1,occupied:1});
 });
});
