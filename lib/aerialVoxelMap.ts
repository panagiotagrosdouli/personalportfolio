/** Bounded voxelized reconstruction from observed 3-D returns, with an
 * illustrative scene scale. Returns are supplied by the caller in the reconstruction frame. */
export function createAerialVoxelMap(capacity=32000,resolution=.3){
 const limit=Math.max(1,Math.floor(capacity)),size=Math.max(.01,resolution);
 return {positions:new Float32Array(limit*3),counts:new Uint16Array(limit),sourceMasks:new Uint8Array(limit),firstSeen:new Float64Array(limit),lastSeen:new Float64Array(limit),maxPose2SigmaM:new Float32Array(limit),untracked:new Uint8Array(limit),keys:new Array<string>(limit),indices:new Map<string,number>(),capacity:limit,resolution:size,count:0,cursor:0,returns:0,evictions:0};
}
export type AerialVoxelMap=ReturnType<typeof createAerialVoxelMap>;
export type VoxelObservation={source:"rgbd"|"range";time:number;pose2SigmaM:number};
export function insertVoxelReturn(map:AerialVoxelMap,x:number,y:number,z:number,observation?:VoxelObservation){
 if(!Number.isFinite(x)||!Number.isFinite(y)||!Number.isFinite(z))return -1;
 const tracked=observation!==undefined&&["rgbd","range"].includes(observation.source)&&Number.isFinite(observation.time)&&observation.time>=0&&Number.isFinite(observation.pose2SigmaM)&&observation.pose2SigmaM>=0;
 const record=(slot:number,fresh:boolean)=>{
  if(fresh){map.sourceMasks[slot]=0;map.firstSeen[slot]=Infinity;map.lastSeen[slot]=-Infinity;map.maxPose2SigmaM[slot]=0;map.untracked[slot]=0;}
  if(!tracked||!observation){map.untracked[slot]=1;return;}
  map.sourceMasks[slot]|=observation.source==="rgbd"?1:2;
  map.firstSeen[slot]=Math.min(map.firstSeen[slot],observation.time);
  map.lastSeen[slot]=Math.max(map.lastSeen[slot],observation.time);
  map.maxPose2SigmaM[slot]=Math.max(map.maxPose2SigmaM[slot],observation.pose2SigmaM);
 };
 const r=map.resolution,key=`${Math.floor(x/r)},${Math.floor(y/r)},${Math.floor(z/r)}`;
 map.returns++;
 const known=map.indices.get(key);
 if(known!==undefined){
  const k=known*3,count=Math.min(1000,map.counts[known]+1);
  map.positions[k]+=(x-map.positions[k])/count;map.positions[k+1]+=(y-map.positions[k+1])/count;map.positions[k+2]+=(z-map.positions[k+2])/count;
  map.counts[known]=count;record(known,false);return known;
 }
 const slot=map.count<map.capacity?map.count++:map.cursor;
 if(map.keys[slot]!==undefined){map.indices.delete(map.keys[slot]);map.evictions++;}
 map.keys[slot]=key;map.indices.set(key,slot);
 map.positions.set([x,y,z],slot*3);map.counts[slot]=1;record(slot,true);
 map.cursor=(slot+1)%map.capacity;
 return slot;
}

/** Local triangulation of approximately horizontal observed surfaces.
 * No interpolation across missing grid cells or unsupported long edges.
 * This is a conservative height-layer mesh, not watertight reconstruction. */
