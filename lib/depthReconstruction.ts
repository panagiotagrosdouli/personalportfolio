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

/** Local normal from measured axial depths, using immediate pixel neighbours.
 * An edge test rejects missing returns and depth discontinuities before
 * differentiating. This is diagnostic geometry, not a landing classifier.
 * All coordinates use the stabilized downward camera's estimated frame. */
export function downwardDepthNormal(depth:Float32Array,width:number,height:number,fovDeg:number,x:number,y:number,maxDepth=80){
 if(!Number.isInteger(width)||!Number.isInteger(height)||width<3||height<3||depth.length!==width*height||!Number.isInteger(x)||!Number.isInteger(y)||x<1||x>=width-1||y<1||y>=height-1||!Number.isFinite(fovDeg)||fovDeg<=0||fovDeg>=180||!Number.isFinite(maxDepth)||maxDepth<=0)return;
 const d=depth[y*width+x],f=height/(2*Math.tan(fovDeg*Math.PI/360));
 if(!Number.isFinite(d)||d<=0||d>maxDepth)return;
 // At most a modest axial jump relative to one pixel's lateral footprint.
 // This conservative heuristic intentionally leaves steep/occluded regions unknown.
 const limit=Math.max(.015,2*d/f);
 const point=(u:number,v:number)=>{
  const z=depth[v*width+u];
  if(!Number.isFinite(z)||z<=0||z>maxDepth||Math.abs(z-d)>limit)return;
  return {x:(u+.5-width/2)*z/f,y:-z,z:-(v+.5-height/2)*z/f};
 };
 const l=point(x-1,y),r=point(x+1,y),b=point(x,y-1),t=point(x,y+1);
 if(!l||!r||!b||!t)return;
 const ax=r.x-l.x,ay=r.y-l.y,az=r.z-l.z,bx=t.x-b.x,by=t.y-b.y,bz=t.z-b.z;
 let nx=ay*bz-az*by,ny=az*bx-ax*bz,nz=ax*by-ay*bx;
 const n=Math.hypot(nx,ny,nz);if(n<1e-10)return;
 if(ny<0){nx=-nx;ny=-ny;nz=-nz;}
 return {normal:{x:nx/n,y:ny/n,z:nz/n},slopeDeg:Math.acos(Math.min(1,ny/n))*180/Math.PI};
}
/** Separate depth-encoding and pixel-footprint terms only. The 16-bit
 * uniform rounding bound is not sensor accuracy; no calibrated noise,
 * pose covariance, attitude error or surface bias is inferred here. */
export function downwardDepthSampling(depthM:number,height:number,fovDeg:number,near=.12,far=80){
 if(![depthM,height,fovDeg,near,far].every(Number.isFinite)||!Number.isInteger(height)||height<1||near<=0||far<=near||depthM<near||depthM>far||fovDeg<=0||fovDeg>=180)return;
 const pixelFootprintM=2*depthM*Math.tan(fovDeg*Math.PI/360)/height;
 return {pixelFootprintM,axialQuantizationHalfStepM:(far-near)/(2*65534)};
}
