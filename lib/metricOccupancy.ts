/** Sparse, metric, ground-sensor-only log-odds layer.
 * No assumed building geometry or aerial return can mark a cell free.
 * Coordinates are metres in an explicitly supplied planar frame.
 * This module is independent of the legacy fixed courtyard lattice. */
export type MetricPoint={x:number;z:number};
export type GridCell={i:number;j:number};
export type MetricRay={end:MetricPoint;hit:boolean};
export type CellState="unknown"|"free"|"occupied";
export type ClearanceGeometry="square"|"cell-disk";
const TILE=32,BOUND_M=512,MAX_RAY_M=30;
const key=(i:number,j:number)=>i+","+j;
const finitePoint=(p:MetricPoint)=>Number.isFinite(p.x)&&Number.isFinite(p.z)&&Math.abs(p.x)<=BOUND_M&&Math.abs(p.z)<=BOUND_M;
const clamp=(v:number)=>Math.max(-4,Math.min(4,v));
export class MetricOccupancy {
 private tiles=new Map<string,Float32Array>();
 private scanRevision=0;
 private freeCount=0;
 private occupiedCount=0;
 get counts(){return {free:this.freeCount,occupied:this.occupiedCount};}
 readonly origin:Readonly<MetricPoint>;
 constructor(readonly resolution=.25,origin:MetricPoint={x:0,z:0},readonly maxTiles=4096,readonly clearanceGeometry:ClearanceGeometry="square"){
  if(!Number.isFinite(resolution)||resolution<.05||resolution>1||!finitePoint(origin)||!Number.isSafeInteger(maxTiles)||maxTiles<1||maxTiles>16384||(clearanceGeometry!=="square"&&clearanceGeometry!=="cell-disk"))throw new RangeError("Invalid metric grid configuration");
  this.origin=Object.freeze({...origin});
 }
 get revision(){return this.scanRevision;}
 get tileCount(){return this.tiles.size;}
 cell(p:MetricPoint):GridCell|undefined{
  if(!finitePoint(p))return;
  return {i:Math.floor((p.x-this.origin.x)/this.resolution),j:Math.floor((p.z-this.origin.z)/this.resolution)};
 }
 center(c:GridCell):MetricPoint{return {x:this.origin.x+(c.i+.5)*this.resolution,z:this.origin.z+(c.j+.5)*this.resolution};}
 private address(i:number,j:number){
  const tx=Math.floor(i/TILE),tz=Math.floor(j/TILE);
  return {tile:key(tx,tz),offset:(j-tz*TILE)*TILE+i-tx*TILE};
 }
 value(i:number,j:number){
  if(!Number.isSafeInteger(i)||!Number.isSafeInteger(j))return 0;
  const a=this.address(i,j);return this.tiles.get(a.tile)?.[a.offset]??0;
 }
 state(i:number,j:number):CellState{const v=this.value(i,j);return v<-.2?"free":v>.2?"occupied":"unknown";}
 private put(tiles:Map<string,Float32Array>,i:number,j:number,value:number){
  const a=this.address(i,j);
  let tile=tiles.get(a.tile);if(!tile){tile=new Float32Array(TILE*TILE);tiles.set(a.tile,tile);}
  tile[a.offset]=value;
 }
 /** Replace an entire aligned local posterior, not add it repeatedly.
  * This is the compatibility bridge for loop-closure-corrected SLAM output.
  * Weak aerial-only values remain unknown; malformed snapshots are atomic. */
 replaceRaster(values:Float32Array,width:number,height:number,revision:number,start:GridCell={i:0,j:0}){
  if(!Number.isSafeInteger(width)||!Number.isSafeInteger(height)||width<1||height<1||width*height!==values.length||values.length>2_000_000||!Number.isSafeInteger(revision)||revision<=this.scanRevision||!Number.isSafeInteger(start.i)||!Number.isSafeInteger(start.j)||!finitePoint(this.center(start))||!finitePoint(this.center({i:start.i+width-1,j:start.j+height-1})))return false;
  const next=new Map<string,Float32Array>();let free=0,occupied=0;
  for(let n=0;n<values.length;n++){
   const v=values[n];if(!Number.isFinite(v)||Math.abs(v)>4)return false;
   if(Math.abs(v)<=.2)continue;
   this.put(next,start.i+n%width,start.j+Math.floor(n/width),v);
   if(v<0)free++;else occupied++;
   if(next.size>this.maxTiles)return false;
  }
  this.tiles=next;this.freeCount=free;this.occupiedCount=occupied;this.scanRevision=revision;return true;
 }
 /** Integrate a complete sensor scan using grid traversal. Hit endpoints
  * take precedence over free rays; correlated beams update a cell once.
  * The caller supplies measured rays projected using estimated pose.
  * A scan with invalid input or insufficient storage changes nothing. */
 integrateScan(origin:MetricPoint,rays:readonly MetricRay[],revision:number){
  const start=this.cell(origin);
  if(!start||!rays.length||rays.length>2048||!Number.isSafeInteger(revision)||revision<=this.scanRevision)return false;
  const evidence=new Map<string,{c:GridCell;hit:boolean}>();
  const add=(i:number,j:number,hit:boolean)=>{const k=key(i,j),old=evidence.get(k);if(!old||hit)evidence.set(k,{c:{i,j},hit});};
  for(const ray of rays){
   const end=this.cell(ray.end),dx=ray.end.x-origin.x,dz=ray.end.z-origin.z;
   if(!end||typeof ray.hit!=="boolean"||Math.hypot(dx,dz)>MAX_RAY_M||Math.hypot(dx,dz)<1e-8)return false;
   let i=start.i,j=start.j;
   const sx=Math.sign(dx),sz=Math.sign(dz),r=this.resolution;
   const txDelta=dx===0?Infinity:r/Math.abs(dx),tzDelta=dz===0?Infinity:r/Math.abs(dz);
   let tx=dx===0?Infinity:(this.origin.x+(i+(sx>0?1:0))*r-origin.x)/dx;
   let tz=dz===0?Infinity:(this.origin.z+(j+(sz>0?1:0))*r-origin.z)/dz;
   while(i!==end.i||j!==end.j){
    add(i,j,false);
    // Once the endpoint coordinate is reached on an axis, no further
    // steps on that axis are required (including exact boundary hits).
    const a=i===end.i?Infinity:tx,b=j===end.j?Infinity:tz;
    if(a<=b){i+=sx;tx+=txDelta;}
    if(b<=a){j+=sz;tz+=tzDelta;}
   }
   add(i,j,ray.hit);
  }
  const newTiles=new Set<string>();
  for(const {c} of evidence.values()){const a=this.address(c.i,c.j);if(!this.tiles.has(a.tile))newTiles.add(a.tile);}
  if(this.tiles.size+newTiles.size>this.maxTiles)return false;
  for(const {c,hit} of evidence.values()){
   const old=this.value(c.i,c.j),v=clamp(old+(hit?.85:-.35));
   this.put(this.tiles,c.i,c.j,v);const next=this.value(c.i,c.j);
   this.freeCount+=Number(next<-.2)-Number(old<-.2);this.occupiedCount+=Number(next>.2)-Number(old>.2);
  }
  this.scanRevision=revision;return true;
 }
 /** Enumerate only strong observed cells, not every cell in campus bounds. */
 *observed():IterableIterator<{cell:GridCell;position:MetricPoint;state:Exclude<CellState,"unknown">}>{
  for(const [id,tile] of this.tiles){
   const [tx,tz]=id.split(",").map(Number);
   for(let n=0;n<tile.length;n++){
    const v=tile[n];if(Math.abs(v)<=.2)continue;
    const cell={i:tx*TILE+n%TILE,j:tz*TILE+Math.floor(n/TILE)};
    yield {cell,position:this.center(cell),state:v<0?"free":"occupied"};
   }
  }
 }
 /** Both modes require measured-free cells. The optional cell-disk mode
  * tests the full source-cell Minkowski sum rather than square inflation. */
 clear(c:GridCell,radiusM:number){
  if(!Number.isFinite(radiusM)||radiusM<0||radiusM>2||!Number.isSafeInteger(c.i)||!Number.isSafeInteger(c.j))return false;
  if(this.clearanceGeometry==="square"){
   const n=Math.ceil(radiusM/this.resolution);
   for(let j=-n;j<=n;j++)for(let i=-n;i<=n;i++)if(this.state(c.i+i,c.j+j)!=="free")return false;
   return true;
  }
  // The centre may be ANYWHERE inside its cell. Check every closed
  // square cell intersecting the Minkowski sum of that entire source
  // cell and a circular footprint. Minimum AABB separation is exact
  // for this purpose; tangency is conservatively considered blocked.
  const n=Math.ceil(radiusM/this.resolution)+1,rr=radiusM*radiusM+1e-12;
  for(let j=-n;j<=n;j++)for(let i=-n;i<=n;i++){
   const dx=Math.max(0,Math.abs(i)-1)*this.resolution,dz=Math.max(0,Math.abs(j)-1)*this.resolution;
   if(dx*dx+dz*dz<=rr&&this.state(c.i+i,c.j+j)!=="free")return false;
  }
  return true;
 }
}
const neighbors=[[1,0],[-1,0],[0,1],[0,-1]] as const;
/** Bounded, observed-free frontier search on a sparse metric grid.
 * A target is a known-clear cell with an unknown cell just beyond its
 * inflated footprint. The path never enters unknown space. Cardinal steps
 * avoid diagonal corner-cutting. This is a geometric planner, not a
 * dynamic-obstacle, braking or energy authorization. */
