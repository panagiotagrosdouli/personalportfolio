import {CELL,NX,NY,SCENE_SCALE,index} from "./portfolioSlam";
import {APPROACH_DISTANCE_M} from "./humanoidBalance";
type Point={x:number;y:number};
export const APPROACH_CLEARANCE_M=.42;
const FREE_LOG_ODDS=-.34;
const reach=APPROACH_DISTANCE_M/SCENE_SCALE, clearance=APPROACH_CLEARANCE_M/SCENE_SCALE;
export type HumanoidHandoff={status:"candidate";start:Point;goal:Point;distanceM:number;clearanceM:number;knownCells:number}|{status:"hold";distanceM:0;clearanceM:number;knownCells:0};
/** A conservative 2D swept-disc check. Unknown, prior-only (-.18),
 * nonfinite and occupied cells are rejected. Half-cell diagonal includes
 * all cells that could intersect the footprint. Not a full-body safety proof. */
export function assessHumanoidCorridor(map:Float32Array,start:Point,goal:Point,uncertaintyM=0):HumanoidHandoff{
 const hold:HumanoidHandoff={status:"hold",distanceM:0,clearanceM:APPROACH_CLEARANCE_M,knownCells:0};
 if(map.length!==NX*NY||![start.x,start.y,goal.x,goal.y,uncertaintyM].every(Number.isFinite)||uncertaintyM<0||uncertaintyM>.25)return hold;
 const dx=goal.x-start.x,dy=goal.y-start.y,length=Math.hypot(dx,dy);
 if(Math.abs(length-reach)>1e-6)return hold;
 const radius=clearance+uncertaintyM/SCENE_SCALE+CELL/Math.sqrt(2);
 const left=Math.floor((Math.min(start.x,goal.x)-radius)/CELL),right=Math.floor((Math.max(start.x,goal.x)+radius)/CELL);
 const top=Math.floor((Math.min(start.y,goal.y)-radius)/CELL),bottom=Math.floor((Math.max(start.y,goal.y)+radius)/CELL);
 if(left<0||top<0||right>=NX||bottom>=NY)return hold;
 let knownCells=0;
 for(let j=top;j<=bottom;j++)for(let i=left;i<=right;i++){
  const x=(i+.5)*CELL,y=(j+.5)*CELL;
  const t=Math.max(0,Math.min(1,((x-start.x)*dx+(y-start.y)*dy)/(length*length)));
  if(Math.hypot(x-start.x-t*dx,y-start.y-t*dy)>radius)continue;
  const v=map[j*NX+i];
  if(!Number.isFinite(v)||v>FREE_LOG_ODDS)return hold;
  knownCells++;
 }
 return knownCells?{status:"candidate",start:{...start},goal:{...goal},distanceM:APPROACH_DISTANCE_M,clearanceM:APPROACH_CLEARANCE_M+uncertaintyM,knownCells}:hold;
}
/** Search nearby observed cells, ordered by proximity to the final UGV estimate.
 * No ground truth, future scan or unobserved cell is consulted. This identifies
 * a short candidate approach, not a path from the UGV to the humanoid. */
export function selectHumanoidCorridor(map:Float32Array,pose:Point,uncertaintyM=0):HumanoidHandoff{
 const hold:HumanoidHandoff={status:"hold",distanceM:0,clearanceM:APPROACH_CLEARANCE_M,knownCells:0};
 if(map.length!==NX*NY||index(pose.x,pose.y)<0||![pose.x,pose.y,uncertaintyM].every(Number.isFinite)||uncertaintyM<0||uncertaintyM>.25)return hold;
 const search=1.5/SCENE_SCALE,candidates:{x:number;y:number;d:number}[]=[];
 const cx=Math.floor(pose.x/CELL),cy=Math.floor(pose.y/CELL),r=Math.ceil(search/CELL);
 for(let j=Math.max(0,cy-r);j<=Math.min(NY-1,cy+r);j++)for(let i=Math.max(0,cx-r);i<=Math.min(NX-1,cx+r);i++){
  const x=(i+.5)*CELL,y=(j+.5)*CELL,d=Math.hypot(x-pose.x,y-pose.y);
  if(d<=search&&Number.isFinite(map[j*NX+i])&&map[j*NX+i]<=FREE_LOG_ODDS)candidates.push({x,y,d});
 }
 candidates.sort((a,b)=>a.d-b.d);
 for(const {x,y} of candidates)for(const [dx,dy] of [[1,0],[0,1],[-1,0],[0,-1]]){
  const result=assessHumanoidCorridor(map,{x,y},{x:x+dx*reach,y:y+dy*reach},uncertaintyM);
  if(result.status==="candidate")return result;
 }
 return hold;
}
export function drawHumanoidHandoff(ctx:CanvasRenderingContext2D,map:Float32Array,result:HumanoidHandoff){
 const image=ctx.createImageData(NX,NY),pixels=image.data;
 // Write directly to the image buffer rather than allocate two arrays per cell.
 for(let k=0;k<map.length;k++){
  const v=map[k],i=k*4;
  if(v<=FREE_LOG_ODDS){pixels[i]=52;pixels[i+1]=103;pixels[i+2]=105;}
  else if(v>.2){pixels[i]=219;pixels[i+1]=229;pixels[i+2]=224;}
  else if(Math.abs(v+.18)<1e-5){pixels[i]=89;pixels[i+1]=78;pixels[i+2]=115;}
  else{pixels[i]=14;pixels[i+1]=25;pixels[i+2]=32;}
  pixels[i+3]=255;
 }
 ctx.putImageData(image,0,0);
 if(result.status!=="candidate")return;
 ctx.save();ctx.scale(1/CELL,1/CELL);
 ctx.strokeStyle="#f5d399";ctx.lineWidth=7;ctx.lineCap="round";
 ctx.beginPath();ctx.moveTo(result.start.x,result.start.y);ctx.lineTo(result.goal.x,result.goal.y);ctx.stroke();
 ctx.fillStyle="#fff";ctx.beginPath();ctx.arc(result.start.x,result.start.y,6,0,Math.PI*2);ctx.fill();
 ctx.fillStyle="#f5d399";ctx.beginPath();ctx.arc(result.goal.x,result.goal.y,8,0,Math.PI*2);ctx.fill();ctx.restore();
}
