/** Stable spatial batching of opaque, immutable instances. Centers select
 * buckets, never approximate object extents. The renderer must compute each
 * complete instance bounding sphere including geometry and transforms. */
export function spatialInstanceBatches<T extends {x:number;z:number}>(instances:readonly T[],cellSize:number):T[][]{
 if(!Number.isFinite(cellSize)||cellSize<=0)throw Error("Invalid spatial batch size");
 const groups=new Map<string,T[]>();
 for(const instance of instances){
  if(!Number.isFinite(instance.x)||!Number.isFinite(instance.z))throw Error("Invalid instance center");
  const key=Math.floor(instance.x/cellSize)+":"+Math.floor(instance.z/cellSize);
  const group=groups.get(key);
  if(group)group.push(instance);else groups.set(key,[instance]);
 }
 return [...groups.values()];
}
