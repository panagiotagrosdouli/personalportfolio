import type {FlightVector} from "./dronePhysics";
/** Stabilized north-aligned downward pinhole camera, WebGL bottom-up rows.
 * d is axial depth, not Euclidean range. Translation is the estimated pose.
 * Unknown/invalid pixels produce no points. */
export function reconstructDownwardDepth(depth:Float32Array,width:number,height:number,fovDeg:number,estimatedPosition:FlightVector,consume:(point:FlightVector)=>void,stride=4,maxDepth=80){
 if(!Number.isInteger(width)||!Number.isInteger(height)||width<1||height<1||depth.length!==width*height||!Number.isInteger(stride)||stride<1||![estimatedPosition.x,estimatedPosition.y,estimatedPosition.z,fovDeg,maxDepth].every(Number.isFinite)||fovDeg<=0||fovDeg>=180||maxDepth<=0)return 0;
 const t=Math.tan(fovDeg*Math.PI/360),aspect=width/height;
 let count=0;
 for(let y=0;y<height;y+=stride)for(let x=0;x<width;x+=stride){
  const d=depth[y*width+x];if(!Number.isFinite(d)||d<=0||d>maxDepth)continue;
  consume({x:estimatedPosition.x+(2*(x+.5)/width-1)*t*aspect*d,y:estimatedPosition.y-d,z:estimatedPosition.z-(2*(y+.5)/height-1)*t*d});count++;
 }
 return count;
}
/** Axial depth noise model sigma_z = baseSigmaM + quadraticPerM * z^2 (metres).
 * The quadratic term is the standard first-order triangulation/time-of-flight
 * error growth for RGB-D sensors. Defaults are illustrative simulation values,
 * not a calibrated sensor datasheet. */
export type DepthNoiseModel={baseSigmaM:number;quadraticPerM:number};
export const DEFAULT_DEPTH_NOISE:DepthNoiseModel={baseSigmaM:.01,quadraticPerM:.002};

export function axialDepthSigma(d:number,model:DepthNoiseModel=DEFAULT_DEPTH_NOISE){
 if(!Number.isFinite(d)||d<=0)return NaN;
 return model.baseSigmaM+model.quadraticPerM*d*d;
}

/** First-order 1-sigma position uncertainty per world axis for one back-projected pixel.
 * Independent contributions, added in variance: estimated-pose uncertainty
 * (poseSigmaM per axis), axial depth noise propagated through the Jacobian
 * (a*t*u, -1, -t*v), and uniform pixel quantisation (width 2/W in NDC, sigma/sqrt(12)).
 * Pose/depth/pixel errors are assumed independent; no cross-correlation is modelled. */
export function backprojectedPointSigma(x:number,y:number,d:number,width:number,height:number,fovDeg:number,poseSigmaM=0,model:DepthNoiseModel=DEFAULT_DEPTH_NOISE){
 if(!Number.isFinite(d)||d<=0||!Number.isFinite(fovDeg)||fovDeg<=0||fovDeg>=180||!(width>0)||!(height>0)||!Number.isFinite(poseSigmaM)||poseSigmaM<0)return undefined;
 const t=Math.tan(fovDeg*Math.PI/360),aspect=width/height;
 const u=2*(x+.5)/width-1,v=2*(y+.5)/height-1,sd=axialDepthSigma(d,model);
 const su=2/width/Math.sqrt(12),sv=2/height/Math.sqrt(12),p2=poseSigmaM*poseSigmaM;
 return {
  x:Math.sqrt(p2+(t*aspect*u*sd)**2+(t*aspect*d*su)**2),
  y:Math.sqrt(p2+sd*sd),
  z:Math.sqrt(p2+(t*v*sd)**2+(t*d*sv)**2),
 };
}

/** Per-pixel unit surface normals from a bottom-up axial depth image, in the same
 * north-aligned frame as reconstructDownwardDepth (x east, y up, z south).
 * Uses central differences of back-projected points. A neighbour is rejected when
 * its depth differs from the centre by more than maxStepRatio*d, so depth
 * discontinuities (roof edges, wall bases) produce no normal rather than a false
 * slanted one. Output is 3 floats/pixel, NaN where unknown. Normals face the camera. */
export function estimateDepthNormals(depth:Float32Array,width:number,height:number,fovDeg:number,maxDepth=80,maxStepRatio=.08){
 const out=new Float32Array(width*height*3).fill(NaN);
 if(!Number.isInteger(width)||!Number.isInteger(height)||width<3||height<3||depth.length!==width*height||!Number.isFinite(fovDeg)||fovDeg<=0||fovDeg>=180||!(maxDepth>0)||!(maxStepRatio>0))return out;
 const t=Math.tan(fovDeg*Math.PI/360),aspect=width/height;
 const ok=(i:number,d:number)=>{const e=depth[i];return Number.isFinite(e)&&e>0&&e<=maxDepth&&Math.abs(e-d)<=maxStepRatio*d;};
 const px=(x:number,y:number,d:number)=>[(2*(x+.5)/width-1)*t*aspect*d,-d,-(2*(y+.5)/height-1)*t*d];
 for(let y=1;y<height-1;y++)for(let x=1;x<width-1;x++){
  const i=y*width+x,d=depth[i];
  if(!Number.isFinite(d)||d<=0||d>maxDepth)continue;
  const l=i-1,r=i+1,u=i-width,b=i+width;
  if(!ok(l,d)||!ok(r,d)||!ok(u,d)||!ok(b,d))continue;
  const L=px(x-1,y,depth[l]),R=px(x+1,y,depth[r]),U=px(x,y-1,depth[u]),B=px(x,y+1,depth[b]);
  const ax=R[0]-L[0],ay=R[1]-L[1],az=R[2]-L[2],bx=B[0]-U[0],by=B[1]-U[1],bz=B[2]-U[2];
  let nx=ay*bz-az*by,ny=az*bx-ax*bz,nz=ax*by-ay*bx;
  const len=Math.hypot(nx,ny,nz);if(!(len>1e-12))continue;
  nx/=len;ny/=len;nz/=len;
  const c=px(x,y,d);
  if(nx*c[0]+ny*c[1]+nz*c[2]>0){nx=-nx;ny=-ny;nz=-nz;}// flip toward the camera at the origin
  out.set([nx,ny,nz],i*3);
 }
 return out;
}

/** Angle of a unit normal from world-up in degrees (0 = level). NaN for unknown normals. */
export function normalSlopeDegrees(ny:number){return Number.isFinite(ny)?Math.acos(Math.min(1,Math.max(-1,ny)))*180/Math.PI:NaN;}
