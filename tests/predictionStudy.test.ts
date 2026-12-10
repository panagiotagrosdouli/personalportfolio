import {describe,it,expect} from "vitest";
import {forecastObserved,interpolatedClearance,createStudyCase,decideFromHistory,runPredictionStudy,summarizePrediction} from "../lib/predictionStudy";
describe("irregular observation prediction study",()=>{
 it("fits exact constant acceleration with missing timestamps",()=>{
  const h=[-2,-1.25,-.25].map(t=>({t,x:2+3*t+.5*t*t,y:1-t}));
  expect(forecastObserved(h,[0,1,2],"acceleration",.05)?.points[2].x).toBeCloseTo(10,8);
  expect(forecastObserved(h,[0,1,2],"acceleration",.05)?.points[2].y).toBeCloseTo(-1,8);
 });
 it("detects an interpolated crossing missed by endpoint checks",()=>{
  expect(interpolatedClearance([{x:-1,y:0},{x:1,y:0}],[{x:0,y:-1},{x:0,y:1}])).toBeCloseTo(0);
 });
 it("uses observation histories, not future truth, for decisions",()=>{
  const c=createStudyCase("occlusion",4101),a=decideFromHistory(c.history,c.times,"uncertainty-cv",c.sigma);
  c.truth[0][0]={x:1000,y:1000};
  expect(decideFromHistory(c.history,c.times,"uncertainty-cv",c.sigma)).toEqual(a);
  expect(decideFromHistory([[]],c.times,"velocity",c.sigma).hold).toBe(true);
 });
 it("computes 640 actual policy trials and keeps all outcomes",()=>{
  const rows=runPredictionStudy();expect(rows).toHaveLength(640);expect(rows.every(r=>Number.isFinite(r.executedClearance)&&r.forecastAgents>0)).toBe(true);
  expect(summarizePrediction(rows).every(r=>r.n===160)).toBe(true);
 });
});
