import {CampusIndoorWorld,INDOOR_BODY_RADIUS,type IndoorFloor} from "./campusIndoorWorld";
import {MetricOccupancy,type MetricPoint} from "./metricOccupancy";
import {chooseCampusFrontier,findKnownCampusRoute,withinCampusRegion} from "./campusRoutePlanner";
import {IndoorLocalization} from "./campusIndoorLocalization";
import {indoorClearanceReport,indoorSweptClear} from "./campusIndoorClearance";
import {IndoorReplanBudget} from "./campusIndoorReplan";
import {CampusMapArchive,type CampusMapReplay} from "./campusMapRefinement";
import {mapToScene,type Pose} from "./portfolioSlam";
/** Single-owner continuation from the connected entry fixture. */
export type IndoorContinuation={world:CampusIndoorWorld;map:MetricOccupancy;localization:IndoorLocalization;archive:CampusMapArchive;actual:MetricPoint;heading:number;track:readonly MetricPoint[];estimatedTrack:readonly MetricPoint[];scans:number;steps:number;distanceM:number};
export type IndoorArrival={actual:MetricPoint;actualHeading:number;estimate:Pose;covariance:number[][]};
export type IndoorScenario="ideal"|"ideal-buffered"|"estimated"|"estimated-buffered"|"estimated-conservative"|"estimated-guarded"|"estimated-fine-guarded"|"estimated-fine-replan"|"estimated-fine-loop"|"estimated-fine-multiloop";
const radius=.48,MAX_DISTANCE=220,MAX_STEPS=1500,MAX_GOALS=30;
const d=(a:MetricPoint,b:MetricPoint)=>Math.hypot(a.x-b.x,a.z-b.z);
/** Reference experiment with ideal or estimated pose and stop-turn-translate
 * kinematics. No acceleration or vertical motion model. World geometry
 * is accessible only at the sensor, contact-evaluation and coverage boundary. */
