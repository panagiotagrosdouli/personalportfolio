import {APPROACH_CLEARANCE_M,assessHumanoidCorridor,type HumanoidHandoff} from "./humanoidHandoff";
import {APPROACH_DISTANCE_M,BALANCE_DT,COM_HEIGHT,GRAVITY} from "./humanoidBalance";
import {CELL,SCENE_SCALE,mapToScene} from "./portfolioSlam";
import {ANDROID_HIP_OFFSET,ANDROID_THIGH,ANDROID_SHIN} from "./humanoidGeometry";
type Point={x:number;y:number};
type XZ={x:number;z:number};
type Foot=XZ&{yaw:number};
type Step={side:0|1;from:Foot;to:Foot;before:[Foot,Foot];after:[Foot,Foot]};
type Reference={feet:[Foot,Foot];lift:[number,number];zmp:XZ;yaw:number;support:"left"|"right"|"double";step:number};
export type HumanoidRoutePlan={points:Point[];steps:Step[];initial:[Foot,Foot];final:[Foot,Foot];duration:number;comX:Float64Array;comZ:Float64Array;distanceM:number};
const PREP=1.5,SWING=.65,TRANSFER=.25,SETTLE=1.5,STRIDE=APPROACH_DISTANCE_M/SCENE_SCALE;
const smooth=(v:number)=>{const u=Math.max(0,Math.min(1,v));return u*u*u*(10+u*(-15+6*u));};
const mix=(a:number,b:number,t:number)=>a+(b-a)*t;
const wrap=(a:number)=>Math.atan2(Math.sin(a),Math.cos(a));
const mixFoot=(a:Foot,b:Foot,t:number):Foot=>({x:mix(a.x,b.x,t),z:mix(a.z,b.z,t),yaw:a.yaw+wrap(b.yaw-a.yaw)*t});
const midpoint=(a:XZ,b:XZ):XZ=>({x:(a.x+b.x)/2,z:(a.z+b.z)/2});
const foot=(center:XZ,yaw:number,side:number,forward=0):Foot=>({x:center.x+Math.cos(yaw)*(side===0?-ANDROID_HIP_OFFSET:ANDROID_HIP_OFFSET)+Math.sin(yaw)*forward,z:center.z-Math.sin(yaw)*(side===0?-ANDROID_HIP_OFFSET:ANDROID_HIP_OFFSET)+Math.cos(yaw)*forward,yaw});
const heading=(a:Point,b:Point)=>Math.atan2(b.x-a.x,b.y-a.y);
/** Search a finite lattice using only measured-free swept corridors. The
 * selected start remains the existing handoff's schematic spawn, not a
 * localization of a physical humanoid. */
