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