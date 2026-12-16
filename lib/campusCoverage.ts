import type {CampusScaleMission} from "./campusScaleMission";
/** Evaluation-only 1 m lattice, not a controller map. Reachability is
 * approximate at this evaluation resolution and uses simulated geometry.
 * Count ground-validated samples, never planned path or aerial returns. */
export function evaluateCampusCoverage(m:CampusScaleMission){
 const w=m.world,b=w.limits,minX=Math.ceil(b.west),minZ=Math.ceil(b.north),width=Math.floor(b.east)-minX,height=Math.floor(b.south)-minZ,n=width*height;
 if(width<1||height<1||n>250000)throw Error("Coverage evaluation bounds");
 const pass=new Uint8Array(n),visited=new Uint8Array(n),queue:number[]=[];
 const point=(k:number)=>({x:minX+k%width+.5,z:minZ+Math.floor(k/width)+.5});
 for(let k=0;k<n;k++)if(w.groundClear(point(k),.38))pass[k]=1;
 const i=Math.floor(m.groundHome.x-minX),j=Math.floor(m.groundHome.z-minZ),start=j*width+i;
 if(i>=0&&i<width&&j>=0&&j<height&&pass[start]){visited[start]=1;queue.push(start);}
 let free=0,occupied=0,unknown=0;
 for(let q=0;q<queue.length;q++){
  const k=queue[q],p=point(k),c=m.map.cell(p),state=c?m.map.state(c.i,c.j):"unknown";
  if(state==="free")free++;else if(state==="occupied")occupied++;else unknown++;
  const i=k%width,j=Math.floor(k/width);
  for(const [x,z] of [[1,0],[-1,0],[0,1],[0,-1]]){
   const u=i+x,v=j+z,t=v*width+u;if(u<0||u>=width||v<0||v>=height||visited[t]||!pass[t])continue;
   const next=point(t);if(!w.groundClear({x:(p.x+next.x)/2,z:(p.z+next.z)/2},.38))continue;
   visited[t]=1;queue.push(t);
  }
 }
 let trueFree=0,falseFree=0,trueOccupied=0,falseOccupied=0,unclassified=0;
 for(let k=0;k<n;k++){
  const p=point(k),cell=m.map.cell(p),state=cell?m.map.state(cell.i,cell.j):"unknown",solid=w.contains(p);
  if(state==="unknown"){unclassified++;continue;}
  if(state==="free"){if(solid)falseFree++;else trueFree++;}
  else if(solid)trueOccupied++;else falseOccupied++;
 }
 const labeled=trueFree+falseFree+trueOccupied+falseOccupied;
 const facadeTotal=w.outline.reduce((sum,p,i)=>{const q=w.outline[(i+1)%w.outline.length];return sum+Math.ceil(Math.hypot(q.x-p.x,q.z-p.z))*Math.ceil(w.height);},0);
 let roofTotal=0;for(let x=Math.floor(w.bounds.west);x<w.bounds.east;x++)for(let z=Math.floor(w.bounds.north);z<w.bounds.south;z++)if(w.contains({x:x+.5,z:z+.5}))roofTotal++;
 return {scope:"evaluation-only approximate 1 m reachable lattice and synthetic surface bins; not a survey",reachableGroundSamples:queue.length,freeGroundSamples:free,occupiedGroundSamples:occupied,unknownGroundSamples:unknown,reachableObservedFraction:queue.length?(free+occupied)/queue.length:null,reachableFreeFraction:queue.length?free/queue.length:null,labeledGroundSamples:labeled,unclassifiedGroundSamples:unclassified,trueFreeSamples:trueFree,falseFreeSamples:falseFree,trueOccupiedSamples:trueOccupied,falseOccupiedSamples:falseOccupied,labeledGroundAccuracy:labeled?(trueFree+trueOccupied)/labeled:null,freeLabelPrecision:trueFree+falseFree?trueFree/(trueFree+falseFree):null,occupiedLabelPrecision:trueOccupied+falseOccupied?trueOccupied/(trueOccupied+falseOccupied):null,facadeBinsObserved:m.facadeBins.size,facadeBinsTotal:facadeTotal,facadeFraction:facadeTotal?m.facadeBins.size/facadeTotal:null,roofBinsObserved:m.roofEvaluationBins.size,roofBinsTotal:roofTotal,roofFraction:roofTotal?m.roofEvaluationBins.size/roofTotal:null};
}
