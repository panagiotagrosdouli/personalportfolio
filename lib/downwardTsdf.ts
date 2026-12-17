import type {FlightVector} from "./dronePhysics";
type Sample={x:number;y:number;z:number;value:number;frames:number};
type Point=[number,number,number];
const key=(x:number,y:number,z:number)=>x+","+y+","+z;
const corners:Point[]=[[0,0,0],[1,0,0],[1,1,0],[0,1,0],[0,0,1],[1,0,1],[1,1,1],[0,1,1]];
// Six conforming tetrahedra around the cube's 0–6 diagonal.
const tetra=[[0,1,2,6],[0,2,3,6],[0,3,7,6],[0,7,4,6],[0,4,5,6],[0,5,1,6]];
/** Bounded, projective narrow-band TSDF for the north-aligned downward camera.
 * Equal weight per accepted frame/voxel. No calibrated covariance, ray carving,
 * ground-truth geometry, loop correction, or occupancy authorization. */
export class DownwardTsdf{
 private samples=new Map<string,Sample>();
 private lastTime=-Infinity;
 frames=0;rejectedFrames=0;capacityDrops=0;candidateLimitFrames=0;
 constructor(readonly resolution=.3,readonly truncation=.6,readonly capacity=60000,readonly candidateLimit=24000){
  if(!Number.isFinite(resolution)||resolution<.05||resolution>2||!Number.isFinite(truncation)||truncation<resolution||truncation>4*resolution||!Number.isSafeInteger(capacity)||capacity<8||capacity>200000||!Number.isSafeInteger(candidateLimit)||candidateLimit<8||candidateLimit>50000)throw new RangeError("Invalid TSDF configuration");
 }
 clear(){this.samples.clear();this.lastTime=-Infinity;this.frames=0;this.rejectedFrames=0;this.capacityDrops=0;this.candidateLimitFrames=0;}
 summary(){return {voxels:this.samples.size,frames:this.frames,rejectedFrames:this.rejectedFrames,capacityDrops:this.capacityDrops,candidateLimitFrames:this.candidateLimitFrames,resolutionM:this.resolution,truncationM:this.truncation};}
 sample(x:number,y:number,z:number){const s=this.samples.get(key(x,y,z));return s?{value:s.value,frames:s.frames}:undefined;}
 integrate(depth:Float32Array,width:number,height:number,fovDeg:number,pose:FlightVector,time:number,pose2SigmaM:number,stride=6){
  const reject=()=>{this.rejectedFrames++;return 0;};
  if(!Number.isInteger(width)||!Number.isInteger(height)||width<3||height<3||depth.length!==width*height||depth.length>262144||!Number.isInteger(stride)||stride<1||![pose.x,pose.y,pose.z,time,pose2SigmaM,fovDeg].every(Number.isFinite)||Math.max(Math.abs(pose.x),Math.abs(pose.y),Math.abs(pose.z))>512||time<0||time<=this.lastTime||pose2SigmaM<0||pose2SigmaM>.65||fovDeg<=0||fovDeg>=175)return reject();
  this.lastTime=time;
  const r=this.resolution,mu=this.truncation,f=height/(2*Math.tan(fovDeg*Math.PI/360));
  const candidates=new Map<string,Point>();let limited=false;
  // Sample observed surface neighborhoods, then evaluate each candidate once
  // at its own voxel-center projection into the original depth raster.
  outer:for(let v=1;v<height-1;v+=stride)for(let u=1;u<width-1;u+=stride){
   const d=depth[v*width+u];if(!Number.isFinite(d)||d<.12||d>80)continue;
   const x=Math.floor((pose.x+(u+.5-width/2)*d/f)/r),z=Math.floor((pose.z-(v+.5-height/2)*d/f)/r);
   const y0=Math.floor((pose.y-d-mu)/r),y1=Math.floor((pose.y-d+mu)/r);
   for(let dy=y0;dy<=y1;dy++)for(let dx=-1;dx<=1;dx++)for(let dz=-1;dz<=1;dz++){
    const i=x+dx,j=dy,k=z+dz,id=key(i,j,k);
    if(candidates.has(id))continue;
    if(candidates.size>=this.candidateLimit){limited=true;break outer;}
    candidates.set(id,[i,j,k]);
   }
  }
  if(limited)this.candidateLimitFrames++;
  let updated=0;
  for(const [id,[i,j,k]] of candidates){
   const axial=pose.y-(j+.5)*r;if(axial<.12||axial>80)continue;
   const u=Math.floor((i+.5-pose.x/r)*r*f/axial+width/2),v=Math.floor(-(k+.5-pose.z/r)*r*f/axial+height/2);
   if(u<1||u>=width-1||v<1||v>=height-1)continue;
   const at=v*width+u,d=depth[at];if(!Number.isFinite(d)||d<.12||d>80)continue;
   // Reject depth discontinuities rather than interpolate across occlusions.
   const edge=Math.max(.015,2*d/f);
   if([depth[at-1],depth[at+1],depth[at-width],depth[at+width]].some(n=>!Number.isFinite(n)||n<.12||n>80||Math.abs(n-d)>edge))continue;
   const sdf=d-axial;if(Math.abs(sdf)>mu)continue;
   const value=sdf/mu,old=this.samples.get(id);
   if(old){const weight=Math.min(old.frames,31);old.value=(old.value*weight+value)/(weight+1);old.frames=Math.min(32,old.frames+1);}
   else{if(this.samples.size>=this.capacity){this.capacityDrops++;continue;}this.samples.set(id,{x:i,y:j,z:k,value,frames:1});}
   updated++;
  }
  if(updated)this.frames++;else this.rejectedFrames++;
  return updated;
 }
 /** Extract zero crossings only from fully supported cubes. No filling
  * unknown corners, no extrapolated closure. Nonindexed triangle soup. */
 mesh(minFrames=2,maxTriangles=16000){
  if(!Number.isSafeInteger(minFrames)||minFrames<1||minFrames>32||!Number.isSafeInteger(maxTriangles)||maxTriangles<1||maxTriangles>40000)throw new RangeError("Invalid extraction limits");
  const vertices:number[]=[];let truncated=false;const r=this.resolution;
  const position=(s:Sample):Point=>[(s.x+.5)*r,(s.y+.5)*r,(s.z+.5)*r];
  const crossing=(a:Sample,b:Sample):Point=>{const p=position(a),q=position(b),t=a.value/(a.value-b.value);return [p[0]+t*(q[0]-p[0]),p[1]+t*(q[1]-p[1]),p[2]+t*(q[2]-p[2])];};
  const emit=(a:Point,b:Point,c:Point,positive:Point,negative:Point)=>{
   const ab=b.map((v,i)=>v-a[i]),ac=c.map((v,i)=>v-a[i]),n=[ab[1]*ac[2]-ab[2]*ac[1],ab[2]*ac[0]-ab[0]*ac[2],ab[0]*ac[1]-ab[1]*ac[0]];
   if(Math.hypot(...n)<1e-10)return;
   if(vertices.length/9>=maxTriangles){truncated=true;return;}
   if(n.reduce((sum,v,i)=>sum+v*(positive[i]-negative[i]),0)<0)vertices.push(...a,...c,...b);else vertices.push(...a,...b,...c);
  };
  for(const root of this.samples.values()){
   if(truncated)break;
   const cube=corners.map(([x,y,z])=>this.samples.get(key(root.x+x,root.y+y,root.z+z)));
   if(cube.some(s=>!s||s.frames<minFrames))continue;
   const c=cube as Sample[];
   if(!c.some(s=>s.value<0)||!c.some(s=>s.value>=0))continue;
   for(const ids of tetra){
    const p=ids.map(i=>c[i]).filter(s=>s.value>=0),n=ids.map(i=>c[i]).filter(s=>s.value<0);
    if(!p.length||!n.length)continue;
    const pos=position(p[0]),neg=position(n[0]);
    if(p.length===1){const [a,b,c]=n.map(q=>crossing(p[0],q));emit(a,b,c,pos,neg);}
    else if(n.length===1){const [a,b,c]=p.map(q=>crossing(q,n[0]));emit(a,b,c,pos,neg);}
    else{const a=crossing(p[0],n[0]),b=crossing(p[0],n[1]),c=crossing(p[1],n[0]),d=crossing(p[1],n[1]);emit(a,b,d,pos,neg);emit(a,d,c,pos,neg);}
   }
  }
  return {positions:Float32Array.from(vertices),triangles:vertices.length/9,truncated};
 }
}
/** Editable OBJ surface, not an occupancy map. No artificial closing faces. */
export function tsdfObj(positions:Float32Array){
 if(positions.length%9||!positions.every(Number.isFinite))throw Error("Invalid TSDF triangles");
 const lines=["# Observed simulated TSDF zero crossings; estimated X east Y up Z south, metres","# Open surface; no ground truth or collision authorization","o observed_tsdf"];
 for(let i=0;i<positions.length;i+=3)lines.push("v "+positions[i]+" "+positions[i+1]+" "+positions[i+2]);
 for(let i=1;i<=positions.length/3;i+=3)lines.push("f "+i+" "+(i+1)+" "+(i+2));
 return lines.join("\n")+"\n";
}
