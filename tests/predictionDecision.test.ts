import {describe,expect,it} from "vitest";
import {forecastExample,FORECAST_DT} from "../lib/trajectoryDemo";
import {comparePredictionDecisions} from "../lib/predictionDecision";
describe("prediction-informed decision teaching experiment",()=>{
 it("compares identical history and future reference and avoids a scripted crossing",()=>{
  const x=forecastExample("straight",3,.25),r=comparePredictionDecisions(x.history,x.times,x.truth,FORECAST_DT,.25);
  expect(r.rows[0].decision).toBe("proceed");expect(r.rows[0].executedConflict).toBe(true);
  expect(r.rows[1].decision).toBe("hold");expect(r.rows[1].executedConflict).toBe(false);
  expect(r.rows[1].ade).toBeCloseTo(0);expect(r.rows[2].ade).toBeCloseTo(0);
 });
 it("future reference affects evaluation, never forecast or authorization",()=>{
  const x=forecastExample("straight",3,.25),a=comparePredictionDecisions(x.history,x.times,x.truth,FORECAST_DT,.25),b=comparePredictionDecisions(x.history,x.times,x.truth.map(p=>({x:p.x+100,y:p.y})),FORECAST_DT,.25);
  expect(a.rows.map(r=>[r.decision,r.minimumMargin])).toEqual(b.rows.map(r=>[r.decision,r.minimumMargin]));
 });
 it("uncertainty inflation never increases the clearance margin",()=>{
  const x=forecastExample("turn",3,.25),a=comparePredictionDecisions(x.history,x.times,x.truth,FORECAST_DT,0),b=comparePredictionDecisions(x.history,x.times,x.truth,FORECAST_DT,.6);
  expect(b.rows[2].minimumMargin).toBeLessThanOrEqual(a.rows[2].minimumMargin);
  expect(b.rows[2].ade).toBe(a.rows[2].ade);
 });
});
