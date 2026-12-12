import {describe,expect,it} from "vitest";
import {previewObservation} from "../lib/previewObservation";
import {closeJournal,createJournal,recordStage} from "../lib/missionJournal";
const frame={missionPhase:"aerial-survey",flightPhysicsSeconds:"10.1",downwardRgbSeconds:"9.5",lastRangeReturnSeconds:"10",pointCloudSamples:"44",lidarScanCount:"23",flightAltitude:"12"};
describe("first-visit sensor milestone",()=>{
 it("requires contemporary data from both sensors",()=>{
  expect(previewObservation(frame)).toMatchObject({seconds:10.1,voxels:44});
  for(const delta of [{downwardRgbSeconds:undefined},{downwardRgbSeconds:"8"},{downwardRgbSeconds:"11"},{lastRangeReturnSeconds:"9"},{lastRangeReturnSeconds:"NaN"},{pointCloudSamples:"0"},{flightPhysicsSeconds:"9"},{flightAltitude:"0.18"},{pilotActive:"true"},{missionPhase:"landed"}]){
   expect(previewObservation({...frame,...delta})).toBeUndefined();
  }
 });
 it("cannot confer mission success",()=>{
  const journal=recordStage(createJournal("1","flight","t"),{robot:"uav",transition:"sensor-observed",simulationSeconds:10.1,outcome:"observed"},"t");
  expect(journal.outcome).toBe("running");
  expect(closeJournal(journal,"skip","t").outcome).toBe("aborted");
 });
});
