import {CampusIndoorWorld,INDOOR_BODY_RADIUS} from "./campusIndoorWorld";
import {MetricOccupancy,type MetricPoint} from "./metricOccupancy";
import {IndoorLocalization} from "./campusIndoorLocalization";
import {findKnownCampusRoute} from "./campusRoutePlanner";
import {indoorSweptClear} from "./campusIndoorClearance";
import {CampusMapArchive} from "./campusMapRefinement";
import type {IndoorContinuation} from "./campusIndoorMission";
const START=Object.freeze({x:-4.125,z:9.125}),GOALS=Object.freeze([{x:-1.875,z:9.125},{x:.875,z:9.125},{x:2.125,z:9.125}]);
const distance=(a:MetricPoint,b:MetricPoint)=>Math.hypot(a.x-b.x,a.z-b.z);
const wrap=(a:number)=>Math.atan2(Math.sin(a),Math.cos(a));
/** Continuous planar entry fixture with one measured map and pose state.
 * The waypoint coordinates are a synthetic mission prior, never a free-cell
 * prior. The controller does not receive wall rectangles. */
export class CampusIndoorPortal{
 readonly world:CampusIndoorWorld;
 readonly map:MetricOccupancy;
 private readonly archive?:CampusMapArchive;
 private transferred=false;
 readonly localization?:IndoorLocalization;
 position:MetricPoint={...START};private truth:MetricPoint={...START};private heading=0;
 readonly track:MetricPoint[]=[{...START}];readonly estimatedTrack:MetricPoint[]=[{...START}];
 path:MetricPoint[]=[];stage:"approach"|"entry"|"reference-complete"|"hold"="approach";
 reason="Unknown map";steps=0;scans=0;distanceM=0;goalIndex=0;stationaryRetries=0;private consecutiveRetries=0;
 plantRejectedSegments=0;crossingRevision:number|null=null;
 constructor(readonly scenario:"ideal"|"estimated"="estimated",readonly door:"open"|"closed"="open",readonly seed=6109,readonly fine=false){
  this.world=new CampusIndoorWorld(0,door==="open"?"open-entry":"closed-entry");this.map=new MetricOccupancy(fine?.125:.25,{x:0,z:0},128,"cell-disk");if(fine&&scenario==="estimated")this.archive=new CampusMapArchive();
  if(scenario==="estimated")this.localization=new IndoorLocalization(START,seed,true);
 }
 get terminal(){return this.stage==="reference-complete"||this.stage==="hold";}
 get actualPosition(){return {...this.truth};}
 get actualHeading(){return this.heading;}
 /** Move ownership once, after accepted entry; no synthetic map copy or
  * estimator reinitialization. The entry controller remains terminal. */
 takeContinuation():IndoorContinuation|undefined{
  if(this.transferred||this.stage!=="reference-complete"||this.door!=="open"||this.crossingRevision===null||this.plantRejectedSegments!==0||!this.archive?.complete||!this.localization||this.map.revision!==this.scans||this.archive.count!==this.scans)return;
  this.transferred=true;
  return {world:this.world,map:this.map,localization:this.localization,archive:this.archive,actual:{...this.truth},heading:this.heading,track:this.track.map(q=>({...q})),estimatedTrack:this.estimatedTrack.map(q=>({...q})),scans:this.scans,steps:this.steps,distanceM:this.distanceM};
 }
 get radius(){return Math.max(.68,.48+(this.localization?.uncertaintyM??0));}
 private hold(reason:string){this.stage="hold";this.reason=reason;this.path=[];}
 private retry(reason:string){this.path=[];this.stationaryRetries++;if(++this.consecutiveRetries>=8)this.hold(reason);else this.reason="Stationary reobservation: "+reason;}
 step(){
  if(this.terminal)return;
  if(++this.steps>240){this.hold("Entry step budget");return;}
  const rays=this.localization?this.localization.scan(this.world,this.truth,this.heading,this.scans+1):this.world.scan(this.position);
  if(this.localization){this.position=this.localization.position;if(!Number.isFinite(this.localization.uncertaintyM)||this.localization.uncertaintyM>.30){this.hold("Localization uncertainty limit");return;}}
  if(!this.map.integrateScan(this.position,rays,this.scans+1)){this.hold("Scan integration rejected");return;}
  this.scans++;
  if(this.archive){const frame=this.localization?.acceptedFrame();if(!frame||!this.archive.add(frame)){this.hold("Entry archive rejected");return;}}
  const tolerance=this.localization?.06:1e-8;
  const goal=GOALS[this.goalIndex];
  if(distance(this.position,goal)<tolerance){
   if(!indoorSweptClear(this.map,this.position,this.position,this.radius,this.world.bounds)){this.retry("Waypoint clearance");return;}
   this.consecutiveRetries=0;this.goalIndex++;
   if(this.goalIndex===GOALS.length){this.stage="reference-complete";this.reason="Observed-free entry and indoor endpoint accepted";this.path=[];return;}
   this.stage="entry";return;
  }
  // Prefer a continuously clear direct segment; otherwise use measured A*.
  // Replan after every new scan. No goal or cell is forcibly marked free.
  const route=indoorSweptClear(this.map,this.position,goal,this.radius,this.world.bounds)?{kind:"route" as const,path:[this.position,goal]}:findKnownCampusRoute(this.map,this.position,goal,this.radius,this.world.bounds,18-this.distanceM,32000);
  if(route.kind!=="route"){this.retry(route.reason);return;}
  this.path=route.path;
  const target=route.path.slice(1).find(p=>distance(this.position,p)>tolerance);
  if(!target){this.retry("No route progress");return;}
  const length=distance(this.position,target),step=Math.min(this.map.resolution,length),next={x:this.position.x+step*(target.x-this.position.x)/length,z:this.position.z+step*(target.z-this.position.z)/length};
  if(this.distanceM+step>18){this.hold("Entry travel budget");return;}
  if(!indoorSweptClear(this.map,this.position,next,this.radius,this.world.bounds)){this.retry("Segment clearance");return;}
  const turn=this.localization?wrap(Math.atan2(next.z-this.position.z,next.x-this.position.x)-this.localization.estimate.a):0,heading=this.heading+turn;
  const actualNext=this.localization?{x:this.truth.x+step*Math.cos(heading),z:this.truth.z+step*Math.sin(heading)}:next;
  // Distance to obstacles/geofence is 1-Lipschitz. Inflating each sample
  // by half the sample spacing conservatively certifies the swept disc.
  for(let k=0;k<=8;k++){const p={x:this.truth.x+(actualNext.x-this.truth.x)*k/8,z:this.truth.z+(actualNext.z-this.truth.z)*k/8};if(!this.world.clear(p,INDOOR_BODY_RADIUS+step/16)){this.plantRejectedSegments++;this.hold("Independent plant swept clearance rejected");return;}}
  if(this.truth.x<.5&&actualNext.x>=.5&&this.crossingRevision===null)this.crossingRevision=this.map.revision;
  this.truth={...actualNext};this.heading=heading;
  if(this.localization){this.localization.observeMotion(step,turn);this.position=this.localization.position;}else this.position={...next};
  this.distanceM+=step;this.track.push({...this.truth});this.estimatedTrack.push({...this.position});this.consecutiveRetries=0;this.reason="Measured-free entry segment";
 }
 summary(){return {schema:"pg-indoor-portal/1",scope:"Invented connected exterior apron and ground floor; kinematic UGV; known entry waypoint prior; no real building entrance or exterior OSM registration",seed:this.seed,mapResolutionM:this.map.resolution,archivedScans:this.archive?.count??0,scenario:this.scenario,door:this.door,stage:this.stage,reason:this.reason,steps:this.steps,scans:this.scans,revision:this.map.revision,distanceM:this.distanceM,goalIndex:this.goalIndex,stationaryRetries:this.stationaryRetries,plantRejectedSegments:this.plantRejectedSegments,crossingRevision:this.crossingRevision,estimated:{...this.position},actual:this.actualPosition,endpointErrorM:this.stage==="reference-complete"?distance(this.truth,GOALS[2]):null,localization:this.localization?.summary()??null};}
}
