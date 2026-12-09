/** Bounded voxelized reconstruction from observed 3-D returns, with an
 * illustrative scene scale. Returns are supplied by the caller in the reconstruction frame. */
export function createAerialVoxelMap(capacity=32000,resolution=.3){
 const limit=Math.max(1,Math.floor(capacity)),size=Math.max(.01,resolution);
 return {positions:new Float32Array(limit*3),counts:new Uint16Array(limit),keys:new Array<string>(limit),indices:new Map<string,number>(),capacity:limit,resolution:size,count:0,cursor:0,returns:0,evictions:0};
}
export type AerialVoxelMap=ReturnType<typeof createAerialVoxelMap>;
export function insertVoxelReturn(map:AerialVoxelMap,x:number,y:number,z:number){
 if(!Number.isFinite(x)||!Number.isFinite(y)||!Number.isFinite(z))return -1;
 const r=map.resolution,key=`${Math.floor(x/r)},${Math.floor(y/r)},${Math.floor(z/r)}`;
 map.returns++;
 const known=map.indices.get(key);
 if(known!==undefined){
  const k=known*3,count=Math.min(1000,map.counts[known]+1);
  map.positions[k]+=(x-map.positions[k])/count;map.positions[k+1]+=(y-map.positions[k+1])/count;map.positions[k+2]+=(z-map.positions[k+2])/count;
  map.counts[known]=count;return known;
 }
 const slot=map.count<map.capacity?map.count++:map.cursor;
 if(map.keys[slot]!==undefined){map.indices.delete(map.keys[slot]);map.evictions++;}
 map.keys[slot]=key;map.indices.set(key,slot);
 map.positions.set([x,y,z],slot*3);map.counts[slot]=1;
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
