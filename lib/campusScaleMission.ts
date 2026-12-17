import {AerialGroundBand,compareRobotMaps} from "./multiRobotAgreement";
import {CampusMetricWorld,perimeterCheckpoints} from "./campusMetricWorld";
import {MetricOccupancy,planMetricFrontier,type MetricPoint,type MetricRay} from "./metricOccupancy";
import {createQuadrotorDynamicsState,stepQuadrotorDynamics,campusWind,type FlightVector} from "./dronePhysics";
import {createSurveyGuidance,mappedSurveyRoute,resetSurveyLeg,surveyGuidance} from "./flightTrajectory";
import {landingPhase} from "./landingAssessment";
import {advanceAerialEstimator,bodyToWorld,createAerialEstimator,createAerialSensors,estimatedReturn,sampleAerialSensors} from "./aerialLocalization";
import {advancePose,createGroundDrive,createWheelEncoder,mapToScene,measureWheelEncoder,safeVelocity,sceneToMap,SCENE_SCALE,stepGroundDrive,type Beam,type Pose} from "./portfolioSlam";
import {createPoseFilter,normalizedSquaredError,predictPose,simulateGyro,uncertaintyEllipse,updatePose} from "./slamFusion";
import {createMotionMonitor,observeGroundMotion,simulateGroundSpeed} from "./groundRobustness";
import {CampusMapArchive,type CampusMapReplay} from "./campusMapRefinement";
import {sampleHumanoidRoute,validLeg,type HumanoidRoutePlan} from "./humanoidRoute";
import {planCampusGait} from "./campusGaitPlanner";
import {CampusMissionBudget,IndependentFixWatchdog} from "./campusMissionBudget";
import {walkingObservationRequest,requestedRegionEvidence,validGroundMapReceipt,type GroundObservationRequest} from "./campusCooperation";
import {CampusFrontierArrival,frontierApproachSpeed,FRONTIER_ARRIVAL_RADIUS_M} from "./campusFrontierArrival";
import {MAX_SORTIES,SORTIE_FRONTIERS,SortieReturnIntent,SortieDepartureDwell,mayResumeSortie,sortieFrontierCap} from "./campusSortiePolicy";
import {CampusLidarObservability} from "./campusLidarObservability";
import {createCampusHeadingSensor,fuseCampusHeading,sampleCampusHeading} from "./campusHeadingFusion";
import {campusPlanningRadius,limitCampusStoppingSpeed} from "./campusStoppingEnvelope";
import {CampusGaitEvidence,gaitLipmResidual} from "./campusGaitEvidence";
import {createFlightDiagnostics,sampleFlight,summarizeFlight} from "./flightDiagnostics";
import {chooseCampusFrontier,findCampusDockRoute,HOME_SETTLE_RADIUS_M,planHomeObservation,planKnownCampusRoute,withinCampusRegion} from "./campusRoutePlanner";
import {CampusScanReferences,registerCampusScan} from "./campusScanMatching";
import {planAerialRevisit} from "./campusAerialRevisit";
import {createGroundPedestrian,limitForPedestrian} from "./groundPedestrian";
import {segmentClearance} from "./predictionStudy";
export const CAMPUS_DT=1/60;
export type CampusMode="cooperative"|"aerial"|"ground";
export const CAMPUS_EXTERIOR_SCENARIOS={
 nominal:{windScale:1,lidarDropout:.015,groundFixDropout:0,friction:.95,actor:false},
 nominalCellDisk:{windScale:1,lidarDropout:.015,groundFixDropout:0,friction:.95,actor:false},
 nominalPerimeter:{windScale:1,lidarDropout:.015,groundFixDropout:0,friction:.95,actor:false},
 nominalLimitedFrontiers:{windScale:1,lidarDropout:.015,groundFixDropout:0,friction:.95,actor:false},
 nominalSorties:{windScale:1,lidarDropout:.015,groundFixDropout:0,friction:.95,actor:false},
 nominalTaskAware:{windScale:1,lidarDropout:.015,groundFixDropout:0,friction:.95,actor:false},
 gust:{windScale:2,lidarDropout:.015,groundFixDropout:0,friction:.95,actor:false},
 lowTraction:{windScale:1,lidarDropout:.015,groundFixDropout:0,friction:.35,actor:false},
 dropout:{windScale:1,lidarDropout:.18,groundFixDropout:.45,friction:.95,actor:false},
 crossing:{windScale:1,lidarDropout:.015,groundFixDropout:0,friction:.95,actor:true},
 gnssDenied:{windScale:1,lidarDropout:.015,groundFixDropout:1,friction:.95,actor:false},
 gnssDeniedSpeed:{windScale:1,lidarDropout:.015,groundFixDropout:1,friction:.95,actor:false},
 gnssDeniedSpeedHeading:{windScale:1,lidarDropout:.015,groundFixDropout:1,friction:.95,actor:false},
} as const;
export type CampusScenario=keyof typeof CAMPUS_EXTERIOR_SCENARIOS;
export function campusFrontierLimit(scenario:CampusScenario){return scenario==="nominalPerimeter"?0:(scenario==="nominalLimitedFrontiers"||scenario==="nominalTaskAware")?12:scenario==="nominalSorties"?MAX_SORTIES*SORTIE_FRONTIERS:40;}
type Scenario=typeof CAMPUS_EXTERIOR_SCENARIOS[CampusScenario];
export type CampusStage="uav"|"ugv"|"humanoid"|"reference-complete"|"hold";
const distance=(a:MetricPoint,b:MetricPoint)=>Math.hypot(a.x-b.x,a.z-b.z);
const wrap=(a:number)=>Math.atan2(Math.sin(a),Math.cos(a));
const clamp=(v:number,a:number,b:number)=>Math.max(a,Math.min(b,v));
const poseAt=(p:MetricPoint,a:number):Pose=>({...sceneToMap(p.x,p.z),a});
const metric=(p:Pose)=>mapToScene(p.x,p.y);
/** Public footprint is a prior for inspection, not free-space evidence. */
export function campusFlightPlan(world:CampusMetricWorld){
 const b=world.bounds,homeX=(b.west+b.east)/2,south=b.south+13;
 const route=mappedSurveyRoute({west:b.west-13,east:b.east+13,north:b.north-13,south},homeX,5.8);
 route.pop();
 route.push({x:homeX,y:15,z:south});
 // Systematic roof lanes at a distinct safe altitude.
 const rows=Math.ceil((b.south-b.north)/12);
 for(let j=0;j<=rows;j++){
  const z=b.south-(b.south-b.north)*j/rows;
  route.push({x:j%2?b.east+5:b.west-5,y:15,z},{x:j%2?b.west-5:b.east+5,y:15,z});
 }
 route.push({x:homeX,y:15,z:south},{x:homeX,y:5.8,z:south},{x:homeX,y:.18,z:south});
 return route;
}
/** Sample every crossed ground cell; use conservative footprint inflation. */
export function observedSegment(grid:MetricOccupancy,a:MetricPoint,b:MetricPoint,radius:number){
 const d=distance(a,b);
 if(!Number.isFinite(d)||d>12)return false;
 if(grid.clearanceGeometry==="cell-disk")return sweptCellDiskSegment(grid,a,b,radius);
 const n=Math.max(1,Math.ceil(d/(grid.resolution/2)));
 for(let i=0;i<=n;i++){const c=grid.cell({x:a.x+(b.x-a.x)*i/n,z:a.z+(b.z-a.z)*i/n});if(!c||!grid.clear(c,radius))return false;}
 return true;
}
/** Traverse the complete supercover of a segment instead of sampled
 * centres. Every visited source cell must certify its full disk dilation.
 * This covers continuous positions along the segment, including corners. */