export function routeCandidates(map:Float32Array,seed:HumanoidHandoff,maxSegments=3){
 if(seed.status!=="candidate")return [];
 const uncertainty=seed.clearanceM-APPROACH_CLEARANCE_M;
 // A previously authorized segment may no longer be valid in the current map.
 if(!Number.isFinite(uncertainty)||uncertainty<0||uncertainty>.25+1e-9||assessHumanoidCorridor(map,seed.start,seed.goal,Math.min(.25,uncertainty)).status!=="candidate")return [];
 const initial=[seed.start,seed.goal],queue:Point[][]=[initial],results:Point[][]=[initial];
 const limit=Math.max(1,Math.min(4,Math.floor(maxSegments)));
 for(let i=0;i<queue.length;i++){
  const path=queue[i];if(path.length-1>=limit)continue;
  const last=path[path.length-1];
  for(const [dx,dy] of [[1,0],[0,1],[-1,0],[0,-1]]){
   const goal={x:last.x+dx*STRIDE,y:last.y+dy*STRIDE};
   if(path.some(p=>Math.hypot(p.x-goal.x,p.y-goal.y)<1e-6))continue;
   if(assessHumanoidCorridor(map,last,goal,Math.min(.25,uncertainty)).status!=="candidate")continue;
   const next=[...path,goal];queue.push(next);results.push(next);
  }
 }
 const merit=(path:Point[])=>{
  const a=path[0],b=path[path.length-1];let turns=0;
  for(let i=2;i<path.length;i++)turns+=Math.abs(wrap(heading(path[i-1],path[i])-heading(path[i-2],path[i-1])));
  return Math.hypot(b.x-a.x,b.y-a.y)*SCENE_SCALE-.08*turns+.04*(path.length-1);
 };
 return results.sort((a,b)=>merit(b)-merit(a));
}
function reference(plan:Pick<HumanoidRoutePlan,"steps"|"initial"|"final"|"duration">,time:number):Reference{
 const t=Math.max(0,Math.min(plan.duration,time)),steps=plan.steps;
 const yawOf=(f:[Foot,Foot])=>f[0].yaw+wrap(f[1].yaw-f[0].yaw)/2;
 if(t<PREP){
  const p=plan.initial,q=smooth((t-(PREP-.75))/.75),m=midpoint(...p),target=p[1-steps[0].side];
  return {feet:p,lift:[0,0],zmp:{x:mix(m.x,target.x,q),z:mix(m.z,target.z,q)},yaw:yawOf(p),support:"double",step:0};
 }
 const n=Math.floor((t-PREP)/(SWING+TRANSFER));
 if(n>=steps.length)return {feet:plan.final,lift:[0,0],zmp:midpoint(...plan.final),yaw:yawOf(plan.final),support:"double",step:steps.length};
 const step=steps[n],u=(t-PREP-n*(SWING+TRANSFER))/SWING,stance=step.before[1-step.side];
 if(u<1){
  const feet:[Foot,Foot]=[...step.before],lift:[number,number]=[0,0];
  feet[step.side]=mixFoot(step.from,step.to,smooth(u));lift[step.side]=.05*Math.sin(Math.PI*u)**4;
  return {feet,lift,zmp:stance,yaw:yawOf(feet),support:step.side===0?"right":"left",step:n};
 }
 const next=steps[n+1],target=next?step.after[1-next.side]:midpoint(...step.after),q=smooth((u-1)*SWING/TRANSFER);
 return {feet:step.after,lift:[0,0],zmp:{x:mix(stance.x,target.x,q),z:mix(stance.z,target.z,q)},yaw:yawOf(step.after),support:"double",step:n+1};
}
function solve(zmp:Float64Array,start:number,end:number){
 const n=zmp.length-1,lambda=BALANCE_DT**2*GRAVITY/COM_HEIGHT,d=new Float64Array(n+1),c=new Float64Array(n+1),x=new Float64Array(n+1);
 x[0]=start;x[n]=end;
 for(let i=1;i<n;i++){const den=2+lambda+(i>1?c[i-1]:0);c[i]=-1/den;d[i]=(lambda*zmp[i]+(i===1?start:0)+(i===n-1?end:0)+(i>1?d[i-1]:0))/den;}
 for(let i=n-1;i>=1;i--)x[i]=d[i]-c[i]*(i===n-1?0:x[i+1]);
 return x;
}
export function buildHumanoidRoute(points:Point[],maxPoints=5):HumanoidRoutePlan|undefined{
 if(!Number.isInteger(maxPoints)||maxPoints<2||maxPoints>21||points.length<2||points.length>maxPoints||points.some(p=>!Number.isFinite(p.x+p.y)))return;
 if(points.slice(1).some((p,i)=>Math.abs(Math.hypot(p.x-points[i].x,p.y-points[i].y)-STRIDE)>1e-6))return;
 let center=mapToScene(points[0].x,points[0].y),yaw=heading(points[0],points[1]);
 const initial:[Foot,Foot]=[foot(center,yaw,0),foot(center,yaw,1)];
 let feet:[Foot,Foot]=[...initial];const steps:Step[]=[];
 const add=(side:0|1,to:Foot)=>{const before:[Foot,Foot]=[...feet],after:[Foot,Foot]=[...feet];after[side]=to;steps.push({side,from:before[side],to,before,after});feet=after;};
 for(let i=1;i<points.length;i++){
  const targetYaw=heading(points[i-1],points[i]),turn=wrap(targetYaw-yaw),turns=Math.ceil(Math.abs(turn)/(Math.PI/12)-1e-8),startYaw=yaw;
  for(let k=1;k<=turns;k++){yaw=startYaw+turn*k/turns;add(0,foot(center,yaw,0));add(1,foot(center,yaw,1));}
  yaw=targetYaw;
  for(const [k,d] of [.18,.36,.54,.54].entries())add((k%2) as 0|1,foot(center,yaw,k%2,d));
  center=mapToScene(points[i].x,points[i].y);
 }
 const duration=PREP+steps.length*(SWING+TRANSFER)+SETTLE,n=Math.round(duration/BALANCE_DT);
 const plan:HumanoidRoutePlan={points:points.map(p=>({...p})),steps,initial,final:feet,duration,comX:new Float64Array(n+1),comZ:new Float64Array(n+1),distanceM:(points.length-1)*APPROACH_DISTANCE_M};
 const zx=new Float64Array(n+1),zz=new Float64Array(n+1);
 for(let i=0;i<=n;i++){const r=reference(plan,i*BALANCE_DT);zx[i]=r.zmp.x;zz[i]=r.zmp.z;}
 const start=midpoint(...initial),end=midpoint(...feet);plan.comX=solve(zx,start.x,end.x);plan.comZ=solve(zz,start.z,end.z);
 return plan;
}
export type LegAngles={yaw:number;roll:number;hip:number;knee:number;ankle:number;ankleRoll:number};
const THIGH=ANDROID_THIGH,SHIN=ANDROID_SHIN,REACH=THIGH+SHIN-1e-6;
/** Monotone cubic Hermite interpolation of the fixed-step COM reference.
 * Shared tangents give continuous velocity without overshooting either
 * neighboring sample. Fixed-step LIPM knots and terminal positions remain
 * exact; this is interpolation, not a new dynamics solution. */
