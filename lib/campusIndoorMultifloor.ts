import {CampusIndoorMission,evaluateIndoorCoverage,type IndoorArrival,type IndoorContinuation} from "./campusIndoorMission";
import {CampusIndoorWorld,INDOOR_FLOOR_HEIGHT,INDOOR_BODY_RADIUS,type IndoorFloor} from "./campusIndoorWorld";
import {MetricOccupancy,type MetricPoint} from "./metricOccupancy";
import {IndoorLocalization} from "./campusIndoorLocalization";
import {withinCampusRegion} from "./campusRoutePlanner";
const LIFT_STEPS=16,HOME_TOLERANCE=.06;
const distance=(a:MetricPoint,b:MetricPoint)=>Math.hypot(a.x-b.x,a.z-b.z);
type Transfer={from:IndoorFloor;to:IndoorFloor;sourceRevision:number;estimate:IndoorArrival["estimate"];uncertaintyM:number;startY:number;endY:number;steps:number};
export function indoorLiftGate(m:CampusIndoorMission){
 const c=m.map.cell(m.position);
 return m.stage==="reference-complete"&&!!m.localization&&m.summary().returned&&m.contacts===0&&m.localization.uncertaintyM<=.30&&distance(m.position,m.world.spawn)<HOME_TOLERANCE&&!!c&&m.map.clear(c,m.planningRadius)&&withinCampusRegion(m.position,m.world.bounds,m.planningRadius);
}
/** Abstract, pre-registered vertical transport service at the shared home
 * coordinate. No stair traversal, cabin door dynamics, lift perception,
 * vertical SLAM or real building infrastructure claim. Floor ID comes
 * from the service receipt; no range integration is performed in transit. */