export class CampusIndoorMission{
 readonly world:CampusIndoorWorld;
 readonly map:MetricOccupancy;
 position:MetricPoint;
 private truth:MetricPoint;
 private truthHeading=0;
 readonly localization?:IndoorLocalization;
 readonly scenario:IndoorScenario;
 readonly estimatedTrack:MetricPoint[]=[];
 readonly track:MetricPoint[]=[];
 path:MetricPoint[]=[];
 private targets:MetricPoint[]=[];
 private goal?:MetricPoint;
 stage:"explore"|"return"|"refine"|"reference-complete"|"hold"="explore";
 reason="Ready · unknown map";
 scans=0;distanceM=0;goals=0;contacts=0;steps=0;
 returnRescans=0;guardedEarlyReturns=0;guardedPathRejects=0;
 private consecutiveReturnRescans=0;
 readonly replanBudget=new IndoorReplanBudget();
 explorationStopReason:string|null=null;
 private readonly archive?:CampusMapArchive;
 private replay?:CampusMapReplay;
 refinementStatus:"disabled"|"collecting"|"unavailable"|"replaying"|"accepted"|"rejected"="disabled";
 refinementTicks=0;
 refinedMap?:MetricOccupancy;
 refinedTrack:MetricPoint[]=[];
 refinedEndpoint:MetricPoint|null=null;
 lastReturnFailure:{reason:string;revision:number;start:ReturnType<typeof indoorClearanceReport>;home:ReturnType<typeof indoorClearanceReport>}|null=null;
 constructor(floor:IndoorFloor=0,scenario:IndoorScenario="ideal",readonly seed=6109,arrival?:IndoorArrival,continuation?:IndoorContinuation,furnished=false){this.world=continuation?.world??new CampusIndoorWorld(floor,"sealed",furnished);this.scenario=scenario;this.map=continuation?.map??new MetricOccupancy((scenario==="estimated-fine-guarded"||scenario==="estimated-fine-replan"||(scenario==="estimated-fine-loop"||scenario==="estimated-fine-multiloop"))?.125:.25,{x:0,z:0},128,"cell-disk");this.position={...this.world.spawn};this.truth={...this.world.spawn};this.track.push({...this.truth});this.estimatedTrack.push({...this.position});if(scenario==="estimated"||scenario==="estimated-buffered"||scenario==="estimated-conservative"||scenario==="estimated-guarded"||scenario==="estimated-fine-guarded"||scenario==="estimated-fine-replan"||(scenario==="estimated-fine-loop"||scenario==="estimated-fine-multiloop"))this.localization=continuation?.localization??new IndoorLocalization(this.position,seed,scenario==="estimated-conservative"||scenario==="estimated-guarded"||scenario==="estimated-fine-guarded"||scenario==="estimated-fine-replan"||(scenario==="estimated-fine-loop"||scenario==="estimated-fine-multiloop"));if((scenario==="estimated-fine-loop"||scenario==="estimated-fine-multiloop")){this.archive=continuation?.archive??new CampusMapArchive();this.refinementStatus="collecting";}if(arrival){
  if(!this.localization||![arrival.actual.x,arrival.actual.z,arrival.actualHeading,...Object.values(arrival.estimate)].every(Number.isFinite)||!this.world.clear(arrival.actual)||arrival.covariance.length!==3||arrival.covariance.some(r=>r.length!==3||r.some(v=>!Number.isFinite(v))))throw new Error("Invalid floor arrival");
  this.truth={...arrival.actual};this.truthHeading=arrival.actualHeading;this.localization.estimate={...arrival.estimate};this.localization.filter.covariance=arrival.covariance.map(r=>[...r]);this.position=this.localization.position;this.track.splice(0,1,{...this.truth});this.estimatedTrack.splice(0,1,{...this.position});
 }
 if(continuation){
  const c=continuation;
  if(arrival||floor!==0||scenario!=="estimated-fine-multiloop"||c.world.floor!==0||c.world.layout!=="open-entry"||c.map.resolution!==.125||c.map.revision!==c.scans||c.archive.count!==c.scans||!c.archive.complete||c.localization!==this.localization||!c.world.clear(c.actual)||d(c.localization.position,c.world.spawn)>=.06)throw Error("Invalid continuous entry handoff");
  this.truth={...c.actual};this.truthHeading=c.heading;this.position=c.localization.position;
  this.track.splice(0,1,...c.track.map(q=>({...q})));this.estimatedTrack.splice(0,1,...c.estimatedTrack.map(q=>({...q})));
  this.scans=c.scans;this.steps=c.steps;this.distanceM=c.distanceM;this.reason="Continued entry map and estimator";
 }
 }
 get planningRadius(){return this.scenario==="ideal"?radius:this.scenario==="ideal-buffered"?.68:Math.max(this.scenario==="estimated"?.58:.68,.38+.1+(this.localization?.uncertaintyM??0));}
 get guarded(){return this.scenario==="estimated-guarded"||this.scenario==="estimated-fine-guarded"||this.scenario==="estimated-fine-replan"||(this.scenario==="estimated-fine-loop"||this.scenario==="estimated-fine-multiloop");}
 get replanning(){return this.scenario==="estimated-fine-replan"||(this.scenario==="estimated-fine-loop"||this.scenario==="estimated-fine-multiloop");}
 get searchLimit(){return this.map.resolution===.125?64000:16000;}
 get stepLimit(){return this.map.resolution===.125?3000:MAX_STEPS;}
 get actualHeading(){return this.truthHeading;}
 get explorationRadius(){return this.planningRadius+(this.guarded?.18:0);}
 get actualPosition(){return {...this.truth};}
 get terminal(){return this.stage==="reference-complete"||this.stage==="hold";}
 private hold(reason:string){this.stage="hold";this.reason=reason;this.path=[];}
 private returnHome(reason:string){
  if(this.stage==="explore")this.explorationStopReason=reason;
  this.stage="return";this.reason=reason;this.goal={...this.world.spawn};
  const r=findKnownCampusRoute(this.map,this.position,this.goal,this.planningRadius,this.world.bounds,MAX_DISTANCE-this.distanceM,this.searchLimit);
  if(r.kind!=="route"){
   this.lastReturnFailure={reason:r.reason,revision:this.map.revision,start:indoorClearanceReport(this.map,this.position,this.planningRadius),home:indoorClearanceReport(this.map,this.world.spawn,this.planningRadius)};
   this.path=[];
   // A stationary retry can contribute actual new sensor observations.
   // Never move when an endpoint is unknown or occupied. Bound all retries.
   if(this.guarded&&r.reason==="endpoint-not-clear"&&this.consecutiveReturnRescans<8&&this.returnRescans<24){this.consecutiveReturnRescans++;this.returnRescans++;this.reason="Stationary return reobservation";return;}
   this.hold("Return unavailable: "+r.reason);return;
  }
  this.consecutiveReturnRescans=0;
  this.path=r.path.slice(1).filter((p,i,a)=>i===0?d(p,this.position)>1e-8:d(p,a[i-1])>1e-8);
 }
 private finishReturn(){
  if(this.archive){
   this.replay=this.scenario==="estimated-fine-multiloop"?this.archive.beginMulti(this.map):this.archive.begin(this.map);
   if(this.replay){this.stage="refine";this.refinementStatus="replaying";this.reason="Stationary retrospective map reconstruction";return;}
   this.refinementStatus="unavailable";
  }
  this.stage="reference-complete";this.reason="Measured-map return reference completed";
 }
 private refine(){
  const r=this.replay;
  if(!r||!this.localization){this.refinementStatus="rejected";this.stage="reference-complete";this.reason="Return completed; reconstruction unavailable";return;}
  this.refinementTicks++;r.advance(8);
  if(!r.done)return;
  // Preserve the live navigation map and online estimate. Publish a
  // separate reconstructed layer only if its revision and endpoint pass.
  const pose=r.correctedPose(this.localization.estimate),p=mapToScene(pose.x,pose.y),cell=r.result.cell(p);
  if(!r.failed&&r.sourceMapRevision===this.map.revision&&r.result.revision>this.map.revision&&cell&&d(p,this.world.spawn)<.06&&r.result.clear(cell,this.planningRadius)&&withinCampusRegion(p,this.world.bounds,this.planningRadius)){
   this.refinedMap=r.result;this.refinedTrack=r.correctedTrack.map(q=>({...q}));this.refinedEndpoint=p;this.refinementStatus="accepted";
  }else this.refinementStatus="rejected";
  this.stage="reference-complete";this.reason="Return completed; retrospective map "+this.refinementStatus;
 }
 step(){
  if(this.terminal)return;
  if(this.stage==="refine"){this.refine();return;}
  if(++this.steps>this.stepLimit||this.distanceM>MAX_DISTANCE){this.hold("Reference travel/step budget");return;}
  const rays=this.localization?this.localization.scan(this.world,this.truth,this.truthHeading,this.scans+1):this.world.scan(this.position);
  if(this.localization){this.position=this.localization.position;if(!Number.isFinite(this.localization.uncertaintyM)||this.localization.uncertaintyM>.30){this.hold("Indoor localization uncertainty limit");return;}}
  if(!this.map.integrateScan(this.position,rays,this.scans+1)){this.hold("Invalid simulated scan");return;}
  this.scans++;
  if(this.archive){const frame=this.localization?.acceptedFrame();if(frame)this.archive.add(frame);}
  const tolerance=this.localization?.06:1e-8;
  if(this.localization)while(this.path.length&&d(this.position,this.path[0])<tolerance)this.path.shift();
  if(this.guarded&&this.stage==="explore"){
   const cell=this.map.cell(this.position);
   if(!cell||!this.map.clear(cell,this.explorationRadius)||!withinCampusRegion(this.position,this.world.bounds,this.explorationRadius)){
    this.guardedEarlyReturns++;this.returnHome("Exploration margin lost");return;
   }
  }
  if(this.goal&&this.path.length===0&&d(this.position,this.goal)<tolerance){
   if(this.stage==="return"){
    if(this.guarded){const cell=this.map.cell(this.position);if(!cell||!this.map.clear(cell,this.planningRadius)||!withinCampusRegion(this.position,this.world.bounds,this.planningRadius)){this.returnHome("Final return clearance revalidation");return;}}
    this.finishReturn();return;
   }
   this.targets.push({...this.goal});this.goals++;this.goal=undefined;this.replanBudget.completeFrontier();
  }
  if(!this.path.length){
   if(this.stage==="return"||this.goals>=MAX_GOALS)this.returnHome("Bounded exploration ended");
   else{
    const plan=chooseCampusFrontier(this.map,this.position,this.world.spawn,this.explorationRadius,this.world.bounds,MAX_DISTANCE-this.distanceM,this.targets,this.searchLimit);
    if(plan.kind!=="explore")this.returnHome(plan.reason);
    else{
     this.goal=plan.goal;this.path=plan.path.slice(1);
     // A* uses cardinal cell-centre edges. Retain the initial centre
     // before the first edge instead of cutting directly across a corner.
     if(this.replanning){const root=this.map.cell(this.position);if(root){const center=this.map.center(root);if(d(center,this.position)>1e-8)this.path.unshift(center);}}
     this.reason="Observed-free indoor frontier";
    }
   }
  }
  if(this.terminal||!this.path.length)return;
  const target=this.path[0],length=d(this.position,target),distance=this.localization?Math.min(this.map.resolution,length):length;
  const next=length>0?{x:this.position.x+(target.x-this.position.x)*distance/length,z:this.position.z+(target.z-this.position.z)*distance/length}:target;
  if(distance>this.map.resolution+1e-8||this.distanceM+distance>MAX_DISTANCE){this.hold("Reference step exceeds travel limit");return;}
  if(this.guarded&&!indoorSweptClear(this.map,this.position,next,this.stage==="explore"?this.explorationRadius:this.planningRadius,this.world.bounds)){
   this.guardedPathRejects++;this.path=[];
   if(this.replanning&&this.stage==="explore"){
    const c=this.map.cell(this.position),clear=!!c&&this.map.clear(c,this.explorationRadius)&&withinCampusRegion(this.position,this.world.bounds,this.explorationRadius);
    if(this.replanBudget.request(clear,!!this.goal)){
     if(this.goal)this.targets.push({...this.goal});this.goal=undefined;this.reason="Rejected frontier; stationary alternate planning";return;
    }
   }
   this.returnHome("Guarded segment revalidation");return;
  }
  // Validate continuous traversal in the source/target cells against the
  // current observed map, not the known architectural wall geometry.
  for(let k=0;k<=4;k++){
   const p={x:this.position.x+(next.x-this.position.x)*k/4,z:this.position.z+(next.z-this.position.z)*k/4},c=this.map.cell(p);
   if(!c||!this.map.clear(c,this.planningRadius)||!withinCampusRegion(p,this.world.bounds,this.planningRadius)){
    this.path=[];if(this.stage==="return")this.returnHome("Return path revalidation");else{if(this.goal)this.targets.push(this.goal);this.goal=undefined;this.reason="Frontier path invalidated";}return;
   }
  }
  // Independent plant collision enforcement, never fed into occupancy.
  const turn=this.localization?Math.atan2(Math.sin(Math.atan2(next.z-this.position.z,next.x-this.position.x)-this.localization.estimate.a),Math.cos(Math.atan2(next.z-this.position.z,next.x-this.position.x)-this.localization.estimate.a)):0;
  const heading=this.truthHeading+turn;
  const actualNext=this.localization?{x:this.truth.x+distance*Math.cos(heading),z:this.truth.z+distance*Math.sin(heading)}:next;
  for(let k=0;k<=8;k++){
   const p={x:this.truth.x+(actualNext.x-this.truth.x)*k/8,z:this.truth.z+(actualNext.z-this.truth.z)*k/8};
   if(!this.world.clear(p,INDOOR_BODY_RADIUS)){this.contacts++;this.hold("Synthetic plant contact");return;}
  }
  this.truth={...actualNext};this.truthHeading=heading;
  if(this.localization){this.localization.observeMotion(distance,turn);this.position=this.localization.position;if(d(this.position,target)<tolerance)this.path.shift();}
  else{this.position={...next};this.path.shift();}
  this.distanceM+=distance;this.track.push({...this.truth});this.estimatedTrack.push({...this.position});
 }
 summary(){return {schema:"pg-indoor-reference/1",scope:this.localization?"Invented floor, noisy incremental odometry/gyro/LiDAR scan matching, stop-turn-translate kinematic experiment; no calibrated covariance, global graph optimization, vertical traversal or hardware validation":"Invented floor, ideal known pose, stop-at-cell kinematic reference; no SLAM, vertical traversal or hardware validation",scenario:this.scenario,seed:this.seed,refinementStatus:this.refinementStatus,refinementTicks:this.refinementTicks,archivedScans:this.archive?.count??0,multiLoopDiagnostics:this.archive?.multiLoopDiagnostics??null,refinementProcessed:this.replay?.processed??0,refinementTotal:this.replay?.total??0,refinedRevision:this.refinedMap?.revision??null,refinedEndpoint:this.refinedEndpoint,refinementResidualBeforeM:this.replay?.residualBeforeM??null,refinementResidualAfterM:this.replay?.residualAfterM??null,mapResolutionM:this.map.resolution,stepLimit:this.stepLimit,planningRadius:this.planningRadius,explorationRadius:this.explorationRadius,returnRescans:this.returnRescans,guardedEarlyReturns:this.guardedEarlyReturns,guardedPathRejects:this.guardedPathRejects,alternateFrontierReplans:this.replanBudget.total,explorationStopReason:this.explorationStopReason,lastReturnFailure:this.lastReturnFailure,localization:this.localization?.summary()??null,floor:this.world.floor,furnished:this.world.furnished,stage:this.stage,reason:this.reason,scans:this.scans,revision:this.map.revision,position:{...this.position},distanceM:this.distanceM,goals:this.goals,contacts:this.contacts,steps:this.steps,counts:this.map.counts,returned:this.stage==="reference-complete"&&d(this.position,this.world.spawn)<(this.localization?.06:1e-8),trueReturnErrorM:this.stage==="reference-complete"?d(this.truth,this.world.spawn):null};}
}
/** Independent half-metre reachable lattice. Does not authorize motion. */
export function evaluateIndoorCoverage(m:CampusIndoorMission,map=m.map){
 const w=m.world,step=.5,nx=48,nz=36,seen=new Set<number>(),queue:number[]=[];
 const point=(k:number)=>({x:(k%nx+.5)*step,z:(Math.floor(k/nx)+.5)*step});
 const start=Math.floor(w.spawn.z/step)*nx+Math.floor(w.spawn.x/step);
 if(w.clear(point(start))){queue.push(start);seen.add(start);}
 let free=0,occupied=0,unknown=0;
 for(let q=0;q<queue.length;q++){
  const k=queue[q],p=point(k),c=map.cell(p),state=c?map.state(c.i,c.j):"unknown";
  if(state==="free")free++;else if(state==="occupied")occupied++;else unknown++;
  for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){
   const i=k%nx+dx,j=Math.floor(k/nx)+dz,t=j*nx+i;if(i<0||i>=nx||j<0||j>=nz||seen.has(t))continue;
   const next=point(t);if(!w.clear(next)||!w.clear({x:(p.x+next.x)/2,z:(p.z+next.z)/2}))continue;
   seen.add(t);queue.push(t);
  }
 }
 // Separate geometric occupancy labels from reachable-body coverage.
 let trueFree=0,falseFree=0,trueOccupied=0,falseOccupied=0,unclassified=0;
 for(let k=0;k<nx*nz;k++){
  const p=point(k),c=map.cell(p),state=c?map.state(c.i,c.j):"unknown",solid=w.contains(p);
  if(state==="unknown")unclassified++;
  else if(state==="free"){if(solid)falseFree++;else trueFree++;}
  else if(solid)trueOccupied++;else falseOccupied++;
 }
 const labeled=trueFree+falseFree+trueOccupied+falseOccupied;
 return {reachable:queue.length,free,occupied,unknown,observedFraction:queue.length?(free+occupied)/queue.length:0,freeFraction:queue.length?free/queue.length:0,trueFree,falseFree,trueOccupied,falseOccupied,unclassified,labeledAccuracy:labeled?(trueFree+trueOccupied)/labeled:null,freePrecision:trueFree+falseFree?trueFree/(trueFree+falseFree):null};
}
