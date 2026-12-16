import {createRequire} from "node:module";
import {resolve,join} from "node:path";
import {readFileSync,mkdirSync,writeFileSync} from "node:fs";
import {createHash} from "node:crypto";
import {performance} from "node:perf_hooks";
const require=createRequire(import.meta.url);
const [compiled,out,revision,footprint]=process.argv.slice(2);
if(!compiled||!out||!revision||!footprint)throw Error("Usage: node scripts/campus-exterior-study.mjs COMPILED OUTPUT REVISION FOOTPRINT");
const {CampusMetricWorld,campusWorldFromGeoJSON}=require(resolve(compiled,"campusMetricWorld.js"));
const {CampusScaleMission}=require(resolve(compiled,"campusScaleMission.js"));
const {evaluateCampusCoverage}=require(resolve(compiled,"campusCoverage.js"));
const raw=readFileSync(footprint),campus=campusWorldFromGeoJSON(JSON.parse(raw)),compact=new CampusMetricWorld([{x:-20,z:-30},{x:20,z:-30},{x:20,z:30},{x:-20,z:30}]);
const cases=[
 ["compact",compact,"cooperative","nominal",6101,2400],
 ["compact",compact,"ground","lowTraction",6102,1500],
 ["compact",compact,"ground","crossing",6103,1500],
 ["compact",compact,"ground","dropout",6104,1500],
 ["campus",campus,"aerial","gust",6105,900],
 ["campus",campus,"ground","nominal",6106,1500],
 ["compact",compact,"ground","gnssDenied",6108,1500],
 ["compact",compact,"ground","gnssDeniedSpeed",6108,1500],
 ["compact",compact,"ground","gnssDeniedSpeedHeading",6108,1500],
 ["campus",campus,"cooperative","nominal",6107,2400],
 ["compact",compact,"cooperative","nominalCellDisk",6101,2400],
 ["campus",campus,"cooperative","nominalCellDisk",6107,2400],
 ["compact",compact,"cooperative","nominalPerimeter",6101,2400],
 ["campus",campus,"cooperative","nominalPerimeter",6107,2400],
 ["campus",campus,"cooperative","nominalLimitedFrontiers",6107,2400],
 ["compact",compact,"cooperative","nominalSorties",6101,2400],
 ["campus",campus,"cooperative","nominalSorties",6107,2400],
 ["compact",compact,"cooperative","nominalTaskAware",6101,2400],
 ["campus",campus,"cooperative","nominalTaskAware",6107,2400],
];
const rows=[];mkdirSync(out,{recursive:true});
const result={schema:"pg-campus-exterior-study/1",tested_commit:revision,footprintSha256:createHash("sha256").update(raw).digest("hex"),scope:"Synthetic numerical study; no rendering, hardware, calibrated digital twin, or success promotion. All outcomes retained.",runtime:process.version,rows};
for(const [worldName,world,mode,scenario,seed,maxSeconds] of cases){
 const t=performance.now(),mission=new CampusScaleMission(world,mode,seed,scenario);
 let exception=null;
 try{while(!mission.terminal&&mission.seconds<maxSeconds)mission.step();}catch(error){exception=String(error);}
 const coverage=evaluateCampusCoverage(mission),row={world:worldName,mode,scenario,seed,studyLimitSeconds:maxSeconds,studyOutcome:exception?"exception":mission.terminal?mission.stage:"study-timeout",exception,computeMs:performance.now()-t,coverage,...mission.summary()};
 rows.push(row);writeFileSync(join(out,"campus-exterior-study.json"),JSON.stringify(result,null,2)+"\n");
 console.log(JSON.stringify({world:worldName,mode,scenario,outcome:row.studyOutcome,reason:row.reason,simSeconds:row.seconds,groundCheckpoints:row.groundCheckpointsReached,clearanceGeometry:row.clearanceGeometry,groundFootprintM:row.groundFootprintM,facadeFraction:coverage.facadeFraction,reachableObservedFraction:coverage.reachableObservedFraction,labeledGroundAccuracy:coverage.labeledGroundAccuracy,groundMeanNees:row.groundMeanNees,groundFixes:row.groundFixes,groundFixAttempts:row.groundFixAttempts,groundFixRejected:row.groundFixRejected,lidarObservability:row.lidarObservability,groundFixConsecutiveRejected:row.groundFixConsecutiveRejected,planningProgressMps:row.planningProgressMps,lastEstimatedReturnSeconds:row.lastEstimatedReturnSeconds,groundSpeedObservations:row.groundSpeedObservationCount,groundHeadingAccepted:row.groundHeadingAccepted,groundHeadingRejected:row.groundHeadingRejected,groundHeadingMissing:row.groundHeadingMissing,groundHeadingRmseRad:row.groundHeadingRmseRad,groundRmseM:row.groundRmseM,groundUncertaintyM:row.groundUncertaintyM,returnStartClear:row.returnStartClear,returnNominalClear:row.returnNominalClear,dockAlternative:row.dockAlternative,explorationGoals:row.explorationGoals,explorationGoalLimit:row.explorationGoalLimit,sortieMode:row.sortieMode,sortieReturns:row.sortieReturns,sortieDepartures:row.sortieDepartures,sortieReturnIntent:row.sortieReturnIntent,sortieRecoveryReason:row.sortieRecoveryReason,observationRequest:row.observationRequest,taskPrioritizedFrontiers:row.taskPrioritizedFrontiers,taskEvidenceAtPerimeter:row.taskEvidenceAtPerimeter,taskEvidenceAtHandoff:row.taskEvidenceAtHandoff,perimeterObservedRevision:row.perimeterObservedRevision,perimeterObservedSeconds:row.perimeterObservedSeconds,explorationEnd:row.explorationEnd,groundReturned:row.groundReturned,stoppingLimitedTicks:row.stoppingLimitedTicks,stoppingBrakeTicks:row.stoppingBrakeTicks,planningClearanceRejects:row.planningClearanceRejects,frontierClearanceAbandons:row.frontierClearanceAbandons,frontierSettlingScans:row.frontierSettlingScans,frontierSettlementTimeouts:row.frontierSettlementTimeouts,frontierApproachLimits:row.frontierApproachLimits,flightCrossTrackRmseM:row.flightEvidence.routeCrossTrackRmseM,flightPeakTiltDeg:row.flightEvidence.peakTiltDeg,humanoidDistanceM:row.humanoidDistanceM,gaitEvidence:row.gaitEvidence}));
}
if(rows.some(r=>r.exception))process.exitCode=1;
