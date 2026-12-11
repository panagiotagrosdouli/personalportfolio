import {describe,it,expect} from "vitest";
import {createJournal,recordStage,closeJournal} from "../lib/missionJournal";
describe("mission journal",()=>{
 const now="2026-12-10T00:00:00Z";
 it("never treats a cinematic handoff or a missing stage as scientific completion",()=>{
  expect(closeJournal(createJournal("1","flight",now),"presentation-complete",now).outcome).toBe("presentation-complete");
  expect(closeJournal(createJournal("2","cooperative",now),"presentation-complete",now).outcome).toBe("partial");
  expect(closeJournal(createJournal("3","cooperative",now),"skip",now).outcome).toBe("aborted");
 });
 it("requires accepted exploration as well as landing, return and motion",()=>{
  let j=createJournal("4","cooperative",now);
  j=recordStage(j,{robot:"uav",transition:"aerial-handoff",simulationSeconds:null,outcome:"accepted"},now);
  const noFrontier=recordStage(j,{robot:"ugv",transition:"ground-exploration",simulationSeconds:29,outcome:"partial"},now);
  const returned=recordStage(noFrontier,{robot:"ugv",transition:"ground-return",simulationSeconds:30,outcome:"accepted"},now);
  expect(closeJournal(recordStage(returned,{robot:"humanoid",transition:"route-execution",simulationSeconds:10,outcome:"accepted"},now),"presentation-complete",now).outcome).toBe("partial");
  j=recordStage(j,{robot:"ugv",transition:"ground-exploration",simulationSeconds:29,outcome:"accepted"},now);
  j=recordStage(j,{robot:"ugv",transition:"ground-return",simulationSeconds:30,outcome:"accepted"},now);
  expect(closeJournal(j,"presentation-complete",now).outcome).toBe("partial");
  j=recordStage(j,{robot:"humanoid",transition:"route-execution",simulationSeconds:10,outcome:"accepted"},now);
  expect(closeJournal(j,"presentation-complete",now).outcome).toBe("completed");
 });
});