export class CampusIndoorMultifloor{
 readonly ground:CampusIndoorMission;
 upper?:CampusIndoorMission;
 stage:"ground"|"ascending"|"upper"|"descending"|"verify-ground"|"reference-complete"|"hold"="ground";
 reason="Ground floor exploration";
 y=0;steps=0;liftSteps=0;verificationScans=0;
 transfers:Transfer[]=[];
 private arrival?:IndoorArrival;
 private transferStep=0;
 private transfer?:Transfer;
 private finalEstimate:MetricPoint|null=null;
 private finalTruthErrorM:number|null=null;
 constructor(readonly seed=6109,continuation?:IndoorContinuation,readonly furnished=continuation?.world.furnished??false){
  if(continuation&&continuation.world.furnished!==furnished)throw new RangeError("Continuation and furnished plant must agree");
  this.ground=new CampusIndoorMission(0,"estimated-fine-multiloop",seed,undefined,continuation,furnished);
 }
 get terminal(){return this.stage==="reference-complete"||this.stage==="hold";}
 get active(){return this.stage==="ground"||this.stage==="ascending"?this.ground:this.upper??this.ground;}
 get position(){const p=this.arrival&&(this.stage==="ascending"||this.stage==="descending"||this.stage==="verify-ground"||this.stage==="reference-complete")?this.arrival.actual:this.active.actualPosition;return {...p,y:this.y};}
 private hold(reason:string){this.stage="hold";this.reason=reason;}
 private beginTransfer(m:CampusIndoorMission,to:IndoorFloor){
  if(!indoorLiftGate(m)||!m.localization){this.hold("Lift authorization denied: "+m.reason);return;}
  const actual=m.actualPosition;
  // Plant-side platform containment check; not used to fix the estimate.
  if(distance(actual,m.world.spawn)+INDOOR_BODY_RADIUS>.95||!new CampusIndoorWorld(to,"sealed",this.furnished).clear(actual)){this.hold("Lift plant containment rejected");return;}
  this.arrival={actual,actualHeading:m.actualHeading,estimate:{...m.localization.estimate},covariance:m.localization.filter.covariance.map(r=>[...r])};
  this.transfer={from:m.world.floor,to,sourceRevision:m.map.revision,estimate:{...m.localization.estimate},uncertaintyM:m.localization.uncertaintyM,startY:m.world.floor*INDOOR_FLOOR_HEIGHT,endY:to*INDOOR_FLOOR_HEIGHT,steps:0};
  this.transferStep=0;this.stage=to===1?"ascending":"descending";this.reason="Abstract lift transport; horizontal pose frozen";
 }
 step(){
  if(this.terminal)return;
  if(++this.steps>7000){this.hold("Combined reference step budget");return;}
  if(this.stage==="ground"||this.stage==="upper"){
   const m=this.active;m.step();
   if(m.stage==="hold"){this.hold("Floor "+m.world.floor+": "+m.reason);return;}
   if(m.stage==="reference-complete")this.beginTransfer(m,m.world.floor===0?1:0);
   return;
  }
  if(this.stage==="ascending"||this.stage==="descending"){
   const t=this.transfer,a=this.arrival;if(!t||!a){this.hold("Missing lift receipt");return;}
   this.transferStep++;this.liftSteps++;t.steps=this.transferStep;
   this.y=t.startY+(t.endY-t.startY)*this.transferStep/LIFT_STEPS;
   if(this.transferStep<LIFT_STEPS)return;
   this.transfers.push({...t,estimate:{...t.estimate}});this.transfer=undefined;
   if(t.to===1){
    this.upper=new CampusIndoorMission(1,"estimated-fine-multiloop",this.seed,a,undefined,this.furnished);this.stage="upper";this.reason="Upper floor exploration; carried planar estimate and covariance";
   }else{this.stage="verify-ground";this.reason="Verify landing with fresh ground-floor scan";}
   return;
  }
  if(this.stage==="verify-ground"){
   const a=this.arrival;if(!a){this.hold("Missing landing receipt");return;}
   const l=new IndoorLocalization(this.ground.world.spawn,this.seed^0x531,true);
   l.estimate={...a.estimate};l.filter.covariance=a.covariance.map(r=>[...r]);
   const rays=l.scan(this.ground.world,a.actual,a.actualHeading,1),p=l.position;
   const verification=new MetricOccupancy(this.ground.map.resolution,{...this.ground.map.origin},128,"cell-disk");
   const radius=Math.max(.68,.48+l.uncertaintyM),integrated=verification.integrateScan(p,rays,1),c=verification.cell(p),old=this.ground.map.cell(p);
   this.verificationScans++;
   this.finalEstimate={...p};
   // Fresh evidence is separate: do not overwrite the retained floor map.
   if(!integrated||!c||!old||!verification.clear(c,radius)||!this.ground.map.clear(old,radius)||!withinCampusRegion(p,this.ground.world.bounds,radius)||distance(p,this.ground.world.spawn)>=HOME_TOLERANCE||l.uncertaintyM>.30){this.hold("Ground landing observation not accepted");return;}
   this.finalTruthErrorM=distance(a.actual,this.ground.world.spawn);this.stage="reference-complete";this.reason="Both floor returns and ground landing accepted";
  }
 }
 summary(){
  const g=evaluateIndoorCoverage(this.ground),u=this.upper?evaluateIndoorCoverage(this.upper):null;
  return {schema:"pg-indoor-multifloor/1",scope:"Synthetic aligned floors; abstract lift service; carried planar estimate, separate floor maps; no vertical SLAM or physical lift validation",seed:this.seed,furnished:this.furnished,stage:this.stage,reason:this.reason,steps:this.steps,position:this.position,liftSteps:this.liftSteps,transfers:this.transfers.map(t=>({...t,estimate:{...t.estimate}})),verificationScans:this.verificationScans,finalEstimate:this.finalEstimate,finalTruthErrorM:this.finalTruthErrorM,contacts:this.ground.contacts+(this.upper?.contacts??0),ground:{mission:this.ground.summary(),coverage:g},upper:this.upper&&u?{mission:this.upper.summary(),coverage:u}:null,combinedObservedFraction:u?(g.free+g.occupied+u.free+u.occupied)/(g.reachable+u.reachable):null};
 }
}
