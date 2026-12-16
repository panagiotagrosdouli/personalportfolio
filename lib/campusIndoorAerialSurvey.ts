import {createAirborneQuadrotorDynamicsState,stepQuadrotorDynamics,type FlightVector} from "./dronePhysics";
import {INDOOR_WALL_HEIGHT,type CampusIndoorWorld} from "./campusIndoorWorld";
const stations:readonly FlightVector[]=[{x:-3,y:1.5,z:9.125},{x:-5,y:1.5,z:9.125},{x:-6,y:1.5,z:13}];
const bins=[8.625,8.875,9.125,9.375,9.625];
const distance=(a:FlightVector,b:FlightVector)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);
const clamp=(x:number,r:number)=>Math.max(-r,Math.min(r,x));
export type EntrySurveyReceipt={schema:"pg-entry-aerial-observation/1";frame:"synthetic-building-local-x-east-y-up-z-south";revision:number;purpose:"entry-observation-only";candidate:{x:number;z:number};support:number[][];samples:number;uncertaintyM:number};
/** Local airborne-start rigid-body reference, with explicitly truth-assisted
 * station keeping and a level, stabilized horizontal range slice. It is
 * not an independent navigation/localization or takeoff/landing experiment.
 * No aerial ray modifies the UGV map or certifies ground traversability. */
export class CampusIndoorAerialSurvey{
 readonly drone=createAirborneQuadrotorDynamicsState(stations[0]);
 stage:"survey"|"departure"|"complete"|"hold"="survey";
 reason="Airborne start; station keeping";station=0;steps=0;revision=0;plantRejectedSegments=0;
 private rng:number;private dwell=0;private stationScans=0;
 readonly support=stations.slice(0,2).map(()=>bins.map(()=>0));
 receipt:EntrySurveyReceipt|null=null;
 constructor(readonly world:CampusIndoorWorld,readonly seed=6109){this.rng=(seed^0x4ab219)>>>0;}
 get terminal(){return this.stage==="complete"||this.stage==="hold";}
 private uniform(){this.rng=(Math.imul(this.rng,1664525)+1013904223)>>>0;return (this.rng+.5)/4294967296;}
 private hold(reason:string){this.stage="hold";this.reason=reason;}
 private scan(){
  const p=this.drone.position;
  // Stabilized sensor slice lies within the extruded wall height.
  if(p.y<.6||p.y>INDOOR_WALL_HEIGHT-.4)return;
  this.revision++;this.stationScans++;
  for(const [i,z] of bins.entries()){
   if(this.uniform()<.025)continue;
   const a=Math.atan2(z-p.z,.75-p.x),hit=this.world.ray(p,a,8);
   if(!hit)continue;
   const plane=Math.hypot(.75-p.x,z-p.z),noise=.015*Math.sqrt(-2*Math.log(this.uniform()))*Math.cos(2*Math.PI*this.uniform());
   const range=Math.min(8,Math.max(0,hit.range+noise));
   if(range>=plane+.15)this.support[this.station][i]++;
  }
 }
 step(){
  if(this.terminal)return;
  if(++this.steps>1200||this.drone.energyUsedWh>10){this.hold("Aerial survey budget");return;}
  const target=stations[this.station],p=this.drone.position,old={...p};
  const v={x:clamp(.9*(target.x-p.x),.9),y:clamp(.9*(target.y-p.y),.5),z:clamp(.9*(target.z-p.z),.9)};
  stepQuadrotorDynamics(this.drone,{forward:0,right:0,climb:0,yaw:0,yawTarget:0,velocityTarget:v,environment:{groundHeight:0}},.1);
  const next=this.drone.position,spacing=distance(old,next)/8;
  // Conservative containment in the exterior apron; no entry flight.
  for(let k=0;k<=8;k++){
   const t=k/8,q={x:old.x+t*(next.x-old.x),y:old.y+t*(next.y-old.y),z:old.z+t*(next.z-old.z)};
   if(![q.x,q.y,q.z].every(Number.isFinite)||q.x+.45+spacing/2>=0||q.y-.45-spacing/2<=0||q.y>2.4||!this.world.clear(q,.45+spacing/2)){this.plantRejectedSegments++;this.drone.position=old;this.hold("Aerial apron containment rejected");return;}
  }
  if(distance(next,target)>.12||Math.hypot(this.drone.velocity.x,this.drone.velocity.y,this.drone.velocity.z)>.15){this.dwell=0;return;}
  if(++this.dwell<5)return;
  this.dwell=0;
  if(this.station<2){
   this.scan();
   if(this.stationScans<8)return;
   this.station++;this.stationScans=0;
   if(this.station===2){this.stage="departure";this.reason="Move to separate exterior holding station";}
   return;
  }
  if(!this.support.every(row=>row.every(n=>n>=6))){this.hold("Insufficient reciprocal-view opening support");return;}
  this.receipt={schema:"pg-entry-aerial-observation/1",frame:"synthetic-building-local-x-east-y-up-z-south",revision:this.revision,purpose:"entry-observation-only",candidate:{x:.75,z:9.125},support:this.support.map(r=>[...r]),samples:this.revision*bins.length,uncertaintyM:.12};
  this.stage="complete";this.reason="Candidate opening observed; ground confirmation still required";
 }
 summary(){return {stage:this.stage,reason:this.reason,station:this.station,steps:this.steps,revision:this.revision,support:this.support.map(r=>[...r]),plantRejectedSegments:this.plantRejectedSegments,energyWh:this.drone.energyUsedWh,position:{...this.drone.position},receipt:this.receipt};}
}
