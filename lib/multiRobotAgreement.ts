import type {MetricOccupancy} from "./metricOccupancy";
export type AerialBandReturn={x:number;y:number;z:number;seconds:number;pose2SigmaM:number};
type Cell={i:number;j:number};
const id=(i:number,j:number)=>i+","+j;
const valid=(p:AerialBandReturn)=>[p.x,p.y,p.z,p.seconds,p.pose2SigmaM].every(Number.isFinite)&&Math.abs(p.x)<=512&&Math.abs(p.z)<=512&&p.seconds>=0&&p.pose2SigmaM>=0&&p.pose2SigmaM<=.65;
/** Ground LiDAR is at 0.35 m. Keep a narrow height band of estimated returns,
 * not simulator facade labels. These remain surface hints, never free volume. */
export class AerialGroundBand{
 private samples=new Map<string,AerialBandReturn>();
 dropped=0;
 observe(p:AerialBandReturn){
  if(!valid(p)||p.y<.15||p.y>.55)return;
  const k=id(Math.floor(p.x/.25),Math.floor(p.z/.25)),old=this.samples.get(k);
  if(old&&old.seconds>p.seconds)return;
  if(!old&&this.samples.size>=8000){this.dropped++;return;}
  this.samples.set(k,{...p});
 }
 snapshot(){return [...this.samples.values()].map(p=>({...p}));}
}
/** Shared-frame translation hypothesis check, NOT arbitrary SE(2) registration.
 * Spatial blocks are held out from fitting, but their sensor errors may still
 * be correlated. The output is a diagnostic layered map; no posterior update. */
export function compareRobotMaps(returns:readonly AerialBandReturn[],ground:MetricOccupancy,time:number,groundLastScanSeconds:number|null){
 if(!Number.isFinite(time)||time<0||returns.length>8000)throw RangeError("Invalid map snapshot");
 const unique=new Map<string,{c:Cell;p:AerialBandReturn;check:boolean}>();
 for(const p of returns){
  if(!valid(p)||p.y<.15||p.y>.55||p.seconds>time)continue;
  const c=ground.cell(p);if(!c)continue;
  const k=id(c.i,c.j),old=unique.get(k);
  if(old&&old.p.seconds>p.seconds)continue;
  const block=Math.floor(c.i/4)+Math.floor(c.j/4);
  unique.set(k,{c,p,check:Math.abs(block%3)===0});
 }
 const cells=[...unique.values()],fit=cells.filter(c=>!c.check),checks=cells.filter(c=>c.check);
 const evaluate=(set:typeof cells,di:number,dj:number)=>{
  let occupied=0,free=0,unknown=0;
  for(const {c} of set){const s=ground.state(c.i+di,c.j+dj);if(s==="occupied")occupied++;else if(s==="free")free++;else unknown++;}
  // Unknown is not agreement. Free contradictions are penalized.
  return {occupied,free,unknown,total:set.length,score:set.length?(occupied-free)/set.length:null};
 };
 const candidates=[];
 for(let di=-2;di<=2;di++)for(let dj=-2;dj<=2;dj++)candidates.push({di,dj,...evaluate(fit,di,dj)});
 candidates.sort((a,b)=>(b.score??-Infinity)-(a.score??-Infinity)||Math.hypot(a.di,a.dj)-Math.hypot(b.di,b.dj)||a.di-b.di||a.dj-b.dj);
 const best=candidates[0],runner=candidates[1],margin=best.score===null||runner.score===null?null:best.score-runner.score;
 const heldOut=evaluate(checks,best.di,best.dj),baseline=evaluate(cells,0,0);
 const timestampValid=groundLastScanSeconds!==null&&Number.isFinite(groundLastScanSeconds)&&groundLastScanSeconds>=0&&groundLastScanSeconds<=time&&ground.revision>0;
 // Heuristic evidence gates, not calibrated registration confidence.
 const supported=timestampValid&&fit.length>=12&&checks.length>=6&&best.occupied>=8&&best.occupied/fit.length>=.6&&best.free/fit.length<=.15&&margin!==null&&margin>=.08&&heldOut.occupied>=4&&heldOut.occupied/checks.length>=.6&&heldOut.free/checks.length<=.15;
 const overlay=cells.map(({c,p,check})=>{
  const groundState=ground.state(c.i,c.j);
  return {i:c.i,j:c.j,groundState,aerialSurface:true,agreement:groundState==="occupied"?"consistent":groundState==="free"?"contradiction":"unconfirmed",aerialCaptureSeconds:p.seconds,pose2SigmaM:p.pose2SigmaM,split:check?"check":"fit"};
 });
 return {schema:"pg-multi-robot-agreement/1",scope:"Layered estimated-frame surface/occupancy evidence. No automatic registration, no fused log odds, no free-space authorization.",frame:"ece-local-metric-xz",simulationSeconds:time,groundLastScanSeconds,groundRevision:ground.revision,resolutionM:ground.resolution,origin:{...ground.origin},aerialCells:cells.length,fitCells:fit.length,checkCells:checks.length,baseline,hypothesis:{offsetM:{x:best.di*ground.resolution,z:best.dj*ground.resolution},fit:best,heldOut,scoreMargin:margin,status:supported?"supported-diagnostic":"unverified",applied:false},overlay};
}
