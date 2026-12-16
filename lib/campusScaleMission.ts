import {CampusMetricWorld,perimeterCheckpoints} from "./campusMetricWorld";
import {MetricOccupancy,planMetricFrontier,type MetricPoint,type MetricRay} from "./metricOccupancy";
import {createQuadrotorDynamicsState,stepQuadrotorDynamics,campusWind,type FlightVector} from "./dronePhysics";
import {createSurveyGuidance,mappedSurveyRoute,surveyGuidance} from "./flightTrajectory";
import {landingPhase} from "./landingAssessment";
import {advanceAerialEstimator,bodyToWorld,createAerialEstimator,createAerialSensors,estimatedReturn,sampleAerialSensors} from "./aerialLocalization";
import {advancePose,createGroundDrive,createWheelEncoder,mapToScene,measureWheelEncoder,safeVelocity,sceneToMap,SCENE_SCALE,stepGroundDrive,type Beam,type Pose} from "./portfolioSlam";
import {createPoseFilter,predictPose,simulateGyro,uncertaintyEllipse,updatePose} from "./slamFusion";
import {refinePointToLine} from "./slamRegistration";
import {buildHumanoidRoute,sampleHumanoidRoute,validLeg,type HumanoidRoutePlan} from "./humanoidRoute";
import {BALANCE_DT} from "./humanoidBalance";
export const CAMPUS_DT=1/60;
export type CampusMode="cooperative"|"aerial"|"ground";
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
 const n=Math.max(1,Math.ceil(d/(grid.resolution/2)));
 for(let i=0;i<=n;i++){const c=grid.cell({x:a.x+(b.x-a.x)*i/n,z:a.z+(b.z-a.z)*i/n});if(!c||!grid.clear(c,radius))return false;}
 return true;
}
type KeyScan={pose:Pose;beams:Beam[]};
export class CampusScaleMission{
 readonly world:CampusMetricWorld;
 readonly mode:CampusMode;
 readonly seed:number;
 readonly map=new MetricOccupancy(.25);
 readonly flightRoute:FlightVector[];
 readonly drone:ReturnType<typeof createQuadrotorDynamicsState>;
 readonly flightGuide=createSurveyGuidance();
 readonly aerialSensors:ReturnType<typeof createAerialSensors>;
 readonly aerialEstimate:ReturnType<typeof createAerialEstimator>;
 readonly points=new Map<string,FlightVector>();
 readonly observedWalls=new Set<number>();
 readonly roofCells=new Set<string>();
 readonly aerialTrack:MetricPoint[]=[];
 readonly groundTrack:MetricPoint[]=[];
 groundRoute:MetricPoint[];
 groundIndex=1;
 groundTruth:Pose;
 groundEstimate:Pose;
 readonly groundHome:MetricPoint;
 readonly humanoidHome:MetricPoint;
 readonly drive=createGroundDrive();
 readonly wheelEncoder=createWheelEncoder();
 readonly groundFilter:ReturnType<typeof createPoseFilter>;
 readonly stages:{stage:CampusStage;seconds:number;reason:string}[]=[];
 stage:CampusStage;
 reason="Ready";
 seconds=0;
 stageSeconds=0;
 tickCount=0;
 groundScans=0;
 scanMatches=0;
 homeMatches=0;
 groundTravelM=0;
 groundErrorSquared=0;
 groundErrorSamples=0;
 groundSpeed=0;
 groundTurn=0;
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
 humanoidMaxFootErrorM=0;
 private rng:number;
 private lastScan?:KeyScan;
 private homeScan?:KeyScan;
 private beams:Beam[]=[];
 private groundCommand={speed:0,turn:0};
 private lastProgress=0;
 private lastProgressDistance=0;
 private frontierGoal?:MetricPoint;
 private frontierExclusions:{i:number;j:number}[]=[];
 private frontierPlanAt=-Infinity;
 constructor(world:CampusMetricWorld,mode:CampusMode="cooperative",seed=2026){
  this.world=world;this.mode=mode;this.seed=seed;this.rng=seed>>>0;
  this.flightRoute=campusFlightPlan(world);this.drone=createQuadrotorDynamicsState(this.flightRoute[0]);
  this.aerialSensors=createAerialSensors(this.drone,seed);this.aerialEstimate=createAerialEstimator(this.drone);
  this.groundRoute=perimeterCheckpoints(world.bounds);
  this.groundHome={...this.groundRoute[0]};this.humanoidHome={x:this.groundHome.x,z:this.groundHome.z+2.5};
  this.groundTruth=poseAt(this.groundHome,0);this.groundEstimate={...this.groundTruth};this.groundFilter=createPoseFilter(seed);
  this.stage=mode==="ground"?"ugv":"uav";this.stages.push({stage:this.stage,seconds:0,reason:"Initialized in shared metric frame"});
 }
 get terminal(){return this.stage==="hold"||this.stage==="reference-complete";}
 get groundPosition(){return metric(this.groundEstimate);}
 get uncertaintyM(){return uncertaintyEllipse(this.groundFilter).major*SCENE_SCALE;}
 private random(){this.rng=(Math.imul(this.rng,1664525)+1013904223)>>>0;return (this.rng+.5)/4294967296;}
 private noise(){return Math.sqrt(-2*Math.log(this.random()))*Math.cos(2*Math.PI*this.random());}
 private transition(stage:CampusStage,reason:string){
  this.stage=stage;this.reason=reason;this.stageSeconds=0;this.stages.push({stage,seconds:this.seconds,reason});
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
    const key=[p.x,p.y,p.z].map(v=>Math.floor(v/.5)).join(",");
    if(this.points.size<40000||this.points.has(key))this.points.set(key,p);
    // Simulator surface IDs are evaluation-only, not occupied/free evidence.
    if(h.surface==="facade"&&h.edge!==undefined)this.observedWalls.add(h.edge);
    if(h.surface==="roof")this.roofCells.add(Math.floor(p.x)+","+Math.floor(p.z));
   }
  }
  this.aerialTrack.push({...this.aerialEstimate.position});if(this.aerialTrack.length>6000)this.aerialTrack.shift();
 }
 private flightTick(){
  const dt=CAMPUS_DT,target=this.flightRoute[this.flightRoute.length-1];
  if(this.stageSeconds>900||this.drone.energyUsedWh>60){this.hold("Aerial energy/time budget exhausted");return;}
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
   this.transition("ugv","Contact-verified UAV; ground route still requires independent LiDAR");return;
  }
  const old={...this.drone.position};
  stepQuadrotorDynamics(this.drone,{forward:0,right:0,climb:0,yaw:0,...control,unloadGear:phase==="unloading"||phase==="settled",environment:{wind:campusWind(this.drone.position,this.drone.simulationTime),groundHeight:.18,distributedGear:true}},dt);
  const p=this.drone.position;
  if(!this.world.flightClear(p)||!this.world.flightClear({x:(p.x+old.x)/2,y:(p.y+old.y)/2,z:(p.z+old.z)/2})){this.drone.position=old;this.flightContacts++;this.hold("Aerial collision/boundary enforcement");return;}
  advanceAerialEstimator(this.aerialEstimate,sampleAerialSensors(this.aerialSensors,this.drone,dt),dt);
  if(this.tickCount%15===0)this.aerialScan();
 }
 private scanGround(){
  const truth=metric(this.groundTruth),beams:Beam[]=[];
  for(let j=0;j<180;j++){
   if(this.random()<.015)continue;
   const a=j*Math.PI/90,angle=this.groundTruth.a+a,hit=this.world.ray({x:truth.x,y:.35,z:truth.z},{x:Math.cos(angle),y:0,z:Math.sin(angle)},12);
   const r=hit?clamp(hit.range+.025*this.noise(),.05,12):12;
   beams.push({a,r:r/SCENE_SCALE,hit:!!hit&&r<12});
  }
  const last=this.lastScan;
  if(last){const fix=refinePointToLine(this.groundEstimate,beams,last.pose,last.beams);
   if(fix&&fix.overlap>=.6){this.groundEstimate=updatePose(this.groundFilter,this.groundEstimate,fix.pose,fix.overlap,fix.observability,true,true);this.scanMatches++;}
  }
  // An explicitly simulated independent GNSS/heading fix supports this
  // outdoor prototype; this is GNSS-assisted mapping, not LiDAR-only SLAM.
  if(this.groundScans%3===0){
   const fix=poseAt({x:truth.x+.035*this.noise(),z:truth.z+.035*this.noise()},this.groundTruth.a+.008*this.noise());
   this.groundEstimate=updatePose(this.groundFilter,this.groundEstimate,fix,.5,.5,true);
  }
  const p=this.groundPosition;
  const rays:MetricRay[]=beams.map(b=>({end:{x:p.x+b.r*SCENE_SCALE*Math.cos(this.groundEstimate.a+b.a),z:p.z+b.r*SCENE_SCALE*Math.sin(this.groundEstimate.a+b.a)},hit:b.hit}));
  if(!this.map.integrateScan(p,rays,this.groundScans+1)){this.hold("Invalid ground scan or map capacity");return;}
  this.groundScans++;this.beams=beams;this.lastScan={pose:{...this.groundEstimate},beams};
  this.homeScan??=this.lastScan;
  this.groundTrack.push({...p});if(this.groundTrack.length>8000)this.groundTrack.shift();
  this.groundErrorSquared+=distance(p,truth)**2;this.groundErrorSamples++;
 }
 private groundTick(){
  if(this.stageSeconds>1500){this.hold("Ground time budget exhausted");return;}
  if(this.groundScans===0||this.tickCount%12===0){
   this.scanGround();if(this.terminal)return;
   const p=this.groundPosition,goal=this.groundRoute[this.groundIndex],sigma=this.uncertaintyM;
   if(!goal){this.groundCommand={speed:0,turn:0};}
   else if(distance(p,goal)<.45){
    this.groundIndex++;this.lastProgress=this.stageSeconds;this.lastProgressDistance=this.groundTravelM;this.frontierGoal=undefined;
    this.groundCommand={speed:0,turn:0};
   }else{
    if(this.groundTravelM-this.lastProgressDistance>.3){this.lastProgress=this.stageSeconds;this.lastProgressDistance=this.groundTravelM;}
    if(this.stageSeconds-this.lastProgress>15){this.hold("No progress through observed-free ground corridor");return;}
    const radius=.32+sigma;
    let aim:MetricPoint|undefined=Number.isFinite(radius)&&radius<=.8&&observedSegment(this.map,p,goal,radius)?goal:undefined;
    // Frontier fallback uses the actual sparse occupancy, never the outline
    // as free space. Keep the nominal perimeter goal until reached.
    if(!aim&&radius<=.8){
     if(this.frontierGoal&&distance(p,this.frontierGoal)<.35){const c=this.map.cell(this.frontierGoal);if(c)this.frontierExclusions.push(c);this.frontierGoal=undefined;}
     if(this.stageSeconds-this.frontierPlanAt>=1){
      this.frontierPlanAt=this.stageSeconds;
      const plan=planMetricFrontier(this.map,p,radius,5,this.frontierExclusions.slice(-64),5000);
      const candidate=plan?.path.find(q=>distance(p,q)>.6);
      this.frontierGoal=candidate&&distance(candidate,goal)<distance(p,goal)&&observedSegment(this.map,p,candidate,radius)?candidate:undefined;
     }
     if(this.frontierGoal&&observedSegment(this.map,p,this.frontierGoal,radius))aim=this.frontierGoal;
    }
    if(!aim){this.groundCommand={speed:0,turn:0};this.reason="Waiting for observed-free ground route";}
    else{
     const error=wrap(Math.atan2(aim.z-p.z,aim.x-p.x)-this.groundEstimate.a);
     const speed=Math.min(1.25,Math.sqrt(1.2*distance(p,aim)))*Math.max(0,Math.cos(error))*Math.max(0,1-Math.abs(error)/.65);
     this.groundCommand={speed:speed/SCENE_SCALE,turn:clamp(error*2.2,-1.3,1.3)};
     this.reason="Measured LiDAR corridor / perimeter waypoint";
    }
   }
  }
  const cmd=this.groundCommand;
  const limited=safeVelocity(this.beams,cmd.speed,80,.125,Math.max(19,(.32+this.uncertaintyM)/SCENE_SCALE));
  const motion=stepGroundDrive(this.drive,limited,cmd.turn,CAMPUS_DT);
  const d=motion.linear*CAMPUS_DT,turn=motion.angular*CAMPUS_DT,next=advancePose(this.groundTruth,d,turn),mid=advancePose(this.groundTruth,d/2,turn/2);
  if(!this.world.groundClear(metric(next),.38)||!this.world.groundClear(metric(mid),.38)){this.groundContacts++;this.hold("Ground collision/boundary enforcement");return;}
  this.groundTruth=next;this.groundTravelM+=Math.abs(d)*SCENE_SCALE;this.groundSpeed=motion.linear*SCENE_SCALE;this.groundTurn=motion.angular;
  this.wheelAngles[0]+=this.drive.left*CAMPUS_DT*SCENE_SCALE/.17;this.wheelAngles[1]+=this.drive.right*CAMPUS_DT*SCENE_SCALE/.17;
  const enc=measureWheelEncoder(this.wheelEncoder,motion.encoderDistance,motion.encoderTurn),gyro=simulateGyro(this.groundFilter,turn,CAMPUS_DT);
  this.groundEstimate=predictPose(this.groundFilter,this.groundEstimate,enc.distance,enc.turn,gyro,CAMPUS_DT,undefined,true);
  if(this.groundIndex>=this.groundRoute.length&&Math.abs(this.groundSpeed)<.035&&Math.abs(this.groundTurn)<.04){
   const home=this.homeScan;
   if(home){const match=refinePointToLine(this.groundEstimate,this.beams,home.pose,home.beams);
    if(match&&match.overlap>=.65&&match.observability>=.08){this.groundEstimate=updatePose(this.groundFilter,this.groundEstimate,match.pose,match.overlap,match.observability,true,true);this.homeMatches++;}
   }
   this.groundReturnErrorM=distance(metric(this.groundTruth),this.groundHome);
   this.groundReturned=distance(this.groundPosition,this.groundHome)<.6&&this.uncertaintyM<=.25&&this.groundScans>=12;
   if(!this.groundReturned){this.hold("Estimated return or uncertainty not accepted");return;}
   if(this.mode==="ground"){this.transition("reference-complete","Ground perimeter checkpoints and estimated return completed");return;}
   this.prepareHumanoid();
  }
 }
 private prepareHumanoid(){
  if(!this.aerialVerified||!this.groundReturned){this.hold("Cooperative authorization missing");return;}
  const radius=.5+this.uncertaintyM;
  // Spawn is fixed at initialization, not chosen after mapping. Try four
  // local directions from that exact pose. Ground map is frozen on return.
  for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){
   const points=Array.from({length:5},(_,i)=>({x:this.humanoidHome.x+dx*.54*i,z:this.humanoidHome.z+dz*.54*i}));
   if(points.slice(1).some((p,i)=>!observedSegment(this.map,points[i],p,radius)||distance(p,this.groundPosition)<1.1))continue;
   const plan=buildHumanoidRoute(points.map(p=>sceneToMap(p.x,p.z)));if(!plan)continue;
   let valid=true;
   for(let i=0;i<=Math.ceil(plan.duration/BALANCE_DT);i++){
    const p=sampleHumanoidRoute(plan,Math.min(plan.duration,i*BALANCE_DT)),c=this.map.cell(p.center);
    if(!c||!this.map.clear(c,radius)||p.hipHeight<.68||!p.legs.every(validLeg)){valid=false;break;}
    if(p.feet.some(f=>{const cell=this.map.cell(f);return !cell||!this.map.clear(cell,.15+this.uncertaintyM);})){valid=false;break;}
   }
   if(valid){this.routePlan=plan;this.routeRevision=this.map.revision;this.transition("humanoid","Ground-validated local walking reference");return;}
  }
  this.hold("No observed-free humanoid route from the initialized spawn");
 }
 private humanoidTick(){
  if(!this.routePlan||this.routeRevision!==this.map.revision){this.hold("Humanoid route invalidated by map revision");return;}
  this.humanoidTime=Math.min(this.routePlan.duration,this.humanoidTime+CAMPUS_DT);
  const p=sampleHumanoidRoute(this.routePlan,this.humanoidTime);
  if(!p.legs.every(validLeg)||!this.world.groundClear(p.center,.42)||p.feet.some(f=>!this.world.groundClear(f,.12))){this.hold("Humanoid geometry/IK enforcement");return;}
  this.humanoidSamples++;
  if(this.humanoidTime>=this.routePlan.duration)this.transition("reference-complete","Modeled humanoid reference ended; physical execution not certified");
 }
 step(){
  if(this.terminal)return;
  this.tickCount++;this.seconds=this.tickCount*CAMPUS_DT;this.stageSeconds+=CAMPUS_DT;
  if(this.stage==="uav")this.flightTick();else if(this.stage==="ugv")this.groundTick();else this.humanoidTick();
 }
 summary(){
  let free=0,occupied=0;for(const c of this.map.observed())if(c.state==="free")free++;else occupied++;
  return {schema:"pg-campus-exterior/1",scope:"OSM outline, synthetic solid extrusion, GNSS-assisted ground mapping, reduced-order humanoid; no hardware validation",seed:this.seed,mode:this.mode,stage:this.stage,reason:this.reason,seconds:this.seconds,flightWaypointsReached:Math.min(this.flightGuide.index-1,this.flightRoute.length-1),flightWaypointsTotal:this.flightRoute.length-1,aerialVerified:this.aerialVerified,flightContacts:this.flightContacts,energyWh:this.drone.energyUsedWh,pointVoxels:this.points.size,facadeEdgesObserved:this.observedWalls.size,facadeEdgesTotal:this.world.outline.length,roofObservedCells:this.roofCells.size,groundCheckpointsReached:this.groundIndex-1,groundCheckpointsTotal:this.groundRoute.length-1,groundScans:this.groundScans,groundTravelM:this.groundTravelM,groundContacts:this.groundContacts,groundRmseM:this.groundErrorSamples?Math.sqrt(this.groundErrorSquared/this.groundErrorSamples):null,groundUncertaintyM:this.uncertaintyM,scanMatches:this.scanMatches,homeMatches:this.homeMatches,groundReturned:this.groundReturned,groundReturnErrorM:this.groundReturnErrorM,groundFreeCells:free,groundOccupiedCells:occupied,mapRevision:this.map.revision,humanoidDistanceM:this.routePlan?.distanceM??0,humanoidSamples:this.humanoidSamples,humanoidMaxFootErrorM:this.humanoidMaxFootErrorM,stages:this.stages.map(s=>({...s}))};
 }
}
