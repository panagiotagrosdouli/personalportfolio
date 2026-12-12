import {matchImageFeatureCandidates,summarizeFeatureTracks,type GrayFrame,type FeatureTrack,type FlowResult} from "./aerialOpticalFlow";
import type {FlightVector} from "./dronePhysics";
export type DepthTranslation={delta:FlightVector;tracks:number;rmsResidualM:number;medianDepthM:number;features:FeatureTrack[]};
const median=(xs:number[])=>{const a=[...xs].sort((x,y)=>x-y),i=Math.floor(a.length/2);return a.length%2?a[i]:(a[i-1]+a[i])/2;};
/** Known-orientation RGB-D translation. Both axial-depth frames must be
 * synchronized with the RGB frames producing the observed correspondences.
 * No object position, global camera translation or ground truth enters. */
export function estimateDepthTranslation(previous:Float32Array,current:Float32Array,width:number,height:number,focalPixels:number,features:readonly FeatureTrack[]):DepthTranslation|undefined{
 if(!Number.isSafeInteger(width)||!Number.isSafeInteger(height)||width<2||height<2||previous.length!==width*height||current.length!==width*height||!Number.isFinite(focalPixels)||focalPixels<=0||features.length<5)return;
 const depth=(a:Float32Array,x:number,y:number)=>{
  if(!Number.isFinite(x+y)||x<0||y<0||x>=width-1||y>=height-1)return;
  const i=Math.floor(x),j=Math.floor(y),u=x-i,v=y-j,values=[a[j*width+i],a[j*width+i+1],a[(j+1)*width+i],a[(j+1)*width+i+1]];
  if(!values.every(d=>Number.isFinite(d)&&d>0&&d<=80))return;
  const lo=Math.min(...values);if(Math.max(...values)-lo>Math.max(.08,.03*lo))return; // reject depth discontinuities
  return (1-v)*((1-u)*values[0]+u*values[1])+v*((1-u)*values[2]+u*values[3]);
 };
 const p=(x:number,y:number,d:number)=>({x:(x+.5-width/2)*d/focalPixels,y:-d,z:-(y+.5-height/2)*d/focalPixels});
 const candidates:{delta:FlightVector;depth:number;feature:FeatureTrack}[]=[];
 for(const f of features){
  const u=f.x+f.dx,v=f.y+f.dy,d0=depth(previous,f.x,f.y),d1=depth(current,u,v);if(d0===undefined||d1===undefined)continue;
  const a=p(f.x,f.y,d0),b=p(u,v,d1),delta={x:a.x-b.x,y:a.y-b.y,z:a.z-b.z};
  if(![delta.x,delta.y,delta.z].every(Number.isFinite))continue;
  candidates.push({delta,depth:(d0+d1)/2,feature:f});
 }
 if(candidates.length<5)return;
 const center=(r:typeof candidates)=>({x:median(r.map(v=>v.delta.x)),y:median(r.map(v=>v.delta.y)),z:median(r.map(v=>v.delta.z))});
 const initial=center(candidates),distance=(a:FlightVector,b:FlightVector)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z),medianDepthM=median(candidates.map(v=>v.depth));
 const tolerance=Math.max(.08,1.5*medianDepthM/focalPixels);
 if(!Number.isFinite(tolerance)||![initial.x,initial.y,initial.z].every(Number.isFinite))return;
 const inliers=candidates.filter(v=>distance(v.delta,initial)<=tolerance);
 if(inliers.length<5||inliers.length<.6*candidates.length||inliers.length<.5*features.length)return;
 const delta=center(inliers),rmsResidualM=Math.sqrt(inliers.reduce((a,v)=>a+distance(v.delta,delta)**2,0)/inliers.length);
 if(![delta.x,delta.y,delta.z,rmsResidualM,medianDepthM].every(Number.isFinite))return;
 return {delta,tracks:inliers.length,rmsResidualM,medianDepthM,features:inliers.map(v=>v.feature)};
}
/** Predicted patch centre for a stabilized, north-aligned downward camera.
 * The navigation estimate supplies only the search centre, never the measured
 * translation. WebGL rows increase toward world -z; positive camera altitude
 * change increases axial depth. */
export function depthFeatureShift(x:number,y:number,d:number,width:number,height:number,focal:number,prior:FlightVector){
 if(![x,y,d,width,height,focal,prior.x,prior.y,prior.z].every(Number.isFinite)||d<=.12||d>80||focal<=0)return;
 const next=d+prior.y;if(next<=.12||next>80)return;
 const cx=width/2-.5,cy=height/2-.5;
 const shift={x:((x-cx)*d-focal*prior.x)/next+cx-x,y:((y-cy)*d+focal*prior.z)/next+cy-y};
 return [shift.x,shift.y].every(Number.isFinite)?shift:undefined;
}
/** Separate depth-aware correspondence and robust 3-D consensus from the
 * planar fallback. Features at different depths need not share pixel motion.
 * Only real image matches with valid depth and 3-D inlier agreement are returned. */
export function trackDepthTranslation(previous:GrayFrame,current:GrayFrame,d0:Float32Array,d1:Float32Array,focal:number,prior:FlightVector):{flow:FlowResult;translation:DepthTranslation}|undefined{
 const {width:w,height:h}=previous;
 if(d0.length!==w*h||d1.length!==w*h||current.width!==w||current.height!==h||![prior.x,prior.y,prior.z,focal].every(Number.isFinite)||focal<=0)return;
 const features=matchImageFeatureCandidates(previous,current,0,0,true,(x,y)=>depthFeatureShift(x,y,d0[y*w+x],w,h,focal,prior));
 const translation=estimateDepthTranslation(d0,d1,w,h,focal,features);
 const flow=translation&&summarizeFeatureTracks(translation.features);
 if(translation&&flow)return {flow,translation};
}