function sweptCellDiskSegment(grid:MetricOccupancy,a:MetricPoint,b:MetricPoint,radius:number){
 const start=grid.cell(a),end=grid.cell(b);if(!start||!end||!grid.clear(start,radius))return false;
 const dx=b.x-a.x,dz=b.z-a.z,sx=Math.sign(dx),sz=Math.sign(dz),r=grid.resolution;
 let i=start.i,j=start.j,tx=dx===0?Infinity:(grid.origin.x+(i+(sx>0?1:0))*r-a.x)/dx,tz=dz===0?Infinity:(grid.origin.z+(j+(sz>0?1:0))*r-a.z)/dz;
 const stepX=dx===0?Infinity:r/Math.abs(dx),stepZ=dz===0?Infinity:r/Math.abs(dz);
 while(i!==end.i||j!==end.j){
  const x=i===end.i?Infinity:tx,z=j===end.j?Infinity:tz;
  if(Math.abs(x-z)<1e-12){
   if(!grid.clear({i:i+sx,j},radius)||!grid.clear({i,j:j+sz},radius))return false;
   i+=sx;j+=sz;tx+=stepX;tz+=stepZ;
  }else if(x<z){i+=sx;tx+=stepX;}else{j+=sz;tz+=stepZ;}
  if(!grid.clear({i,j},radius))return false;
 }
 return true;
}
type KeyScan={pose:Pose;beams:Beam[]};
export class CampusScaleMission{
 readonly world:CampusMetricWorld;
 readonly mode:CampusMode;
 readonly seed:number;
 readonly scenarioId:CampusScenario;
 readonly scenario:Scenario;
 readonly pedestrian:ReturnType<typeof createGroundPedestrian>;
 private groundStart=0;
 map:MetricOccupancy;
 readonly mapArchive=new CampusMapArchive();
 private mapReplay?:CampusMapReplay;
 private returnSettledTicks=0;
 perimeterHomeObserved=false;
 private homeRecoveryTarget?:MetricPoint;
 private recoveryStarted:number|null=null;
 private recoveryPlanAt=-Infinity;
 homeRecoveryAttempts=0;
 returnRescanTicks=0;
 private lastHomeFailure:string|null=null;
 private returnGoal?:MetricPoint;
 dockAlternative=false;
 returnStartClear:boolean|null=null;
 returnNominalClear:boolean|null=null;
 private returnGoalCheckAt=-Infinity;
 mapRefinementStatus:"not-attempted"|"unverified"|"replaying"|"accepted"|"rejected"="not-attempted";
 mapRefinementResiduals:{beforeM:number;afterM:number}|null=null;
 mapRefinementScans=0;
 readonly flightRoute:FlightVector[];
 readonly drone:ReturnType<typeof createQuadrotorDynamicsState>;
 readonly flightGuide=createSurveyGuidance();
 readonly flightDiagnostics=createFlightDiagnostics();
 readonly aerialSensors:ReturnType<typeof createAerialSensors>;
 readonly aerialEstimate:ReturnType<typeof createAerialEstimator>;
 readonly points=new Map<string,FlightVector>();
 readonly aerialGroundBand=new AerialGroundBand();
 private groundLastScanSeconds:number|null=null;
 mapAgreement(){return {...compareRobotMaps(this.aerialGroundBand.snapshot(),this.map,this.seconds,this.groundLastScanSeconds),aerialBandCapacityDrops:this.aerialGroundBand.dropped};}
 readonly observedWalls=new Set<number>();
 readonly facadeBins=new Set<string>();
 readonly roofEvaluationBins=new Set<string>();
 readonly roofCells=new Set<string>();
 readonly aerialTrack:MetricPoint[]=[];
 readonly aerialRevisits:MetricPoint[]=[];
 aerialScans=0;
 aerialRevisitReason="prior-guided survey";
 private revisitChecked=false;
 readonly groundTrack:MetricPoint[]=[];
 groundRoute:MetricPoint[];
 groundIndex=1;
 perimeterTotal=0;
 groundTruth:Pose;
 groundEstimate:Pose;
 readonly groundHome:MetricPoint;
 readonly humanoidHome:MetricPoint;
 readonly observationRequest?:GroundObservationRequest;
 taskPrioritizedFrontiers=0;
 taskEvidenceAtPerimeter:ReturnType<typeof requestedRegionEvidence>|null=null;
 taskEvidenceAtHandoff:ReturnType<typeof requestedRegionEvidence>|null=null;
 readonly drive:ReturnType<typeof createGroundDrive>;
 readonly wheelEncoder=createWheelEncoder();
 readonly groundFilter:ReturnType<typeof createPoseFilter>;
 readonly groundMotionMonitor:ReturnType<typeof createMotionMonitor>;
 readonly groundSpeedFusion:boolean;
 readonly groundHeadingFusion:boolean;
 readonly groundHeadingSensor:ReturnType<typeof createCampusHeadingSensor>;
 readonly stages:{stage:CampusStage;seconds:number;reason:string}[]=[];
 readonly handoffs:{schema:"pg-campus-handoff/1";frame:"ece-local-metric-xz";from:"uav"|"ugv";to:"ugv"|"humanoid";seconds:number;revision:number;observations:number;uncertaintyM:number}[]=[];
 stage:CampusStage;
 reason="Ready";
 seconds=0;
 stageSeconds=0;
 tickCount=0;
 groundScans=0;
 groundFixes=0;
 readonly independentFixWatchdog=new IndependentFixWatchdog();
 scanMatches=0;
 rejectedScanMatches=0;
 keyframeMatches=0;
 rejectedKeyframeMatches=0;
 readonly missionBudget=new CampusMissionBudget();
 readonly lidarObservability=new CampusLidarObservability();
 lastEstimatedReturnSeconds:number|null=null;
 readonly scanReferences=new CampusScanReferences();
 groundPhase:"perimeter"|"explore"|"return"|"refine"="perimeter";
 explorationEnd:string|null=null;
 explorationGoals=0;
 readonly explorationGoalLimit:number;
 readonly sortieMode:boolean;
 readonly sortieReturns:{revision:number;stageSeconds:number;frontiers:number;uncertaintyM:number;reason:string|null;recoveryReason:string|null}[]=[];
 private readonly sortieIntent=new SortieReturnIntent();
 private readonly sortieDwell=new SortieDepartureDwell();
 sortieDepartures=0;
 private lastSortieFrontiers=0;
 perimeterObservedRevision:number|null=null;
 perimeterObservedSeconds:number|null=null;
 returnReserveM:number|null=null;
 groundPlan:MetricPoint[]=[];
 private explorationTargets:MetricPoint[]=[];
 private activeExplorationTarget?:MetricPoint;
 private navigationPlanAt=-Infinity;
 private returnCheckAt=-Infinity;
 private navigationPath:MetricPoint[]=[];
 homeMatches=0;
 groundTravelM=0;
 stoppingLimitedTicks=0;
 stoppingBrakeTicks=0;
 planningClearanceRejects=0;
 frontierClearanceAbandons=0;
 readonly frontierArrival=new CampusFrontierArrival();
 frontierSettlingScans=0;
 frontierSettlementTimeouts=0;
 frontierApproachLimits=0;
 groundErrorSquared=0;
 groundErrorSamples=0;
 groundHeadingErrorSquared=0;
 groundNeesSum=0;
 groundNeesSamples=0;
 groundNeesOutside95=0;
 groundSpeedObservationCount=0;
 groundHeadingAccepted=0;
 groundHeadingRejected=0;
 groundHeadingMissing=0;
 groundSpeedMissingCount=0;
 groundSpeed=0;
 groundTurn=0;
 groundMeasuredSpeed=0;
 groundMeasuredTurn=0;
 actorLimitedTicks=0;
 actorContacts=0;
 wheelAngles=[0,0];
 aerialVerified=false;
 groundReturned=false;
 groundReturnErrorM:number|null=null;
 groundContacts=0;
 flightContacts=0;
 routePlan?:HumanoidRoutePlan;
 routeRevision=0;
 humanoidTime=0;
 humanoidSamples=0;
 readonly gaitEvidence=new CampusGaitEvidence();
 gaitLipmResidualMps2:number|null=null;
 humanoidMaxFootErrorM=0;
 humanoidRigSamples=0;
 private rng:number;
 private lastScan?:KeyScan;
 private homeScan?:KeyScan;
 private beams:Beam[]=[];
 private groundCommand={speed:0,turn:0};
 private lastProgress=0;
 private lastProgressPose:MetricPoint;
 private frontierGoal?:MetricPoint;
 private frontierExclusions:{i:number;j:number}[]=[];
 private frontierPlanAt=-Infinity;
 constructor(world:CampusMetricWorld,mode:CampusMode="cooperative",seed=2026,scenarioId:CampusScenario="nominal"){
  this.world=world;this.mode=mode;this.seed=seed;this.rng=seed>>>0;
  this.scenarioId=scenarioId;this.scenario=CAMPUS_EXTERIOR_SCENARIOS[scenarioId];this.explorationGoalLimit=campusFrontierLimit(scenarioId);this.sortieMode=scenarioId==="nominalSorties";this.map=new MetricOccupancy(.25,{x:0,z:0},4096,scenarioId==="nominalCellDisk"?"cell-disk":"square");this.drive=createGroundDrive(this.scenario.friction);this.pedestrian=createGroundPedestrian(seed);
  this.flightRoute=campusFlightPlan(world);this.drone=createQuadrotorDynamicsState(this.flightRoute[0]);
  this.aerialSensors=createAerialSensors(this.drone,seed);this.aerialEstimate=createAerialEstimator(this.drone);
  this.groundRoute=perimeterCheckpoints(world.bounds);this.perimeterTotal=this.groundRoute.length-1;
  this.groundHome={...this.groundRoute[0]};this.humanoidHome={x:this.groundHome.x,z:this.groundHome.z+2.5};
  if(mode==="cooperative"&&scenarioId==="nominalTaskAware")this.observationRequest=walkingObservationRequest(this.humanoidHome,world.limits);
  this.lastProgressPose={...this.groundHome};
  this.groundTruth=poseAt(this.groundHome,0);this.groundEstimate={...this.groundTruth};this.groundFilter=createPoseFilter(seed);
  this.groundMotionMonitor=createMotionMonitor(seed);this.groundSpeedFusion=scenarioId==="gnssDeniedSpeed"||scenarioId==="gnssDeniedSpeedHeading";
  this.groundHeadingFusion=scenarioId==="gnssDeniedSpeedHeading";this.groundHeadingSensor=createCampusHeadingSensor(seed);
  this.stage=mode==="ground"?"ugv":"uav";this.stages.push({stage:this.stage,seconds:0,reason:"Initialized in shared metric frame"});
 }
 get terminal(){return this.stage==="hold"||this.stage==="reference-complete";}
 get groundPosition(){return metric(this.groundEstimate);}
 get uncertaintyM(){return uncertaintyEllipse(this.groundFilter).major*SCENE_SCALE;}
 // The experimental circular model uses at least the 0.38 m collision
 // radius, plus the same localization uncertainty as the baseline.
 get groundFootprintM(){return (this.map.clearanceGeometry==="cell-disk"?.38:.32)+this.uncertaintyM;}
 /** Actor truth is for sensor generation, collision enforcement and rendering only. */
 actorPosition(time=this.seconds):MetricPoint|undefined{
  if(!this.scenario.actor)return;
  const t=this.stage==="uav"?0:Math.max(0,time-this.groundStart);
  return {x:this.groundHome.x+5,z:this.groundHome.z+2.7*Math.cos(t*.55)};
 }
 private random(){this.rng=(Math.imul(this.rng,1664525)+1013904223)>>>0;return (this.rng+.5)/4294967296;}
 private noise(){return Math.sqrt(-2*Math.log(this.random()))*Math.cos(2*Math.PI*this.random());}
 private transition(stage:CampusStage,reason:string){
  this.stage=stage;this.reason=reason;this.stageSeconds=0;if(stage==="ugv")this.groundStart=this.seconds;this.stages.push({stage,seconds:this.seconds,reason});
 }
 private hold(reason:string){this.transition("hold",reason);}
 private aerialScan(){
  const sigma=2*Math.sqrt(Math.max(...this.aerialEstimate.covariance.map(p=>p[0])));
  if(!Number.isFinite(sigma)||sigma>.65)return;
  // Simulated body-frame scanning range sensor. Multiple elevation bands
  // observe roof, ground and facade; dropout is not a free-space return.
  for(const elevation of [-Math.PI/2,-1,-.45,0,.25]){
   const count=elevation===-Math.PI/2?1:24;
   for(let j=0;j<count;j++){
    if(this.random()<.025)continue;
    const a=2*Math.PI*j/count,d={x:Math.cos(elevation)*Math.cos(a),y:Math.sin(elevation),z:Math.cos(elevation)*Math.sin(a)};
    const h=this.world.ray(this.drone.position,bodyToWorld(d,this.drone),35);if(!h)continue;
    const p=estimatedReturn(this.aerialEstimate,{x:0,y:0,z:0},d,Math.max(.01,h.range+.035*this.noise()));
    if(![p.x,p.y,p.z].every(Number.isFinite))continue;
    this.aerialGroundBand.observe({...p,seconds:this.seconds,pose2SigmaM:sigma});
    const key=[p.x,p.y,p.z].map(v=>Math.floor(v/.5)).join(",");
    if(this.points.size<40000||this.points.has(key))this.points.set(key,p);
    // Simulator surface IDs are evaluation-only, not occupied/free evidence.
    if(h.surface==="facade"&&h.edge!==undefined){
     this.observedWalls.add(h.edge);
     const a=this.world.outline[h.edge],b=this.world.outline[(h.edge+1)%this.world.outline.length],length=distance(a,b);
     const along=clamp(((h.point.x-a.x)*(b.x-a.x)+(h.point.z-a.z)*(b.z-a.z))/length,0,length);
     this.facadeBins.add(h.edge+","+Math.min(Math.ceil(length)-1,Math.floor(along))+","+Math.min(this.world.height-1,Math.floor(h.point.y)));
    }
    if(h.surface==="roof"){this.roofCells.add(Math.floor(p.x)+","+Math.floor(p.z));
     const i=Math.floor(h.point.x),j=Math.floor(h.point.z);
     if(this.world.contains({x:i+.5,z:j+.5}))this.roofEvaluationBins.add(i+","+j);
    }
   }
  }
  this.aerialScans++;
  this.aerialTrack.push({...this.aerialEstimate.position});if(this.aerialTrack.length>6000)this.aerialTrack.shift();
 }
 private flightTick(){
  const dt=CAMPUS_DT,target=this.flightRoute[this.flightRoute.length-1];
  if(this.stageSeconds>900||this.drone.energyUsedWh>60){this.hold("Aerial energy/time budget exhausted");return;}
  // At the high home waypoint, select an additional facade observation
  // before beginning the descent. A failed support/budget check retains
  // the existing return route; it never declares full surface coverage.
  if(this.flightGuide.index===this.flightRoute.length-2&&!this.revisitChecked){
   const home=this.flightRoute[this.flightRoute.length-3];
   if(home.y>=this.world.height+3){
    const next=planAerialRevisit(this.world,this.points.values(),home,this.aerialRevisits,900-this.stageSeconds,60-this.drone.energyUsedWh,3600*this.drone.energyUsedWh/Math.max(1,this.stageSeconds));
    if(next){this.flightRoute.splice(this.flightGuide.index,0,...next.route);resetSurveyLeg(this.flightGuide);this.aerialRevisits.push({...next.target});this.aerialRevisitReason="Reobserving a weakly supported facade region";}
    else{this.revisitChecked=true;this.aerialRevisitReason="No eligible revisit within support and return budgets";}
   }else this.revisitChecked=true;
  }
  const phase=this.flightGuide.index===this.flightRoute.length-1?landingPhase(this.drone,target):"approach";
  if(phase==="rejected"){this.hold("Touchdown impact rejected");return;}
  // Existing contact/takeoff reference uses plant state; cruise uses the
  // sensor estimate. This limitation is declared, not estimator-only flight.
  const truthAssist=this.flightGuide.index===1||this.flightGuide.index===this.flightRoute.length-1;
  const pose=truthAssist?this.drone.position:this.aerialEstimate.position,velocity=truthAssist?this.drone.velocity:this.aerialEstimate.velocity,yaw=truthAssist?this.drone.yaw:this.aerialEstimate.attitude.yaw;
  const control=surveyGuidance(this.flightGuide,this.flightRoute,pose,velocity,yaw,5,dt,false,phase==="settled");
  if(this.flightGuide.index>=this.flightRoute.length){
   this.aerialVerified=phase==="settled"&&this.points.size>0;
   if(!this.aerialVerified){this.hold("Aerial contact or observations unverified");return;}
   if(this.mode==="aerial"){this.transition("reference-complete","Aerial route and modeled landing completed");return;}
   // Direction chosen using estimated aerial facade observations, not the
   // simulator's surface IDs; more sparsely seen east/west side goes first.
   let east=0,west=0;const cx=(this.world.bounds.east+this.world.bounds.west)/2;
   for(const p of this.points.values())if(p.y>.5&&p.y<9.5){if(p.x>cx)east++;else west++;}
   this.groundRoute=perimeterCheckpoints(this.world.bounds,8,3,west<east);
   this.handoffs.push({schema:"pg-campus-handoff/1",frame:"ece-local-metric-xz",from:"uav",to:"ugv",seconds:this.seconds,revision:this.aerialScans,observations:this.points.size,uncertaintyM:2*Math.sqrt(Math.max(...this.aerialEstimate.covariance.map(p=>p[0])))});
   this.transition("ugv","Contact-verified UAV; ground route still requires independent LiDAR");return;
  }
  const old={...this.drone.position},before={position:old,velocity:{...this.drone.velocity},simulationTime:this.drone.simulationTime,groundContactSteps:this.drone.groundContactSteps,accelerationCommand:{...this.drone.accelerationCommand}},wind=campusWind(this.drone.position,this.drone.simulationTime),windScale=this.scenario.windScale;
  const legStart=this.flightRoute[this.flightGuide.index-1],legEnd=this.flightRoute[this.flightGuide.index];
  stepQuadrotorDynamics(this.drone,{forward:0,right:0,climb:0,yaw:0,...control,unloadGear:phase==="unloading"||phase==="settled",environment:{wind:{x:wind.x*windScale,y:wind.y*windScale,z:wind.z*windScale},groundHeight:.18,distributedGear:true}},dt);
  const p=this.drone.position;
  const blocked=!this.world.flightClear(p)||!this.world.flightClear({x:(p.x+old.x)/2,y:(p.y+old.y)/2,z:(p.z+old.z)/2});
  sampleFlight(this.flightDiagnostics,before,this.drone,control.velocityTarget,legStart,legEnd,blocked);
  if(blocked){this.drone.position=old;this.flightContacts++;this.hold("Aerial collision/boundary enforcement");return;}
  advanceAerialEstimator(this.aerialEstimate,sampleAerialSensors(this.aerialSensors,this.drone,dt),dt);
  if(this.tickCount%15===0)this.aerialScan();
 }
 private scanGround(){
  const truth=metric(this.groundTruth),beams:Beam[]=[],staticBeams:Beam[]=[],actor=this.actorPosition();
  for(let j=0;j<180;j++){
   if(this.random()<this.scenario.lidarDropout)continue;
   const a=j*Math.PI/90,angle=this.groundTruth.a+a,dx=Math.cos(angle),dz=Math.sin(angle),hit=this.world.ray({x:truth.x,y:.35,z:truth.z},{x:dx,y:0,z:dz},12);
   let dynamicRange=Infinity;
   if(actor){const x=actor.x-truth.x,z=actor.z-truth.z,along=x*dx+z*dz,lateral=x*x+z*z-along*along;
    if(along>0&&lateral<=.25**2)dynamicRange=Math.max(.05,along-Math.sqrt(Math.max(0,.25**2-lateral)));
   }
   if(dynamicRange<Math.min(12,hit?.range??Infinity)){
    const r=clamp(dynamicRange+.025*this.noise(),.05,12);
    beams.push({a,r:r/SCENE_SCALE,hit:true});
    // Dynamic return is excluded from static registration and occupancy.
    // The truncated free ray stops before the uncertain actor footprint.
    if(r>.5)staticBeams.push({a,r:(r-.4)/SCENE_SCALE,hit:false});
    continue;
   }
   const r=hit?clamp(hit.range+.025*this.noise(),.05,12):12,b={a,r:r/SCENE_SCALE,hit:!!hit&&r<12};
   beams.push(b);staticBeams.push(b);
  }
  const last=this.lastScan;
  if(last){const fix=registerCampusScan(this.groundEstimate,staticBeams,{...last,scan:this.groundScans});
   let outcome:"unavailable"|"accepted"|"rejected"="unavailable";
   if(fix){const previous=this.groundFilter.covariance;this.groundEstimate=updatePose(this.groundFilter,this.groundEstimate,fix.pose,fix.overlap,fix.observability,true,true);if(this.groundFilter.covariance!==previous){this.scanMatches++;outcome="accepted";}else{this.rejectedScanMatches++;outcome="rejected";}}
   this.lidarObservability.record(staticBeams,last.beams,outcome);
  }
  if(this.groundScans%5===0){const fit=this.scanReferences.match(this.groundEstimate,staticBeams,this.groundScans+1);
   if(fit){const previous=this.groundFilter.covariance;this.groundEstimate=updatePose(this.groundFilter,this.groundEstimate,fit.pose,fit.overlap,fit.observability,true,true);if(this.groundFilter.covariance!==previous)this.keyframeMatches++;else this.rejectedKeyframeMatches++;}
  }
  // An explicitly simulated independent GNSS/heading fix supports this
  // outdoor prototype; this is GNSS-assisted mapping, not LiDAR-only SLAM.
  if(this.groundScans%3===0&&this.random()>=this.scenario.groundFixDropout){
   const fix=poseAt({x:truth.x+.035*this.noise(),z:truth.z+.035*this.noise()},this.groundTruth.a+.008*this.noise());
   const previous=this.groundFilter.covariance;
   this.groundEstimate=updatePose(this.groundFilter,this.groundEstimate,fix,.5,.5,true);
   const inconsistent=this.independentFixWatchdog.record(this.groundFilter.covariance!==previous);
   this.groundFixes=this.independentFixWatchdog.accepted;
   if(inconsistent){this.groundCommand={speed:0,turn:0};this.hold("Localization consistency hold: independent fixes repeatedly rejected");return;}
  }
  const p=this.groundPosition;
  if(actor){
   const dx=actor.x-truth.x,dz=actor.z-truth.z,r=Math.hypot(dx,dz),bearing=Math.atan2(dz,dx)-this.groundTruth.a;
   const wall=this.world.ray({x:truth.x,y:.5,z:truth.z},{x:dx,y:0,z:dz},Math.max(.05,r));
   if(r>.12&&r<4&&(!wall||wall.range>=r-.05)&&this.random()>.08){
    const measured=Math.max(.05,r+.035*this.noise()),a=this.groundEstimate.a+bearing+.014*this.noise();
    this.pedestrian.history.push({t:this.stageSeconds,x:this.groundEstimate.x*SCENE_SCALE+measured*Math.cos(a),y:this.groundEstimate.y*SCENE_SCALE+measured*Math.sin(a)});this.pedestrian.observations++;
   }else this.pedestrian.missed++;
   while(this.pedestrian.history.length>1&&(this.pedestrian.history.length>12||this.stageSeconds-this.pedestrian.history[0].t>2.5))this.pedestrian.history.shift();
  }
  const rays:MetricRay[]=staticBeams.map(b=>({end:{x:p.x+b.r*SCENE_SCALE*Math.cos(this.groundEstimate.a+b.a),z:p.z+b.r*SCENE_SCALE*Math.sin(this.groundEstimate.a+b.a)},hit:b.hit}));
  if(!this.map.integrateScan(p,rays,this.groundScans+1)){this.hold("Invalid ground scan or map capacity");return;}
  this.groundLastScanSeconds=this.seconds;
  this.groundScans++;this.beams=beams;this.lastScan={pose:{...this.groundEstimate},beams:staticBeams};
  this.homeScan??=this.lastScan;
  this.scanReferences.add({...this.lastScan,scan:this.groundScans});
  this.mapArchive.add({...this.lastScan,scan:this.groundScans});
  this.groundTrack.push({...p});if(this.groundTrack.length>8000)this.groundTrack.shift();
  this.groundErrorSquared+=distance(p,truth)**2;this.groundErrorSamples++;
  const headingError=wrap(this.groundEstimate.a-this.groundTruth.a);
  this.groundHeadingErrorSquared+=headingError**2;
  // Truth enters only the independent evaluation, never the estimate.
  const nees=normalizedSquaredError([this.groundEstimate.x-this.groundTruth.x,this.groundEstimate.y-this.groundTruth.y,headingError],this.groundFilter.covariance);
  if(nees!==undefined){this.groundNeesSum+=nees;this.groundNeesSamples++;if(nees>7.814727903)this.groundNeesOutside95++;}
 }
 /** Return recovery uses only a newly observed, currently free approach.
  * A stationary scan retry is bounded; it never marks a cell free by fiat. */
 /** Perimeter remains the established comparison controller. Extended
  * exploration and return use the same crawl stop-envelope clearance. */
 private navigationClearanceM(){
  const footprint=this.groundFootprintM;
  return this.groundPhase==="perimeter"?footprint:campusPlanningRadius(footprint);
 }
 private findDock(maxTravel=650){
  const result=findCampusDockRoute(this.map,this.groundPosition,this.groundHome,campusPlanningRadius(this.groundFootprintM),this.world.limits,maxTravel,200000);
  this.returnStartClear=result.startClear;this.returnNominalClear=result.nominalClear;
  return result;
 }
 private acceptDock(goal:MetricPoint,path:MetricPoint[]){
  this.returnGoal={...goal};this.dockAlternative=distance(goal,this.groundHome)>1e-8;this.navigationPath=path;this.groundPlan=path;this.navigationPlanAt=this.stageSeconds;this.returnGoalCheckAt=this.stageSeconds;
 }
 private recoverHome():MetricPoint|undefined{
  const p=this.groundPosition,radius=this.navigationClearanceM();
  this.recoveryStarted??=this.stageSeconds;
  if(this.stageSeconds-this.recoveryStarted>25&&!this.homeRecoveryTarget){this.hold("Home reobservation exhausted: "+(this.lastHomeFailure??"unknown"));return;}
  if(this.homeRecoveryTarget&&distance(p,this.homeRecoveryTarget)<.45){
   this.homeRecoveryTarget=undefined;this.navigationPath=[];this.recoveryStarted=this.stageSeconds;this.recoveryPlanAt=-Infinity;this.groundCommand={speed:0,turn:0};
  }
  if(this.stageSeconds-this.recoveryPlanAt<1){if(!this.homeRecoveryTarget)this.returnRescanTicks++;return this.homeRecoveryTarget;}
  this.recoveryPlanAt=this.stageSeconds;
  const back=this.findDock();
  if(back.kind==="route"){
   this.homeRecoveryTarget=undefined;this.recoveryStarted=null;this.lastHomeFailure=null;this.acceptDock(back.goal,back.path);this.lastProgress=this.stageSeconds;this.lastProgressPose={...p};return back.goal;
  }
  this.lastHomeFailure=back.reason;
  const c=this.map.cell(p);
  if(!c||!this.map.clear(c,radius)){this.homeRecoveryTarget=undefined;this.returnRescanTicks++;this.reason="Stationary return-corridor reobservation";return;}
  if(this.homeRecoveryTarget)return this.homeRecoveryTarget;
  // Let several 360-degree scans accumulate before choosing a staging pose.
  if(this.stageSeconds-this.recoveryStarted<2||this.homeRecoveryAttempts>=3){this.returnRescanTicks++;this.reason="Stationary home reobservation";return;}
  const observation=planHomeObservation(this.map,p,this.groundHome,radius,this.world.limits,Math.max(1,(1500-this.stageSeconds-20)*.55));
  if(!observation){this.returnRescanTicks++;this.reason="No measured-free home observation position";return;}
  this.homeRecoveryAttempts++;this.homeRecoveryTarget=observation.goal;this.navigationPath=observation.path;this.groundPlan=observation.path;this.navigationPlanAt=this.stageSeconds;this.lastProgress=this.stageSeconds;this.lastProgressPose={...p};
  return this.homeRecoveryTarget;
 }
 private requestReturn(reason:string,recover=false){
  if(this.groundPhase!=="return"){this.sortieIntent.begin(reason);this.sortieDwell.reset();}
  else{this.sortieIntent.noteRecovery(reason);this.sortieDwell.reset();}
  this.groundPhase="return";this.explorationEnd=reason;this.frontierArrival.reset();this.returnGoal=undefined;this.dockAlternative=false;this.returnGoalCheckAt=-Infinity;this.activeExplorationTarget=undefined;this.frontierGoal=undefined;this.navigationPath=[];this.navigationPlanAt=-Infinity;this.lastProgress=this.stageSeconds;this.lastProgressPose={...this.groundPosition};
  if(recover){this.recoveryStarted=this.stageSeconds;this.recoveryPlanAt=-Infinity;this.homeRecoveryTarget=undefined;}
 }
 private groundNavigationGoal():MetricPoint|undefined{
  const p=this.groundPosition;let radius=this.navigationClearanceM();
  if(this.groundPhase==="perimeter"&&this.groundIndex<=this.perimeterTotal)return this.groundRoute[this.groundIndex];
  if(this.groundPhase==="perimeter"){
   // Verify the first complete perimeter and its home checkpoint before
   // leaving on further exploration. This is not the final settled return.
   const cell=this.map.cell(p);
   if(distance(p,this.groundHome)>=.6||!cell||!this.map.clear(cell,radius)){this.requestReturn("perimeter-home-not-clear",true);return this.recoverHome();}
   this.perimeterHomeObserved=true;this.perimeterObservedRevision=this.map.revision;this.perimeterObservedSeconds=this.stageSeconds;
   if(this.observationRequest)this.taskEvidenceAtPerimeter=requestedRegionEvidence(this.map,this.observationRequest);
   if(this.explorationGoalLimit===0){
    // A separate scope, not a fallback that disguises an incomplete
    // extended mission. All original return, uncertainty and gait gates apply.
    this.requestReturn("perimeter-reference-scope");return undefined;
   }
   this.groundPhase="explore";this.missionBudget.reset(this.stageSeconds,p);radius=this.navigationClearanceM();this.navigationPath=[];this.lastProgress=this.stageSeconds;this.lastProgressPose={...p};
  }
  this.missionBudget.observe(this.stageSeconds,p);
  if(this.groundPhase==="return"){
   if(this.recoveryStarted!==null)return this.recoverHome();
   const goal=this.returnGoal??this.groundHome,cell=this.map.cell(goal);
   if(!cell||!this.map.clear(cell,radius)||this.stageSeconds-this.returnGoalCheckAt>=8){
    const back=this.findDock();
    if(back.kind!=="route"){this.lastHomeFailure=back.reason;this.requestReturn("return-"+back.reason,true);return this.recoverHome();}
    this.acceptDock(back.goal,back.path);return back.goal;
   }
   return goal;
  }
  if(this.activeExplorationTarget){
   const cell=this.map.cell(this.activeExplorationTarget),current=this.map.cell(p);
   if(!cell||!this.map.clear(cell,radius)||!withinCampusRegion(this.activeExplorationTarget,this.world.limits,radius)){
    this.explorationTargets.push(this.activeExplorationTarget);this.activeExplorationTarget=undefined;this.frontierArrival.reset();this.frontierClearanceAbandons++;this.navigationPath=[];this.navigationPlanAt=-Infinity;
   }else{
    const clear=!!current&&this.map.clear(current,radius)&&withinCampusRegion(p,this.world.limits,radius);
    const arrival=this.frontierArrival.observe(this.map.revision,this.stageSeconds,distance(p,this.activeExplorationTarget),clear,this.groundMeasuredSpeed,this.groundMeasuredTurn);
    if(arrival==="blocked"||arrival==="timeout"){
     if(arrival==="blocked")this.frontierClearanceAbandons++;else this.frontierSettlementTimeouts++;
     this.requestReturn(arrival==="blocked"?"frontier-stop-clearance-lost":"frontier-settlement-timeout",true);return this.recoverHome();
    }
    if(arrival==="settled"){
     this.explorationTargets.push(this.activeExplorationTarget);this.explorationGoals++;this.activeExplorationTarget=undefined;this.frontierArrival.reset();this.navigationPath=[];this.navigationPlanAt=-Infinity;
     this.lastProgress=this.stageSeconds;this.lastProgressPose={...p};
     return undefined; // Keep a zero-command scan interval before replanning.
    }
    if(arrival==="settling")this.frontierSettlingScans++;
   }
  }
  if(this.activeExplorationTarget){
   if(this.stageSeconds-this.returnCheckAt>=8){
    this.returnCheckAt=this.stageSeconds;
    const budget=this.missionBudget.remainingTravelM(1500-this.stageSeconds),home=this.findDock();
    if(home.kind!=="route"){this.lastHomeFailure=home.reason;this.requestReturn("return-route-"+home.reason,true);return this.recoverHome();}
    this.returnReserveM=home.distanceM+3;this.lastEstimatedReturnSeconds=this.missionBudget.estimatedReturnSeconds(this.returnReserveM);
    if(this.returnReserveM+10>budget){this.sortieIntent.begin("measured-progress-return-reserve");this.groundPhase="return";this.explorationEnd="measured-progress-return-reserve";this.acceptDock(home.goal,home.path);this.activeExplorationTarget=undefined;return home.goal;}
   }
   return this.activeExplorationTarget;
  }
  // Stop before launching another optional frontier when the selected
  // scope is met, without computing and then discarding a new target.
  const goalCap=this.sortieMode?sortieFrontierCap(this.sortieReturns.length):this.explorationGoalLimit;
  if(this.explorationGoals>=goalCap){this.requestReturn(this.sortieMode?"sortie-frontier-budget":"exploration-goal-budget");return undefined;}
  // Recent estimated progress includes braking and stationary time.
  // Preserve the 1500 s deadline.
  const budget=this.missionBudget.remainingTravelM(1500-this.stageSeconds);
  const requested=this.observationRequest&&requestedRegionEvidence(this.map,this.observationRequest).unknown>0?this.observationRequest.region:undefined;
  const decision=chooseCampusFrontier(this.map,p,this.groundHome,radius,this.world.limits,budget,this.explorationTargets,90000,requested);
  if(requested&&decision.kind==="explore")this.taskPrioritizedFrontiers++;
  if(decision.kind==="hold"){
   // An exploration budget deficit cannot block a known-clear return.
   const home=this.findDock();
   if(home.kind==="route"){this.sortieIntent.begin(decision.reason);this.groundPhase="return";this.explorationEnd=decision.reason;this.returnReserveM=home.distanceM+3;this.lastEstimatedReturnSeconds=this.missionBudget.estimatedReturnSeconds(this.returnReserveM);this.acceptDock(home.goal,home.path);return home.goal;}
   this.lastHomeFailure=decision.reason;this.requestReturn(decision.reason,true);return this.recoverHome();
  }
  this.returnReserveM=decision.returnReserveM;this.lastEstimatedReturnSeconds=this.missionBudget.estimatedReturnSeconds(this.returnReserveM);this.groundPlan=decision.path;this.navigationPath=decision.path;this.navigationPlanAt=this.stageSeconds;
  if(decision.kind==="return"){this.sortieIntent.begin(decision.reason);this.groundPhase="return";this.explorationEnd=decision.reason;this.acceptDock(decision.goal,decision.path);return decision.goal;}
  this.activeExplorationTarget=decision.goal;this.frontierArrival.reset();this.returnCheckAt=this.stageSeconds;return decision.goal;
 }
 private groundTick(){
  if(this.mapReplay){this.advanceMapRefinement();return;}
  if(this.stageSeconds>1500){this.hold("Ground time budget exhausted");return;}
  if(this.groundScans===0||this.tickCount%12===0){
   this.scanGround();if(this.terminal)return;
   const p=this.groundPosition,goal=this.groundNavigationGoal();
   if(this.terminal)return;
   if(!goal){this.groundCommand={speed:0,turn:0};}
   else if(distance(p,goal)<(this.groundPhase==="return"&&this.dockAlternative&&this.recoveryStarted===null?.10:FRONTIER_ARRIVAL_RADIUS_M)){
    if(this.groundPhase==="perimeter")this.groundIndex++;
    // Frontier completion is counted only in groundNavigationGoal after
    // distinct measured stopped observations, never on this proximity branch.
    this.lastProgress=this.stageSeconds;this.lastProgressPose={...p};this.frontierGoal=undefined;this.navigationPath=[];this.navigationPlanAt=-Infinity;
    this.groundCommand={speed:0,turn:0};
   }else{
    if(distance(p,this.lastProgressPose)>.3){this.lastProgress=this.stageSeconds;this.lastProgressPose={...p};}
    if(this.stageSeconds-this.lastProgress>15){
     if(this.groundPhase==="explore"&&this.activeExplorationTarget){this.explorationTargets.push(this.activeExplorationTarget);this.activeExplorationTarget=undefined;this.frontierArrival.reset();this.navigationPath=[];this.groundCommand={speed:0,turn:0};this.lastProgress=this.stageSeconds;return;}
     if(this.groundPhase==="return"&&this.homeRecoveryAttempts<3){this.homeRecoveryAttempts++;this.lastHomeFailure="return-no-progress";this.requestReturn("return-no-progress",true);this.groundCommand={speed:0,turn:0};return;}
     this.hold("No progress through observed-free ground corridor");return;
    }
    const radius=this.navigationClearanceM(),eligible=Number.isFinite(radius)&&this.groundFootprintM<=.8&&radius<=1.5;
    const root=this.map.cell(p);
    if(!eligible||!root||!this.map.clear(root,radius))this.planningClearanceRejects++;
    let aim:MetricPoint|undefined=eligible&&withinCampusRegion(goal,this.world.limits,radius)&&observedSegment(this.map,p,goal,radius)?goal:undefined;
    if(!aim&&eligible){
     if(this.stageSeconds-this.navigationPlanAt>=2){
      this.navigationPlanAt=this.stageSeconds;const plan=planKnownCampusRoute(this.map,p,goal,radius,this.world.limits,650,90000);
      this.navigationPath=plan?.path??[];this.groundPlan=this.navigationPath;
     }
     let nearest=0;for(let i=1;i<this.navigationPath.length;i++)if(distance(p,this.navigationPath[i])<distance(p,this.navigationPath[nearest]))nearest=i;
     for(let i=nearest+1;i<this.navigationPath.length;i++){
      const q=this.navigationPath[i];if(distance(p,q)>2.5)break;
      if(distance(p,q)>.25&&observedSegment(this.map,p,q,radius)&&withinCampusRegion(q,this.world.limits,radius))aim=q;
     }
    }
    // The local fallback belongs to the prior-guided perimeter only.
    // During extended exploration or return, use a known route or hold;
    // an unrelated frontier must not bypass the return reserve.
    if(!aim&&eligible&&this.groundPhase==="perimeter"){
     if(this.frontierGoal&&distance(p,this.frontierGoal)<.35){const c=this.map.cell(this.frontierGoal);if(c)this.frontierExclusions.push(c);this.frontierGoal=undefined;}
     if(this.stageSeconds-this.frontierPlanAt>=1){
      this.frontierPlanAt=this.stageSeconds;
      const plan=planMetricFrontier(this.map,p,radius,5,this.frontierExclusions.slice(-64),5000);
      const candidate=plan?.path.find(q=>distance(p,q)>.6);
      this.frontierGoal=candidate&&withinCampusRegion(candidate,this.world.limits,radius)&&distance(candidate,goal)<distance(p,goal)&&observedSegment(this.map,p,candidate,radius)?candidate:undefined;
     }
     if(this.frontierGoal&&observedSegment(this.map,p,this.frontierGoal,radius))aim=this.frontierGoal;
    }
    if(!aim){this.groundCommand={speed:0,turn:0};this.reason="Waiting for observed-free ground route";}
    else{
     const error=wrap(Math.atan2(aim.z-p.z,aim.x-p.x)-this.groundEstimate.a);
     let speed=Math.min(1.25,Math.sqrt(1.2*distance(p,aim)))*Math.max(0,Math.cos(error))*Math.max(0,1-Math.abs(error)/.65);
     if(this.groundPhase==="explore"&&this.activeExplorationTarget){
      const bounded=frontierApproachSpeed(distance(p,this.activeExplorationTarget),speed);
      if(bounded<speed-1e-8)this.frontierApproachLimits++;
      speed=bounded;
     }
     this.groundCommand={speed:speed/SCENE_SCALE,turn:clamp(error*2.2,-1.3,1.3)};
     this.reason="Measured LiDAR corridor / "+this.groundPhase;
    }
   }
  }
  let cmd={...this.groundCommand};
  const p=this.groundPosition,sigma=this.uncertaintyM,radius=this.groundFootprintM,requested=cmd.speed*SCENE_SCALE,stopM=.125*Math.abs(requested)+requested*requested/(2*.96)+.08;
  const sign=Math.sign(requested),target={x:p.x+sign*stopM*Math.cos(this.groundEstimate.a),z:p.z+sign*stopM*Math.sin(this.groundEstimate.a)};
  const root=this.map.cell(p);
  if(!root||!Number.isFinite(radius)||radius>.8||!this.map.clear(root,radius))cmd={speed:0,turn:0};
  else if(cmd.speed!==0&&(!observedSegment(this.map,p,target,radius)||!withinCampusRegion(target,this.world.limits,radius)))cmd.speed=0;
  // On newly selected frontiers and return routes, additionally require
  // a conservative stop disk that accounts for existing measured motion.
  // Preserve the established perimeter controller for paired comparison.
  if(this.groundPhase==="explore"||this.groundPhase==="return"){
   const envelope=limitCampusStoppingSpeed(this.map,p,radius,this.groundMeasuredSpeed,cmd.speed*SCENE_SCALE,this.world.limits);
   if(envelope.limited)this.stoppingLimitedTicks++;
   if(envelope.brakingRequired){this.stoppingBrakeTicks++;cmd={speed:0,turn:0};}
   else cmd.speed=envelope.speedMps/SCENE_SCALE;
  }
  if(this.scenario.actor){const before=cmd;cmd=limitForPedestrian(this.pedestrian,this.stageSeconds,this.groundEstimate,this.groundMeasuredSpeed/SCENE_SCALE,cmd,sigma,SCENE_SCALE,"uncertainty-cv");if(Math.abs(cmd.speed)<Math.abs(before.speed)-1||Math.abs(cmd.turn)<Math.abs(before.turn)-.01)this.actorLimitedTicks++;}
  const limited=safeVelocity(this.beams,cmd.speed,80,.125,Math.max(19,radius/SCENE_SCALE));
  const motion=stepGroundDrive(this.drive,limited,cmd.turn,CAMPUS_DT);
  const d=motion.linear*CAMPUS_DT,turn=motion.angular*CAMPUS_DT,next=advancePose(this.groundTruth,d,turn),mid=advancePose(this.groundTruth,d/2,turn/2);
  const actor=this.actorPosition(this.seconds),previousActor=this.actorPosition(this.seconds-CAMPUS_DT),before=metric(this.groundTruth),after=metric(next);
  if(actor&&previousActor&&segmentClearance({x:before.x,y:before.z},{x:after.x,y:after.z},{x:previousActor.x,y:previousActor.z},{x:actor.x,y:actor.z})<.63){this.actorContacts++;this.hold("Dynamic actor collision enforcement");return;}
  if(!this.world.groundClear(after,.38)||!this.world.groundClear(metric(mid),.38)){this.groundContacts++;this.hold("Ground collision/boundary enforcement");return;}
  this.groundTruth=next;this.groundTravelM+=Math.abs(d)*SCENE_SCALE;this.groundSpeed=motion.linear*SCENE_SCALE;this.groundTurn=motion.angular;
  this.wheelAngles[0]+=this.drive.left*CAMPUS_DT*SCENE_SCALE/.17;this.wheelAngles[1]+=this.drive.right*CAMPUS_DT*SCENE_SCALE/.17;
  const enc=measureWheelEncoder(this.wheelEncoder,motion.encoderDistance,motion.encoderTurn),gyro=simulateGyro(this.groundFilter,turn,CAMPUS_DT);
  this.groundMeasuredSpeed=enc.distance*SCENE_SCALE/CAMPUS_DT;this.groundMeasuredTurn=gyro/CAMPUS_DT;
  // Independent scalar speed sensing is an explicit extra sensor in the
  // paired GNSS-denied experiment, not a hidden pose measurement.
  const speedObservation=this.groundSpeedFusion?simulateGroundSpeed(this.groundMotionMonitor,motion.linear,.02):undefined;
  const adaptive=this.groundSpeedFusion?observeGroundMotion(this.groundMotionMonitor,enc.distance,speedObservation,enc.turn,gyro,CAMPUS_DT):undefined;
  if(this.groundSpeedFusion){if(speedObservation===undefined)this.groundSpeedMissingCount++;else this.groundSpeedObservationCount++;}
  this.groundEstimate=predictPose(this.groundFilter,this.groundEstimate,adaptive?.distance??enc.distance,enc.turn,gyro,CAMPUS_DT,adaptive,true);
  // Paired ablation: independent compass-like heading at 5 Hz. No GNSS
  // position fixes, no true pose passed to the estimator, no relaxed gates.
  if(this.groundHeadingFusion&&this.tickCount%12===0){
   const heading=sampleCampusHeading(this.groundHeadingSensor,this.groundTruth.a);
   if(heading===undefined)this.groundHeadingMissing++;
   else{const update=fuseCampusHeading(this.groundFilter,this.groundEstimate,heading);this.groundEstimate=update.pose;if(update.accepted)this.groundHeadingAccepted++;else this.groundHeadingRejected++;}
  }
  const stopCell=this.map.cell(this.groundPosition);
  const stopped=this.groundPhase==="return"&&this.recoveryStarted===null&&distance(this.groundPosition,this.groundHome)<HOME_SETTLE_RADIUS_M&&(!this.dockAlternative||!!this.returnGoal&&distance(this.groundPosition,this.returnGoal)<.10)&&!!stopCell&&this.map.clear(stopCell,this.groundFootprintM)&&Math.abs(this.groundMeasuredSpeed)<.035&&Math.abs(this.groundMeasuredTurn)<.08;
  this.returnSettledTicks=stopped?this.returnSettledTicks+1:0;
  if(!stopped)this.sortieDwell.reset();
  if(this.returnSettledTicks>=24){
   const home=this.homeScan,last=this.lastScan;
   if(home&&last){const match=registerCampusScan(last.pose,last.beams,{...home,scan:1});
    if(match&&match.overlap>=.75&&match.observability>=.08)this.homeMatches++;
   }
   this.groundReturnErrorM=distance(metric(this.groundTruth),this.groundHome);
   this.groundReturned=distance(this.groundPosition,this.groundHome)<.6&&this.uncertaintyM<=.25&&this.groundScans>=12;
   if(!this.groundReturned){this.hold("Estimated return or uncertainty not accepted");return;}
   if(this.sortieMode){
    // Record a settled return only once per completed exploration sortie.
    if(this.explorationGoals>this.lastSortieFrontiers){
     this.sortieReturns.push({revision:this.map.revision,stageSeconds:this.stageSeconds,frontiers:this.explorationGoals,uncertaintyM:this.uncertaintyM,reason:this.sortieIntent.reason,recoveryReason:this.sortieIntent.recoveryReason});
     this.lastSortieFrontiers=this.explorationGoals;
    }
    const departureRadius=campusPlanningRadius(this.groundFootprintM);
    const clearDeparture=!!stopCell&&this.map.clear(stopCell,departureRadius)&&withinCampusRegion(this.groundPosition,this.world.limits,departureRadius);
    if(this.explorationGoals>=this.sortieReturns.length*SORTIE_FRONTIERS&&mayResumeSortie(this.sortieReturns.length,1500-this.stageSeconds,this.sortieIntent.reason,true,clearDeparture)){
     // The original cap-trigger and any subsequent recovery are distinct.
     // Dwell must be continuous; loss of clearance or motion cannot count.
     if(!this.sortieDwell.observe(this.stageSeconds,this.map.revision,stopped&&clearDeparture)){this.groundReturned=false;this.groundReturnErrorM=null;this.groundCommand={speed:0,turn:0};return;}
     this.sortieDwell.reset();this.sortieIntent.reset();this.sortieDepartures++;this.groundReturned=false;this.groundReturnErrorM=null;this.returnSettledTicks=0;
     this.groundPhase="explore";this.explorationEnd=null;this.returnGoal=undefined;this.dockAlternative=false;this.recoveryStarted=null;this.homeRecoveryAttempts=0;this.homeRecoveryTarget=undefined;this.lastHomeFailure=null;
     this.navigationPath=[];this.navigationPlanAt=-Infinity;this.returnCheckAt=-Infinity;this.frontierArrival.reset();this.missionBudget.reset(this.stageSeconds,this.groundPosition);
     this.lastProgress=this.stageSeconds;this.lastProgressPose={...this.groundPosition};this.groundCommand={speed:0,turn:0};
     this.reason="Settled sortie return; next bounded exploration";return;
    }
   }
   const replay=this.mapArchive.begin(this.map);
   if(replay){this.mapReplay=replay;this.groundPhase="refine";this.mapRefinementStatus="replaying";this.reason="Rebuilding sparse map from retained measured scans";this.groundCommand={speed:0,turn:0};return;}
   this.mapRefinementStatus="unverified";this.finishGround();
  }
 }
 private advanceMapRefinement(){
  const replay=this.mapReplay;if(!replay)return;
  replay.advance(3);this.mapRefinementScans=replay.processed;
  if(!replay.done)return;
  const corrected=replay.correctedPose(this.groundEstimate),p=metric(corrected),c=replay.result.cell(p);
  // Preserve the old posterior unless the complete replacement still
  // supports a measured-free, settled home. No simulator truth enters this gate.
  if(!replay.failed&&this.map.revision===replay.sourceMapRevision&&distance(p,this.groundHome)<.6&&c&&replay.result.clear(c,this.groundFootprintM)){
   this.map=replay.result;this.groundEstimate=corrected;this.groundTrack.splice(0,this.groundTrack.length,...replay.correctedTrack.slice(-8000));this.mapRefinementStatus="accepted";this.mapRefinementResiduals={beforeM:replay.residualBeforeM,afterM:replay.residualAfterM};
  }else this.mapRefinementStatus="rejected";
  this.mapReplay=undefined;this.finishGround();
 }
 private finishGround(){
  this.groundPhase="return";
  if(this.mode==="ground"){this.transition("reference-complete","Bounded exterior exploration and estimated return completed");return;}
  this.prepareHumanoid();
 }
 private prepareHumanoid(){
  if(!this.aerialVerified||!validGroundMapReceipt(this.map.revision,this.groundScans,this.uncertaintyM,this.groundReturned)){this.hold("Cooperative authorization missing or invalid ground map receipt");return;}
  if(this.observationRequest)this.taskEvidenceAtHandoff=requestedRegionEvidence(this.map,this.observationRequest);
  const plan=planCampusGait(this.map,this.humanoidHome,[this.groundPosition,this.drone.position],this.uncertaintyM);
  if(plan){this.routePlan=plan;this.gaitLipmResidualMps2=gaitLipmResidual(plan);this.gaitEvidence.sample(sampleHumanoidRoute(plan,0));this.routeRevision=this.map.revision;this.handoffs.push({schema:"pg-campus-handoff/1",frame:"ece-local-metric-xz",from:"ugv",to:"humanoid",seconds:this.seconds,revision:this.routeRevision,observations:this.groundScans,uncertaintyM:this.uncertaintyM});this.transition("humanoid","Ground-validated extended walking reference");return;}
  this.hold("No observed-free humanoid route from the initialized spawn");
 }
 private humanoidTick(){
  if(!this.routePlan||this.routeRevision!==this.map.revision){this.hold("Humanoid route invalidated by map revision");return;}
  this.humanoidTime=Math.min(this.routePlan.duration,this.humanoidTime+CAMPUS_DT);
  const p=sampleHumanoidRoute(this.routePlan,this.humanoidTime);
  const actor=this.actorPosition();
  if(!p.legs.every(validLeg)||!this.world.groundClear(p.center,.42)||p.feet.some(f=>!this.world.groundClear(f,.12))||actor&&distance(p.center,actor)<.8){this.hold("Humanoid geometry/IK enforcement");return;}
  // Recheck the authorized map at every executed reference sample; the
  // same footprint and uncertainty bounds used by the planner remain.
  const free=(q:MetricPoint,r:number)=>{const c=this.map.cell(q);return !!c&&this.map.clear(c,r)&&[this.groundPosition,this.drone.position].every(p=>distance(p,q)>r+.45);};
  if(!free(p.center,.5+this.uncertaintyM)||p.feet.some(f=>!free(f,.15+this.uncertaintyM))){this.hold("Humanoid measured corridor invalidated");return;}
  this.gaitEvidence.sample(p);this.humanoidSamples++;
  if(this.humanoidTime>=this.routePlan.duration){
   const e=this.gaitEvidence.summary(this.routePlan);
   if(e.observedStepIndices!==e.plannedSteps+1||e.endpointErrorM===null||e.endpointErrorM>.025){this.hold("Humanoid reference endpoint or step evidence incomplete");return;}
   this.transition("reference-complete","Modeled humanoid reference ended; physical execution not certified");
  }
 }
 step(){
  if(this.terminal)return;
  this.tickCount++;this.seconds=this.tickCount*CAMPUS_DT;this.stageSeconds+=CAMPUS_DT;
  if(this.stage==="uav")this.flightTick();else if(this.stage==="ugv")this.groundTick();else this.humanoidTick();
 }
 summary(){
  const {free,occupied}=this.map.counts;
  return {schema:"pg-campus-exterior/1",scope:"OSM outline, synthetic solid extrusion, configurable GNSS-assisted or denied ground mapping, reduced-order humanoid; no hardware validation",seed:this.seed,scenario:this.scenarioId,clearanceGeometry:this.map.clearanceGeometry,groundFootprintM:this.groundFootprintM,mode:this.mode,stage:this.stage,reason:this.reason,seconds:this.seconds,flightWaypointsReached:Math.min(this.flightGuide.index-1,this.flightRoute.length-1),flightWaypointsTotal:this.flightRoute.length-1,aerialVerified:this.aerialVerified,flightContacts:this.flightContacts,energyWh:this.drone.energyUsedWh,flightEvidence:summarizeFlight(this.flightDiagnostics,this.drone.energyUsedWh,this.aerialVerified,this.drone.contactTelemetry),gaitEvidence:{...this.gaitEvidence.summary(this.routePlan),lipmResidualMps2:this.gaitLipmResidualMps2},pointVoxels:this.points.size,aerialScans:this.aerialScans,aerialRevisits:this.aerialRevisits.length,aerialRevisitReason:this.aerialRevisitReason,facadeEdgesObserved:this.observedWalls.size,facadeEdgesTotal:this.world.outline.length,roofObservedCells:this.roofCells.size,groundCheckpointsReached:Math.min(this.groundIndex-1,this.perimeterTotal),perimeterHomeObserved:this.perimeterHomeObserved,perimeterObservedRevision:this.perimeterObservedRevision,perimeterObservedSeconds:this.perimeterObservedSeconds,homeRecoveryAttempts:this.homeRecoveryAttempts,dockAlternative:this.dockAlternative,returnStartClear:this.returnStartClear,returnNominalClear:this.returnNominalClear,returnRescanTicks:this.returnRescanTicks,groundCheckpointsTotal:this.perimeterTotal,groundPhase:this.groundPhase,explorationGoals:this.explorationGoals,explorationGoalLimit:this.explorationGoalLimit,sortieMode:this.sortieMode,sortieReturns:this.sortieReturns.map(r=>({...r})),sortieDepartures:this.sortieDepartures,sortieReturnIntent:this.sortieIntent.reason,sortieRecoveryReason:this.sortieIntent.recoveryReason,explorationEnd:this.explorationEnd,returnReserveM:this.returnReserveM,planningProgressMps:this.missionBudget.rateMps,lastEstimatedReturnSeconds:this.lastEstimatedReturnSeconds,groundFixes:this.groundFixes,groundFixAttempts:this.independentFixWatchdog.attempts,groundFixRejected:this.independentFixWatchdog.rejected,groundFixConsecutiveRejected:this.independentFixWatchdog.consecutiveRejected,rejectedScanMatches:this.rejectedScanMatches,rejectedKeyframeMatches:this.rejectedKeyframeMatches,lidarObservability:this.lidarObservability.summary(),groundSpeedFusion:this.groundSpeedFusion,groundHeadingFusion:this.groundHeadingFusion,groundHeadingAccepted:this.groundHeadingAccepted,groundHeadingRejected:this.groundHeadingRejected,groundHeadingMissing:this.groundHeadingMissing,groundSpeedObservationCount:this.groundSpeedObservationCount,groundSpeedMissingCount:this.groundSpeedMissingCount,groundHeadingRmseRad:this.groundErrorSamples?Math.sqrt(this.groundHeadingErrorSquared/this.groundErrorSamples):null,groundMeanNees:this.groundNeesSamples?this.groundNeesSum/this.groundNeesSamples:null,groundNeesOutside95Fraction:this.groundNeesSamples?this.groundNeesOutside95/this.groundNeesSamples:null,groundNeesSamples:this.groundNeesSamples,keyframeMatches:this.keyframeMatches,keyframes:this.scanReferences.count,mapRefinementStatus:this.mapRefinementStatus,mapRefinementScans:this.mapRefinementScans,mapRefinementResiduals:this.mapRefinementResiduals,groundScans:this.groundScans,groundTravelM:this.groundTravelM,stoppingLimitedTicks:this.stoppingLimitedTicks,stoppingBrakeTicks:this.stoppingBrakeTicks,planningClearanceRejects:this.planningClearanceRejects,frontierClearanceAbandons:this.frontierClearanceAbandons,frontierSettlingScans:this.frontierSettlingScans,frontierSettlementTimeouts:this.frontierSettlementTimeouts,frontierApproachLimits:this.frontierApproachLimits,groundContacts:this.groundContacts,actorContacts:this.actorContacts,actorLimitedTicks:this.actorLimitedTicks,groundRmseM:this.groundErrorSamples?Math.sqrt(this.groundErrorSquared/this.groundErrorSamples):null,groundUncertaintyM:this.uncertaintyM,scanMatches:this.scanMatches,homeMatches:this.homeMatches,groundReturned:this.groundReturned,groundReturnErrorM:this.groundReturnErrorM,groundFreeCells:free,groundOccupiedCells:occupied,mapRevision:this.map.revision,humanoidDistanceM:this.routePlan?.distanceM??0,humanoidSamples:this.humanoidSamples,humanoidRigSamples:this.humanoidRigSamples,humanoidMaxFootErrorM:this.humanoidRigSamples?this.humanoidMaxFootErrorM:null,observationRequest:this.observationRequest??null,taskPrioritizedFrontiers:this.taskPrioritizedFrontiers,taskEvidenceAtPerimeter:this.taskEvidenceAtPerimeter,taskEvidenceAtHandoff:this.taskEvidenceAtHandoff,handoffs:this.handoffs.map(h=>({...h})),stages:this.stages.map(s=>({...s}))};
 }
}
