import {describe,expect,it} from "vitest";
import {cooperativeAuthorization,cooperativeEvidence,routeExecutionAccepted,verifiedAerialHandoff,validatedAerialPriorCount,type CooperativeEvidence} from "../lib/cooperativeSupervisor";
import {createCampusEvidence,NX,NY} from "../lib/portfolioSlam";
import {createFlightDiagnostics,summarizeFlight} from "../lib/flightDiagnostics";
import type {GroundMissionEvidence} from "../lib/autonomousGroundMission";
const ground:GroundMissionEvidence={phase:"hold",returnOutcome:"returned",explorationEnd:"budget",frontiersReached:1,frontiersRejected:0,home:{x:1,y:2},homeErrorUnits:1,elapsedSeconds:40};
describe("guarded cooperative handoff",()=>{
 it("rejects malformed or contradictory weak prior payloads",()=>{
  const prior=new Float32Array(NX*NY);prior[10]=-.18;prior[20]=-.12;
  expect(validatedAerialPriorCount(prior)).toBe(2);expect(validatedAerialPriorCount(new Float32Array(2))).toBe(0);
  for(const value of [NaN,Infinity,.1,-.2]){prior[30]=value;expect(validatedAerialPriorCount(prior)).toBe(0);}
 });
 it("rejects incomplete or invalid physical execution observations",()=>{
  const plan:CooperativeEvidence={version:1,aerial:"accepted",priorCells:12,ground:"returned",groundScans:50,groundTime:40,humanoid:"planned",reason:"test",routePoints:[],steps:4,plannedDistanceM:1,plannedDuration:4};
  const measured={elapsed:4,endpointErrorM:.001,steps:4,samples:100,maxAnkleErrorM:.002,maxStanceErrorM:.003,maxSoleErrorM:.003,observedStepIndices:5};
  expect(routeExecutionAccepted(plan,measured)).toBe(true);
  expect(routeExecutionAccepted(plan,{...measured,observedStepIndices:4})).toBe(false);
  expect(routeExecutionAccepted(plan,{...measured,maxAnkleErrorM:-1})).toBe(false);
  expect(routeExecutionAccepted(plan,{...measured,maxStanceErrorM:.02})).toBe(false);
  for(const value of [undefined,NaN,Infinity,-.001,.011])expect(routeExecutionAccepted(plan,{...measured,maxSoleErrorM:value})).toBe(false);
  for(const samples of [Infinity,NaN,4.5])expect(routeExecutionAccepted(plan,{...measured,samples})).toBe(false);
  expect(routeExecutionAccepted(plan,{...measured,observedStepIndices:6})).toBe(false);
  expect(routeExecutionAccepted({...plan,plannedDuration:-1},measured)).toBe(false);
 });
 it("requires selected landing, registered prior and successful estimated return",()=>{
  const aerial=createCampusEvidence();expect(cooperativeAuthorization(aerial,2,ground,50,.1).allowed).toBe(false);
  aerial.localRegistration={x:0,z:0,kind:"launch-area-schematic"};
  aerial.landing={status:"candidate",tested:1,scanTime:40,candidate:{x:0,z:0,coverage:1,slopeDeg:0,reliefM:0,uncertaintyM:.1,clearanceM:1.6,score:.9}};
  expect(cooperativeAuthorization(aerial,2,ground,50,.1).allowed).toBe(false);
  aerial.landingExecuted=true;
  expect(cooperativeAuthorization(aerial,0,ground,50,.1).allowed).toBe(false);
  expect(cooperativeAuthorization(aerial,2,{...ground,returnOutcome:"return-stalled"},50,.1).allowed).toBe(false);
  expect(cooperativeAuthorization(aerial,2,ground,5,.1).allowed).toBe(false);
  expect(cooperativeAuthorization(aerial,2,ground,50,.1).allowed).toBe(false);
  aerial.exploration={state:"land",reason:"returned-to-launch-hover",observedColumns:30,selectedGoals:1,completedGoals:1,returned:true};
  aerial.aerialTransfer={schema:"pg-aerial-map/1",registration:{kind:"launch-area-schematic",x:0,z:0,uncertaintyCalibrated:false,assumedMarginM:.3},cellSizeM:.5,cols:22,rows:12,cells:[],unknownCells:264,weakPriorCells:2,excludedPriorCells:1,accounting:{rawPriorCells:3,transferredPriorCells:2,excludedUnknownCells:1,excludedAmbiguousCells:0,excludedElevatedCells:0,excludedClearanceCells:0,inputShapeValid:true},scope:"test fixture"};
  expect(cooperativeAuthorization(aerial,3,ground,50,.1).allowed).toBe(false);
  expect(cooperativeAuthorization(aerial,2,ground,50,.1).allowed).toBe(false); // Missing physical contact.
  aerial.flight=summarizeFlight(createFlightDiagnostics(),0,true);
  aerial.landingEndpointErrorM=.05;
  expect(cooperativeAuthorization(aerial,2,ground,50,.1).allowed).toBe(true);
  for(const frontiersReached of [0,-1,.5,NaN,Infinity])expect(cooperativeAuthorization(aerial,2,{...ground,frontiersReached},50,.1).allowed).toBe(false);
  expect(verifiedAerialHandoff(aerial,2)).toBe(true);
  const report=aerial.aerialTransfer;
  const accounting=report.accounting!;
  for(const broken of [
    {...accounting,rawPriorCells:4},
    {...accounting,transferredPriorCells:1},
    {...accounting,excludedUnknownCells:0},
    {...accounting,excludedUnknownCells:-1,excludedAmbiguousCells:2},
    {...accounting,inputShapeValid:false},
    {...accounting,rawPriorCells:NaN}
  ]) expect(verifiedAerialHandoff({...aerial,aerialTransfer:{...report,accounting:broken}},2)).toBe(false);
  expect(verifiedAerialHandoff({...aerial,aerialTransfer:{...report,accounting:undefined}},2)).toBe(false);
  expect(verifiedAerialHandoff({...aerial,landingEndpointErrorM:.101},2)).toBe(false);
  expect(verifiedAerialHandoff({...aerial,landingEndpointErrorM:NaN},2)).toBe(false);
  expect(verifiedAerialHandoff({...aerial,localRegistration:{...aerial.localRegistration,x:1}},2)).toBe(false);
  expect(verifiedAerialHandoff({...aerial,aerialTransfer:undefined},2)).toBe(false);
  for(const scans of [NaN,Infinity,12.5])expect(cooperativeAuthorization(aerial,2,ground,scans,.1).allowed).toBe(false);
  expect(cooperativeAuthorization(aerial,2,{...ground,homeErrorUnits:-1},50,.1).allowed).toBe(false);
  expect(cooperativeAuthorization(aerial,2,ground,50,.3).allowed).toBe(false);
  expect(cooperativeAuthorization(aerial,2,{...ground,homeErrorUnits:4},50,.1).allowed).toBe(false);
  expect(cooperativeEvidence(aerial,2,ground,50,40,undefined).humanoid).toBe("hold");
 });
});