export function interpolateRouteCom(samples:Float64Array,index:number){
 const n=samples.length-1;
 if(n<1||!Number.isFinite(index))throw new RangeError("Invalid COM interpolation input");
 const x=Math.max(0,Math.min(n,index)),i=Math.min(n-1,Math.floor(x)),u=x-i;
 const a=samples[i],b=samples[i+1],d=b-a;
 const tangent=(k:number)=>{
  if(k===0||k===n)return 0;
  const left=samples[k]-samples[k-1],right=samples[k+1]-samples[k];
  return left*right>0?2*left*right/(left+right):0;
 };
 return a+u*(tangent(i)+u*(3*d-2*tangent(i)-tangent(i+1)+u*(-2*d+tangent(i)+tangent(i+1))));
}
export function sampleHumanoidRoute(plan:HumanoidRoutePlan,time:number){
 if(!Number.isFinite(time))throw new RangeError("Humanoid route sample requires a finite time");
 const t=Math.max(0,Math.min(plan.duration,time)),r=reference(plan,t),index=t/BALANCE_DT;
 const center={x:interpolateRouteCom(plan.comX,index),z:interpolateRouteCom(plan.comZ,index)};
 const relative=r.feet.map((p,k)=>{
  const hip=foot(center,r.yaw,k),dx=p.x-hip.x,dz=p.z-hip.z,c=Math.cos(p.yaw),s=Math.sin(p.yaw);
  return {x:c*dx-s*dz,z:s*dx+c*dz,yaw:wrap(p.yaw-r.yaw),lift:r.lift[k]};
 });
 const desired=.79-.025*smooth(t/.65)+.025*smooth((t-plan.duration+.65)/.65);
 const hipHeight=Math.min(desired,...relative.map(p=>p.lift+Math.sqrt(Math.max(0,REACH**2-p.x*p.x-p.z*p.z))));
 const legs=relative.map((p):LegAngles=>{
  const vertical=hipHeight-p.lift,y=Math.hypot(p.x,vertical),d=Math.max(.01,Math.min(REACH,Math.hypot(y,p.z)));
  const roll=Math.atan2(p.x,vertical),knee=Math.PI-Math.acos(Math.max(-1,Math.min(1,(THIGH**2+SHIN**2-d*d)/(2*THIGH*SHIN))));
  const hip=Math.atan2(-p.z,y)-Math.acos(Math.max(-1,Math.min(1,(THIGH**2+d*d-SHIN**2)/(2*THIGH*d))));
  return {yaw:p.yaw,roll,hip,knee,ankle:-(hip+knee),ankleRoll:-roll};
 });
 return {...r,center,hipHeight,legs};
}
export function validLeg(leg:LegAngles){return Object.values(leg).every(Number.isFinite)&&Math.abs(leg.yaw)<=.7&&Math.abs(leg.roll)<=.24&&Math.abs(leg.hip)<=.7&&leg.knee>=0&&leg.knee<=1.4&&Math.abs(leg.ankle)<=.65&&Math.abs(leg.ankleRoll)<=.24;}
/** Reject a reference if IK exceeds the authored rig's bounds or if the
 * planned COM leaves the conservative known-free corridor envelope. */
