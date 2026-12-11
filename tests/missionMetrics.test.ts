import {describe,it,expect} from "vitest";
import {missionMetricRows,missionMetricsCsv} from "../lib/missionMetrics";
import {createCampusEvidence,NX,NY} from "../lib/portfolioSlam";
import type {MissionResult} from "../lib/missionResult";
const mission=():MissionResult=>({map:new Float32Array(NX*NY),decision:{status:"hold",distanceM:0,clearanceM:.42,knownCells:0},trail:[],groundPose:{x:0,z:0},scans:0,observedCells:0,priorCells:0,loops:0,rmse:0,simTime:0,explorationEnd:"budget"});
describe("engineering metric export",()=>{
 it("preserves missing measurements rather than reporting fake zero error",()=>{
  const r=mission();r.aerial=createCampusEvidence();
  const metrics=missionMetricRows(r);
  expect(metrics.find(m=>m.system==="UGV"&&m.metric==="Position RMSE")?.value).toBeNull();
  expect(metrics.find(m=>m.metric==="Sensor-only position RMSE")?.value).toBeNull();
  expect(metrics.find(m=>m.metric==="Matched pairs")?.value).toBeNull();
 });
 it("keeps actual zero accepted updates and paired localization values distinct from missing data",()=>{
  const r=mission();r.aerial=createCampusEvidence();r.aerial.visualUpdates=0;r.aerial.visualMatchedPairs=7;r.aerial.localizationEvaluation={seconds:4,samples:480,baselinePositionRmseM:.2,fusedPositionRmseM:.25,baselineVelocityRmseMps:.3,fusedVelocityRmseMps:.32};
  const metrics=missionMetricRows(r);
  expect(metrics.find(m=>m.metric==="Accepted visual updates")?.value).toBe(0);
  expect(metrics.find(m=>m.metric==="Vision-assisted position RMSE")?.value).toBe(.25);
  expect(missionMetricsCsv(r)).toContain('"Localization","Sensor-only position RMSE","0.2","m"');
 });
 it("distinguishes measured touchdown from missing evidence and a hold from motion execution",()=>{
  const r=mission();r.aerial=createCampusEvidence();
  expect(missionMetricRows(r).find(m=>m.metric==="Horizontal landing endpoint error")?.value).toBeNull();
  r.aerial.landingEndpointErrorM=0;
  expect(missionMetricRows(r).find(m=>m.metric==="Horizontal landing endpoint error")?.value).toBe(0);
  expect(missionMetricRows(r).find(m=>m.metric==="Map decision")?.value).toBe("hold");
  expect(missionMetricRows(r).find(m=>m.metric==="Endpoint error")).toBeUndefined();
 });
 it("quotes CSV string values and encodes nonfinite observations as missing",()=>{
  const r=mission();r.aerial=createCampusEvidence();r.aerial.exploration={state:"hold",reason:'uncertain, "return"',observedColumns:3,selectedGoals:1,completedGoals:0,returned:false};r.scans=3;r.rmse=Infinity;
  expect(missionMetricsCsv(r)).toContain('"Exploration","Reason","uncertain, ""return""",""');
  expect(missionMetricsCsv(r)).toContain('"UGV","Position RMSE","","m"');
 });
});
