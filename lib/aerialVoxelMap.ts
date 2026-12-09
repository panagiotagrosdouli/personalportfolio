/** Bounded voxelized reconstruction from observed 3-D returns, with an
 * illustrative scene scale. The input poses are simulated known poses,
 * not an independent aerial localization estimate. */
export function createAerialVoxelMap(capacity=32000,resolution=.3){
 const limit=Math.max(1,Math.floor(capacity)),size=Math.max(.01,resolution);
 return {positions:new Float32Array(limit*3),counts:new Uint16Array(limit),keys:new Array<string>(limit),indices:new Map<string,number>(),capacity:limit,resolution:size,count:0,cursor:0,returns:0};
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
 if(map.keys[slot]!==undefined)map.indices.delete(map.keys[slot]);
 map.keys[slot]=key;map.indices.set(key,slot);
 map.positions.set([x,y,z],slot*3);map.counts[slot]=1;
 map.cursor=(slot+1)%map.capacity;
 return slot;
}