export function planMetricFrontier(map:MetricOccupancy,start:MetricPoint,radiusM:number,maxTravelM:number,excluded:readonly GridCell[]=[],maxVisited=100000){
 const root=map.cell(start);
 if(!root||!map.clear(root,radiusM)||!Number.isFinite(maxTravelM)||maxTravelM<=0||!Number.isSafeInteger(maxVisited)||maxVisited<1||maxVisited>250000)return;
 const queue=[{c:root,parent:-1,depth:0}],seen=new Set([key(root.i,root.j)]),skip=new Set(excluded.map(c=>key(c.i,c.j)));
 const reach=Math.ceil(radiusM/map.resolution)+1,limit=Math.floor(maxTravelM/map.resolution);
 for(let n=0;n<queue.length;n++){
  const item=queue[n],{i,j}=item.c;
  if(item.depth>0&&!skip.has(key(i,j))&&neighbors.some(([x,z])=>map.state(i+x*reach,j+z*reach)==="unknown")){
   const cells:GridCell[]=[];
   for(let k=n;k>=0;k=queue[k].parent)cells.push(queue[k].c);
   cells.reverse();
   return {revision:map.revision,goal:item.c,path:cells.map(c=>map.center(c)),distanceM:item.depth*map.resolution,visited:n+1};
  }
  if(item.depth>=limit)continue;
  for(const [x,z] of neighbors){
   const c={i:i+x,j:j+z},id=key(c.i,c.j);
   if(seen.has(id)||!map.clear(c,radiusM))continue;
   if(queue.length>=maxVisited)return;
   seen.add(id);queue.push({c,parent:n,depth:item.depth+1});
  }
 }
}

/** Portable sparse posterior snapshot. Unlisted cells are unknown in this
 * export; no architectural geometry, ground truth or trajectory is included.
 * Log odds are estimator evidence, not calibrated safety probabilities. */
export function exportMetricOccupancy(map:MetricOccupancy){
 const cells:[number,number,number][]=[];
 for(const {cell} of map.observed())cells.push([cell.i,cell.j,map.value(cell.i,cell.j)]);
 cells.sort((a,b)=>a[1]-b[1]||a[0]-b[0]);
 return {schema:"pg-metric-occupancy/1" as const,frame:"local-planar-x-z-metres",origin:{...map.origin},resolutionM:map.resolution,revision:map.revision,clearanceGeometry:map.clearanceGeometry,freeThreshold:-.2,occupiedThreshold:.2,counts:map.counts,columns:["i","j","logOdds"] as const,cells,scope:"Strong observed posterior cells only; absent cells unknown (weak evidence omitted). Not a calibrated probability or navigation authorization."};
}
