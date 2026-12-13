import type {FlightVector} from "./dronePhysics";
import {CELL,NX,NY,SCENE_SCALE,sceneToMap,index} from "./portfolioSlam";
export type AerialMapSource="rgbd"|"range";
type CellEvidence={ground:number;raised:number;overhead:number;sourceMask:number;first:number;last:number;maxPose2SigmaM:number};
export type RegisteredAerialMapReport={schema:"pg-aerial-map/1";registration:{kind:"launch-area-schematic";x:number;z:number;uncertaintyCalibrated:false;assumedMarginM:number};cellSizeM:number;cols:number;rows:number;cells:{index:number;state:"ground-return"|"elevated-return"|"ambiguous";evidence:CellEvidence}[];unknownCells:number;weakPriorCells:number;excludedPriorCells:number;accounting?:{rawPriorCells:number;transferredPriorCells:number;excludedUnknownCells:number;excludedAmbiguousCells:number;excludedElevatedCells:number;excludedClearanceCells:number;inputShapeValid:boolean};scope:string};
// Align coarse columns to the exact fine UGV lattice (eight cells).
const STRIDE=8,RES=STRIDE*CELL*SCENE_SCALE,COLS=Math.ceil(NX/STRIDE),ROWS=Math.ceil(NY/STRIDE),MARGIN=.3;
const MAX_SIGMA=.65;
/** Same sender/receiver exclusion geometry, in local metric coordinates. */
function nearUnsafe(i:number,j:number,unsafe:readonly (readonly [number,CellEvidence])[]){
 const u=(i+.5)*CELL*SCENE_SCALE,v=(j+.5)*CELL*SCENE_SCALE;
 return unsafe.some(([id,ob])=>Math.hypot(Math.max(0,Math.abs((id%COLS+.5)*RES-u)-RES/2),Math.max(0,Math.abs((Math.floor(id/COLS)+.5)*RES-v)-RES/2))<=MARGIN+ob.maxPose2SigmaM);
}
const state=(c:CellEvidence):"ground-return"|"elevated-return"|"ambiguous"=>c.overhead>0||c.ground>0&&c.raised>0?"ambiguous":c.raised>0?"elevated-return":"ground-return";
/** A sparse, versioned record of registered surface observations. The launch
 * translation is schematic. Neither a return on the ground nor an elevated
 * return proves free or occupied volume in the independent UGV simulation. */
export class RegisteredAerialMap{
 private cells=new Map<number,CellEvidence>();
 constructor(readonly origin:{x:number;z:number}){}
 private coords(x:number,z:number){
  const k=registeredPriorIndex(this.origin,{x,z});if(k<0)return;
  return {i:Math.floor((k%NX)/STRIDE),j:Math.floor(Math.floor(k/NX)/STRIDE)};
 }
 observe(p:FlightVector,time:number,pose2SigmaM:number,source:AerialMapSource){
  if(![p.x,p.y,p.z,time,pose2SigmaM].every(Number.isFinite)||time<0||pose2SigmaM<0||pose2SigmaM>MAX_SIGMA||p.y<-.18)return;
  const ij=this.coords(p.x,p.z);if(!ij)return;
  const k=ij.j*COLS+ij.i,old=this.cells.get(k),e=old??{ground:0,raised:0,overhead:0,sourceMask:0,first:time,last:time,maxPose2SigmaM:0};
  if(Math.abs(p.y)<=.18)e.ground++;else if(p.y<=2)e.raised++;else e.overhead++;
  e.sourceMask|=source==="rgbd"?1:2;e.first=Math.min(e.first,time);e.last=Math.max(e.last,time);e.maxPose2SigmaM=Math.max(e.maxPose2SigmaM,pose2SigmaM);
  this.cells.set(k,e);
 }
 /** Preserve only weak ground evidence; contradictory/raised or unknown
  * cells are not free. Suppress nearby prior cells using the pose uncertainty
  * plus an explicitly uncalibrated schematic-registration margin. */
 finish(prior:Float32Array){
  const filtered=new Float32Array(NX*NY);let weakPriorCells=0,excludedPriorCells=0,excludedUnknownCells=0,excludedAmbiguousCells=0,excludedElevatedCells=0,excludedClearanceCells=0;
  const inputShapeValid=prior.length===filtered.length;
  const rawPriorCells=prior.reduce((count,value)=>count+Number(Number.isFinite(value)&&value<0),0);
  const unsafe=[...this.cells.entries()].filter(([,e])=>state(e)!=="ground-return");
  if(inputShapeValid)for(let k=0;k<prior.length;k++){
   if(!Number.isFinite(prior[k])||prior[k]>=0)continue;
   const i=k%NX,j=Math.floor(k/NX);
   const ci=Math.floor(i/STRIDE),cj=Math.floor(j/STRIDE),e=this.cells.get(cj*COLS+ci);
   const nearby=nearUnsafe(i,j,unsafe);
   if(!e){excludedPriorCells++;excludedUnknownCells++;continue;}
   const classification=state(e);
   if(classification==="ambiguous"){excludedPriorCells++;excludedAmbiguousCells++;continue;}
   if(classification==="elevated-return"){excludedPriorCells++;excludedElevatedCells++;continue;}
   if(nearby){excludedPriorCells++;excludedClearanceCells++;continue;}
   filtered[k]=Math.max(-.18,prior[k]);weakPriorCells++;
  }
  const report:RegisteredAerialMapReport={schema:"pg-aerial-map/1",registration:{kind:"launch-area-schematic",...this.origin,uncertaintyCalibrated:false,assumedMarginM:MARGIN},cellSizeM:RES,cols:COLS,rows:ROWS,cells:[...this.cells.entries()].sort(([a],[b])=>a-b).map(([index,e])=>({index,state:state(e),evidence:{...e}})),unknownCells:COLS*ROWS-this.cells.size,weakPriorCells,excludedPriorCells,accounting:{rawPriorCells,transferredPriorCells:filtered.reduce((count,value)=>count+Number(Number.isFinite(value)&&value<0),0),excludedUnknownCells,excludedAmbiguousCells,excludedElevatedCells,excludedClearanceCells,inputShapeValid},scope:"observed surfaces only; positive occupancy not injected into schematic UGV map; sourceMask 1 RGB-D, 2 range"};
  return {filtered,report};
 }
}
/** Helper for independent tests and audit references. */
export function registeredPriorIndex(origin:{x:number;z:number},p:{x:number;z:number}){const q=sceneToMap(p.x-origin.x,p.z-origin.z);const stable=(v:number)=>{const boundary=Math.round(v/CELL)*CELL;return Math.abs(v-boundary)<=1e-9?boundary:v;};return index(stable(q.x),stable(q.y));}