/** Compile the same world-space segment projection once per candidate.
 * A malformed segment or query fails closed rather than passing a NaN comparison. */
export function humanoidCorridorDistance(path:readonly Point[]):(q:XZ)=>number{
 const segments:{x:number;z:number;dx:number;dz:number;lengthSquared:number}[]=[];
 for(let j=1;j<path.length;j++){
  const a=mapToScene(path[j-1].x,path[j-1].y),b=mapToScene(path[j].x,path[j].y),dx=b.x-a.x,dz=b.z-a.z,lengthSquared=dx*dx+dz*dz;
  if(![a.x,a.z,dx,dz,lengthSquared].every(Number.isFinite)||lengthSquared<=0)return ()=>Infinity;
  segments.push({x:a.x,z:a.z,dx,dz,lengthSquared});
 }
 return (q:XZ)=>{
  if(![q.x,q.z].every(Number.isFinite))return Infinity;
  let nearest=Infinity;
  for(const s of segments){
   const t=Math.max(0,Math.min(1,((q.x-s.x)*s.dx+(q.z-s.z)*s.dz)/s.lengthSquared));
   const distance=Math.hypot(q.x-s.x-t*s.dx,q.z-s.z-t*s.dz);
   if(!Number.isFinite(distance))return Infinity;
   nearest=Math.min(nearest,distance);
  }
  return nearest;
 };
}
export function planHumanoidRoute(map:Float32Array,seed:HumanoidHandoff){
 for(const path of routeCandidates(map,seed)){
  const plan=buildHumanoidRoute(path);if(!plan)continue;
  let valid=true;
  const clearance=humanoidCorridorDistance(path);
  // Also check the inter-knot reference consumed by the actual renderer.
  for(let i=0;i<=2*(plan.comX.length-1);i++){
   const p=sampleHumanoidRoute(plan,i*BALANCE_DT/2);
   if(!Number.isFinite(p.hipHeight)||p.hipHeight<.68||!p.legs.every(validLeg)){valid=false;break;}
   if(clearance(p.center)>APPROACH_CLEARANCE_M-.30||p.feet.some(f=>clearance(f)>APPROACH_CLEARANCE_M-.20)){valid=false;break;}
  }
  if(valid)return plan;
 }
}

export function drawHumanoidRoute(ctx:CanvasRenderingContext2D,points:readonly Point[]){
 if(points.length<2)return;
 ctx.save();ctx.strokeStyle="#f5d399";ctx.lineWidth=1.5;ctx.beginPath();
 points.forEach((p,i)=>i?ctx.lineTo(p.x/CELL,p.y/CELL):ctx.moveTo(p.x/CELL,p.y/CELL));ctx.stroke();
 for(const p of points){ctx.beginPath();ctx.arc(p.x/CELL,p.y/CELL,1.8,0,Math.PI*2);ctx.fillStyle="#f5d399";ctx.fill();}
 ctx.restore();
}
