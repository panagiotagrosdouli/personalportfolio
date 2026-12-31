import {buildHumanoidRoute,sampleHumanoidRoute,validLeg,type HumanoidRoutePlan} from "./humanoidRoute";
import {APPROACH_DISTANCE_M,BALANCE_DT} from "./humanoidBalance";
import {sceneToMap} from "./portfolioSlam";
import type {MetricOccupancy,MetricPoint} from "./metricOccupancy";
const d=(a:MetricPoint,b:MetricPoint)=>Math.hypot(a.x-b.x,a.z-b.z);
/** Preserve fixed initial +X orientation. Search a bounded family of
 * straight and one-turn inspection references, using only observed free
 * space. Candidate length can be up to 10.8 m, not a claimed executed walk. */
export function planCampusGait(map:MetricOccupancy,start:MetricPoint,parked:readonly MetricPoint[],uncertainty:number,maxSegments=20):HumanoidRoutePlan|undefined{
 if(!Number.isFinite(uncertainty)||uncertainty<0||uncertainty>.25||!Number.isInteger(maxSegments)||maxSegments<1||maxSegments>20)return;
 const radius=.5+uncertainty;
 // The map is read-only throughout this synchronous plan. Cache the exact
 // cell-level clearance predicate, not the continuous parked-robot check.
 // Repeated IK samples within a cell reuse the same result.
 const clearance=new Map<number,Map<string,boolean>>();
 const free=(p:MetricPoint,r:number)=>{
  const c=map.cell(p);if(!c||!parked.every(q=>d(p,q)>r+.45))return false;
  let cells=clearance.get(r);if(!cells){cells=new Map();clearance.set(r,cells);}
  const key=c.i+","+c.j;let clear=cells.get(key);
  if(clear===undefined){clear=map.clear(c,r);cells.set(key,clear);}
  return clear;
 };
 if(!free(start,radius))return;
 const extend=(a:MetricPoint,dx:number,dz:number)=>{
  const b={x:a.x+dx*APPROACH_DISTANCE_M,z:a.z+dz*APPROACH_DISTANCE_M};
  for(let i=1;i<=5;i++)if(!free({x:a.x+(b.x-a.x)*i/5,z:a.z+(b.z-a.z)*i/5},radius))return;
  return b;
 };
 const base=[start];while(base.length<=maxSegments){const p=extend(base.at(-1)!,1,0);if(!p)break;base.push(p);}
 if(base.length<2)return;
 const candidates:MetricPoint[][]=[];
 for(let n=base.length;n>=2;n--){
  const straight=base.slice(0,n);candidates.push(straight);
  if(n<3||n%3!==0)continue;
  for(const dz of [1,-1]){
   const path=straight.slice();while(path.length<=maxSegments){const p=extend(path.at(-1)!,0,dz);if(!p)break;path.push(p);}
   if(path.length>n)candidates.push(path);
  }
 }
 candidates.sort((a,b)=>b.length-a.length);
 // Cap expensive IK evaluations. Never change joint bounds to force a plan.
 for(const path of candidates.slice(0,36)){
  const plan=buildHumanoidRoute(path.map(p=>sceneToMap(p.x,p.z)),21);if(!plan)continue;
  let valid=true;
  for(let k=0;k<=2*(plan.comX.length-1);k++){
   const p=sampleHumanoidRoute(plan,k*BALANCE_DT/2);
   if(!Number.isFinite(p.hipHeight)||p.hipHeight<.68||!p.legs.every(validLeg)||!free(p.center,radius)||p.feet.some(f=>!free(f,.15+uncertainty))){valid=false;break;}
  }
  if(valid)return plan;
 }
}