/** Receiver-side spatial validation of the transferred weak raster.
 * Counts alone cannot distinguish an accepted payload from a same-count
 * raster shifted into unknown/contradictory/clearance-excluded cells.
 * Does not establish raw sender identity, calibrated registration or free volume. */
export function verifiedRegisteredPriorPayload(prior:Float32Array|undefined,report:RegisteredAerialMapReport|undefined):boolean{
 if(!prior||prior.length!==NX*NY||!report||report.schema!=="pg-aerial-map/1"||report.cols!==COLS||report.rows!==ROWS||report.cellSizeM!==RES||report.registration?.kind!=="launch-area-schematic"||report.registration.uncertaintyCalibrated!==false||report.registration.assumedMarginM!==MARGIN||![report.registration.x,report.registration.z].every(Number.isFinite)||!Array.isArray(report.cells)||report.cells.length>COLS*ROWS)return false;
 const cells=new Map<number,CellEvidence>(),unsafe:[number,CellEvidence][]=[];
 for(const cell of report.cells){
  if(!cell||!Number.isSafeInteger(cell.index)||cell.index<0||cell.index>=COLS*ROWS||cells.has(cell.index))return false;
  const e=cell.evidence;
  if(!e||![e.ground,e.raised,e.overhead].every(n=>Number.isSafeInteger(n)&&n>=0)||!(e.ground>0||e.raised>0||e.overhead>0)||![1,2,3].includes(e.sourceMask)||![e.first,e.last,e.maxPose2SigmaM].every(Number.isFinite)||e.first<0||e.last<e.first||e.maxPose2SigmaM<0||e.maxPose2SigmaM>MAX_SIGMA||cell.state!==state(e))return false;
  cells.set(cell.index,e);
  if(cell.state!=="ground-return")unsafe.push([cell.index,e]);
 }
 if(report.unknownCells!==COLS*ROWS-cells.size)return false;
 let count=0;
 for(let k=0;k<prior.length;k++){
  const value=prior[k];
  if(!Number.isFinite(value)||value<-.180001||value>0)return false;
  if(value===0)continue;
  const i=k%NX,j=Math.floor(k/NX),e=cells.get(Math.floor(j/STRIDE)*COLS+Math.floor(i/STRIDE));
  if(!e||state(e)!=="ground-return"||nearUnsafe(i,j,unsafe))return false;
  count++;
 }
 return count>0&&count===report.weakPriorCells&&count===report.accounting?.transferredPriorCells;
}
