import {CAMPUS_GRID_SIZE,CAMPUS_GRID_RESOLUTION,type CampusEvidence} from "./portfolioSlam";
import type {MetricOccupancy} from "./metricOccupancy";
/** Reveal only actually retained observations, in their original scan order. */
export function surveyReplayScan(total:number,simSeconds:number,completed=false){
 if(total<=0)return 0;
 return completed?total:Math.min(total,Math.max(1,Math.floor(total*Math.max(0,simSeconds)/4)));
}
export function visibleSurveyCell(evidence:CampusEvidence,index:number,scan:number){
 const elevated=evidence.firstElevatedScan[index],ground=evidence.firstGroundScan[index];
 return elevated>0&&elevated<=scan?"elevated":ground>0&&ground<=scan?"ground":"unknown";
}
/** The OSM footprint has the exact same translation/projection as the flight.
 * Ground/elevated observations are not occupancy or traversability guarantees. */
export function drawCampusSurvey(ctx:CanvasRenderingContext2D,evidence:CampusEvidence,scan:number,groundPose:{x:number;z:number},groundLayer?:MetricOccupancy){
 const w=ctx.canvas.width,h=ctx.canvas.height,n=CAMPUS_GRID_SIZE,points=evidence.footprint?.points;
 const coords=points?.length?points:[[-n/2,-n/2],[n/2,n/2]];
 const minX=Math.min(...coords.map(p=>p[0]))-18,maxX=Math.max(...coords.map(p=>p[0]))+18;
 const minZ=Math.min(...coords.map(p=>p[1]))-18,maxZ=Math.max(...coords.map(p=>p[1]))+18;
 const scale=Math.min((w-52)/(maxX-minX),(h-52)/(maxZ-minZ));
 const cx=(minX+maxX)/2,cz=(minZ+maxZ)/2;
 const sx=(x:number)=>w/2+(x-cx)*scale,sz=(z:number)=>h/2+(z-cz)*scale;
 ctx.clearRect(0,0,w,h);ctx.fillStyle="#0c171f";ctx.fillRect(0,0,w,h);
 ctx.save();ctx.strokeStyle="#8bb4b214";ctx.lineWidth=1;ctx.beginPath();
 for(let x=Math.ceil(minX/10)*10;x<=maxX;x+=10){ctx.moveTo(sx(x),sz(minZ));ctx.lineTo(sx(x),sz(maxZ));}
 for(let z=Math.ceil(minZ/10)*10;z<=maxZ;z+=10){ctx.moveTo(sx(minX),sz(z));ctx.lineTo(sx(maxX),sz(z));}ctx.stroke();ctx.restore();
 let observed=0;
 for(let k=0;k<n*n;k++){
  const kind=visibleSurveyCell(evidence,k,scan);if(kind==="unknown")continue;
  const x=(k%n-n/2)*CAMPUS_GRID_RESOLUTION,z=(Math.floor(k/n)-n/2)*CAMPUS_GRID_RESOLUTION;
  if(x<minX||x>maxX||z<minZ||z>maxZ)continue;
  observed++;ctx.fillStyle=kind==="elevated"?"#efc68f":"#539eaa";ctx.fillRect(sx(x),sz(z),Math.max(1,scale),Math.max(1,scale));
 }
 if(points?.length){ctx.save();ctx.strokeStyle="#e1e9e9";ctx.lineWidth=1.5;ctx.setLineDash([5,4]);ctx.beginPath();points.forEach(([x,z],i)=>i?ctx.lineTo(sx(x),sz(z)):ctx.moveTo(sx(x),sz(z)));ctx.closePath();ctx.stroke();ctx.restore();}
 // Keep the ground posterior visibly separate from coarse aerial returns.
 // Aggregate subpixel ground cells with occupied precedence at display scale.
 const groundPixels=new Map<number,boolean>();
 if(groundLayer)for(const item of groundLayer.observed()){
  const x=Math.floor(sx(item.position.x)),y=Math.floor(sz(item.position.z));
  if(x<0||x>=w||y<0||y>=h)continue;
  const id=y*w+x;groundPixels.set(id,Boolean(groundPixels.get(id)||item.state==="occupied"));
 }
 for(const [id,occupied] of groundPixels){ctx.fillStyle=occupied?"#fff1c8":"#80e3ae";ctx.fillRect(id%w,Math.floor(id/w),1,1);}
 ctx.canvas.dataset.groundMapRevision=String(groundLayer?.revision??0);
 ctx.canvas.dataset.groundMapScope=groundLayer?"schematic-launch-patch":"unavailable";
 const registration=evidence.localRegistration;
 if(registration){
  ctx.strokeStyle="#b9f1ee";ctx.lineWidth=2;ctx.strokeRect(sx(registration.x-5.4),sz(registration.z-3),10.8*scale,6*scale);
  // Marker is the local model's estimated pose projected into the declared schematic registration, not a geographic fix.
  ctx.fillStyle="#b9f1ee";ctx.beginPath();ctx.arc(sx(registration.x+groundPose.x),sz(registration.z+groundPose.z),3,0,Math.PI*2);ctx.fill();
 }
 ctx.canvas.dataset.registration=registration?.kind??"unavailable";
 ctx.fillStyle="#e1e9e9";ctx.font="13px sans-serif";ctx.textAlign="center";ctx.fillText("N",w-22,17);ctx.beginPath();ctx.moveTo(w-22,24);ctx.lineTo(w-28,37);ctx.lineTo(w-16,37);ctx.closePath();ctx.fill();
 ctx.strokeStyle="#e1e9e9";ctx.beginPath();ctx.moveTo(20,h-18);ctx.lineTo(20+10*scale,h-18);ctx.stroke();ctx.fillText("10 m",20+5*scale,h-24);
 ctx.canvas.dataset.observedCells=String(observed);ctx.canvas.dataset.replayScan=String(scan);
}
