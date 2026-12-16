import {CampusIndoorWorld,INDOOR_BODY_RADIUS,type IndoorFloor} from "./campusIndoorWorld";
import {MetricOccupancy,type MetricPoint} from "./metricOccupancy";
import {chooseCampusFrontier,findKnownCampusRoute,withinCampusRegion} from "./campusRoutePlanner";
const radius=.48,MAX_DISTANCE=220,MAX_STEPS=1500,MAX_GOALS=30;
const d=(a:MetricPoint,b:MetricPoint)=>Math.hypot(a.x-b.x,a.z-b.z);
/** Reference experiment with ideal pose and stop-at-cell kinematics.
 * Not SLAM, not GNSS-denied localization evidence, no acceleration or
 * vertical motion model. World geometry is accessible only at the sensor,
 * contact-evaluation boundary and coverage evaluator, never to the planner. */
export class CampusIndoorMission{
 readonly world:CampusIndoorWorld;
 readonly map=new MetricOccupancy(.25,{x:0,z:0},128,"cell-disk");
 position:MetricPoint;
 readonly track:MetricPoint[]=[];
 path:MetricPoint[]=[];
 private targets:MetricPoint[]=[];
 private goal?:MetricPoint;
 stage:"explore"|"return"|"reference-complete"|"hold"="explore";
 reason="Ready · unknown map";
 scans=0;distanceM=0;goals=0;contacts=0;steps=0;
 constructor(floor:IndoorFloor=0){this.world=new CampusIndoorWorld(floor);this.position={...this.world.spawn};this.track.push({...this.position});}
 get terminal(){return this.stage==="reference-complete"||this.stage==="hold";}
 private hold(reason:string){this.stage="hold";this.reason=reason;this.path=[];}
 private returnHome(reason:string){
  this.stage="return";this.reason=reason;this.goal={...this.world.spawn};
  const r=findKnownCampusRoute(this.map,this.position,this.goal,radius,this.world.bounds,MAX_DISTANCE-this.distanceM,16000);
  if(r.kind!=="route"){this.hold("Return unavailable: "+r.reason);return;}
  this.path=r.path.slice(1).filter((p,i,a)=>i===0?d(p,this.position)>1e-8:d(p,a[i-1])>1e-8);
 }
 step(){
  if(this.terminal)return;
  if(++this.steps>MAX_STEPS||this.distanceM>MAX_DISTANCE){this.hold("Reference travel/step budget");return;}
  const rays=this.world.scan(this.position);
  if(!this.map.integrateScan(this.position,rays,this.scans+1)){this.hold("Invalid simulated scan");return;}
  this.scans++;
  if(this.goal&&this.path.length===0&&d(this.position,this.goal)<1e-8){
   if(this.stage==="return"){this.stage="reference-complete";this.reason="Measured-map return reference completed";return;}
   this.targets.push({...this.goal});this.goals++;this.goal=undefined;
  }
  if(!this.path.length){
   if(this.stage==="return"||this.goals>=MAX_GOALS)this.returnHome("Bounded exploration ended");
   else{
    const plan=chooseCampusFrontier(this.map,this.position,this.world.spawn,radius,this.world.bounds,MAX_DISTANCE-this.distanceM,this.targets,16000);
    if(plan.kind!=="explore")this.returnHome(plan.reason);
    else{this.goal=plan.goal;this.path=plan.path.slice(1);this.reason="Observed-free indoor frontier";}
   }
  }
  if(this.terminal||!this.path.length)return;
  const next=this.path[0],distance=d(this.position,next);
  if(distance>this.map.resolution+1e-8||this.distanceM+distance>MAX_DISTANCE){this.hold("Reference step exceeds travel limit");return;}
  // Validate continuous traversal in the source/target cells against the
  // current observed map, not the known architectural wall geometry.
  for(let k=0;k<=4;k++){
   const p={x:this.position.x+(next.x-this.position.x)*k/4,z:this.position.z+(next.z-this.position.z)*k/4},c=this.map.cell(p);
   if(!c||!this.map.clear(c,radius)||!withinCampusRegion(p,this.world.bounds,radius)){
    this.path=[];if(this.stage==="return")this.returnHome("Return path revalidation");else{if(this.goal)this.targets.push(this.goal);this.goal=undefined;this.reason="Frontier path invalidated";}return;
   }
  }
  // Independent plant collision enforcement, never fed into occupancy.
  for(let k=0;k<=8;k++){
   const p={x:this.position.x+(next.x-this.position.x)*k/8,z:this.position.z+(next.z-this.position.z)*k/8};
   if(!this.world.clear(p,INDOOR_BODY_RADIUS)){this.contacts++;this.hold("Synthetic plant contact");return;}
  }
  this.position={...next};this.distanceM+=distance;this.path.shift();this.track.push({...next});
 }
 summary(){return {schema:"pg-indoor-reference/1",scope:"Invented floor, ideal known pose, stop-at-cell kinematic reference; no SLAM, vertical traversal or hardware validation",floor:this.world.floor,stage:this.stage,reason:this.reason,scans:this.scans,revision:this.map.revision,position:{...this.position},distanceM:this.distanceM,goals:this.goals,contacts:this.contacts,steps:this.steps,counts:this.map.counts,returned:this.stage==="reference-complete"&&d(this.position,this.world.spawn)<1e-8};}
}
/** Independent half-metre reachable lattice. Does not authorize motion. */
export function evaluateIndoorCoverage(m:CampusIndoorMission){
 const w=m.world,step=.5,nx=48,nz=36,seen=new Set<number>(),queue:number[]=[];
 const point=(k:number)=>({x:(k%nx+.5)*step,z:(Math.floor(k/nx)+.5)*step});
 const start=Math.floor(w.spawn.z/step)*nx+Math.floor(w.spawn.x/step);
 if(w.clear(point(start))){queue.push(start);seen.add(start);}
 let free=0,occupied=0,unknown=0;
 for(let q=0;q<queue.length;q++){
  const k=queue[q],p=point(k),c=m.map.cell(p),state=c?m.map.state(c.i,c.j):"unknown";
  if(state==="free")free++;else if(state==="occupied")occupied++;else unknown++;
  for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){
   const i=k%nx+dx,j=Math.floor(k/nx)+dz,t=j*nx+i;if(i<0||i>=nx||j<0||j>=nz||seen.has(t))continue;
   const next=point(t);if(!w.clear(next)||!w.clear({x:(p.x+next.x)/2,z:(p.z+next.z)/2}))continue;
   seen.add(t);queue.push(t);
  }
 }
 return {reachable:queue.length,free,occupied,unknown,observedFraction:queue.length?(free+occupied)/queue.length:0,freeFraction:queue.length?free/queue.length:0};
}