export function buildObservedSurface(map:AerialVoxelMap,maxTriangles=24000){
 const indices:number[]=[];
 const r=map.resolution,limit=r*1.95;
 const at=(x:number,y:number,z:number,source:number)=>{
  let best=-1,distance=Infinity;
  for(let dy=-1;dy<=1;dy++){
   const k=map.indices.get(`${x},${y+dy},${z}`);
   if(k===undefined||k===source)continue;
   const d=Math.abs(map.positions[k*3+1]-map.positions[source*3+1]);
   if(d<distance&&d<=r*.7){distance=d;best=k;}
  }
  return best;
 };
 const edge=(a:number,b:number)=>Math.hypot(map.positions[a*3]-map.positions[b*3],map.positions[a*3+1]-map.positions[b*3+1],map.positions[a*3+2]-map.positions[b*3+2]);
 const triangle=(a:number,b:number,c:number)=>{
  if(Math.min(a,b,c)<0||indices.length>=maxTriangles*3||a===b||b===c||a===c)return;
  if(Math.max(edge(a,b),edge(b,c),edge(c,a))>limit)return;
  const ax=map.positions[b*3]-map.positions[a*3],az=map.positions[b*3+2]-map.positions[a*3+2],bx=map.positions[c*3]-map.positions[a*3],bz=map.positions[c*3+2]-map.positions[a*3+2];
  if(Math.abs(ax*bz-az*bx)<r*r*.07)return;
  if(az*bx-ax*bz>0)indices.push(a,b,c);else indices.push(a,c,b);
 };
 for(let i=0;i<map.count&&indices.length<maxTriangles*3;i++){
  const [x,y,z]=map.keys[i].split(",").map(Number);
  const a=at(x+1,y,z,i),b=at(x,y,z+1,i),c=at(x+1,y,z+1,i);
  if(c>=0){triangle(i,a,c);triangle(i,c,b);}
  else triangle(i,a,b);
 }
 return Uint32Array.from(indices);
}

/** A snapshot of retained surface centroids, not an occupancy probability or
 * count of independent observations. Pose-only uncertainty proxy is uncalibrated;
 * range noise, attitude, and correlated pose errors are NOT included. */
export function summarizeVoxelEvidence(map:AerialVoxelMap){
 let rgbdOnly=0,rangeOnly=0,mixed=0,unknown=0,partial=0;
 for(let i=0;i<map.count;i++){
  const m=map.sourceMasks[i];
  if(m===1)rgbdOnly++;else if(m===2)rangeOnly++;else if(m===3)mixed++;else unknown++;
  if(map.untracked[i])partial++;
 }
 return {retained:map.count,rawReturns:map.returns,evictions:map.evictions,rgbdOnly,rangeOnly,mixed,unknown,partial};
}
/** Binary PLY with per-vertex provenance. Compatible with the private local
 * PLY viewer. Coordinates are the estimated simulation frame, not survey data. */
export function exportObservedVoxels(map:AerialVoxelMap){
 const summary=summarizeVoxelEvidence(map);
 const header=new TextEncoder().encode([
 "ply","format binary_little_endian 1.0",
 "comment Estimated simulation frame: x east, y up, z south (metres)",
 "comment Surface centroids only; no free-space or occupancy authorization",
 "comment max_pose_2sigma_m is an uncalibrated horizontal pose proxy, not point accuracy",
 "comment source_mask 1 RGB-D, 2 range, 3 both; -1 time or uncertainty means unknown",
 "comment voxel_count is capped at 1000, not independent samples",
 "comment raw_returns "+summary.rawReturns+" evictions "+summary.evictions,
 "element vertex "+map.count,
 "property float x","property float y","property float z",
 "property uchar red","property uchar green","property uchar blue",
 "property uchar source_mask","property uchar partial_provenance","property ushort voxel_count",
 "property double first_seen_s","property double last_seen_s","property float max_pose_2sigma_m",
 "end_header",""].join("\n"));
 const stride=39,bytes=new Uint8Array(header.length+map.count*stride),view=new DataView(bytes.buffer);
 bytes.set(header);
 for(let i=0;i<map.count;i++){
  const at=header.length+i*stride,mask=map.sourceMasks[i],rgb=mask===1?[75,171,231]:mask===2?[228,174,88]:mask===3?[86,202,165]:[150,150,150];
  for(let k=0;k<3;k++)view.setFloat32(at+4*k,map.positions[i*3+k],true);
  bytes.set(rgb,at+12);bytes[at+15]=mask;bytes[at+16]=map.untracked[i];view.setUint16(at+17,map.counts[i],true);
  view.setFloat64(at+19,mask?map.firstSeen[i]:-1,true);view.setFloat64(at+27,mask?map.lastSeen[i]:-1,true);view.setFloat32(at+35,mask?map.maxPose2SigmaM[i]:-1,true);
 }
 return bytes;
}
