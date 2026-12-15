import type { HumanoidHandoff } from "./humanoidHandoff";
import { mapToScene } from "./portfolioSlam";

type XZ = { x:number; z:number };
export function missionMapProjection(route: readonly XZ[], width: number, height: number) {
  const xs=route.map(p=>p.x), zs=route.map(p=>p.z);
  const minX=Math.min(...xs), maxX=Math.max(...xs), minZ=Math.min(...zs), maxZ=Math.max(...zs);
  const scale=Math.min((width-28)/Math.max(1,maxX-minX+20),(height-28)/Math.max(1,maxZ-minZ+20));
  return (p:XZ)=>({x:width/2+(p.x-(minX+maxX)/2)*scale,y:height/2+(p.z-(minZ+maxZ)/2)*scale});
}
/** Planned route and reconstructed observations are intentionally distinct.
 * Pose is the aerial navigation estimate, not the physics truth. */
export function drawMissionMinimap(ctx:CanvasRenderingContext2D, route:readonly XZ[], waypoint:number, pose:XZ|undefined, positions:Float32Array,count:number,footprint?:readonly (readonly number[])[],estimatedTrack:readonly XZ[]=[],truthTrack:readonly XZ[]=[],experiment?:{path:readonly XZ[];predictions:readonly {position:XZ;end:XZ}[]}) {
  if(route.length<2)return;
  const w=ctx.canvas.width,h=ctx.canvas.height,project=missionMapProjection(route,w,h);
  ctx.fillStyle="#0d1b23";ctx.fillRect(0,0,w,h);
  ctx.save();ctx.strokeStyle="#34505a";ctx.lineWidth=.5;
  for(let i=12;i<w;i+=24){ctx.beginPath();ctx.moveTo(i,8);ctx.lineTo(i,h-8);ctx.stroke();}
  for(let i=12;i<h;i+=24){ctx.beginPath();ctx.moveTo(8,i);ctx.lineTo(w-8,i);ctx.stroke();}
  if(footprint?.length){ctx.beginPath();footprint.forEach((v,i)=>{const p=project({x:v[0],z:v[1]});if(i)ctx.lineTo(p.x,p.y);else ctx.moveTo(p.x,p.y);});ctx.closePath();ctx.strokeStyle="#b7c8ca";ctx.setLineDash([3,3]);ctx.stroke();ctx.setLineDash([]);}
  const stride=Math.max(1,Math.ceil(count/1200));
  for(let i=0;i<count;i+=stride){const p=project({x:positions[i*3],z:positions[i*3+2]});ctx.fillStyle=positions[i*3+1]>.8?"#c7a77b":"#4d9d9c";ctx.fillRect(p.x,p.y,1.3,1.3);}
  function trace(end:number,color:string,dash:number[]){ctx.beginPath();route.slice(0,end).forEach((v,i)=>{const p=project(v);if(i)ctx.lineTo(p.x,p.y);else ctx.moveTo(p.x,p.y);});ctx.strokeStyle=color;ctx.lineWidth=1.6;ctx.setLineDash(dash);ctx.stroke();ctx.setLineDash([]);}
  trace(route.length,"#b5c3c6",[4,4]);trace(Math.max(1,Math.min(route.length,waypoint)),"#68c7bd",[]);
  function track(points:readonly XZ[],color:string,dash:number[]){if(points.length<2)return;ctx.beginPath();points.forEach((v,i)=>{const p=project(v);if(i)ctx.lineTo(p.x,p.y);else ctx.moveTo(p.x,p.y);});ctx.strokeStyle=color;ctx.lineWidth=1.4;ctx.setLineDash(dash);ctx.stroke();ctx.setLineDash([]);}
  track(truthTrack,"#e9b46b",[1,3]);track(estimatedTrack,"#68c7bd",[]);
  if(experiment){
    track(experiment.path,"#b6f282",[3,2]);
    for(const prediction of experiment.predictions){track([prediction.position,prediction.end],"#ffab70",[2,2]);const p=project(prediction.position);ctx.fillStyle="#ffab70";ctx.fillRect(p.x-2,p.y-2,4,4);}
    if(experiment.path.length>1){ctx.fillStyle="#b6f282";ctx.font="9px sans-serif";ctx.fillText("A* plan (top view)",10,h-10);}
    ctx.canvas.dataset.experimentalPathCells=String(experiment.path.length);ctx.canvas.dataset.predictedMotionTracks=String(experiment.predictions.length);
  }else{delete ctx.canvas.dataset.experimentalPathCells;delete ctx.canvas.dataset.predictedMotionTracks;}
  if(pose){const p=project(pose);ctx.beginPath();ctx.arc(p.x,p.y,4,0,Math.PI*2);ctx.fillStyle="#fff";ctx.fill();ctx.strokeStyle="#68c7bd";ctx.lineWidth=2;ctx.stroke();}
  ctx.fillStyle="#d3e2e4";ctx.font="10px sans-serif";ctx.fillText("N ↑",w-25,13);ctx.restore();
  ctx.canvas.dataset.liveObservations=String(count);ctx.canvas.dataset.estimatedPose=pose?"available":"unavailable";
}
/** Convert the selected local-map start/goal into the same local 3D frame
 * used by the UGV. The heading maps the android's local +Z forward direction. */
export function humanoidMapCommand(decision:HumanoidHandoff|undefined) {
  if(decision?.status!=="candidate")return undefined;
  const start=mapToScene(decision.start.x,decision.start.y),goal=mapToScene(decision.goal.x,decision.goal.y);
  return {start,goal,yaw:Math.atan2(goal.x-start.x,goal.z-start.z),distance:Math.hypot(goal.x-start.x,goal.z-start.z)};
}
const sensorDisplayBuffers=new WeakMap<CanvasRenderingContext2D,ImageData>();
/** WebGL reads bottom-to-top; the 2D canvas uses top-to-bottom. No new GPU pass.
 * Reuse only full-size presentation buffers, never GPU readback storage. */
export function copySensorImage(ctx:CanvasRenderingContext2D,rgba:Uint8Array,width:number,height:number){
  const full=rgba.length===width*height*4;
  let image=full?sensorDisplayBuffers.get(ctx):undefined;
  if(!image||image.width!==width||image.height!==height){
   image=ctx.createImageData(width,height);
   if(full)sensorDisplayBuffers.set(ctx,image);
  }
  const row=width*4;
  for(let y=0;y<height;y++)image.data.set(rgba.subarray((height-1-y)*row,(height-y)*row),y*row);
  ctx.putImageData(image,0,0);
  ctx.canvas.dataset.sensorFrame="available";
}
